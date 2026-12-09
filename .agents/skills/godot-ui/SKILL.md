---
name: godot-ui
description: Implement or fix Godot 4 Control layouts, menus, HUDs, themes, navigation focus, and localized interface text.
---

# Build Godot presentation

- Open the actual game scene and inspect the viewport, stretch settings, canvas layers, theme inheritance, input model, and target displays. Determine the visual or interaction outcome to verify.
- Let containers arrange their children with size flags, minimum sizes, and theme separation. Use anchors and offsets for controls positioned relative to a non-container parent. For a HUD over gameplay, follow the project's CanvasLayer convention.
- Trace focus and event handling in the live scene. Set an initial focus when it matters, check controller neighbors and cancel/back behavior, and restore sensible focus when dismissing overlays. Set decorative overlays to ignore mouse events when they cover interactive controls. When paused, ensure the menu can process while gameplay is paused.
- Reuse the project's themes and accessibility conventions. Check font fallback and text length when changing localization. If Godot Test is installed, use its `ui_report` scenario to inspect bounds at an explicit viewport size.
- Verify the changed screen in the intended entry flow. Check usable sizes, long text, and relevant keyboard, controller, or touch navigation. When only headless verification is available, inspect node bounds, visibility, focus, draw order, and state transitions where possible, and report the remaining visual checks.

Read [presentation checks](references/presentation.md) for responsive layout, input, and runtime acceptance.
