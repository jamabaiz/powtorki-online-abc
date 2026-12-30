## The paper scene behind the balloons. A new theme rises while the old one sinks.
class_name Scenery extends Node2D

const GROUND := -2.05
const DEPTHS := [-5.0, -3.6, -2.2]
const TOPS := [-1.1, -1.9, -2.7]
const HEIGHTS := [2.0, 0.8, 0.8]

var width := 10.0:
	set(w):
		if w == width: return
		width = w
		# Some places depend on the width.
		if is_inside_tree(): _drop()
var sky: MeshInstance2D
## Everything that belongs to one theme.
class Backdrop:
	var theme: String
	## Each part with its depth, its wait and where it comes from.
	var parts: Array = []
	var drifting: Array[Node2D] = []
	## What changes with time: a call with the seconds.
	var lights: Array[Callable] = []
	var music: Resource
	var ready := false
## The one that is up, and the one that is being made for later.
var up: Backdrop
var making: Backdrop
signal go_on
## Shapes that stay for the next time.
static var kept := {}
## The papers that the shadows of balloons fall on, by their depth.
var papers := {}
var clock := 0.0
## A soft spot of light, added to what lies behind it.
var spot := ShaderMaterial.new()
var mirrors := ShaderMaterial.new()
const SPOT := "shader_type canvas_item; render_mode blend_add, unshaded;
void fragment() { float d = length(UV - 0.5) * 2.0; COLOR.a *= d < 0.55 ? mix(1.0, 0.69, d / 0.55) : mix(0.69, 0.0, min(1.0, (d - 0.55) / 0.45)); }"
## A ball of small mirrors. Its picture is counted from the direction in which each mirror looks.
const BALL := "shader_type canvas_item; render_mode unshaded;
uniform sampler2D mirror : filter_linear_mipmap, repeat_enable;
uniform vec3 tint;
uniform float turn;
void fragment() {
	vec2 p = UV * 2.0 - 1.0;
	float r = length(p), edge = fwidth(r);
	vec3 n = vec3(p.x, -p.y, sqrt(max(0.0, 1.0 - r * r)));
	const vec2 STEP = vec2(6.2831853 / 22.0, 3.14159265 / 13.0);
	vec2 a = (floor(vec2(atan(n.x, n.z) - turn, asin(clamp(n.y, -1.0, 1.0))) / STEP) + 0.5) * STEP;
	a.x += turn;
	n = vec3(sin(a.x) * cos(a.y), sin(a.y), cos(a.x) * cos(a.y));
	vec3 d = reflect(vec3(0.0, 0.0, -1.0), n);
	vec3 c = 0.55 * 2.4 * tint * min(vec3(3.0), textureLod(mirror, vec2(atan(d.x, -d.z) / 6.2831853 + 0.5, 0.5 - asin(clamp(d.y, -1.0, 1.0)) / 3.14159265), 3.5).rgb);
	vec3 h = normalize(vec3(-0.3276, 0.5241, 1.7862));
	c += tint * 1.5 * pow(max(0.0, dot(n, h)), 60.0);
	COLOR = vec4(pow(min(c, vec3(1.0)), vec3(1.0 / 2.2)), 1.0 - smoothstep(1.0 - edge * 1.5, 1.0, r));
}"

func _ready() -> void:
	sky = Paper.Sheet.new().polygon(PackedVector2Array([Vector2(-30, -17), Vector2(30, -17), Vector2(30, 17), Vector2(-30, 17)]), Color.WHITE).done()
	sky.material = _paper(-7)
	Stage.one.plane(-7).add_child(sky)
	spot.shader = Shader.new()
	spot.shader.code = SPOT
	mirrors.shader = Shader.new()
	mirrors.shader.code = BALL
	mirrors.set_shader_parameter("mirror", load("res://data/room.res"))
	# Draws one of everything behind the sky at the start. The graphics chip makes a shader when it first
	# meets it, and that would be seen in the middle of a game.
	var all := Node2D.new()
	_behind().add_child(all)
	for theme in Looks.THEMES:
		var letter := Letter.new("A", 0, Looks.LOOKS[theme])
		letter.update(0)
		all.add_child(letter)
	for m in [spot, mirrors]: all.add_child(_square(1, m))
	for i in 3: await get_tree().process_frame
	all.queue_free()

## A place that the sky covers.
func _behind() -> Node2D: return Stage.one.plane(-7.5)

func _square(side: float, m: ShaderMaterial) -> MeshInstance2D:
	var square := MeshInstance2D.new()
	square.mesh = Paper.square(side)
	square.material = m
	return square

func _paper(z: float) -> ShaderMaterial:
	if not papers.has(z): papers[z] = Paper.paper()
	return papers[z]

## Lets the balloons throw their shadows. Each is given as its place and its radius.
func shade(balloons: Array) -> void:
	for z in papers:
		var casts := PackedVector3Array()
		for b in balloons:
			var p: Vector2 = Vector2(b.x, b.y) + Paper.FALL * (-0.3 - z)
			casts.append(Vector3(p.x, p.y, b.z))
		casts.resize(5)
		papers[z].set_shader_parameter("casts", casts)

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

static func keep(key: String, make: Callable) -> Mesh:
	if not kept.has(key): kept[key] = make.call()
	return kept[key]

static func _part(mesh: Mesh, color: Color) -> MeshInstance2D:
	var part := MeshInstance2D.new()
	part.mesh = mesh
	part.material = Paper.plain()
	part.modulate = color
	return part

## The ground of one layer. Only its colour is new in each theme.
static func _ground(layer: int, color: Color) -> MeshInstance2D:
	return _part(keep("ground%d" % layer, func():
		if layer < 3: return Paper.Sheet.new().ground(skyline(layer), -12, Color.WHITE).mesh()
		var edge := PackedVector2Array()
		for i in 141: edge.append(Vector2(-21 + i * 0.3, 0.05 * sin((-21 + i * 0.3) * 1.7) + 0.03 * sin((-21 + i * 0.3) * 0.6)))
		return Paper.Sheet.new().ground(edge, -9, Color.WHITE).mesh()), color)

## Adds a part that later comes from `from` and stops at its place.
func add(part: Node2D, z: float, wait: float, from := -11.0) -> void:
	making.parts.append([part, z, wait, from])
	_behind().add_child(part)

## Makes a theme ahead of time, one part in a frame. Until it is shown, it stands behind the sky for a
## moment: so the graphics chip already knows its shapes when they are needed.
func prepare(theme: String) -> void:
	if making and making.theme == theme: return
	_drop()
	making = Backdrop.new()
	making.theme = theme
	_make(Looks.LOOKS[theme])

func _drop() -> void:
	if not making: return
	_finish()
	for p in making.parts: p[0].queue_free()
	making = null

## Makes the rest at once.
func _finish() -> void:
	while not making.ready: go_on.emit()

func _make(look: Dictionary) -> void:
	for i in 3:
		await go_on
		var layer := _ground(i, look.layers[i])
		layer.material = _paper(DEPTHS[i])
		add(layer, DEPTHS[i], 0.12 + i * 0.1)
	await go_on
	var strip := _ground(3, look.strip)
	strip.position.y = GROUND - 0.02
	add(strip, 0.7, 0)
	await call("_" + making.theme, look, look.sun_at.x * minf(1, width / 15))
	await go_on
	making.music = load("res://sounds/music_%s.ogg" % making.theme)
	for i in 3: await go_on
	for p in making.parts: p[0].hide()
	making.ready = true

func show_theme(theme: String) -> void:
	var look: Dictionary = Looks.LOOKS[theme]
	if up:
		for i in up.parts.size():
			var part: Node2D = up.parts[i][0]
			var y := part.position.y
			var t := part.create_tween()
			t.tween_interval(i * 0.04)
			t.tween_method(func(k: float): part.position.y = y - 13 * Looks.ease_in(k), 0.0, 1.0, 0.45)
			t.tween_callback(part.queue_free)
		create_tween().tween_property(sky, "modulate", look.sky, 0.6)
	else: sky.modulate = look.sky
	prepare(theme)
	_finish()
	up = making
	making = null
	for p in up.parts:
		var part: Node2D = p[0]
		var from: float = p[3]
		var y := part.position.y
		part.position.y = y + from
		part.reparent(Stage.one.plane(p[1]), false)
		part.show()
		var t := part.create_tween()
		t.tween_interval(p[2] + (0.4 if clock > 0 else 0.0))
		t.tween_method(func(k: float): part.position.y = y + from * (1 - Looks.ease_back(k)), 0.0, 1.0, 0.8)
	for light in up.lights: light.call(clock)

func _process(dt: float) -> void:
	clock += dt
	go_on.emit()
	if not up: return
	for light in up.lights: light.call(clock)
	for i in up.drifting.size():
		up.drifting[i].position.x += dt * (0.12 + i * 0.04)
		if up.drifting[i].position.x > 13: up.drifting[i].position.x = -13

func _pastoral(look: Dictionary, x: float) -> void:
	var halo: Color = look.sky.srgb_to_linear().lerp(look.sun.srgb_to_linear(), 0.35).linear_to_srgb()
	var sun := Paper.Sheet.new().polygon(Paper.disc(1.35), halo).polygon(Paper.disc(0.95), look.sun, 0.25).done(1)
	sun.position = Vector2(x, look.sun_at.y)
	add(sun, -6, 0.1)

## Lines of light along the hills, a mirror ball and soft spots on the wall.
func _disco(look: Dictionary, x: float) -> void:
	for i in 3:
		await go_on
		var glow := _part(keep("glow%d" % i, func(): return _edge(skyline(i), 0.34)), Color.WHITE)
		await go_on
		var line := _part(keep("line%d" % i, func(): return _edge(skyline(i), 0.07)), Color.WHITE)
		add(glow, DEPTHS[i] + 0.07, 0.12 + i * 0.1)
		add(line, DEPTHS[i] + 0.08, 0.12 + i * 0.1)
		making.lights.append(func(t: float):
			var c := Looks.NEON[i].lerp(Looks.NEON[(i + 1) % 4], 0.5 - 0.5 * cos(t * 0.35 + i))
			line.modulate = c
			glow.modulate = Color(c, 0.22))
	await go_on
	var hung := Paper.Sheet.new().polygon(PackedVector2Array([Vector2(-0.025, 0.9), Vector2(0.025, 0.9), Vector2(0.025, 5.9), Vector2(-0.025, 5.9)]), look.sun).done()
	mirrors.set_shader_parameter("tint", Solid.linear(look.sun))
	hung.add_child(_square(2, mirrors))
	hung.position = Vector2(x, look.sun_at.y)
	add(hung, -5.7, 0.3, 8)
	making.lights.append(func(t: float): mirrors.set_shader_parameter("turn", t * 0.35))
	for i in 9:
		var wrap := Node2D.new()
		var light := _square(randf_range(1.1, 2.2), spot)
		light.modulate = Color(Looks.NEON[i % 4], 0.4)
		wrap.add_child(light)
		add(wrap, -6.7, 0.4)
		var a := randf() * 6
		making.lights.append(func(t: float): light.position = Vector2((i - 4) * 2.4 + sin(t * 0.22 + a) * 1.6, 2.4 + sin(t * 0.17 + a * 2) * 2))

## A line of even width along the top of a layer. It never covers itself, so it can be clear.
static func _edge(top: PackedVector2Array, width_of_line: float) -> ArrayMesh:
	var over := PackedVector2Array()
	var under := PackedVector2Array()
	for i in top.size():
		var u := (top[mini(i + 1, top.size() - 1)] - top[maxi(i - 1, 0)]).normalized() * width_of_line / 2
		over.append(top[i] + Vector2(-u.y, u.x))
		under.append(top[i] - Vector2(-u.y, u.x))
	return Paper.Sheet.new().band(over, under, Color.WHITE).mesh()

## A ringed planet, a small moon, stars and a rocket on its way.
func _space(look: Dictionary, x: float) -> void:
	var sheet := Paper.Sheet.new().polygon(Paper.disc(1), look.sun)
	sheet.polygon(PackedVector2Array([Vector2(-0.96, 0.3), Vector2(0.96, 0.3), Vector2(0.99, 0.12), Vector2(-0.99, 0.12)]), Color("#ffb98a"), 0.05)
	var ring := Color("#ffe3b0")
	sheet.band(Paper.arc(1.75, 0.5, PI, TAU), Paper.arc(1.35, 0.3, PI, TAU), ring, 0.16)
	sheet.band(Paper.arc(1.75, 0.5, 0, PI), Paper.arc(1.35, 0.3, 0, PI), ring, -0.1)
	var planet := sheet.done(1.1)
	planet.position = Vector2(x, look.sun_at.y)
	add(planet, -5.9, 0.2)
	making.lights.append(func(t: float): planet.rotation = 0.35 + sin(t * 0.2) * 0.06)
	await go_on
	var face := Paper.Sheet.new().polygon(Paper.disc(0.5), Color("#d9d8f2"))
	for c in [[-0.15, 0.12, 0.13], [0.2, -0.1, 0.09], [-0.05, -0.25, 0.07]]: face.polygon(Paper.disc(c[2], Vector2(c[0], c[1])), Color("#b5b3dc"), 0.05)
	var moon := face.done()
	moon.position = Vector2(-x * 0.62, 3.5)
	add(moon, -6, 0.3)
	for i in 16:
		if i % 4 == 0: await go_on
		var star := Paper.Sheet.new().polygon(Paper.star(randf_range(0.09, 0.2)), Color("#ffe9a8")).done()
		star.position = Vector2(-9 + i * 1.25 + randf_range(-0.4, 0.4), randf_range(1.2, 5))
		add(star, -6.4, 0.3 + i * 0.02)
	await go_on
	var hull := PackedVector2Array([Vector2(-0.6, 0.26), Vector2(-0.6, -0.26), Vector2(0.3, -0.26)])
	Paper.curve(hull, Vector2(0.63, -0.19), Vector2(0.87, -0.11), Vector2(1, 0), 10)
	Paper.curve(hull, Vector2(0.87, 0.11), Vector2(0.63, 0.19), Vector2(0.3, 0.26), 10)
	var fins := PackedVector2Array([Vector2(-0.25, 0.2), Vector2(-0.85, 0.62), Vector2(-0.7, 0), Vector2(-0.85, -0.62), Vector2(-0.25, -0.2)])
	var fire := PackedVector2Array([Vector2(-0.68, 0.16), Vector2(-1.25, 0), Vector2(-0.68, -0.16)])
	var rocket := Paper.Sheet.new().polygon(hull, Color.WHITE).polygon(fins, Color("#ff5f7e"), -0.05).polygon(fire, Color("#ffc94d"), -0.06).polygon(Paper.disc(0.14, Vector2(0.25, 0)), Color("#7fd8ff"), 0.06).done(1.6)
	rocket.position = Vector2(-11, 1.7)
	rocket.rotation = 0.12
	rocket.scale = Vector2.ONE * 0.75
	making.drifting.append(rocket)
	add(rocket, -5.4, 0.4)

## Light from the surface, bubbles, fish and seaweed.
func _underwater(look: Dictionary, _x: float) -> void:
	for i in 5:
		var ray := Paper.Sheet.new().polygon(PackedVector2Array([Vector2(-0.4, 0), Vector2(0.4, 0), Vector2(1.3, -11), Vector2(-1.3, -11)]), Color(look.sun, 0.13)).done()
		ray.position = Vector2(-8 + i * 4, 6.5)
		add(ray, -6.6, 0.1, 8)
		making.lights.append(func(t: float): ray.rotation = 0.2 + sin(t * 0.25 + i) * 0.07)
	for i in 14:
		if i % 3 == 0: await go_on
		var r := randf_range(0.07, 0.2)
		var bubble := Paper.Sheet.new().band(Paper.arc(r, r), Paper.arc(r * 0.72, r * 0.72), Color.WHITE).done()
		var wrap := Node2D.new()
		wrap.add_child(bubble)
		add(wrap, -4.2 if i % 3 else -1.6, 0.3)
		var a := randf() * 9
		making.lights.append(func(t: float): bubble.position = Vector2(-9 + i * 1.4 + sin(t * 0.8 + a) * 0.2, fmod(t * 0.45 + a, 9) - 3.5))
	for f in [[-7, 2.6, 0.8, Color("#ffb347"), Color("#ff7b54")], [2.5, 3.6, 0.55, Color("#ff8fb8"), Color("#e0558f")], [8, 1.4, 0.65, Color("#ffe066"), Color("#ffb020")]]:
		await go_on
		var tail := PackedVector2Array([Vector2(-0.45, 0), Vector2(-1, 0.36), Vector2(-0.88, 0), Vector2(-1, -0.36)])
		var fish := Paper.Sheet.new().polygon(Paper.disc(0.6, Vector2.ZERO, 0.36), f[3]).polygon(tail, f[4], -0.03) \
			.polygon(Paper.disc(0.06, Vector2(0.34, 0.08)), Color("#2b1a5a"), 0.06).polygon(PackedVector2Array([Vector2(0.05, 0.02), Vector2(-0.25, 0.16), Vector2(-0.2, -0.14)]), f[4], 0.06).done(1.7)
		fish.position = Vector2(f[0], f[1])
		fish.scale = Vector2.ONE * f[2]
		making.drifting.append(fish)
		add(fish, -5.3, 0.3)
		making.lights.append(func(t: float): fish.rotation = sin(t * 0.9 + f[0]) * 0.08)
	for w in [[-0.47, 3.4, Color("#1f9c7a")], [-0.41, 2.3, Color("#2fb58c")], [0.42, 2.7, Color("#2fb58c")], [0.48, 3.7, Color("#1f9c7a")]]:
		await go_on
		var side := PackedVector2Array()
		for s in [-1, 1]:
			for i in 25:
				var k: float = (i if s < 0 else 24 - i) / 24.0
				if s > 0 and i == 0: continue
				side.append(Vector2(sin(k * 7) * 0.16 + s * 0.17 * (1 - k * k), k * w[1]))
		var weed := Paper.Sheet.new().polygon(side, w[2]).done()
		weed.position = Vector2(w[0] * width * 1.05, GROUND - 0.4)
		add(weed, -1, 0.35)
		making.lights.append(func(t: float): weed.rotation = sin(t * 0.7 + w[0] * 9) * 0.07)
