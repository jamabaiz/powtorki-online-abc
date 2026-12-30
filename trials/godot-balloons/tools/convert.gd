## Turns the shapes of tools/bake.js into Godot resources.
## godot --headless --path . --script tools/convert.gd -- <folder with the json files>
extends SceneTree

const LAYERS := ["navy", "white", "body"]

func _init() -> void:
	var from: String = OS.get_cmdline_user_args()[0]
	for font in ["fredoka", "block", "plump", "slab"]:
		var letters := LetterSet.new()
		var shapes: Dictionary = read(from.path_join(font + ".json"))
		for ch in shapes:
			letters.widths[ch] = shapes[ch].width
			letters.meshes[ch] = mesh_of(shapes[ch])
		if font == "fredoka":
			var pieces: Dictionary = read(from.path_join("pieces.json"))
			for ch in pieces:
				letters.pieces[ch] = pieces[ch].map(func(p): return [Vector2(p.c[0], p.c[1]), mesh_of(p.parts), LAYERS.filter(func(l): return p.parts.has(l))])
		ResourceSaver.save(letters, "res://data/%s.res" % font, ResourceSaver.FLAG_COMPRESS)
	var light := Image.create_from_data(256, 128, false, Image.FORMAT_RGBAF, FileAccess.get_file_as_bytes(from.path_join("room.f32")))
	light.flip_y()
	light.convert(Image.FORMAT_RGBAH)
	light.generate_mipmaps()
	ResourceSaver.save(ImageTexture.create_from_image(light), "res://data/room.res", ResourceSaver.FLAG_COMPRESS)
	quit()

func read(path: String) -> Dictionary:
	return JSON.parse_string(FileAccess.get_file_as_string(path))

func mesh_of(layers: Dictionary) -> ArrayMesh:
	var mesh := ArrayMesh.new()
	for layer in LAYERS:
		if not layers.has(layer): continue
		var part: Dictionary = layers[layer]
		var arrays := []
		arrays.resize(Mesh.ARRAY_MAX)
		arrays[Mesh.ARRAY_VERTEX] = vectors(part.p)
		arrays[Mesh.ARRAY_NORMAL] = vectors(part.n)
		var index := Marshalls.base64_to_raw(part.i).to_int32_array()
		# Three.js draws the other side of a triangle.
		index.reverse()
		arrays[Mesh.ARRAY_INDEX] = index
		mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays, [], {}, Mesh.ARRAY_FLAG_COMPRESS_ATTRIBUTES)
	return mesh

func vectors(text: String) -> PackedVector3Array:
	return Marshalls.base64_to_raw(text).to_vector3_array()
