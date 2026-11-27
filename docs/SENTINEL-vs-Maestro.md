# SENTINEL and Maestro comparison

This table compares the documented public scope of [SENTINEL](https://github.com/gjphilander/SENTINEL) and [Maestro](https://github.com/Blizaine/Maestro) as reviewed on 2026-11-27. SENTINEL is an independent fork of the Maestro lineage, so both projects share a substantial creative-generation foundation. “Not advertised” means the feature was not found in the linked upstream README during this review. It is not a claim that upstream cannot provide it through another branch, release, or extension.

| Area | SENTINEL | Maestro |
| --- | --- | --- |
| Core purpose | A local creative studio with Studio, Director, Smart Shot 2.0, and Editor workflows. | A local creative studio with Studio, Director, and Editor workflows. |
| Generation media | Documents image, video, audio, speech, music, references, LoRAs, and model-specific controls. | Documents image, video, audio, speech, music, references, LoRAs, and model-specific controls. |
| Production planning | Director plans music videos and short films. Smart Shot 2.0 adds production sheets, storyboards, saved recipes, and rendering. | Director plans music videos and short films. Its README describes the Director workflow and its release notes add production-planning improvements. |
| Editing | Non-destructive, multi-track editing with media from Studio and Director. | Non-destructive, multi-track editing with media from Studio and Director. |
| Local AI and integrations | Built-in local writers, optional remote providers, MCP agent access, ComfyUI integration, and optional Tailscale access. | Documents the same broad categories of local writers, optional remote providers, MCP access, ComfyUI integration, and optional Tailscale access. |
| Hardware focus | Documents NVIDIA CUDA plus experimental Intel Arc XPU support, including Arc Pro B70. Dashboard temperature is available only where NVIDIA NVML supplies it. | README documents GPU and VRAM-aware Auto-Tune. Its reviewed README does not advertise Intel Arc XPU support. |
| Dashboard and navigation | Adds a home dashboard with system overview, recent activity, narrower workspace previews, and direct actions for creation, Chat, prompt tools, Scenes, Smart Shot, Recipes, and Editor. Creation and workspace cards select the matching Video or Image panel and gallery tab. | The reviewed README describes workspace organization but does not advertise the SENTINEL dashboard shortcuts or mode-aware workspace-card behavior. |
| Prompt libraries | Camera, Actions, Negative Prompts, Music, and Scenes are Studio tabs. Camera supports search. Camera, Actions, Negative Prompts, and Music support persistent custom types that can be added, edited, moved, copied, inserted, and deleted. | The reviewed README does not advertise these SENTINEL prompt-library additions. |
| Negative-prompt workflow | A dedicated Negative Prompts tab inserts editable “Avoid …” instructions into the visible Studio prompt, including Multi-clip prompts, while avoiding repeated terms. | The reviewed README does not advertise SENTINEL's dedicated Negative Prompts tab. |
| Chat workflow | Video Prompt Chat uses an external Ollama model, supports saved browser conversations, attachments, dictation, and sending a reply to Studio. | The reviewed README does not advertise SENTINEL's Ollama Video Prompt Chat workflow. |
| Distribution and release identity | Independent repository, independent versioning, Pinokio installation, and a Windows standalone startup path documented by SENTINEL. | Upstream repository distributed through Pinokio, with its own release stream and update history. |

## Source notes

- [SENTINEL repository and README](https://github.com/gjphilander/SENTINEL) describe its local creative suite, Intel Arc XPU focus, standalone path, and Studio, Director, Smart Shot, and Editor scope.
- [SENTINEL README in this release](../README.md), [Studio controls](Studio-controls.md), and [v2.5.0 changelog](../CHANGELOG.md#250--2026-11-27) document the fork-specific dashboard, prompt-library, telemetry, and Chat behavior in this table.
- [Maestro repository](https://github.com/Blizaine/Maestro) and its [current README](https://raw.githubusercontent.com/Blizaine/Maestro/main/README.md) document the shared creative-suite foundation, local AI, MCP, ComfyUI, Auto-Tune, and current upstream releases.
