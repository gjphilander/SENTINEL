# SENTINEL - Intel Arc XPU GPUs

[Windows standalone startup and migration guide](docs/Intel-Arc-Standalone.md)


A one-click local AI **creative studio, director, and video editor** for creators. SENTINEL combines a modern interface with powerful image, video, and audio generation, an LLM-directed production workflow, and a non-destructive multi-track editor. Supports NVIDIA CUDA GPUs and experimental **Intel Arc XPU GPUs**, including the Arc Pro B70. Optimized for LTX-2.5, MiniMax H3, and the latest local creative models and LoRAs.

To install this fork, open a terminal in your Pinokio home's `api` folder and clone its `main` branch:

```bat
git clone -b main --single-branch https://github.com/gjphilander/SENTINEL
```

Open the cloned app in Pinokio and run **Install**. After installation, double-click **start-sentinel.bat** in the repository folder to launch independently of Pinokio. It opens the WebUI in your default browser once the server responds, using the actual startup port. You can also start SENTINEL from Pinokio.

![SENTINEL v4 Studio in Graphite Dark with an experimental Pika H3 Flex video](docs/images/sentinel-ui-october-2026.png)

## Video Compressor

![SENTINEL v3.2.5 Studio with image references and a generated video](docs/images/compress-ui-november-2026.png)

## Video Prompt Chat with Ollama

![SENTINEL v3.2.5 Studio with image references and a generated video](docs/images/chat-ui-november-2026.png)

## Camera Movements

![Camera movements prompt library with locked-off shots, pans, tilts and whip pans to insert into Studio](docs/images/camera-ui-november-2026.png)

## Character Actions

![Character actions prompt library with walking, running and locomotion prompts to insert into Studio](docs/images/actions-ui-november-2026.png)

## Background Music

![Background music prompt library with cinematic score presets to insert as a scene's background score](docs/images/music-ui-november-2026.png)

## Scene Builder

![Scene Builder wizard for selecting a venue, adding objects and characters, and generating a scene](docs/images/venues-ui-november-2026.png)

## Auto Captions

![Auto Captions panel showing style controls and a captioned video preview](docs/images/captions-ui-november-2026.png)

[Features](#what-it-does) · [Install](#install) · [Updates](#updates) · [Guides](docs/README.md)

## What it does

Create with **Studio**, plan a production with **Director**, and finish it in the **Editor**. Local models run on your own PC; external AI services and private remote access are optional.

### Create, direct and edit

- **Director — music videos and short films.** Turn a song or story into a shot plan, prepare character references and keyframes, generate the clips, and assemble the result. Use Auto mode for a complete production or Manual mode to review each stage. The project dashboard keeps plans, prompts and takes together so you can revise individual shots. [Director guide](docs/Director-controls.md).
- **Studio — video, images and audio.** Generate from text or references; animate, extend, blend and edit video; create and edit images; or make music, speech, cloned voices and sound effects. Queue jobs, enhance prompts and adjust model-specific controls. Models include MiniMax H3, LTX, Flux, Qwen, MOSS and Fish Audio. [Studio guide](docs/Studio-controls.md).
- **Smart Shot 2.0 — plan and render short scenes.** Build detailed production sheets, save reusable recipes, and revisit past generations. [Smart Shot 2.0 guide](docs/Smart-Shot-2.0.md).
- **Editor — finish on a timeline.** Arrange video, audio and titles with trimming, transitions, speed, volume and canvas controls. Bring in a Director production or gallery clips, send a shot back through AI generation, and export the finished edit.
- **Compress generated videos.** Make a smaller H.264 MP4 copy of a video in an output workspace. Choose quality and encoding speed, and optionally replace an MP4 original after compression succeeds.
- **Auto Captions.** Transcribe an uploaded video locally, translate captions into one of 100 target languages, and choose the font size, text color, and outline color before exporting an MP4. [Auto Captions guide](docs/Auto-Captions.md)

### Keep control of your creative workflow

- **Reusable characters and references.** Save and share characters with appearance references and optional voices. Combine image, video and audio references in supported workflows to guide identity, action and sound. [Characters and RefMods](docs/SENTINEL-Characters.md).
- **Built-in AI writing.** Local language and vision models help develop prompts and plan productions, with models downloaded on first use. Optional external providers include OpenAI, Anthropic and compatible local endpoints such as LM Studio. [Local AI guide](docs/LLM-runtime.md).
- **Connect your AI agent.** Built-in MCP lets compatible agents discover capabilities, write model-aware prompts, use saved references, submit Studio and Director work, and manage projects. Use Local MCP on the SENTINEL computer or optional authenticated Tailscale access from another computer. [Agent Access setup](docs/Agent-Access.md).
- **Bring your ComfyUI setup.** Reuse configured model folders, import and validate API workflows, or map supported SENTINEL requests to an existing ComfyUI server. The integration is optional and off by default; ComfyUI and its custom nodes remain separately managed. [ComfyUI guide](docs/ComfyUI.md).
- **Ollama video-prompt chat.** Chat with a model running in Ollama to brainstorm scenes, camera moves and complete video prompts. Copy a reply or send it directly to Studio. Conversations are saved in your browser.
- **Speak into chat.** In Video Prompt Chat, click the microphone beside the message box and allow microphone access. Speak, then click Stop: recognised words are appended to your draft, ready to edit and send. Partial words appear beneath the box while listening. Dictation stops when you leave the chat or switch conversations. Use Chrome or Edge on localhost or HTTPS; Pinokio's embedded browser may not provide a speech service. Browser dictation may require internet and send audio to the browser's speech provider, independently of your local Ollama model. No additional API key is required. Speech uses your browser's language. If permission is blocked, enable the microphone in the browser's site settings and retry.
- **Models and LoRAs in one place.** Browse compatible CivitAI LoRAs and community checkpoints, manage downloads and updates, and use prompting guides and recommended strengths. [H3 checkpoint imports](docs/H3-checkpoint-import.md).
- **Performance matched to your PC.** Auto-Tune uses your GPU, VRAM and RAM to choose starting settings. Quantization, memory offloading and duration recommendations help smaller GPUs, while advanced controls remain available. [Performance guide](docs/Performance-auto-tune.md).
- **An organized library, wherever you work.** Separate projects into workspaces, search across folders, save favorites and reload generation settings. Use the responsive interface on a phone or tablet, with optional completion alerts and private Tailscale access to your running PC. [Remote access and notifications](docs/TAILSCALE_REMOTE_ACCESS.md).

**Voice command in Video Prompt Chat:** after a reply finishes, click the microphone and say **“Use in Studio”** as a standalone phrase. SENTINEL copies the latest non-empty assistant reply from the current conversation into Studio's prompt field and opens Studio, just like the reply's Use in Studio button. The command is not added to your message draft and does not start generation. If no reply exists yet or a reply is still being generated, the chat explains what to do.

## Intel Arc (XPU) support

SENTINEL includes an experimental Intel PyTorch XPU runtime path for Windows and Linux. Use a current [Intel Arc Pro B70 driver](https://www.intel.com/content/www/us/en/products/sku/245797/intel-arc-pro-b70-graphics/downloads.html) that includes the compute runtime and Level Zero support. For Linux, follow Intel's [oneAPI GPU driver installation guidance](https://www.intel.com/content/www/us/en/docs/oneapi-toolkit/installation-guide-linux/latest/overview.html); installations also need access to the DRM render device (`/dev/dri/renderD*`). Selected H3 Fused 4-Step and LTX-2.5 Distilled paths have been exercised locally on Windows with an Arc Pro B70 and 64 GB system RAM. Compatibility still varies by workflow. Linux XPU generation remains unverified in this fork's local testing.

In Pinokio, select the Intel Arc device when it is detected. If Pinokio does not identify it, add `SENTINEL_DEVICE=xpu` to Pinokio's global `ENVIRONMENT` file and restart Pinokio before Install; the launcher's device gate cannot read the app-local environment file. When NVIDIA is detected, SENTINEL keeps the CUDA profile. The installer creates `app/env-xpu` with the version-matched official PyTorch 2.11.0, TorchVision 0.26.0, and TorchAudio 2.11.0 XPU wheels, then runs a matmul and SDPA preflight. Start repeats the preflight before launching the backend. The system report detects XPU name, VRAM, and memory allocated by SENTINEL; Auto-Tune can use the detected XPU VRAM when enabled. On a 32-GB B70 with 32-GB system RAM, Auto-Tune recommends the low-RAM/high-VRAM profile 3. A manually selected profile 1 can pin too much model data into system RAM. The defaults `ONEAPI_DEVICE_SELECTOR=level_zero:gpu`, `SYCL_CACHE_PERSISTENT=1`, and `PYTORCH_ENABLE_XPU_FALLBACK=1` can be overridden in the Pinokio environment.

Local prompt enhancement uses llama.cpp's official SYCL runtime on XPU, stored separately in `app/ckpts/llm/bin-xpu` so it does not replace the NVIDIA/CUDA runtime. On first use, SENTINEL downloads the matching Windows or Linux SYCL package, checks that llama-server detects a `SYCL` device, and refuses to silently run the XPU request on CPU. The default LLM context is 32K on XPU to bound memory use; model-specific context settings still take precedence. See llama.cpp's [SYCL backend guide](https://github.com/ggml-org/llama.cpp/blob/master/docs/backend/SYCL.md).

On XPU startup, SENTINEL disables local-memory overcommit on Windows and limits PyTorch's XPU allocator to 90% of device memory by default; set `SENTINEL_XPU_MEMORY_FRACTION` to a value in `(0, 1]` to change the limit. XPU workloads also cap MMGP's reserved host RAM at 20% by default so Level Zero has system memory for transfers. This can slow model swaps; override it in System Settings → Reserved RAM or with MMGP's `perc_reserved_mem_max` environment variable. Level Zero immediate command lists are off by default because, although PyTorch lists them as a workaround for some Arc command submission errors, Windows video workloads have also reported repeated-generation failures with this option. To try that workaround, set `SENTINEL_XPU_IMMEDIATE_COMMANDLISTS=1` before launching SENTINEL. `UR_RESULT_ERROR_OUT_OF_RESOURCES` can also indicate a faulty kernel or driver issue. After this fatal error, SENTINEL skips XPU teardown and blocks another generation; close SENTINEL normally and restart before retrying. SENTINEL saves the model name, environment flags, available system RAM, and full traceback to `logs/xpu/failure-*.log` without querying the failed XPU context. Set `SENTINEL_XPU_DEBUG_SYNC=1` to enable slower synchronous kernel debugging and make asynchronous kernel failures appear closer to the operation that caused them. For a detailed runtime trace, also set `SYCL_UR_TRACE=2` before launch; the trace can be large, so capture only one failing run.

### XPU memory and render performance

On XPU systems with at least 24 GB VRAM, H3 Auto placement uses its workload-derived transformer residency budget with at least 60 GB reported system RAM. With 30–59 GB reported RAM, H3 Fused video can use this path with a transformer budget capped at one third of VRAM. Eligible H3 Fused jobs preload transformer blocks synchronously into VRAM, reserving space for streamed blocks and attention workspaces. Native LTX-2.5 Distilled also supports this preload path within its existing profile budget. Automatic host pinning is disabled for these paths when reserved RAM is left at its XPU default. Explicit reserved-RAM choices take precedence.

These paths batch direct weight copies within each block and synchronize at the block boundary. Set `SENTINEL_XPU_BATCH_WEIGHT_COPIES=0` before startup to restore individual blocking copies while retaining block residency. Render time depends on window length, reference count, resolution and decoding settings. Restart SENTINEL after updating runtime code.

The Reserved RAM setting limits model pinning. Total system RAM use also includes pageable weights, reference media, runtime buffers and other applications, so it can exceed the selected pinning percentage. Monitor RAM and VRAM during a complete render when comparing settings.

### XPU attention and limitations

Startup reports the Intel GPU and **native PyTorch XPU SDPA** attention backend. The CUDA optional-kernel audit is skipped on XPU. The two known import warnings from Diffusers Kandinsky CUDA autocast decorators and FLA's unsupported Triton platform check are narrowly filtered. Optional FLA kernels can still use CPU fallbacks on Windows.

The preflight checks the driver and PyTorch XPU runtime with matmul and SDPA operations. Model support remains experimental. SENTINEL's CUDA Graphs, Sol/SageAttention/FlashAttention integrations, Nunchaku/NVFP4, CUDA allocator and CUDA GGUF/WGP kernels are unavailable on XPU. GGUF uses its PyTorch device fallback. The H3 GGUF vision tower uses FP16 autocast on XPU, and ONNX Runtime uses its CPU package. Allow active generation to finish before stopping SENTINEL and close it gracefully.

### XPU troubleshooting

The preflight tries Level Zero first. A detected Arc Pro B60 or a failed Level Zero check triggers a second check with both Level Zero and OpenCL enabled. SENTINEL uses that selector only if it passes both GPU tests. An explicit `ONEAPI_DEVICE_SELECTOR` takes precedence.

To set the selector manually in Pinokio, open SENTINEL's **Configure** tab and add or replace this line in the app's `ENVIRONMENT` file.

```dotenv
ONEAPI_DEVICE_SELECTOR=level_zero:gpu;opencl:gpu
```

Save the file and start SENTINEL again. This setting makes both Level Zero and OpenCL GPU devices available to SYCL.

If preflight fails, update the Intel Arc driver, confirm the Level Zero runtime sees the GPU, then check that `torch.__version__` includes `+xpu` and `torch.xpu.is_available()` is true. On Linux, check render-node permissions and use `ONEAPI_DEVICE_SELECTOR=level_zero:0` to select a specific card. On Windows, install the current Intel Arc Pro driver and restart Pinokio after driver installation.

To verify on an Arc Pro B70, run `python scripts/xpu_preflight.py` from the `app` directory with `env-xpu` activated in Pinokio's terminal. On Windows, you can also run `env-xpu\Scripts\python.exe scripts\xpu_preflight.py` from `app`. Start SENTINEL and confirm the preflight passes before trying a model. Exercise image, video, audio, preprocessing, and editor workflows separately; support varies by model. Report the model, driver version, PyTorch version, and the first failing traceback when a path reaches a CUDA-only operation.

Available inputs, editing tools and acceleration depend on the selected model and hardware. See the [guides and model details](docs/README.md) for workflows, setup and model-specific licenses.

## Online Resources
[software-ecosystem-showdown](https://oneclickmobi.com/articles/software-ecosystem-showdown)

[ray-tracing-face-off](https://oneclickmobi.com/articles/ray-tracing-face-off)

[software-ecosystem-showdown](https://oneclickmobi.com/articles/software-ecosystem-showdown)

[the-ai-price-war](https://oneclickmobi.com/articles/the-ai-price-war)

[arc-pro-b70-vs-nvidia-rtx-5060-ti](https://oneclickmobi.com/articles/arc-pro-b70-vs-nvidia-rtx-5060-ti)

[workstation-and-ai-performance-of-the-arc-pro-b70](https://oneclickmobi.com/articles/workstation-and-ai-performance-of-the-arc-pro-b70)

[gaming-performance](https://oneclickmobi.com/articles/gaming-performance)

[specification-deep-dive](https://oneclickmobi.com/articles/specification-deep-dive)

[intel-arc-pro-b60](https://oneclickmobi.com/articles/intel-arc-pro-b60)

[intel-arc-pro-b70](https://oneclickmobi.com/articles/intel-arc-pro-b70)

## Updates

[Detailed changelog](CHANGELOG.md)

The version you are running is shown next to the SENTINEL title in the UI. To update, use the launcher's Update button in Pinokio.
Runtime upgrades are explicit menu actions. A missing performance-runtime marker
does not automatically run Update when you open the launcher. If offered,
**Start with Compatibility Runtime** keeps the existing runtime available.

### v2.5.0 (2026-11-27)

Added a refreshed Dashboard with wave backgrounds, narrower workspace cards, system overview, and shortcuts for Studio creation, Chat, prompt tools, Smart Shot, Recipes, and the Editor. Create New Video and Create New Image select the matching creation panel and top gallery tab. Workspace cards do the same from their latest image or video preview. The Dashboard reports NVIDIA GPU temperature when NVML exposes it. Also added Camera search, categorized Negative Prompts, and editable custom types across the four Studio prompt libraries. See the [changelog](CHANGELOG.md#250--2026-11-27) for details.

### v2.0.0 (2026-11-27)

Added the SENTINEL home dashboard, refreshed seven Studio tool backgrounds, and renamed the Venues tab to Scenes. See the [changelog](CHANGELOG.md) for details.

### v1.0.0 (2026-11-26)

First independent SENTINEL release. Forked from my own actively-developed
`Maestro-IntelArc` branch (itself a fork of Blizaine's Maestro) so I can ship
my own feature work on its own release cadence without re-merging upstream
every time. See [CHANGELOG.md](CHANGELOG.md) and [Credits](#credits)
below for the full history and provenance of the code this builds on.

## Requirements

| | Minimum | Recommended |
|---|---|---|
| **OS** | Windows 10/11 or Linux | Windows 11 |
| **GPU** | NVIDIA, 6 GB VRAM; experimental Intel Arc XPU support | NVIDIA, 24 GB+ VRAM, or Intel Arc Pro B70, 32 GB VRAM |
| **System RAM** | 16 GB | 32 GB+ |
| **Disk space** | **150 GB free** | **500 GB free** (for full model collection) |
| **Python** | Auto-installed by Pinokio | — |

**What to expect by GPU** (rough ballpark — varies with model, resolution, and length):

| Your card | First run | A short clip after models are cached |
|---|---|---|
| **24 GB** (3090 / 4090 / 5090) | smooth — everything runs | ~1–3 min |
| **12–16 GB** (3060 12GB / 4070 / 4080) | good — auto-tune picks an offload profile | ~4–10 min |
| **6–8 GB** | works, but expect heavy offloading | slow; stick to short/low-res clips |

The first video is always the slow one: install is ~10–20 min, then the first generation on each model downloads its weights (the default video model is ~18 GB). After that, weights are cached and only generation time applies. SENTINEL's auto-tune sizes the settings to your card on first launch so you don't have to.

The timing table above describes NVIDIA configurations. Intel XPU timings need to be measured with the selected model and workload. The locally exercised B70 system has 64 GB system RAM.

> ⚠ **AMD GPUs and macOS are not currently supported by this launcher.** Several optional model and acceleration paths still require CUDA.

> ⚠ **Model downloads are large.** A typical install pulls **50–100 GB** of model weights on first launch. The full collection can exceed **300 GB**. Make sure you have headroom on the drive where Pinokio is installed. However, only models requested during generation will be downloaded. 

## Install

1. Install [Pinokio](https://pinokio.computer).
2. Download [this fork](https://github.com/gjphilander/SENTINEL) in Pinokio, or use the `main` branch clone command at the top of this README. Check that the installed files come from `gjphilander/SENTINEL`.
3. Click **Install**. The launcher will:
   - Create the hardware-matched Python environment: `app/env-xpu/` for Intel Arc, `app/env-sol/` on supported RTX 40-class GPUs, `app/env-rtx50/` on RTX 50-series GPUs, or `app/env/` on other supported NVIDIA GPUs
   - Install Python dependencies appropriate to the selected runtime, including official PyTorch XPU wheels for Intel
   - Build the React UI in `ui/`
4. When install finishes, click **Start**. The first generation in each model triggers a one-time weight download.

The install (without model downloads) typically takes **10–20 minutes** depending on internet speed. SAM 3.1 (used only for the experimental Inpaint feature) is **not installed by default** — install it on demand via Pinokio menu → "Install Inpaint Support (SAM 3.1)" if you want to use Inpaint.

SENTINEL does **not** require a SENTINEL account or a Hugging Face account. Its default managed models download anonymously from public sources. If you intentionally use custom gated assets or want higher Hugging Face download limits, choose **Connect Hugging Face (Optional)** in the Pinokio launcher menu.

Supported RTX 40- and 50-series cards use SENTINEL's standard Python 3.11, PyTorch 2.10, CUDA 13 H3 performance runtime. NVIDIA driver 580 or newer is required for that runtime. Existing installations migrate automatically through the normal **Update** action; RTX 40 migrations are created alongside the prior `app/env/` environment so a failed or interrupted upgrade can still launch the compatibility runtime. On Linux, SENTINEL installs tested prebuilt SageAttention and FlashAttention wheels rather than compiling them against the host CUDA toolkit; if either optional wheel is temporarily unavailable, the required Sol runtime still completes and uses Sol/SDPA fallback. SENTINEL prints a short runtime audit at startup. If it reports a missing H3 kernel after Update completes, use **Advanced → Repair H3 Performance Runtime** in the Pinokio menu.

MiniMax H3 offers an optional **Sol Engine (Experimental)** sparse-attention backend inside the H3 Optimizations panel. Its runtime support is installed and launched by default on compatible hardware; there is no separate Sol installer or Start mode. The optimization toggle remains per-generation so existing projects do not silently change their rendering recipe. The first Sol generation compiles Triton kernels and can start more slowly. RTX 20/30-series GPUs remain on SageAttention because the optimized Sol kernels do not support their compute architecture. If Sol cannot handle a call, SENTINEL reports it once and falls back to the normal dense H3 attention path.

On one RTX 4090 test system, a 14.4-second 720p H3 generation at 30 steps measured 23m43s with neither optimization, 19m30s with Sol, 17m54s with First Block Cache, and 12m59s with both. Treat these as a directional example only: model choice, prompt/reference load, resolution, drivers, cache threshold, and hardware all affect speed and quality.

### Updating

Click **Update** in the launcher menu. This pulls the latest launcher scripts and app code, migrates or repairs the active hardware runtime when needed, reinstalls new Python dependencies, and rebuilds the React UI. When an older RTX 40 installation first receives the unified H3 runtime, Pinokio automatically continues into the one-time migration after the code pull.

### Resetting

The `app/env-sol/` H3 performance environment is removed along with the other SENTINEL environments.

Click **Reset** to recreate the installed dependencies. It removes `app/env/`, `app/env-xpu/`, `app/env-sol/`, `app/env-rtx50/`, `ui/node_modules/`, `ui/dist/`, and the SAM venv if installed. Model checkpoints in `app/ckpts/` are retained.

## Usage

After clicking **Start**, the launcher shows an **Open Web UI** button once the server is up.

- **Top navigation** — switch between Director, Studio, and Editor without leaving the current project
- **Studio sidecar** — workflow and model picker, prompt, references, LoRAs, and advanced settings
- **Main workspace** — generated outputs, Director pipeline status, or the full Editor canvas and timeline
- **Settings drawer** (gear icon) — model visibility, performance auto-tune, services (LLM, API keys, NSFW, theme)
- **Pinokio menu** — Update, Reset, Install Inpaint Support, LoRA folder shortcuts

### Dashboard

Open **Dashboard** from the home control to see recent activity, workspaces, queue access, and a live system overview. The GPU ring shows the NVIDIA core temperature in °C when NVML provides it. Intel XPU telemetry currently leaves that ring unavailable because PyTorch's XPU API does not expose a temperature sensor.

Use **Quick Actions** to open Video or Image creation, Editor, Smart Shot, Recipes, Chat, Camera, Actions, Negative Prompts, Music, or Scenes. **Create New Video** and **Create New Image** open the matching Studio creation panel and select the matching **Videos** or **Images** gallery tab. Clicking a workspace switches to it and opens Image creation for an image preview or Video creation for a video, audio, or empty workspace.

### Ollama chat and video prompts

Start Ollama and make sure it has at least one model available (for example,
check with `ollama list`). In SENTINEL, open **Chat**, refresh the model list,
select a model, and describe the scene or prompt you want to develop. Use
**Use in Studio** on an assistant reply to place that text in the Studio prompt.
SENTINEL connects to `http://127.0.0.1:11434` by default; set `OLLAMA_HOST` to
use a different Ollama address. Chat requests run on the selected Ollama model.

The conversation list appears on the left of Chat. Conversations and attachment
context are saved in browser local storage for that SENTINEL address. Clearing
site data removes them, and switching browser profiles or server ports uses a
different storage area. Attachments, microphone dictation and the spoken
**Use in Studio** command are described below and in the feature list.

If the selector reports no models, run `ollama list`. SENTINEL discovers models
through Ollama's API. If Ollama itself lists none despite downloaded files,
check its `OLLAMA_MODELS` setting and restart Ollama. It must point to the
directory containing `blobs` and `manifests`, then refresh the model list in Chat.

### Preview a Smart Shot 2.0 production sheet

Open **Smart Shot 2.0** and add a short brief or reference images. You can upload images or pick them from **Saved characters**, the gallery, or Uploads. Add up to 12 images each for subjects and environments. Name locations in your references and reuse those names in the brief to help match them to shots.

Choose 3–6 shots, each 2–10 seconds, for 10–60 seconds total. Select an installed Ollama model or the SENTINEL writer from Settings and click **Preview shot plan**. When the brief describes a location and you supply no environment images, SENTINEL generates location references from the brief. The downloadable PNG includes the character references, set design, camera map, palette, storyboard, and cinematography notes. The default width is 3840 pixels. **Export sheet** saves the editable directions and media references as JSON.

Review the timings, directions, and transitions. Regenerate affected frames before selecting **Approve and render video**. SENTINEL saves the clips and MP4 in the original workspace and creates an Editor project with the assembled timeline. **High-detail storyboards** generates stills at 720p or higher while video uses the selected resolution.

Smart Shot 2.0 defaults to **Qwen Image 2.1 7B** for stills. To use OpenAI, check **Use OpenAI to generate images** and save your key in the displayed field. SENTINEL reuses the OpenAI key in Services settings. OpenAI receives the still-image prompts and the reference images those requests use, and API charges apply. Video rendering uses the selected SENTINEL video model.

**Create new** saves the current draft and clears the workspace. Open **History and recipes** to reuse **Saved recipes**, reopen entries or play individual clips in **Generation history**, and play completed sequences in **Final videos**. History and recipes are stored in the browser for the current SENTINEL address and link to media in the app.

From a final sequence, **Extend video in Studio** loads it as the source for a compatible continuation model. To start a new clip from a specific moment, pause or scrub the video and select **Use current frame in Studio**.

Choose another **Render with video model** option on an existing production sheet and select **Regenerate video** to reuse its shot plan and storyboard frames. The previous finished version remains in **History**.

The UI plans shots with `POST /api/v1/smart-shot/plan`. Send a JSON object with `story`, `aspect` (`16:9` or `9:16`), and `durations` (individual shot lengths in seconds). Optional `subject` and `environment` values are image filenames returned by SENTINEL's upload endpoint. The response contains the shot directions and durations.

For the full walkthrough, API examples, and troubleshooting, see the [Smart Shot 2.0 guide](docs/Smart-Shot-2.0.md).

### Compress a generated video

Open **Compress** in the main workspace and select a generated video from an
output workspace. Adjust **Quality** (higher values make smaller files) and
**Encoding speed** (slower encoding can make a smaller file). By default,
SENTINEL saves a separate `_compressed.mp4` and preserves the source. For an MP4
source, you can instead choose to replace it; SENTINEL does so only after the
compression finishes successfully. Uploaded source videos are not available in
this tool.

Compression uses FFmpeg's software `libx264` encoder and AAC audio. It runs on
the CPU. SENTINEL looks for `FFMPEG_BINARY`, FFmpeg on `PATH`, and local binaries
in `app/ffmpeg_bins/` or `app/`. The Python package named `ffmpeg` is a wrapper
and requires the FFmpeg executable.

### Text overlays and the Titles track

Click **Add text** in the Editor timeline toolbar, or the **+** on an unlocked **Titles** track. SENTINEL adds a three-second title at the playhead (or the next available space), selects it, and opens **Adjust**. The **Title** button in the Media panel also works. Enter your text in Adjust; line breaks are supported. Drag or trim the title clip to control when it appears and how long it stays on screen.

Text controls include font family, **Regular / Bold** weight, **Normal / Italic** style, font size and color, **Text X / Y** position, left/center/right alignment, outline **Border width / color**, and an optional **Text shadow** with color and X/Y offsets. Zero border width disables the outline. Turn off Text shadow to remove the shadow. Background color and opacity are separate controls; set background opacity to zero for text without a box. Size, border and shadow offsets use canvas pixels. Text X/Y are offsets from the canvas center; negative values move left/up and positive values move right/down.

Styles are saved with the project and used in both preview and FFmpeg export. Fonts must be installed on the machine: export selects the requested face when available, otherwise a system fallback. Some display fonts such as Impact do not supply every weight/style, so the exported face can differ from the browser's synthesized version. `SENTINEL_EDITOR_FONT`, if configured, overrides automatic export font selection. Browser and FFmpeg text metrics can differ slightly. See [Text overlay instructions](docs/Editor-Text-Overlays.md).

### Editor transitions

In **Editor → Transitions**, choose from eight presets: **Dip to black**, **Dip to white**, **Fade through layer**, **Wipe left**, **Wipe right**, **Wipe up**, **Wipe down**, and **Hard cut**. Drag a preset onto the **+** between adjacent clips on an unlocked video track, or select it and click the cut. Use **Adjust → Transition in / out** to change individual edges and their durations. Duration edits preserve the selected effect; Hard cut clears both edges.

Transitions preview in the Editor, survive save/reload, support Undo, and render through FFmpeg. They default to 0.5 seconds per side (capped at half the shorter clip), preserve clip positions and total runtime, and fade clip audio over the same edge durations. Wipes reveal the underlying layer or canvas. These are sequential edge effects, not overlapping crossfades between two moving clips. CPU processing of wipe masks can increase export time.

The November 2026 expansion adds dip-to-white and four directional wipes to the original presets. After updating, rebuild the UI if updating manually, restart SENTINEL, and refresh the browser with **Ctrl+F5**. See [Editor transition instructions and change record](docs/Editor-Transitions.md).

### Add automatic captions

Open **Auto Captions** in the main workspace and upload a video. Keep **Original language** or select a target under **Caption language**, then choose the **Font size**, **Font color**, and **Border color**. Click **Export captioned video** to burn the captions into an MP4. Caption-only exports retain the source audio. Preview or download the result from the tab, or find it in the active output workspace. To hear the translation as well, check **Dub translated audio** for a language with a local voice. SENTINEL mixes the spoken translation with the separated music and sound effects.

Supported files are MP4, MOV, M4V, MKV, AVI, and WebM, up to 1 GB and 30 minutes. The normal SENTINEL install handles the dependencies. The first caption export downloads the Whisper model if needed (about 484 MB). The first export that translates captions downloads the translation model if needed (about 500 MB). Once cached, both models run offline. [Auto Captions setup and troubleshooting](docs/Auto-Captions.md)

### Standalone Windows startup

After installing dependencies and building the UI through Pinokio, double-click
`start-sentinel.bat` in the cloned repository. The script selects the installed
GPU environment, runs the Intel preflight when applicable, then opens the WebUI
in your default browser after startup. Set `SERVER_PORT` before launch to request
a different port. SENTINEL tries subsequent ports if the preferred port is busy.
Press **Ctrl+C** in the terminal to stop the server gracefully.

### FFmpeg export compatibility

Editor export retries with FFmpeg's `-/filter_complex` syntax if the installed
FFmpeg rejects `-filter_complex_script`. H3 reference-window extraction and
multi-clip concatenation use `-fps_mode cfr` for constant-frame-rate output.

## Sharing on the local network

SENTINEL respects Pinokio's `PINOKIO_SHARE_LOCAL` environment variable. Set it to `false` (in the per-app or global ENVIRONMENT file) to bind the server to loopback only; set to `true` for LAN access. Pinokio's own daemon proxy is a separate concern that may also need to honor the variable depending on your setup.

## Private HTTPS and phone notifications

For complete first-time setup and troubleshooting, see [Use SENTINEL Remotely with Tailscale](docs/TAILSCALE_REMOTE_ACCESS.md).

Tailscale is optional. Its Personal plan is suitable for an individual connecting their own devices; every SENTINEL user signs into their own Tailscale account rather than joining a SENTINEL-owned network.

1. Install Tailscale on the SENTINEL computer and phone, then sign both into the same account.
2. Start SENTINEL. In the Pinokio menu choose **Secure Remote Access (Tailscale)**, or use **Settings → Notifications → Private HTTPS access** when the operating system permits non-elevated setup.
3. Scan/copy the private `https://…ts.net` address shown in SENTINEL's Notifications settings.
4. On iPhone/iPad, open that address in Safari, use **Share → Add to Home Screen**, open the installed SENTINEL app, and enable **System notifications**.

The one-time Secure Remote Access action remembers SENTINEL's actual backend port and reuses it on future starts. On Windows it also registers a fixed, on-demand restore helper for that loopback target, so SENTINEL can repair the private route on later starts without another UAC prompt. Users who enabled an earlier v2 preview should run the action one final time after updating. `PINOKIO_SHARE_LOCAL_PORT` controls Pinokio's separate LAN proxy and does not need to be set for Tailscale. If the saved port is occupied and SENTINEL falls back to another one, run Secure Remote Access once to adopt the new port. Disable it from Notifications settings or run `tailscale serve --https=443 off`. SENTINEL will refuse to overwrite a different existing Serve route. Web Push signing keys and browser subscriptions live only in `app/settings/web_push.json` (a gitignored local file). Notification payloads travel directly from the local SENTINEL host to the browser vendor's encrypted Web Push endpoint.

### Notification and remote-access API

The same local endpoints used by the UI are available for automation. For example:

```bash
# Curl
curl http://127.0.0.1:7860/api/v1/remote-access/tailscale/status
curl http://127.0.0.1:7860/api/v1/notifications/push/status
```

```python
# Python
import requests

status = requests.get(
    "http://127.0.0.1:7860/api/v1/remote-access/tailscale/status",
    timeout=10,
).json()
print(status.get("https_url"))
```

```javascript
// JavaScript
const status = await fetch('/api/v1/remote-access/tailscale/status').then(r => r.json())
console.log(status.https_url)
```

Mutating endpoints are `POST /api/v1/remote-access/tailscale/enable`, `POST /api/v1/remote-access/tailscale/disable`, `POST|DELETE /api/v1/notifications/push/subscribe`, and `POST /api/v1/notifications/push/test`. A Push subscription contains browser-issued endpoint and encryption keys and should be treated as private local configuration.

## Developer prompt bench

The optional [prompt enhancement test bench](app/promptbench/README.md) runs bounded H3 writing experiments with installed local Qwen/Gemma models. It records source snapshots, intermediate drafts, final model prompts and review reports without generating video. The [operator skill](app/promptbench/operator/SKILL.md) explains how an agent can run and assess a pilot.

## Credits

SENTINEL is built on top of, and indebted to, the following projects:
- [**Maestro**](https://github.com/Blizaine/Maestro) by [@Blizaine](https://github.com/Blizaine) — SENTINEL is a fork of Maestro (itself built on Wan2GP/WanGP below), developed independently from v1.0.0 onward so my own feature work can ship on its own schedule. My changes were previously published with full credit at [gjphilander/Maestro-IntelArc](https://github.com/gjphilander/Maestro-IntelArc).

- [**Wan2GP / WanGP**](https://github.com/deepbeepmeep/Wan2GP) by [@deepbeepmeep](https://github.com/deepbeepmeep) — the entire generation pipeline. SENTINEL inherits WanGP's non-commercial license.
- [**LTX-Video**](https://github.com/Lightricks/LTX-Video) by Lightricks — LTX-2 and LTX-2.3 distilled models.
- [**MiniMax H3**](https://huggingface.co/MiniMaxAI/MiniMax-H3) by MiniMax — joint video-and-audio generation with text, first-frame, and first/last-frame conditioning.
- [**Wan 2.1 / 2.2**](https://github.com/Wan-Video/Wan2.1) by Alibaba — text-to-video and image-to-video.
- [**Flux**](https://github.com/black-forest-labs/flux) by Black Forest Labs — image generation.
- [**Qwen**](https://github.com/QwenLM/Qwen) by Alibaba — image generation and LLMs.
- [**Gemma**](https://ai.google.dev/gemma) by Google — Gemma 4 LLM (default for Director mode).
- [**SAM**](https://github.com/facebookresearch/sam2) by Meta — segmentation backbone for Inpaint.
- [**MMAudio**](https://github.com/hkchengrex/MMAudio) — automatic ambient audio generation.
- [**CivitAI**](https://civitai.com) — LoRA browser and weight recommendations.
- [**llama.cpp**](https://github.com/ggml-org/llama.cpp) — local LLM inference engine.
- [**Pinokio**](https://pinokio.computer) by [@cocktailpeanut](https://github.com/cocktailpeanut) — the launcher framework.
- The original Pinokio Wan2GP launcher by [@cocktailpeanut](https://github.com/cocktailpeanut), which SENTINEL forks and extends.

## License

SENTINEL is released under the **WanGP Non-Commercial Evaluation License 1.1**, inherited from the upstream Wan2GP project. See [LICENSE](LICENSE) for the summary and [app/LICENSE.txt](app/LICENSE.txt) for the full text. WanGP 17 / MMGP 4 contributions retain their upstream **WanGP Community License 2.0**, included in [app/mmgp/LICENSE.txt](app/mmgp/LICENSE.txt); component provenance is recorded in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

**TL;DR**: free to use and modify for non-commercial purposes; the *outputs* you generate are yours to use commercially (with attribution); commercial use of the *software itself* (including hosted services and APIs) requires a separate commercial license from the WanGP licensor.

Third-party models, weights, and components keep their own licenses — review them before redistributing. MiniMax H3 weights remain subject to MiniMax's separate model terms and any authorization or waiver required for the user's location. Notably, the [seed-vc](https://github.com/Plachta/seed-vc) voice-conversion component is **GPL-3.0**, so it is distributed from its own repository ([Blizaine/maestro-seedvc](https://github.com/Blizaine/maestro-seedvc)) and cloned into `app/postprocessing/seedvc/` at install time rather than shipped in this tree. Other vendored components include BigVGAN (MIT), FlashVSR sparse-sage (Apache-2.0), and IndexTTS2 (bilibili model license).

## Issues

Bug reports and feature requests: [github.com/gjphilander/SENTINEL/issues](https://github.com/gjphilander/SENTINEL/issues).

Follow-up fixes for v3.0 Viggle/Face Refiner downloads, FLUX 3 LoRAs, and Recast
memory diagnostics are documented in [the troubleshooting notes](docs/V3-Workflow-Fixes.md).

### Finding logs

Open SENTINEL's project in Pinokio and use its **Logs** page to find the session
where the problem occurred. Where available, **Get Help** can prepare a report
from that session's logs.

To find the files directly, open SENTINEL's top-level installation folder — the
folder containing `start.js`, `install.js`, and the `app` and `ui` folders. The
paths below are relative to that folder:

| Problem | Log file |
|---|---|
| Startup, generation, or runtime errors | `logs/api/start.js/latest` |
| Updating SENTINEL | `logs/api/update.js/latest` |
| Installing SENTINEL | `logs/api/install.js/latest` |
| Local LLM server loading or crashes | `logs/llm/llama-server.log` |
| Linux CUDA writer build | `app/ckpts/llm/bin/llama-cuda-build.log` — [setup and troubleshooting](docs/LLM-runtime.md) |

`latest` is a **plain-text file without an extension**; open it with a text
editor such as Notepad. Each launcher action has its own folder under
`logs/api/`, created when that action runs. For an older run, select the relevant
session in Pinokio or use a timestamped log in the same script folder. The local
LLM log is refreshed each time its server starts, so save the failing output
before retrying.

If you launch SENTINEL outside Pinokio, include the output from the terminal
where you started it; Pinokio's launcher log folders may not exist. If you still
cannot find a log, explain how you launched SENTINEL and which log folders are
present in your bug report.

Include the last roughly 50 lines around the failure, plus your GPU, VRAM,
operating system, mode, and model. Review the excerpt and redact personal
information before sharing it.

### Chat attachments

In the main interface's **Chat** tab, use **Attach** beside the message box.
Select up to five UTF-8 text/code files (100 KB each) or PNG/JPEG/WebP images
(2 MB each). Images require an Ollama vision model and the updated backend.
PDF and Word files are not supported. Remove a selected file before sending
with its × button. File contents are sent to the selected model as chat context.
This attachment feature does not change chat loading or browser storage.

### Classic UI fails with `KeyError: 'choices'`

Some models, including FastH3, disable inherited guide and mask controls with
empty option definitions. SENTINEL treats these empty definitions as disabled
selectors when building the Classic UI and updating its control flags. If a
previous session reported `Could not mount Gradio UI at /classic: 'choices'`,
restart SENTINEL after updating. A successful startup prints
`Gradio classic UI mounted at /classic`; open **Classic UI** from the running
SENTINEL launcher. Existing control-video choices and image-inpainting controls
remain available for models that support them.

### Windows blocks Python before startup

If Windows reports that `python.exe` was blocked by a **Device Guard policy**
or an **Application Control policy**, Windows has prevented the Python runtime
from starting. SENTINEL's current uv-managed runtime has not been validated with
Smart App Control enforcement enabled; see the Smart App Control notes above and report findings on the issue tracker above if you hit this.

Keep your existing installation and Smart App Control setting while this is
investigated. Reset recreates a managed Python environment and does not establish
Windows trust. A signed replacement interpreter also needs verification with
SENTINEL's native dependencies before it can be offered as a supported repair.
[Microsoft describes the trust requirements here](https://learn.microsoft.com/en-us/windows/apps/develop/smart-app-control/overview).

For this startup failure, a short report is sufficient: the exact block message,
the blocked file name with personal path details redacted, the file's signature
status and publisher, and the CodeIntegrity event ID and policy name/ID. Full
system logs and screenshots are not required. **Open Web UI** is available only
after startup captures a valid server URL; the startup terminal retains the
failure if Python cannot run.

### Testing across multiple machines

While SENTINEL is running, its Pinokio page has a **Developer tests** menu.
Start with **Diagnostics only**, then use the prompt regression tests or H3
cold / warm baseline. Tests run inside that PC's managed runtime, defer if
user work is pending, and save reports in `app/outputs/Test-Bench`.

The optional fleet controller runs the same suite on several reachable PCs
and collects their diagnostic bundles. It does not update or restart SENTINEL.
See [test bench setup and commands](docs/testing/test-bench.md) for the
manual workflow, API access, and optional key-based Windows SSH diagnostics.
