---
name: godot-test
description: Write and run Godot 4 behavior tests, deterministic input scenarios, scene smoke checks, and regression checks for gameplay, UI, or level integration.
---

# Test Godot behavior

- Identify the observable rule or interaction, then choose the smallest test that reaches its real interface. Test pure rules through the owning code and test scene wiring, input, and lifecycle in a running scene.
- Prefer the project's existing runner. For TDD, run one failing behavior check, apply the smallest fix, rerun, and repeat. Stabilize test data, randomness, viewport size, and waits when they affect the outcome.
- The bundled [Godot scenario runner](references/scenarios.md) can exercise real scenes and report assertions, node layouts, spatial placement, and tree state. Use it for a runnable smoke scenario when there is no suitable project harness.
- Check whether the expected tests and specific assertions actually ran. Inspect the first relevant engine error and keep headless test claims limited to evidence the scenario can capture.
