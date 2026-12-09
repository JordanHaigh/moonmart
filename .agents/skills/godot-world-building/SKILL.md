---
name: godot-world-building
description: Build or verify Godot 4 levels with TileSet, TileMapLayer, GridMap, terrain painting, level collision, navigation, and 2D or 3D placement.
---

# Build Godot levels

- Find the real level entry point and the target engine version. Open the owning scene, its TileSet or MeshLibrary, and the actor or camera that defines traversable space.
- Preserve the project's coordinate conventions, cell size, transforms, collision layers, and navigation strategy. For existing maps, read current cell IDs and terrain before replacing cells or tile sources.
- Verify chosen cells, seams, and spawn points in the loaded level. Check representative blockers, traversable routes, actor fit, collision, and navigation after the relevant physics or navigation update.
- Inspect the stored map with the [tilemap tool](references/level-checks.md) when exact cell coordinates, tile identities, or bounds matter. Check the actual rendered level for appearance, lighting, and camera framing.
