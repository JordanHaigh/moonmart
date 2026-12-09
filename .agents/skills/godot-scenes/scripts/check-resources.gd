extends SceneTree

const Checker = preload("upstream/debug/check_project.gd")


func _initialize() -> void:
	call_deferred("_check_resources")


func _check_resources() -> void:
	var args := OS.get_cmdline_user_args()
	var scope := "res://" if args.is_empty() else args[0]
	if args.size() > 1 or not scope.begins_with("res://") or DirAccess.open(scope) == null:
		printerr("Usage: --script check-resources.gd -- [res://directory]")
		quit(2)
		return

	var report: Dictionary = Checker.new().execute({"project_path": scope})
	quit(0 if report.checked > 0 and report.failed_count == 0 else 1)
