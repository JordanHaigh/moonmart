# Export commands and target checks

Run the editor binary for the project and confirm supported options with `--help`. The example assumes a preset literally named `Windows Desktop` and an existing `build` directory.

```text
godot --headless --path . --import
godot --headless --path . --export-release "Windows Desktop" build/game.exe
```

Use the actual project preset name and target extension. Use `--export-debug` for a debug build when requested. Inspect export output and companion files, including a separate PCK if the preset does not embed it. Use the [Godot export documentation](https://docs.godotengine.org/en/stable/tutorials/export/exporting_projects.html) and select the project engine version.

- **Web** — Serve the exported directory over HTTP and test in the target browser. Check resource requests and console errors. Verify cross-origin isolation headers when the threaded preset requires them. Exercise first interaction for browser audio and input behavior.
- **Desktop** — Run the actual build from a clean output directory. Check startup, resource loading, and a short gameplay path. Check executability, packaging, signing, or notarization when needed for the requested platform.
- **Mobile** — Check exact engine support, SDK and signing requirements, target architecture and device installation. Exercise touch input, orientation, and lifecycle behavior on a device when available.
- **CI** — Verify the job searches the intended project, produces a fresh artifact, and fails if tests or export fail. Keep release credentials in the project's established CI secret store. Preserve release or distribution as an independently authorized step.
