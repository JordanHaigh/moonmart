# Run a Godot scenario

Use the Godot project binary. Import first and use an absolute path to the scenario runner and scenario JSON. The example paths exist in the installed test skill.

```text
godot --headless --path DEMO_PROJECT --import
godot --headless --path DEMO_PROJECT --script ABSOLUTE_TEST_SKILL_PATH/scripts/upstream/debug/scenario_runner.gd ABSOLUTE_TEST_SKILL_PATH/examples/verify-demo.json
```

The runner accepts the scenario path directly after its script path. It prints a `[SCENARIO_RESULT]` line with JSON. Require a result with `ok: true`, the expected nonzero number of assertions, and clean engine error output. Use an external timeout when unattended. Keep the upstream script together with its `core` directory.

The bundled example sets a viewport, inspects Control bounds, simulates keyboard input, and checks the scene's state before and after. Copy [the verification project](../examples/verification-project/) to a scratch directory before importing it. Start with [verify-demo.json](../examples/verify-demo.json) when writing a new scenario. Set `scene_path` to the real entry point, use paths relative to that scene root, and assert the outcome that distinguishes a working run.

- `ui_report` samples post-layout control rectangles at the scenario viewport. Set `fail_on` to the findings relevant to the screen and inspect the report for intentional overlaps. Use a rendered session to judge appearance.
- `spatial_report` can report positions and camera visibility. Assert a meaningful result and confirm gameplay-specific paths or collisions separately as needed.
- The `key` step uses numeric Godot `Key` values, such as 32 for Space, and injects an input event. The `action` step changes Godot's global Input state without dispatching `_input` callbacks. Choose the kind the feature actually consumes.
