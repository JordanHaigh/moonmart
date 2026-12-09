extends SceneTree

const ImportAudit = preload("upstream/import/audit_imports.gd")


func _initialize() -> void:
	call_deferred("_audit_imports")


func _audit_imports() -> void:
	var args := OS.get_cmdline_user_args()
	var scope := "res://" if args.is_empty() else args[0]
	if args.size() > 1 or not scope.begins_with("res://") or DirAccess.open(scope) == null:
		printerr("Usage: --script audit-imports.gd -- [res://directory]")
		quit(2)
		return

	var report: Dictionary = ImportAudit.new().execute({"project_path": scope})
	quit(0 if report.ok else 1)
