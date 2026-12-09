# Asset and import checks

Run the bundled upstream audit with the target engine and an absolute path to the installed skill's `scripts/audit-imports.gd`. With no argument after `--`, the audit scans `res://`. Otherwise pass a resource directory.

```text
godot --headless --path PROJECT --script ABSOLUTE_SKILL_PATH/scripts/audit-imports.gd -- res://assets
```

The JSON report includes source counts, sidecar and imported-artifact findings, and an `ok` flag. Run it before import if diagnosing the current metadata, then compare after `godot --headless --path PROJECT --import`. The scan traverses asset files and engine import artifacts. A passing audit establishes import consistency and still leaves runtime appearance, looping, audio mix, and shader behavior to verify.

For pixel art, verify that source dimensions, atlas regions and filtering preserve the intended sampling at the game's actual scale. For audio, listen through the target bus when possible. For shaders, test on the project's renderer since shader or texture features can differ across targets.
