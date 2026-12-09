---
name: godot-assets
description: Integrate or troubleshoot Godot 4 sprites, atlases, animation assets, audio, fonts, shaders, materials, and asset import settings.
---

# Integrate Godot assets

- Trace the source file through the engine importer to the scene, animation, material, or bus that consumes it. Confirm the target engine version, renderer, resource sharing, and platform constraints.
- Match the existing workflow for source files and import metadata. Use the [import audit](references/asset-checks.md) to investigate missing, invalid, stale, or orphaned import state before rewriting settings.
- For sprites and animations, verify filtering, atlas regions, frame order, timing, and transparency. For audio, check the stream, bus, loop points, and playback across pause or scene changes. For shaders, check the renderer, uniforms, and which instances share the material.
- Reimport after source or importer changes, then exercise the actual asset consumer. Use rendered or audible evidence for appearance and audio quality when available.
