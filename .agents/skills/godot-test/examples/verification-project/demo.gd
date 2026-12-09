extends Control

@onready var count_label: Label = $Panel/Count

var count: int = 0


func _unhandled_key_input(event: InputEvent) -> void:
	if event is InputEventKey and event.keycode == KEY_SPACE and event.pressed and not event.echo:
		count += 1
		count_label.text = "Count: %d" % count
		get_viewport().set_input_as_handled()
