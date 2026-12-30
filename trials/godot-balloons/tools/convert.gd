## Turns the shapes of tools/bake.js into Godot resources.
## godot --headless --path . --script tools/convert.gd -- <folder with the json files>
extends SceneTree

var out := StreamPeerBuffer.new()

func put(n: float) -> void: out.put_16(roundi(n))

func layer(shapes: Array) -> void:
	put(shapes.size())
	for shape in shapes:
		put(shape.rings.size())
		for ring in shape.rings:
			put(ring.size())
			var last := Vector2i.ZERO
			for p in ring:
				# Steps from point to point pack better than places.
				var at := Vector2i((Vector2(p[0], p[1]) * LetterSet.FINE).round())
				put(at.x - last.x)
				put(at.y - last.y)
				last = at
		put(shape.tris.size())
		var before := 0
		for i in shape.tris:
			put(i - before)
			before = i

func _init() -> void:
	var from: String = OS.get_cmdline_user_args()[0]
	for font in ["fredoka", "block", "plump", "slab"]:
		var shapes: Dictionary = read(from.path_join(font + ".json"))
		out = StreamPeerBuffer.new()
		for ch in LetterSet.LETTERS:
			put(shapes[ch].width * LetterSet.FINE)
			for l in shapes[ch].layers: layer(l)
			var pieces: Array = shapes[ch].get("pieces", [])
			put(pieces.size())
			for p in pieces:
				put(p.c[0] * LetterSet.FINE)
				put(p.c[1] * LetterSet.FINE)
				for l in p.layers: layer(l)
		var letters := LetterSet.new()
		letters.data = out.data_array
		# The somersault of the space theme shows the backs.
		letters.turns = font == "slab"
		ResourceSaver.save(letters, "res://data/%s.res" % font)
	var light := Image.create_from_data(256, 128, false, Image.FORMAT_RGBAF, FileAccess.get_file_as_bytes(from.path_join("room.f32")))
	light.flip_y()
	light.convert(Image.FORMAT_RGBAH)
	light.generate_mipmaps()
	ResourceSaver.save(ImageTexture.create_from_image(light), "res://data/room.res")
	quit()

func read(path: String) -> Dictionary:
	return JSON.parse_string(FileAccess.get_file_as_string(path))
