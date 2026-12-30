## A letter on the stage with everything it can do. Its feet are at the origin.
class_name Letter extends Node3D

const FEET := 0.05
const SHADER := "
shader_type spatial;
render_mode shadows_disabled %s;
uniform vec3 light : source_color;
uniform vec3 dark : source_color;
uniform float shade = 1.0;
uniform float glow = 0.0;
uniform float roughness = 0.5;
uniform float metal = 0.0;
uniform float coat = 0.0;
uniform float coat_roughness = 0.0;
uniform float opacity = 1.0;
uniform float shine = 1.0;
varying float h;
ROOM
void vertex() { h = VERTEX.y; }
void fragment() {
	ALBEDO = mix(dark, light, smoothstep(-0.5, 0.5, h)) * shade;
	ROUGHNESS = roughness;
	METALLIC = metal;
	CLEARCOAT = coat;
	CLEARCOAT_ROUGHNESS = coat_roughness;
	vec3 d = reflect(-VIEW, NORMAL);
	float rim = pow(1.0 - clamp(dot(VIEW, NORMAL), 0.0, 1.0), 5.0);
	EMISSION = ALBEDO * (vec3(glow) + room(NORMAL) * (1.0 - metal))
		+ mirrored(d, roughness) * shine * mix(vec3(0.04 + 0.4 * rim * (1.0 - roughness)), ALBEDO, metal)
		+ mirrored(d, coat_roughness) * coat * (0.04 + 0.96 * rim);
	%s
}"
static var fonts := {}
static var materials := {}
static var shaders := {}

var ch: String
var color: int
var look: Dictionary
var home := Vector3.ZERO
var size := 1.0
var away := false
var pivot := Node3D.new()
var body := MeshInstance3D.new()
var clock := randf() * 0.4
var shake := 0.0

static func font(name: String) -> LetterSet:
	if not fonts.has(name): fonts[name] = load("res://data/%s.res" % name)
	return fonts[name]

static func material(finish: Dictionary, light: Color, dark: Color) -> ShaderMaterial:
	var clear: bool = finish.has("opacity")
	if not shaders.has(clear):
		shaders[clear] = Shader.new()
		shaders[clear].code = SHADER % ([", depth_draw_always", "ALPHA = opacity;"] if clear else ["", ""])
		shaders[clear].code = shaders[clear].code.replace("ROOM", Paper.ROOM + Paper.MIRROR)
	var m := ShaderMaterial.new()
	m.shader = shaders[clear]
	m.set_shader_parameter("light", light)
	m.set_shader_parameter("dark", dark)
	m.set_shader_parameter("mirror", load("res://data/room.res"))
	for key in finish: m.set_shader_parameter(key, finish[key])
	return m

## The materials of the surfaces navy, white and body.
static func dress(finish: String, color: int) -> Array:
	var key := "%s%d" % [finish, color % Looks.PALETTE.size()]
	if not materials.has(key):
		var pair: Array = Looks.colors_of(color)
		var matt := { roughness = 0.6 }
		var navy := material(matt, Color("#2b1a5a"), Color("#2b1a5a"))
		# Neon has a rim of light in its own colour.
		var rim: Material = Paper.plain(pair[0]) if finish == "neon" else material(matt, Color.WHITE, Color.WHITE)
		materials[key] = [navy, rim, material(Looks.FINISHES[finish], pair[0], pair[1])]
	return materials[key]

func _init(letter: String, colour: int, theme: Dictionary) -> void:
	ch = letter
	color = colour
	look = theme
	body.mesh = font(look.font).meshes[ch]
	var set := dress(look.finish, color)
	for i in 3: body.set_surface_override_material(i, set[i])
	body.position.y = 0.5 + FEET
	body.layers = 2
	add_child(pivot)
	pivot.add_child(body)

static func width_of(letter: String, name: String) -> float: return font(name).widths[letter]
func centre() -> Vector3: return home + Vector3(0, 0.55 * size, 0)
func miss() -> void: shake = 1

func update(dt: float) -> void:
	shake = maxf(0, shake - dt / 0.4)
	if away: return
	clock += dt
	position = home
	pivot.scale = Vector3.ONE * size
	pivot.rotation.z = sin(shake * PI * 4) * 0.09 * shake
	body.rotation.y = sin(clock * 0.9) * 0.08

## A move that runs from 0 to 1 and ends with the letter.
func move(time: float, step: Callable, done := Callable()) -> void:
	var t := create_tween()
	t.tween_method(step, 0.0, 1.0, time)
	if done: t.tween_callback(done)

## Leaves the stage in the way of its theme. `burst` throws scraps: place, count, colours, speed, spread, up.
func leave(burst: Callable) -> void:
	away = true
	match look.exit:
		"puzzle": _puzzle()
		"confetti": _confetti(burst)
		"flip": _flip()
		"leap": _leap(burst)

## Comes apart into six large pieces that drop behind the strip.
func _puzzle() -> void:
	body.hide()
	var set := dress(look.finish, color)
	var parts: Array = []
	for piece in font(look.font).pieces[ch]:
		var c: Vector2 = piece[0]
		var root := Node3D.new()
		var m := MeshInstance3D.new()
		m.mesh = piece[1]
		m.layers = 2
		for i in piece[2].size(): m.set_surface_override_material(i, set[["navy", "white", "body"].find(piece[2][i])])
		m.position = Vector3(-c.x, -c.y, 0)
		root.scale = Vector3.ONE * size
		root.add_child(m)
		add_child(root)
		parts.append([root, c, randf_range(1.2, 2.6) * -signf(c.x)])
	var middle := centre() - position
	rotation = Vector3.ZERO
	var step := func(k: float) -> void:
		# A short beat with the seams open lets the child see what happens.
		var open := minf(1, k / 0.1)
		var t := maxf(0, k - 0.16) * 1.5
		for p in parts:
			var c: Vector2 = p[1]
			p[0].position = middle + Vector3(c.x * (size + open * 0.5 + 3.5 * t), c.y * (size + open * 0.5) + (4.5 + c.y * 5) * t - 9.5 * t * t, -minf(1, t * 2) * 1.2)
			p[0].rotation = Vector3(0, p[2] * t * 0.4, p[2] * t)
	step.call(0.0)
	move(1.5, step, queue_free)

## Swells and bursts into scraps of its own two colours.
func _confetti(burst: Callable) -> void:
	move(0.2, func(k: float): pivot.scale = Vector3.ONE * size * (1 + 0.16 * Looks.ease_out(k)), func():
		burst.call(centre(), roundi(24 + 26 * minf(3, size)), Looks.colors_of(color) + [Color.WHITE], 11.0, size * 0.3, 4.0)
		queue_free())

## One full somersault and a dive behind the strip.
func _flip() -> void:
	body.position.y = 0
	move(0.95, func(k: float):
		var lift := 0.55 * size - maxf(0, home.y - Scenery.GROUND) * k * k
		position = home + Vector3(0, lift + 2.1 * 4 * k * (0.62 - k) * 1.6, 0)
		pivot.rotation.x = -TAU * Looks.ease_out(minf(1, k / 0.7)), queue_free)

## Crouches, then leaps out through the top of the stage.
func _leap(burst: Callable) -> void:
	var dir := randf_range(-1, 1)
	get_tree().create_timer(0.24).timeout.connect(func(): burst.call(home, 14, Looks.colors_of(color), 5.0, 0.5, 3.0))
	move(0.95, func(k: float):
		if k < 0.24:
			var s := sin((k / 0.24) * PI * 0.5) * 0.28
			pivot.scale = Vector3(size * (1 + s), size * (1 - s), size)
			return
		var t := (k - 0.24) / 0.76
		var st := 0.2 * (1 - t)
		pivot.scale = Vector3(size * (1 - st), size * (1 + st), size)
		position = home + Vector3(dir * t, 9.5 * Looks.ease_out(t), 0)
		pivot.rotation.z = -dir * 0.35 * t, queue_free)
