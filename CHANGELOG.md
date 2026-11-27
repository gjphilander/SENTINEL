# Changelog

## [2.5.0] — 2026-11-27

- Updated the home dashboard with Open Editor, Create New Image, Open Smart Shot, Recipes, Chat, Camera, Actions, Negative Prompts, Music, and Scenes shortcuts, matching icons, and narrower workspace previews. Video and Image actions select the matching creation panel and gallery tab. Workspace cards select Image creation for image previews and Video creation for video, audio, or empty workspaces.
- Added NVIDIA GPU core-temperature telemetry to Dashboard System Overview when NVML exposes it. Intel XPU temperature remains unavailable because its current telemetry API does not expose a sensor reading.
- Added Camera search and a categorized Negative Prompts tab. Negative Prompt presets insert editable “Avoid …” instructions in Studio and skip repeated terms.
- Added custom types to Camera, Actions, Negative Prompts, and Music. Save an entry under a category, edit or move it, or confirm its deletion. Add stays available while the library loads, and a failed save keeps the draft open.

## [2.0.0] — 2026-11-27

- Added a home dashboard with system stats, quick actions, workspace previews, and recent activity.
- Refreshed the dashboard with colored wave backgrounds, larger activity markers, and an illustrated quote card.
- Added distinct wave backgrounds to seven Studio tools, renamed the Venues tab to Scenes, and fixed Chat's layout on narrow screens.

## [1.0.0] — 2026-11-26

First release of SENTINEL as an independent project, forked from my `Maestro-IntelArc` fork of [Blizaine/Maestro](https://github.com/Blizaine/Maestro). Starting a clean history here so future releases are SENTINEL's own; the full prior history (as Maestro-IntelArc) remains public at [gjphilander/Maestro-IntelArc](https://github.com/gjphilander/Maestro-IntelArc) with credit to the original project.

- All features previously shipped in Maestro-IntelArc carry forward unchanged.
- Rebranded UI (name, icon, default theme) so it's visually distinct from upstream Maestro.
- Independent update channel: `Update` now pulls from this repo instead of the upstream project.
