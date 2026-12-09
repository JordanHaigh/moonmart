# Godot 4 engine checks

Use the actual project binary, such as its pinned Windows console executable, and check `--version` and `--help`. Examples below assume `godot` resolves to that executable and the working directory contains `project.godot`. Prefer the repository's wrapper when it encodes build or addon setup. Check the versioned [Godot CLI documentation](https://docs.godotengine.org/en/stable/tutorials/editor/command_line_tutorial.html) when flags differ.

```text
godot --headless --path . --import
godot --headless --path . --check-only --script res://path/to/changed.gd
godot --headless --path . --quit-after 120 res://path/to/target.tscn
```

- Import initializes the project cache and discovers assets or global GDScript classes. Inspect import and editor plugin errors before relying on a smoke run. Import can write generated project metadata.
- `--check-only --script` parses the selected GDScript and its relevant dependencies. For a C# project use its normal .NET build and test workflow with the .NET editor edition. Report a missing SDK separately from failures in the game's code.
- The scene command is a bounded smoke run. The bound counts engine iterations. Use an external timeout if testing hangs or if unattended completion matters. Check stdout and stderr for script errors and verify the intended scene or outcome was actually reached. A zero exit code or a runner reporting zero tests is insufficient evidence of a behavior pass.
- To check an input sequence, run the appropriate scene with the existing harness or exercise it manually. Drive the project input action, await the frames or signals that actually deliver the effect, then assert the specific state change. Use seeded randomness or isolated save data when those affect the result.
- For startup parse errors, inspect the first script error and version mismatches. For a null node, check its path, class, scene ownership and `_ready` timing. For missing collisions, inspect the actual shapes, layers, masks, area monitoring, and deferred changes. For FPS regressions, preserve the test scene, camera, renderer, device, and workload when comparing measurements.
- If the engine is absent, inspect the relevant source, scene wiring and available logs, and report engine validation as pending. Use a rendered session for shader appearance, controller feel, or audio quality when those properties are part of the bug.
