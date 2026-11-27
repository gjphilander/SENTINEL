#!/usr/bin/env python3
# XPU: Check Intel XPU visibility and run small matmul and SDPA checks.
from __future__ import annotations

import os
import re
import subprocess
import sys
import traceback
from pathlib import Path


_DEFAULT_SELECTOR = "level_zero:gpu"
_COMPATIBILITY_SELECTOR = "level_zero:gpu;opencl:gpu"
_ARC_PRO_B60 = re.compile(r"^device=.*\bArc\b.*\bB60\b", re.IGNORECASE | re.MULTILINE)


def _probe(selector: str) -> subprocess.CompletedProcess[str]:
    # SYCL reads its selector during initialization. Each attempt needs a fresh process.
    return subprocess.run(
        [sys.executable, "-B", "-u", str(Path(__file__).resolve()), "--probe"],
        env={**os.environ, "ONEAPI_DEVICE_SELECTOR": selector},
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        errors="replace",
    )


def select_xpu_device() -> str | None:
    configured = os.environ.get("ONEAPI_DEVICE_SELECTOR")
    selector = configured or _DEFAULT_SELECTOR
    result = _probe(selector)

    if not configured and (result.returncode or _ARC_PRO_B60.search(result.stdout)):
        print("Checking Intel XPU with Level Zero and OpenCL enabled.", flush=True)
        compatibility = _probe(_COMPATIBILITY_SELECTOR)
        if compatibility.returncode == 0:
            selector, result = _COMPATIBILITY_SELECTOR, compatibility
        elif result.returncode == 0:
            print("The compatibility check did not pass. Using the verified Level Zero setup.")
        else:
            print(f"XPU preflight exit status for {selector}: {result.returncode}", file=sys.stderr)
            print(result.stdout, end="", file=sys.stderr)
            selector, result = _COMPATIBILITY_SELECTOR, compatibility

    print(result.stdout, end="", file=sys.stderr if result.returncode else sys.stdout, flush=True)
    if result.returncode:
        print(f"XPU preflight exit status for {selector}: {result.returncode}", file=sys.stderr)
        print("See the XPU troubleshooting section in the SENTINEL README.", file=sys.stderr)
        return None

    print(f"ONEAPI_DEVICE_SELECTOR={selector}", flush=True)
    return selector


def _check_device() -> int:
    # Match the Level Zero defaults used by the app process.
    if os.environ.get("SENTINEL_XPU_IMMEDIATE_COMMANDLISTS", "").strip().lower() in (
        "1", "true", "yes", "on"
    ):
        os.environ.setdefault("SYCL_PI_LEVEL_ZERO_USE_IMMEDIATE_COMMANDLISTS", "1")
    if os.name == "nt":
        os.environ.setdefault("NEO_LOCAL_MEMORY_ALLOCATION_MODE", "1")
    if os.environ.get("SENTINEL_XPU_DEBUG_SYNC") == "1":
        os.environ["SYCL_LAUNCH_BLOCKING"] = "1"

    try:
        import torch

        print(f"torch={torch.__version__}")
        print(
            "level_zero_immediate_commandlists="
            f"{os.environ.get('SYCL_PI_LEVEL_ZERO_USE_IMMEDIATE_COMMANDLISTS', 'unset')}"
        )
        print(
            "level_zero_overcommit_mode="
            f"{os.environ.get('NEO_LOCAL_MEMORY_ALLOCATION_MODE', 'default')}"
        )
        print(f"torch.xpu.is_available()={torch.xpu.is_available()}")
        if not torch.xpu.is_available():
            raise RuntimeError(
                "Intel XPU is unavailable. Install the current Intel Arc driver/runtime, "
                "then verify the XPU PyTorch wheel and ONEAPI_DEVICE_SELECTOR."
            )

        device = torch.device("xpu:0")
        properties = torch.xpu.get_device_properties(device)
        name = torch.xpu.get_device_name(device)
        memory = getattr(properties, "total_memory", None)
        print(f"device={name}")
        if memory is not None:
            print(f"vram_gib={memory / 1024**3:.2f}")

        dtype = torch.float32
        left_cpu = torch.randn((64, 64), dtype=dtype)
        right_cpu = torch.randn((64, 64), dtype=dtype)
        left = left_cpu.to(device)
        right = right_cpu.to(device)
        product = left @ right
        torch.xpu.synchronize(device)
        if not torch.allclose(product.cpu(), left_cpu @ right_cpu, rtol=1e-3, atol=1e-3):
            raise RuntimeError("XPU matmul differed from the CPU reference.")

        query_cpu = torch.randn((1, 2, 16, 32), dtype=dtype)
        key_cpu = torch.randn_like(query_cpu)
        value_cpu = torch.randn_like(query_cpu)
        query = query_cpu.to(device)
        key = key_cpu.to(device)
        value = value_cpu.to(device)
        attention = torch.nn.functional.scaled_dot_product_attention(query, key, value)
        attention_cpu = torch.nn.functional.scaled_dot_product_attention(query_cpu, key_cpu, value_cpu)
        torch.xpu.synchronize(device)
        if not torch.allclose(attention.cpu(), attention_cpu, rtol=1e-3, atol=1e-3):
            raise RuntimeError("XPU scaled-dot-product attention differed from the CPU reference.")

        print("matmul=PASS")
        print("sdpa=PASS")
        print("XPU preflight PASS")
        return 0
    except Exception as error:
        print(f"XPU preflight FAIL: {type(error).__name__}: {error}", file=sys.stderr)
        if os.environ.get("SENTINEL_XPU_PREFLIGHT_TRACE") == "1":
            traceback.print_exc()
        return 1


if __name__ == "__main__":
    if sys.argv[1:] == ["--probe"]:
        raise SystemExit(_check_device())
    raise SystemExit(0 if select_xpu_device() else 1)
