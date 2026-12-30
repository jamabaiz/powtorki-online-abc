## The paper scene behind the balloons. A new theme rises while the old one sinks.
class_name Scenery extends Node3D

const GROUND := -2.05
const DEPTHS := [-5.0, -3.6, -2.2]
const TOPS := [-1.1, -1.9, -2.7]
const HEIGHTS := [2.0, 0.8, 0.8]

var width := 10.0
var sky := MeshInstance3D.new()
var sky_paper: ShaderMaterial
var group: Node3D
var drifting: Array[Node3D] = []
## What changes with time: a call with the seconds.
var lights: Array[Callable] = []
var clock := 0.0
var spot_map: GradientTexture2D

func _init() -> void:
	sky.mesh = Paper.Sheet.new().polygon(PackedVector2Array([Vector2(-30, -17), Vector2(30, -17), Vector2(30, 17), Vector2(-30, 17)]), Color.WHITE, 0.001).tool.commit()
	# The sky changes its colour, so it has a material of its own, tinted in place of the vertices.
	sky_paper = Paper.paper().duplicate()
	sky_paper.shader = Shader.new()
	sky_paper.shader.code = Paper.paper().shader.code.replace("uniform float lit;", "uniform float lit; uniform vec3 tint : source_color;").replace("COLOR.rgb * COLOR.a * 1.25", "tint")
	sky.material_override = sky_paper
	sky.position.z = -7
	sky.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(sky)
	spot_map = GradientTexture2D.new()
	spot_map.fill = GradientTexture2D.FILL_RADIAL
	spot_map.fill_from = Vector2(0.5, 0.5)
	spot_map.fill_to = Vector2(0.5, 0)
	spot_map.gradient = Gradient.new()
	spot_map.gradient.offsets = [0.0, 0.55, 1.0]
	spot_map.gradient.colors = [Color.WHITE, Color(1, 1, 1, 0.69), Color(1, 1, 1, 0)]

static func noise(n: float) -> float:
	var s := sin(n * 127.1) * 43758.5453
	return s - floorf(s)

## The top edge of a layer: peaks at the back, clouds in front.
static func skyline(layer: int, w := 19.0) -> PackedVector2Array:
	var p := PackedVector2Array()
	var s: float = -DEPTHS[layer] * 3.7
	var y: float = TOPS[layer]
	var amp: float = HEIGHTS[layer]
	var x := -w
	if layer == 0:
		var i := 0
		while x <= w:
			var top := y + amp * (0.45 + noise(i + s) * 0.55)
			var half := 1.5 + noise(i * 3 + s)
			p.append_array([Vector2(x, y), Vector2(x + half - 0.12, top - 0.12), Vector2(x + half, top - 0.05), Vector2(x + half + 0.12, top - 0.12)])
			x += half * 2
			i += 1
		return p
	while x <= w:
		var h := 0.0
		for i in range(floori(x / 1.5) - 1, floori(x / 1.5) + 3):
			var r := 1 + noise(i + s) * 0.6
			var d := x - i * 1.5
			if absf(d) < r: h = maxf(h, sqrt(r * r - d * d))
		p.append(Vector2(x, y + amp * h))
		x += 0.08
	return p

## Adds a part that comes from `from` and stops at its place.
func add(part: Node3D, wait: float, from := -11.0) -> void:
	var y := part.position.y
	part.position.y = y + from
	group.add_child(part)
	var t := part.create_tween()
	t.tween_interval(wait + (0.4 if clock > 0 else 0.0))
	t.tween_method(func(k: float): part.position.y = y + from * (1 - Looks.ease_back(k)), 0.0, 1.0, 0.8)

func show_theme(theme: String) -> void:
	var look: Dictionary = Looks.LOOKS[theme]
	if group:
		var old := group
		for i in old.get_child_count():
			var part: Node3D = old.get_child(i)
			var y := part.position.y
			var t := part.create_tween()
			t.tween_interval(i * 0.04)
			t.tween_method(func(k: float): part.position.y = y - 13 * Looks.ease_in(k), 0.0, 1.0, 0.45)
		old.create_tween().tween_callback(old.queue_free).set_delay(0.45 + old.get_child_count() * 0.04)
	else: sky_paper.set_shader_parameter("tint", look.sky)
	group = Node3D.new()
	drifting = []
	lights = []
	add_child(group)
	create_tween().tween_property(sky_paper, "shader_parameter/tint", look.sky, 0.6)
	for i in 3:
		var layer := Paper.Sheet.new().ground(skyline(i), -12, look.layers[i]).done()
		layer.position.z = DEPTHS[i]
		add(layer, 0.12 + i * 0.1)
	var edge := PackedVector2Array()
	for i in 141: edge.append(Vector2(-21 + i * 0.3, 0.05 * sin((-21 + i * 0.3) * 1.7) + 0.03 * sin((-21 + i * 0.3) * 0.6)))
	var strip := Paper.Sheet.new().ground(edge, -9, look.strip, 0.06).done()
	strip.position = Vector3(0, GROUND - 0.02, 0.7)
	add(strip, 0)
	call("_" + theme, look, look.sun_at.x * minf(1, width / 15))
	for light in lights: light.call(clock)

func _process(dt: float) -> void:
	clock += dt
	for light in lights: light.call(clock)
	for i in drifting.size():
		drifting[i].position.x += dt * (0.12 + i * 0.04)
		if drifting[i].position.x > 13: drifting[i].position.x = -13

func _pastoral(look: Dictionary, x: float) -> void:
	var halo: Color = look.sky.srgb_to_linear().lerp(look.sun.srgb_to_linear(), 0.35).linear_to_srgb()
	var sun := Paper.Sheet.new().polygon(Paper.disc(1.35), halo, 0.04).polygon(Paper.disc(0.95), look.sun, 0.04, 0.25).done()
	sun.position = Vector3(x, look.sun_at.y, -6)
	add(sun, 0.1)

## Lines of light along the hills, a mirror ball and soft spots on the wall.
func _disco(look: Dictionary, x: float) -> void:
	for i in 3:
		var top := skyline(i)
		var edge := Node3D.new()
		var line := Paper.plain(Color.WHITE)
		var glow := Paper.plain(Color(1, 1, 1, 0.22))
		for pair in [[0.34, glow, 0.0], [0.07, line, 0.01]]:
			var m := MeshInstance3D.new()
			m.mesh = _edge(top, pair[0])
			m.material_override = pair[1]
			m.position.z = pair[2]
			m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			edge.add_child(m)
		edge.position.z = DEPTHS[i] + 0.07
		add(edge, 0.12 + i * 0.1)
		lights.append(func(t: float):
			var c := Looks.NEON[i].lerp(Looks.NEON[(i + 1) % 4], 0.5 - 0.5 * cos(t * 0.35 + i))
			line.albedo_color = c
			glow.albedo_color = Color(c, 0.22))
	var hung := Node3D.new()
	var ball := MeshInstance3D.new()
	var facets := SurfaceTool.new()
	var sphere := SphereMesh.new()
	sphere.radial_segments = 22
	sphere.rings = 12
	sphere.radius = 1
	sphere.height = 2
	facets.create_from(sphere, 0)
	facets.deindex()
	var arrays := facets.commit_to_arrays()
	var at: PackedVector3Array = arrays[Mesh.ARRAY_VERTEX]
	facets.clear()
	facets.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in range(0, at.size(), 3):
		facets.set_normal((at[i] + at[i + 1] + at[i + 2]).normalized())
		for j in 3: facets.add_vertex(at[i + j])
	ball.mesh = facets.commit()
	ball.material_override = Letter.material({ roughness = 0.18, metal = 1.0, shine = 2.4 }, look.sun, look.sun)
	ball.layers = 2
	hung.add_child(ball)
	hung.add_child(Paper.Sheet.new().polygon(PackedVector2Array([Vector2(-0.025, 0.9), Vector2(0.025, 0.9), Vector2(0.025, 5.9), Vector2(-0.025, 5.9)]), look.sun, 0.001).done(false))
	hung.position = Vector3(x, look.sun_at.y, -5.7)
	add(hung, 0.3, 8)
	lights.append(func(t: float): ball.rotation.y = t * 0.35)
	for i in 9:
		var wrap := Node3D.new()
		var spot := MeshInstance3D.new()
		spot.mesh = QuadMesh.new()
		spot.mesh.size = Vector2.ONE * randf_range(1.1, 2.2)
		var m := Paper.plain(Color(Looks.NEON[i % 4], 0.4))
		m.albedo_texture = spot_map
		m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
		spot.material_override = m
		spot.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		wrap.add_child(spot)
		wrap.position.z = -6.7
		add(wrap, 0.4)
		var a := randf() * 6
		lights.append(func(t: float): spot.position = Vector3((i - 4) * 2.4 + sin(t * 0.22 + a) * 1.6, 2.4 + sin(t * 0.17 + a * 2) * 2, 0))

## A line of even width along the top of a layer. It never covers itself, so it can be clear.
static func _edge(top: PackedVector2Array, width_of_line: float) -> ArrayMesh:
	var over := PackedVector2Array()
	var under := PackedVector2Array()
	for i in top.size():
		var u := (top[mini(i + 1, top.size() - 1)] - top[maxi(i - 1, 0)]).normalized() * width_of_line / 2
		over.append(top[i] + Vector2(-u.y, u.x))
		under.append(top[i] - Vector2(-u.y, u.x))
	return Paper.Sheet.new().band(over, under, Color.WHITE, 0).tool.commit()

## A ringed planet, a small moon, stars and a rocket on its way.
func _space(look: Dictionary, x: float) -> void:
	var sheet := Paper.Sheet.new().polygon(Paper.disc(1), look.sun)
	sheet.polygon(PackedVector2Array([Vector2(-0.96, 0.3), Vector2(0.96, 0.3), Vector2(0.99, 0.12), Vector2(-0.99, 0.12)]), Color("#ffb98a"), 0.02, 0.05)
	var ring := Color("#ffe3b0")
	sheet.band(Paper.arc(1.75, 0.5, PI, TAU), Paper.arc(1.35, 0.3, PI, TAU), ring, 0.03, 0.16)
	sheet.band(Paper.arc(1.75, 0.5, 0, PI), Paper.arc(1.35, 0.3, 0, PI), ring, 0.03, -0.1)
	var planet := sheet.done()
	planet.position = Vector3(x, look.sun_at.y, -5.9)
	add(planet, 0.2)
	lights.append(func(t: float): planet.rotation.z = 0.35 + sin(t * 0.2) * 0.06)
	var face := Paper.Sheet.new().polygon(Paper.disc(0.5), Color("#d9d8f2"))
	for c in [[-0.15, 0.12, 0.13], [0.2, -0.1, 0.09], [-0.05, -0.25, 0.07]]: face.polygon(Paper.disc(c[2], Vector2(c[0], c[1])), Color("#b5b3dc"), 0.01, 0.05)
	var moon := face.done()
	moon.position = Vector3(-x * 0.62, 3.5, -6)
	add(moon, 0.3)
	for i in 16:
		var star := Paper.Sheet.new().polygon(Paper.star(randf_range(0.09, 0.2)), Color("#ffe9a8"), 0.02).done()
		star.position = Vector3(-9 + i * 1.25 + randf_range(-0.4, 0.4), randf_range(1.2, 5), -6.4)
		add(star, 0.3 + i * 0.02)
	var hull := PackedVector2Array([Vector2(-0.6, 0.26), Vector2(-0.6, -0.26), Vector2(0.3, -0.26)])
	Paper.curve(hull, Vector2(0.63, -0.19), Vector2(0.87, -0.11), Vector2(1, 0), 10)
	Paper.curve(hull, Vector2(0.87, 0.11), Vector2(0.63, 0.19), Vector2(0.3, 0.26), 10)
	var fins := PackedVector2Array([Vector2(-0.25, 0.2), Vector2(-0.85, 0.62), Vector2(-0.7, 0), Vector2(-0.85, -0.62), Vector2(-0.25, -0.2)])
	var fire := PackedVector2Array([Vector2(-0.68, 0.16), Vector2(-1.25, 0), Vector2(-0.68, -0.16)])
	var rocket := Paper.Sheet.new().polygon(hull, Color.WHITE).polygon(fins, Color("#ff5f7e"), 0.05, -0.05).polygon(fire, Color("#ffc94d"), 0.05, -0.05).polygon(Paper.disc(0.14, Vector2(0.25, 0)), Color("#7fd8ff"), 0.02, 0.06).done()
	rocket.position = Vector3(-11, 1.7, -5.4)
	rocket.rotation.z = 0.12
	rocket.scale = Vector3.ONE * 0.75
	drifting.append(rocket)
	add(rocket, 0.4)

## Light from the surface, bubbles, fish and seaweed.
func _underwater(look: Dictionary, _x: float) -> void:
	for i in 5:
		var ray := MeshInstance3D.new()
		ray.mesh = Paper.Sheet.new().polygon(PackedVector2Array([Vector2(-0.4, 0), Vector2(0.4, 0), Vector2(1.3, -11), Vector2(-1.3, -11)]), Color.WHITE, 0.001).tool.commit()
		ray.material_override = Paper.plain(Color(look.sun, 0.13))
		ray.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		ray.position = Vector3(-8 + i * 4, 6.5, -6.6 + i * 0.01)
		add(ray, 0.1, 8)
		lights.append(func(t: float): ray.rotation.z = 0.2 + sin(t * 0.25 + i) * 0.07)
	for i in 14:
		var r := randf_range(0.07, 0.2)
		var bubble := Paper.Sheet.new().band(Paper.arc(r, r), Paper.arc(r * 0.72, r * 0.72), Color.WHITE, 0.02).done()
		var wrap := Node3D.new()
		wrap.add_child(bubble)
		wrap.position.z = -4.2 if i % 3 else -1.6
		add(wrap, 0.3)
		var a := randf() * 9
		lights.append(func(t: float): bubble.position = Vector3(-9 + i * 1.4 + sin(t * 0.8 + a) * 0.2, fmod(t * 0.45 + a, 9) - 3.5, 0))
	for f in [[-7, 2.6, 0.8, Color("#ffb347"), Color("#ff7b54")], [2.5, 3.6, 0.55, Color("#ff8fb8"), Color("#e0558f")], [8, 1.4, 0.65, Color("#ffe066"), Color("#ffb020")]]:
		var tail := PackedVector2Array([Vector2(-0.45, 0), Vector2(-1, 0.36), Vector2(-0.88, 0), Vector2(-1, -0.36)])
		var fish := Paper.Sheet.new().polygon(Paper.disc(0.6, Vector2.ZERO, 0.36), f[3]).polygon(tail, f[4], 0.05, -0.03) \
			.polygon(Paper.disc(0.06, Vector2(0.34, 0.08)), Color("#2b1a5a"), 0.01, 0.06).polygon(PackedVector2Array([Vector2(0.05, 0.02), Vector2(-0.25, 0.16), Vector2(-0.2, -0.14)]), f[4], 0.02, 0.06).done()
		fish.position = Vector3(f[0], f[1], -5.3)
		fish.scale = Vector3.ONE * f[2]
		drifting.append(fish)
		add(fish, 0.3)
		lights.append(func(t: float): fish.rotation.z = sin(t * 0.9 + f[0]) * 0.08)
	for w in [[-0.47, 3.4, Color("#1f9c7a")], [-0.41, 2.3, Color("#2fb58c")], [0.42, 2.7, Color("#2fb58c")], [0.48, 3.7, Color("#1f9c7a")]]:
		var side := PackedVector2Array()
		for s in [-1, 1]:
			for i in 25:
				var k: float = (i if s < 0 else 24 - i) / 24.0
				if s > 0 and i == 0: continue
				side.append(Vector2(sin(k * 7) * 0.16 + s * 0.17 * (1 - k * k), k * w[1]))
		var weed := Paper.Sheet.new().polygon(side, w[2]).done()
		weed.position = Vector3(w[0] * width * 1.05, GROUND - 0.4, -1)
		add(weed, 0.35)
		lights.append(func(t: float): weed.rotation.z = sin(t * 0.7 + w[0] * 9) * 0.07)
