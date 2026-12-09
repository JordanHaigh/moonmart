extends SceneTree


func _initialize() -> void:
	var texture := load("res://assets/checker.svg") as Texture2D
	if texture == null:
		printerr("Import the example project before creating the level.")
		quit(1)
		return

	var atlas := TileSetAtlasSource.new()
	atlas.texture = texture
	atlas.texture_region_size = Vector2i(16, 16)
	atlas.create_tile(Vector2i.ZERO)

	var tile_set := TileSet.new()
	tile_set.tile_size = Vector2i(16, 16)
	var source_id := tile_set.add_source(atlas)

	var level := Node2D.new()
	level.name = "Level"
	var layer := TileMapLayer.new()
	layer.name = "Terrain"
	layer.tile_set = tile_set
	level.add_child(layer)
	layer.owner = level
	for cell: Vector2i in [Vector2i(0, 0), Vector2i(1, 0), Vector2i(1, 1)]:
		layer.set_cell(cell, source_id, Vector2i.ZERO)

	var scene := PackedScene.new()
	var result := scene.pack(level)
	if result == OK:
		result = ResourceSaver.save(scene, "res://level.tscn")
	level.free()
	if result != OK:
		printerr("Unable to save the level fixture: ", error_string(result))
	quit(0 if result == OK else 1)
