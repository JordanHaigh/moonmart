---
name: godot-scenes
description: Build, edit, or reorganize Godot 4 scene trees, .tscn and .tres files, instanced scenes, node wiring, and resource paths or UIDs.
---

# Edit Godot scenes and resources

- Find the owning Godot project and confirm the target engine version. Read the scene's base or instanced scenes, attached scripts, signal connections, and relevant callers before changing its hierarchy. Check serialized property names against a nearby working scene or the matching engine's editor.
- Match the project's authoring workflow. For text edits, preserve resource IDs, known UIDs, paths, node order where significant, editable instance overrides, and connection endpoints. Keep on-disk syntax and API values consistent with the target version.
- When reusing a scene, keep internal node paths local and expose the small set of properties, methods, and signals its parent needs. Preserve the internal hierarchy contracts in scripts, animation tracks, and established signal connections when renaming or reparenting a node.
- For a resource move, prefer the Godot FileSystem dock or the repository's established move procedure. When working from files, move tracked sidecars with the resource and audit text paths and dynamic loaders. Refresh imports, then load the consumers and confirm the same resource resolves.
- Instantiate the edited scene in its normal parent or entry point. Verify the tree shape, reachable resources and signal behavior. A successful boot of another scene gives little evidence about this edit.

Read [scene file and move checks](references/scene-files.md) for serialized edits, UID handling, and placement checks.
Run the [resource audit](references/scene-audit.md) when changes can break scene instantiation or resource loads across consumers.
