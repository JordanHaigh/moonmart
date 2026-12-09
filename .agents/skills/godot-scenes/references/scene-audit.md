# Audit scene and resource loads

Use the project engine and an absolute path to the installed skill's `scripts/check-resources.gd`. Import before auditing a clean checkout.

```text
godot --headless --path PROJECT --import
godot --headless --path PROJECT --script ABSOLUTE_SKILL_PATH/scripts/check-resources.gd
```

Pass an optional subdirectory after `--` to narrow the scan, for example `-- res://levels`. The JSON reports checked files, `failed_count`, failed paths, and node or physics configuration findings. The command returns a failure for failed loads or an empty scan. Read engine diagnostics alongside the report. A successful load covers resources and scene instantiation; `_ready`, signal behavior, and play remain runtime checks. Treat configuration hints as leads to investigate.

Use a project you are authorized to run. Instantiating a scene can execute its script constructors and exported property setters.
