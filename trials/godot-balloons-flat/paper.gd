## Shapes cut from paper, as flat meshes with soft edges.
class_name Paper

## Where the shadow of a thing falls on what lies one unit behind it.
const FALL := Vector2(0.4163, -0.6662)
const SHADER := "
shader_type canvas_item;
uniform sampler2D grain : filter_linear_mipmap, repeat_enable;
uniform vec3 casts[5];
varying vec2 at;
void vertex() {
	at = VERTEX;
	// This renderer does not smooth edges, so each has a rim one pixel wide that fades out.
	VERTEX += UV / length(MODEL_MATRIX[0].xy);
}
void fragment() {
	// A little brighter than given, as in the version with real light.
	float light = 1.08 + 0.053 * texture(grain, at * 0.35).r;
	for (int i = 0; i < 5; i++) if (casts[i].z > 0.0) light *= 1.0 - 0.035 * (1.0 - smoothstep(0.86, 1.14, length((at - casts[i].xy) / vec2(1.0, 1.18)) / casts[i].z));
	COLOR = vec4(COLOR.rgb * light, COLOR.a);
}"
static var grain: ImageTexture
static var shader: Shader
static var common: ShaderMaterial

static func paper() -> ShaderMaterial:
	if not grain:
		var noise := PackedByteArray()
		noise.resize(65536)
		for i in noise.size(): noise[i] = randi() & 255
		var image := Image.create_from_data(256, 256, false, Image.FORMAT_L8, noise)
		image.generate_mipmaps()
		grain = ImageTexture.create_from_image(image)
		shader = Shader.new()
		shader.code = SHADER
	var m := ShaderMaterial.new()
	m.shader = shader
	m.set_shader_parameter("grain", grain)
	return m

static func plain() -> ShaderMaterial:
	if not common: common = paper()
	return common

## Collects flat shapes into one mesh. Those with a higher `z` lie on top.
class Sheet:
	var shapes: Array = []
	var points := PackedVector2Array()
	var rims := PackedVector2Array()
	var colors := PackedColorArray()

	func corner(p: Vector2, color: Color, rim := Vector2.ZERO) -> void:
		points.append(p)
		rims.append(rim)
		colors.append(color)
	## The way out of a shape at each point of its edge. `out` is 1 when the outside lies to the left of the line.
	func ways_out(line: PackedVector2Array, closed: bool, out: float) -> PackedVector2Array:
		var ways := PackedVector2Array()
		var n := line.size()
		for i in n:
			var before := (line[i] - line[(i - 1 + n) % n]).normalized() if closed or i else Vector2.ZERO
			var after := (line[(i + 1) % n] - line[i]).normalized() if closed or i < n - 1 else Vector2.ZERO
			var mean := (before + after).normalized()
			ways.append(Vector2(-mean.y, mean.x) * out * minf(2, 1 / maxf(0.1, mean.dot(after if after else before))))
		return ways
	## A soft rim, half a pixel to each side of the line. A `blur` gives it a width on the paper instead.
	func rim(line: PackedVector2Array, ways: PackedVector2Array, closed: bool, color: Color, blur := 0.0) -> void:
		var clear := Color(color, 0)
		for i in (line.size() if closed else line.size() - 1):
			var j := (i + 1) % line.size()
			for k in [[i, 0], [j, 0], [j, 1], [i, 0], [j, 1], [i, 1]]:
				var way := ways[k[0]]
				if k[1]: corner(line[k[0]] + way * blur, clear, Vector2.ZERO if blur else way * 0.5)
				else: corner(line[k[0]], color, Vector2.ZERO if blur else way * -0.5)
	func fill(shape: PackedVector2Array, color: Color, blur := 0.0) -> void:
		var ways := ways_out(shape, true, 1.0 if Geometry2D.is_polygon_clockwise(shape) else -1.0)
		for i in Geometry2D.triangulate_polygon(shape): corner(shape[i], color, Vector2.ZERO if blur else ways[i] * -0.5)
		rim(shape, ways, true, color, blur)

	func polygon(shape: PackedVector2Array, color: Color, z := 0.0) -> Sheet:
		shapes.append([z, func(): fill(shape, color), shape])
		return self
	## Everything below a line that runs to the right.
	func ground(top: PackedVector2Array, bottom: float, color: Color) -> Sheet:
		var ways := ways_out(top, false, 1)
		for i in top.size() - 1:
			corner(top[i], color, ways[i] * -0.5); corner(top[i + 1], color, ways[i + 1] * -0.5); corner(Vector2(top[i + 1].x, bottom), color)
			corner(top[i], color, ways[i] * -0.5); corner(Vector2(top[i + 1].x, bottom), color); corner(Vector2(top[i].x, bottom), color)
		rim(top, ways, false, color)
		return self
	## A band between two lines of the same length.
	func band(outer: PackedVector2Array, inner: PackedVector2Array, color: Color, z := 0.0) -> Sheet:
		shapes.append([z, func():
			var side := signf((outer[1] - outer[0]).cross(outer[0] - inner[0]))
			var over := ways_out(outer, false, side)
			var under := ways_out(inner, false, -side)
			for i in outer.size() - 1:
				for k in [[outer, over, i], [outer, over, i + 1], [inner, under, i + 1], [outer, over, i], [inner, under, i + 1], [inner, under, i]]: corner(k[0][k[2]], color, k[1][k[2]] * -0.5)
			rim(outer, over, false, color)
			rim(inner, under, false, color), PackedVector2Array()])
		return self
	func mesh(fall := 0.0) -> ArrayMesh:
		shapes.sort_custom(func(a, b): return a[0] < b[0])
		if fall:
			for s in shapes:
				if s[2]: fill(s[2] * Transform2D(0, -Paper.FALL * fall), Color(0.05, 0.05, 0.2, 0.06), 0.09)
		for s in shapes: s[1].call()
		var arrays := []
		arrays.resize(Mesh.ARRAY_MAX)
		arrays[Mesh.ARRAY_VERTEX] = points
		arrays[Mesh.ARRAY_TEX_UV] = rims
		arrays[Mesh.ARRAY_COLOR] = colors
		var made := ArrayMesh.new()
		made.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
		return made
	## `fall` is how far behind the sheet its shadow lies.
	func done(fall := 0.0) -> MeshInstance2D:
		var node := MeshInstance2D.new()
		node.mesh = mesh(fall)
		node.material = Paper.plain()
		return node

## A bare square for a shader to paint on. The engine without 3D has none ready.
static func square(side: float) -> ArrayMesh:
	var arrays := []
	arrays.resize(Mesh.ARRAY_MAX)
	var h := side / 2
	arrays[Mesh.ARRAY_VERTEX] = PackedVector2Array([Vector2(-h, h), Vector2(h, h), Vector2(h, -h), Vector2(-h, -h)])
	arrays[Mesh.ARRAY_TEX_UV] = PackedVector2Array([Vector2(0, 0), Vector2(1, 0), Vector2(1, 1), Vector2(0, 1)])
	arrays[Mesh.ARRAY_INDEX] = PackedInt32Array([0, 1, 2, 0, 2, 3])
	var made := ArrayMesh.new()
	made.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
	return made

static func arc(rx: float, ry: float, from := 0.0, to := TAU, steps := 40, centre := Vector2.ZERO) -> PackedVector2Array:
	var points := PackedVector2Array()
	for i in steps + 1:
		var a := lerpf(from, to, float(i) / steps)
		points.append(centre + Vector2(cos(a) * rx, sin(a) * ry))
	return points
static func disc(r: float, centre := Vector2.ZERO, ry := 0.0) -> PackedVector2Array:
	var points := arc(r, ry if ry else r, 0, TAU, 40, centre)
	points.remove_at(40)
	return points
static func star(r: float) -> PackedVector2Array:
	var points := PackedVector2Array()
	for i in 10: points.append(Vector2.from_angle(i * PI / 5 + PI / 2) * (r * 0.48 if i % 2 else r))
	return points
static func curve(points: PackedVector2Array, a: Vector2, b: Vector2, to: Vector2, steps := 20) -> void:
	var from := points[-1]
	for i in range(1, steps + 1): points.append(from.bezier_interpolate(a, b, to, float(i) / steps))

static func balloon(color: Color, r: float) -> MeshInstance2D:
	var shape := PackedVector2Array([Vector2(0, -1.2) * r])
	curve(shape, Vector2(-0.75, -0.8) * r, Vector2(-1.05, -0.2) * r, Vector2(-1.02, 0.2) * r)
	curve(shape, Vector2(-0.98, 0.85) * r, Vector2(-0.5, 1.2) * r, Vector2(0, 1.2) * r)
	curve(shape, Vector2(0.5, 1.2) * r, Vector2(0.98, 0.85) * r, Vector2(1.02, 0.2) * r)
	curve(shape, Vector2(1.05, -0.2) * r, Vector2(0.75, -0.8) * r, Vector2(0, -1.2) * r)
	shape.remove_at(shape.size() - 1)
	var knot := PackedVector2Array([Vector2(0, -1.1) * r, Vector2(-0.16, -1.42) * r, Vector2(0.16, -1.42) * r])
	var line := PackedVector2Array([Vector2(-0.015, -2.65 * r), Vector2(0.015, -2.65 * r), Vector2(0.015, -1.35 * r), Vector2(-0.015, -1.35 * r)])
	return Sheet.new().polygon(line, Color.WHITE, -0.03).polygon(shape, color, 0.06).polygon(knot, color, 0.04).done()

## What carries a letter underwater instead of a balloon.
static func bubble(r: float) -> MeshInstance2D:
	return Sheet.new().polygon(disc(r * 0.94), Color("#d8f6ff", 0.35)).band(arc(r, r), arc(r * 0.92, r * 0.92), Color.WHITE, 0.04).polygon(disc(r * 0.13, Vector2(-0.48, 0.5) * r), Color.WHITE, 0.05).done()
