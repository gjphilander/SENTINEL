import io
import os
import subprocess
import unittest
from contextlib import redirect_stderr, redirect_stdout
from unittest.mock import call, patch

from app.scripts import xpu_preflight


class XpuSelectorTests(unittest.TestCase):
    def test_selector_preference_and_recovery(self):
        level_zero = "level_zero:gpu"
        compatibility = "level_zero:gpu;opencl:gpu"
        override = "level_zero:0"
        b60 = subprocess.CompletedProcess([], 0, "device=Intel(R) Arc(TM) Pro B60 Graphics\n")
        b70 = subprocess.CompletedProcess([], 0, "device=Intel(R) Arc(TM) Pro B70 Graphics\n")
        failure = subprocess.CompletedProcess([], 1, "XPU preflight FAIL\n")

        cases = [
            ("B70", "", [b70], [level_zero], level_zero),
            ("B60", "", [b60, b60], [level_zero, compatibility], compatibility),
            ("B60 with Level Zero only", "", [b60, failure], [level_zero, compatibility], level_zero),
            ("failed first probe", "", [failure, b60], [level_zero, compatibility], compatibility),
            ("failed both probes", "", [failure, failure], [level_zero, compatibility], None),
            ("explicit selector", override, [b60], [override], override),
            ("failed explicit selector", override, [failure], [override], None),
        ]

        for name, configured, results, attempted, expected in cases:
            with self.subTest(name=name):
                errors = io.StringIO()
                with (
                    patch.dict(os.environ, {"ONEAPI_DEVICE_SELECTOR": configured}),
                    patch.object(xpu_preflight, "_probe", side_effect=results) as probe,
                    redirect_stdout(io.StringIO()),
                    redirect_stderr(errors),
                ):
                    self.assertEqual(expected, xpu_preflight.select_xpu_device())
                    self.assertEqual([call(selector) for selector in attempted], probe.call_args_list)
                    self.assertEqual(configured, os.environ["ONEAPI_DEVICE_SELECTOR"])
                if expected is None:
                    self.assertIn("XPU troubleshooting", errors.getvalue())
                else:
                    self.assertEqual("", errors.getvalue())
