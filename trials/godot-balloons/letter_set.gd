## The letters of one font. The file holds only outlines; the solid letters are made here when they are first needed.
class_name LetterSet extends Resource

## Lengths are whole numbers of this many to the height of a letter.
const FINE := 10000.0
const LETTERS := "ABCDEFGHIJKLMNOPRSTUWYZ"
## Navy, white and body: where each begins and ends, how round it is, and in how many steps.
const LAYERS := [[-0.13, -0.05, 0.012, 2], [-0.11, -0.01, 0.012, 2], [-0.09, 0.13, 0.035, 4]]
## Edges that turn more than this stay sharp.
const SHARP := 0.766
## The outlines as 16-bit numbers. tools/convert.gd writes them.
@export var data: PackedByteArray
## Whether these letters ever show their backs.
@export var turns := false

var _widths := {}
var _shapes := {}
var _pieces := {}
var _meshes := {}
var _parts := {}
var _at := 0

func _next() -> int:
	_at += 2
	return data.decode_s16(_at - 2)

## A layer is a list of shapes, and a shape is its rings and the triangles of its front.
func _layer() -> Array:
	var shapes := []
	for i in _next():
		var rings: Array[PackedVector2Array] = []
		for j in _next():
			var ring := PackedVector2Array()
			var p := Vector2i.ZERO
			for k in _next():
				p += Vector2i(_next(), _next())
				ring.append(Vector2(p) / FINE)
			rings.append(ring)
		var triangles := PackedInt32Array()
		var last := 0
		for j in _next():
			last += _next()
			triangles.append(last)
		shapes.append([rings, triangles])
	return shapes

## Reads the next letter of the file.
func _read() -> void:
	var ch := LETTERS[_widths.size()]
	_widths[ch] = _next() / FINE
	_shapes[ch] = [_layer(), _layer(), _layer()]
	var parts := []
	for i in _next(): parts.append([Vector2(_next(), _next()) / FINE, [_layer(), _layer(), _layer()]])
	_pieces[ch] = parts
	if _widths.size() == LETTERS.length(): data.clear()

func width(ch: String) -> float:
	while not _widths.has(ch): _read()
	return _widths[ch]

func mesh(ch: String) -> ArrayMesh:
	width(ch)
	if not _meshes.has(ch):
		var made := ArrayMesh.new()
		for i in 3: _solid(made, _shapes[ch][i], LAYERS[i][0], LAYERS[i][1], LAYERS[i][2], LAYERS[i][3])
		_meshes[ch] = made
	return _meshes[ch]

## What the letter falls apart into: the middle, the mesh and the layers of its surfaces for every piece.
func pieces(ch: String) -> Array:
	width(ch)
	if not _parts.has(ch):
		var all := []
		for piece in _pieces[ch]:
			var made := ArrayMesh.new()
			var layers := []
			# A cut shows all layers side by side, so each begins where the last one ends.
			var filled := -1.0
			for i in 3:
				if piece[1][i]:
					_solid(made, piece[1][i], maxf(LAYERS[i][0], filled), LAYERS[i][1], 0, 0)
					layers.append(i)
				filled = LAYERS[i][1]
			all.append([piece[0], made, layers])
		_parts[ch] = all
	return _parts[ch]

## Reads or makes one letter that is still missing. Says whether there was one.
func prepare() -> bool:
	if _widths.size() < LETTERS.length():
		_read()
		return true
	for ch in LETTERS:
		if not _meshes.has(ch):
			mesh(ch)
			return true
		if _pieces[ch] and not _parts.has(ch):
			pieces(ch)
			return true
	return false

func _solid(to: ArrayMesh, shapes: Array, back: float, front: float, bevel: float, steps: int) -> void:
	var points := PackedVector3Array()
	var normals := PackedVector3Array()
	var index := PackedInt32Array()
	# The edge from front to back: how far out, how deep, and how much it looks to the side and to the front.
	var profile: Array[Vector4] = []
	for i in steps + 1 if steps else 0:
		var a := PI / 2 * i / steps
		# The front shares its edge with the first step, which makes the whole front look slightly arched.
		profile.append(Vector4(bevel * (sin(a) - 1), front - bevel * (1 - cos(a)), sin(a) if i else 0.08, cos(a)))
	if not steps: profile.append(Vector4(0, front, 1, 0))
	var whole := turns and steps > 0
	if whole: for i in range(steps, -1, -1): profile.append(Vector4(profile[i].x, back + front - profile[i].y, profile[i].z, -profile[i].w))
	else: profile.append(Vector4(0, back, 1, 0))
	var rows := profile.size()
	for shape in shapes:
		var front_of := PackedInt32Array()
		var back_of := PackedInt32Array()
		for ring: PackedVector2Array in shape[0]:
			var n := ring.size()
			var sides := PackedVector2Array()
			for i in n:
				var d := (ring[(i + 1) % n] - ring[i]).normalized()
				sides.append(Vector2(d.y, -d.x))
			var into := PackedInt32Array()
			var out := PackedInt32Array()
			for i in n:
				var a := sides[i - 1]
				var b := sides[i]
				var mean := (a + b).normalized()
				var way := mean * minf(1.5, 1 / maxf(0.1, mean.dot(b)))
				into.append(points.size())
				var sharp := a.dot(b) < SHARP
				for side in ([a, b] if sharp else [mean]):
					out.resize(i)
					out.append(points.size())
					for p in profile:
						var at := ring[i] + way * p.x
						points.append(Vector3(at.x, at.y, p.y))
						normals.append(Vector3(side.x * p.z, side.y * p.z, p.w))
				if steps: front_of.append(into[i])
				else:
					front_of.append(points.size())
					points.append(Vector3(ring[i].x, ring[i].y, front))
					normals.append(Vector3.BACK)
				back_of.append(into[i] + rows - 1)
			for i in n:
				var a := out[i]
				var b := into[(i + 1) % n]
				for k in rows - 1: index.append_array([a + k, b + k, b + k + 1, a + k, b + k + 1, a + k + 1])
		var triangles: PackedInt32Array = shape[1]
		for i in range(0, triangles.size(), 3):
			index.append_array([front_of[triangles[i]], front_of[triangles[i + 2]], front_of[triangles[i + 1]]])
			if whole: index.append_array([back_of[triangles[i]], back_of[triangles[i + 1]], back_of[triangles[i + 2]]])
	for i in normals.size(): normals[i] = normals[i].normalized()
	var arrays := []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = points
	arrays[Mesh.ARRAY_NORMAL] = normals
	arrays[Mesh.ARRAY_INDEX] = index
	to.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
