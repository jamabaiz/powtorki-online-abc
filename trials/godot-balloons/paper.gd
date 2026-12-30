## Shapes cut from paper. Colours sit in the vertices, so everything of paper shares one material.
class_name Paper

## Balances the lights so that paper shows the colour as given.
const LIT := 0.88
## What the room and the sky shine on a surface: the brightness of the baked room from six sides, measured once.
const ROOM := "
vec3 room(vec3 n) {
	vec3 sides = mix(vec3(0.866, 0.522, 0.655), vec3(0.715, 1.677, 1.721), step(0.0, n));
	return vec3(0.155 + 0.55 * dot(n * n, sides));
}"
## The room as a mirror. The sky of this renderer would cut off its bright lamps.
const MIRROR := "
uniform sampler2D mirror : filter_linear_mipmap, repeat_enable;
vec3 mirrored(vec3 d, float rough) {
	// Small and very bright spots would flicker on the thin edges.
	return 0.55 * min(vec3(3.0), textureLod(mirror, vec2(atan(d.x, -d.z) / 6.2831853 + 0.5, 0.5 - asin(clamp(d.y, -1.0, 1.0)) / 3.14159265), 1.0 + 6.0 * sqrt(rough)).rgb);
}"
const SHADER := "
shader_type spatial;
render_mode cull_disabled, specular_disabled;
uniform sampler2D grain : filter_linear_mipmap, repeat_enable;
uniform float lit;
varying vec2 at;
ROOM
vec3 linear(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
void vertex() { at = VERTEX.xy * 0.35; }
void fragment() {
	// The sides of a sheet are a quarter lighter than its front.
	ALBEDO = COLOR.rgb * COLOR.a * 1.25 * lit * linear(vec3(0.953 + 0.047 * texture(grain, at).r));
	ROUGHNESS = 1.0;
	SPECULAR = 0.0;
	EMISSION = ALBEDO * (room(NORMAL) + 0.24 * max(0.0, dot(NORMAL, vec3(-0.327, 0.523, 0.785))));
}
// This renderer adds a light with shadows in a second pass, after the conversion to sRGB, so its colours would burn out.
// Paper is therefore painted as if it lay in the shadow, and the light only adds the small step to full brightness.
void light() { DIFFUSE_LIGHT += vec3(0.008 * ATTENUATION); }"
static var material: ShaderMaterial
static var kept := {}

static func paper() -> ShaderMaterial:
	if material: return material
	var noise := PackedByteArray()
	noise.resize(65536)
	for i in noise.size(): noise[i] = randi() & 255
	var image := Image.create_from_data(256, 256, false, Image.FORMAT_L8, noise)
	image.generate_mipmaps()
	material = ShaderMaterial.new()
	material.shader = Shader.new()
	material.shader.code = SHADER.replace("ROOM", ROOM)
	material.set_shader_parameter("grain", ImageTexture.create_from_image(image))
	material.set_shader_parameter("lit", LIT)
	return material

## Collects flat shapes and their sides into one mesh.
class Sheet:
	var tool := SurfaceTool.new()
	func _init() -> void: tool.begin(Mesh.PRIMITIVE_TRIANGLES)
	func corner(p: Vector2, z: float, normal: Vector3, color: Color, side := false) -> void:
		color.a = 1.0 if side else 0.8
		tool.set_color(color)
		tool.set_normal(normal)
		tool.add_vertex(Vector3(p.x, p.y, z))
	func triangle(a: Vector2, b: Vector2, c: Vector2, z: float, color: Color) -> void:
		var points := [a, b, c] if (b - a).cross(c - a) < 0 else [a, c, b]
		for p in points: corner(p, z, Vector3.BACK, color)
	func wall(a: Vector2, b: Vector2, z: float, depth: float, color: Color) -> void:
		var d := (b - a).normalized()
		var normal := Vector3(-d.y, d.x, 0)
		for q in [[a, 0.0], [b, 0.0], [b, depth], [a, 0.0], [b, depth], [a, depth]]: corner(q[0], z + q[1], normal, color, true)
	func polygon(points: PackedVector2Array, color: Color, depth := 0.05, z := 0.0) -> Sheet:
		var index := Geometry2D.triangulate_polygon(points)
		for i in range(0, index.size(), 3): triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]], z + depth, color)
		var clockwise := Geometry2D.is_polygon_clockwise(points)
		for i in points.size():
			var a := points[i]
			var b := points[(i + 1) % points.size()]
			if clockwise: wall(a, b, z, depth, color)
			else: wall(b, a, z, depth, color)
		return self
	## Everything below a line that runs to the right.
	func ground(top: PackedVector2Array, bottom: float, color: Color, depth := 0.05) -> Sheet:
		for i in top.size() - 1:
			var a := top[i]
			var b := top[i + 1]
			triangle(a, b, Vector2(b.x, bottom), depth, color)
			triangle(a, Vector2(b.x, bottom), Vector2(a.x, bottom), depth, color)
			wall(a, b, 0, depth, color)
		return self
	## A band between two lines of the same length.
	func band(outer: PackedVector2Array, inner: PackedVector2Array, color: Color, depth := 0.03, z := 0.0) -> Sheet:
		for i in outer.size() - 1:
			triangle(outer[i], outer[i + 1], inner[i + 1], z + depth, color)
			triangle(outer[i], inner[i + 1], inner[i], z + depth, color)
		return self
	func done(shadow := true) -> MeshInstance3D:
		var mesh := MeshInstance3D.new()
		mesh.mesh = tool.commit()
		mesh.material_override = Paper.paper()
		if not shadow: mesh.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		return mesh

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

static func balloon(color: Color, r: float) -> Node3D:
	var shape := PackedVector2Array([Vector2(0, -1.2) * r])
	curve(shape, Vector2(-0.75, -0.8) * r, Vector2(-1.05, -0.2) * r, Vector2(-1.02, 0.2) * r)
	curve(shape, Vector2(-0.98, 0.85) * r, Vector2(-0.5, 1.2) * r, Vector2(0, 1.2) * r)
	curve(shape, Vector2(0.5, 1.2) * r, Vector2(0.98, 0.85) * r, Vector2(1.02, 0.2) * r)
	curve(shape, Vector2(1.05, -0.2) * r, Vector2(0.75, -0.8) * r, Vector2(0, -1.2) * r)
	shape.remove_at(shape.size() - 1)
	var knot := PackedVector2Array([Vector2(0, -1.1) * r, Vector2(-0.16, -1.42) * r, Vector2(0.16, -1.42) * r])
	var line := PackedVector2Array([Vector2(-0.015, -2.65 * r), Vector2(0.015, -2.65 * r), Vector2(0.015, -1.35 * r), Vector2(-0.015, -1.35 * r)])
	return Sheet.new().polygon(line, Color.WHITE, 0.01, -0.03).polygon(shape, color, 0.06).polygon(knot, color, 0.04).done()

## What carries a letter underwater instead of a balloon.
static func bubble(r: float) -> Node3D:
	var root := Node3D.new()
	var film := MeshInstance3D.new()
	film.mesh = Sheet.new().polygon(disc(r * 0.94), Color.WHITE, 0.001).tool.commit()
	film.material_override = plain(Color("#d8f6ff", 0.35))
	film.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	root.add_child(film)
	root.add_child(Sheet.new().band(arc(r, r), arc(r * 0.92, r * 0.92), Color.WHITE, 0.04).polygon(disc(r * 0.13, Vector2(-0.48, 0.5) * r), Color.WHITE, 0.02, 0.04).done())
	return root

## A colour that needs no light.
static func plain(color: Color) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.cull_mode = BaseMaterial3D.CULL_DISABLED
	m.albedo_color = color
	if color.a < 1: m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	# Godot throws a shader away with its last material, so one of each kind stays.
	if not kept.has(color.a < 1): kept[color.a < 1] = m.duplicate()
	return m
