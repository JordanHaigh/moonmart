# Gameplay implementation notes

## New project or prototype

- Choose the renderer against the intended export targets and visual requirements. Use an existing project template if available. Create a runnable `project.godot` with a main scene and only the Input Map actions the first interaction needs.
- Define the smallest playable sequence, such as spawn, interact, reach an outcome, and restart. Keep prototype content easy to replace and use the normal scene entry point so the prototype answers the gameplay question in the engine.
- Establish the import and launch path before adding assets or mechanics. Keep generated `.godot/` state out of version control and preserve the resource sidecars used by your engine version.

## Controllers and physics

- Trace each action from `project.godot` to the controller. Preserve bindings, device support, and the distinction between held and edge-triggered input. With `Input.get_vector`, confirm the action order and project axes before wiring movement.
- In Godot 4, `CharacterBody2D` and `CharacterBody3D` use their `velocity` when calling `move_and_slide()`. Velocity is distance per second. Integrate acceleration or gravity using the physics delta and leave the body to integrate its velocity. Check floor state after the move when validating a just-completed contact.
- Validate the actual collision shapes, layers and masks for both bodies. For camera-relative 3D movement, project onto the intended movement plane and check both zero input and rotated camera cases.
- When contact causes scene-tree or collider mutation inside a physics callback, inspect whether the operation must be deferred. Check overlap behavior across the relevant physics frames.

## State and saves

- Model the immediate mechanic first. Extract an explicit state machine when transition rules or shared state already make the controller hard to follow. Check entry, exit, interruption, and scene re-entry through the same interface gameplay uses.
- Define who owns mutable state, its lifetime, and which nodes observe it. Prefer authored Resources for shared definitions and separate runtime state for values such as current health or inventory contents.
- Preserve supported save files. Check missing fields, defaults, and the project's format version before changing the schema. Test both a fresh profile and a representative existing save in an isolated location. Save under `user://` or the project's existing storage abstraction.
- For TDD, write one failing behavior case at a real game-facing interface, make it pass, and repeat for the next observable rule. An isolated rule test can establish the rule, while a scene test can establish that signals, nodes, and input reach it.
