---
name: godot-develop
description: Build or change gameplay in Godot 4, including new projects, player controls, game rules, state, saves, and GDScript or C# features.
---

# Develop Godot gameplay

- Find the owning `project.godot` and read the nearby project instructions. Check the engine executable or CI pin for the exact version and edition, then read the project's renderer, main scene, input actions, autoloads, and test entry points as relevant. Preserve the project language and existing conventions. For a new project with no stated preference, use Godot 4 and GDScript as a reversible default and surface that choice.
- Turn the request into a player-observable result. For an interaction, identify the starting scene, input or trigger, and expected state change. For a new game, first make one loop playable through its normal entry point before multiplying content. Continue on reversible assumptions and raise choices that materially change scope or compatibility.
- Keep game rules near the node or component that owns the state. Wire reusable scenes from their parent, using explicit dependencies and signals for events. Use Resources for authored data and check whether per-instance mutations would affect a shared resource. Add an autoload only when the lifetime genuinely spans scenes and the existing project has no suitable owner.
- Use the engine's versioned class reference or editor help for uncertain API signatures. For movement, keep physics interactions in `_physics_process`, use the existing Input Map, and check velocity units and body-specific movement semantics. Use explicit GDScript types when the right-hand side is a Variant or a broad node type.
- Verify through the entry point a player uses. Prefer the project's existing checks, add a focused behavior test when warranted, and follow with a scene or game smoke check. For timing and feel, play the interaction in a rendered session where available. State what you actually observed.

See [gameplay recipes](references/gameplay.md) for movement, state, and save changes. Use the matching specialist skill when scene wiring, world building, presentation, asset integration, diagnosis, behavior testing, or export is the main work.
