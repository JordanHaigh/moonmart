---
name: godot-export
description: Configure or troubleshoot Godot 4 export presets, build and smoke-test platform artifacts, or wire Godot import, tests, and exports into CI.
---

# Export Godot projects

- Confirm the requested platform, artifact, engine version and edition, preset, and output path. Inspect `export_presets.cfg` and the existing CI or build script for project conventions. Match export templates to the actual engine build and check target SDK, signing, or rendering constraints that apply.
- Use version-matched Godot documentation when creating or repairing presets. Preserve established filters, features, and platform settings. Confirm that dynamically loaded resources and necessary data files are included and that project-local test outputs or credentials stay out of the export.
- Build the requested preset from the editor binary or the established project command. Verify logs, artifact presence, and platform-specific companion files. Launch the exported artifact through a representative flow where the target can be exercised.
- For CI, use the same project path and engine/template version locally and in the job. Make import, test, export, and artifact checks independently diagnosable. Use the project's existing credential handling for signing.
- Report the exact preset and output, the runtime checks performed, and any platform or signing gap. Treat an export build, a local launch, and distribution as distinct outcomes.

Read [export commands and target checks](references/export.md) before creating or troubleshooting platform artifacts.
