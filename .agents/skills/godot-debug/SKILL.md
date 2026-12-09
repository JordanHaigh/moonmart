---
name: godot-debug
description: Reproduce and diagnose Godot 4 bugs, crashes, startup errors, and performance regressions using targeted engine probes.
---

# Diagnose Godot failures

1. Identify the version, project, scene, trigger, expected result, and observed symptom. Start with the fastest check that can distinguish the actual failure from a healthy run. Reuse project tests or capture the relevant runtime error with its scene and stack.
2. Trace the first relevant failure before fixing downstream errors. Compare a working instance if available. Use targeted probes for node readiness, input propagation, physics timing, resource resolution, or slow frames. For performance, capture comparable measurements before and after the change.
3. Fix the cause at the node, resource, integration point, or rule that owns it. Keep the change focused. Where a real test seam exists and the case warrants coverage, reproduce the symptom through that seam before the fix and rerun it afterward.
4. Rerun the original scenario and remove temporary instrumentation. Record what the check exercised, what changed, and what still needs engine, device, or visual verification. If reproduction is unavailable, carry out the available diagnostic work and state the remaining gap.

Read [engine checks](references/engine-checks.md) for CLI examples, false passes, and common engine-specific probes. For a narrowly scoped fix, a focused test or reliable manual repro is enough. Use Godot Test when establishing durable behavior coverage is the main work.
