## A letter, or a piece of one, that looks solid from every side. It is one square with solid.gdshader on it.
class_name Solid extends MeshInstance2D

const SEEDS := [Vector2(-0.6, 0.34), Vector2(0.55, 0.3), Vector2(-0.45, -0.02), Vector2(0.6, -0.08), Vector2(-0.55, -0.36), Vector2(0.4, -0.38)]
static var square: ArrayMesh
static var shader: Shader
var paint := ShaderMaterial.new()
var low: Vector2
var extent: Vector2

static func shape(ch: String, font: String) -> Array: return Places.LETTERS[font][ch]

static func linear(c: Color) -> Vector3:
	c = c.srgb_to_linear()
	return Vector3(c.r, c.g, c.b)

static func seeds_of(ch: String, font: String) -> PackedVector2Array:
	var points := PackedVector2Array()
	for s in SEEDS: points.append(Vector2(s.x * shape(ch, font)[0] / 2, s.y))
	return points

func _init(ch: String, font: String, finish: String, colors: Array, piece := -1) -> void:
	if not square:
		square = Paper.square(2)
		shader = load("res://solid.gdshader")
	mesh = square
	material = paint
	paint.shader = shader
	var s := shape(ch, font)
	var map: Texture2D = load("res://data/%s.webp" % font)
	low = Vector2(s[1], s[2])
	extent = Vector2(s[5], s[6]) / Places.RESOLUTION
	var set := func(key: String, value: Variant) -> void: paint.set_shader_parameter(key, value)
	set.call("map", map)
	set.call("mirror", load("res://data/room.res"))
	set.call("box", Vector4(low.x, low.y, extent.x, extent.y))
	set.call("place", Vector4(s[3], s[4], s[5], s[6]) / Vector4(map.get_width(), map.get_height(), map.get_width(), map.get_height()))
	set.call("light", linear(colors[0]))
	set.call("dark", linear(colors[1]))
	set.call("neon", finish == "neon")
	for key in Looks.FINISHES[finish]: set.call(key, Looks.FINISHES[finish][key])
	if piece >= 0:
		var seeds := seeds_of(ch, font)
		set.call("piece", piece)
		set.call("seeds", seeds)
		# Only the part of the square that the piece can fill.
		var cell := PackedVector2Array([low, low + Vector2(extent.x, 0), low + extent, low + Vector2(0, extent.y)])
		for i in 6:
			if i == piece: continue
			var n := (seeds[i] - seeds[piece]).normalized()
			var kept := PackedVector2Array()
			for j in cell.size():
				var a := cell[j]
				var b := cell[(j + 1) % cell.size()]
				var da := (a - (seeds[i] + seeds[piece]) / 2).dot(n)
				var db := (b - (seeds[i] + seeds[piece]) / 2).dot(n)
				if da <= 0: kept.append(a)
				if da * db < 0: kept.append(a.lerp(b, da / (da - db)))
			cell = kept
		var area := Rect2(cell[0], Vector2.ZERO)
		for p in cell: area = area.expand(p)
		low = area.position
		extent = area.size

## Puts the letter where `t` says, as if it stood in a room.
func pose(t: Transform3D) -> void:
	var c := t.origin
	var eye := Vector3(0, Stage.one.eye, Stage.EYE)
	var area := Rect2()
	for i in 8:
		var p := t * Vector3(low.x + extent.x * (i & 1), low.y + extent.y * (i >> 1 & 1), 0.13 if i & 4 else -0.13)
		var on := Vector2(eye.x, eye.y) + Vector2(p.x - eye.x, p.y - eye.y) * Stage.nearness(p.z)
		area = Rect2(on, Vector2.ZERO) if i == 0 else area.expand(on)
	area = area.grow(0.02)
	position = area.get_center()
	scale = area.size / 2
	paint.set_shader_parameter("spot", position - Vector2(c.x, c.y))
	paint.set_shader_parameter("reach", scale)
	paint.set_shader_parameter("plane", -c.z)
	paint.set_shader_parameter("eye", eye - c)
	paint.set_shader_parameter("inward", t.basis.inverse())
