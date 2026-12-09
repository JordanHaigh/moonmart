# Presentation checks

- **Layout** — Open the real setup with its inherited theme and parent containers. Try a minimum supported viewport, a common wide viewport, and a representative long label or translation. Verify overflow, clipping, focus visibility, text wrapping, and pause behavior as applicable. Container minimums can force overflow even when anchors look correct.
- **Input** — Test pointer input and keyboard/controller focus through open, move focus, activate, cancel, and reopen. Check input consumption by `Control.mouse_filter`, modal layers, and code also listening in `_input` or `_unhandled_input`.
- **Theme and localization** — Test inherited theme overrides and fallback fonts with representative localized strings. Verify that focused, disabled, and pressed states remain legible on real backgrounds.
- **Evidence** — A screenshot can establish appearance at a specific viewport. A scripted interaction establishes whether events change state. Use both when the request depends on both; report any device or visual check you could not run.
