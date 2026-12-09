extends SceneTree

const Inspector = preload("upstream/inspect/inspect_tilemap.gd")
const ToolOutput = preload("upstream/core/utils.gd")


func _initialize() -> void:
	call_deferred("_inspect_level")


func _inspect_level() -> void:
	var args := OS.get_cmdline_user_args()
	if args.is_empty() or args.size() > 3:
		printerr("Usage: --script inspect-level.gd -- res://scene.tscn [NodePath] [json|text]")
		quit(2)
		return

	var params := {"scene_path": args[0]}
	if args.size() >= 2:
		params["node_path"] = args[1]
	if args.size() == 3:
		params["format"] = args[2]
	Inspector.new().execute(params)
	quit(1 if ToolOutput.had_errors else 0)
