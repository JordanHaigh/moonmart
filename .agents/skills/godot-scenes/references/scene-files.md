# Scene file and move checks

## Edit and instantiate

- Godot 4 normally serializes text scenes using `format=3`. Match a scene saved by the target engine. Keep each `ExtResource("id")` and `SubResource("id")` paired with its declaration. In `.tres` files, place the main resource's fields under `[resource]`.
- In a text scene, `parent="."` refers to the scene root. Other parent paths are relative to that root. Connection `from` and `to` paths must resolve, and the destination method must match the emitted arguments or bound values.
- When building a scene with editor tooling and saving via `PackedScene.pack()`, set the ownership of generated nodes that should serialize and preserve ownership of nodes belonging to child scene instances. Open the saved scene to confirm it survived the round trip.
- For hand-authored new resources, let the engine assign UIDs where supported. Preserve the identity of existing resources. Commit accompanying `.uid` sidecars when produced and tracked by the project's engine workflow. Treat `.godot/` as generated state.
- Check whether a `Resource` remains shared across instances. If it needs per-instance state, deliberate duplication or scene-local resources can help. Verify nested resources and two simultaneous instances when sharing caused the bug.

## Move and verify

- Before the move, find consumers of the old `res://` path and UID, including scene resources, `preload()`, runtime path construction, animation tracks, import links, main scene, and autoload settings. After the move, check which old literals remain and whether each is intentional.
- On a case-insensitive filesystem, handle case-only renames through an intermediate filename if necessary. Verify the final spelling in both source references and the tracked paths.
- For level placement or invisible objects, inspect global transforms, visibility, the current camera, and collision or ray-hit results as appropriate. For rendered framing or lighting, capture a real frame when possible.
