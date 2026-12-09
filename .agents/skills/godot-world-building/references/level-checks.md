# Level checks

## Inspect a stored map

Use the project's Godot executable and import first. Use an absolute path to the installed skill's `scripts/inspect-level.gd`. The scene and node paths below are from the bundle's verification project.

```text
godot --headless --path PROJECT --script ABSOLUTE_SKILL_PATH/scripts/inspect-level.gd -- res://level.tscn Terrain
```

The upstream inspector reports JSON with used cells, bounds, and source identities. Pass an optional final argument `text` for an ASCII map. The node path is relative to the scene root. The tool reads a saved `TileMapLayer` or `GridMap`; runtime-generated cells need a running scene or a scenario that reaches generation. `TileMapLayer` requires Godot 4.3 or newer. Follow the project's conventions for legacy `TileMap` scenes.

## Author and verify a level

- **2D terrain** — Check atlas source IDs, alternative tile IDs, and terrain sets before editing. Read back the changed region after terrain painting because connecting terrain may also change neighboring cells. Verify collisions and navigation on representative tiles.
- **3D grid or mesh level** — Check grid orientation, cell size, transforms, spawn clearance, collider coverage, and navmesh source geometry. The occupied cell data does not establish floor contact, camera framing, lighting, or a valid path.
- **Navigation** — Verify a path from a real actor spawn to a meaningful destination after the navigation map synchronizes. Include a blocker or off-mesh case when it can distinguish a broken bake from a good one.
