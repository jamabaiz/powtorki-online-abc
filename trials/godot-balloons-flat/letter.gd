## A letter on the stage with everything it can do. Its feet are at the origin.
class_name Letter extends Node2D

const FEET := 0.05
## A place and a turn in space. The letter only looks as if it had them.
class Joint:
	var position := Vector3.ZERO
	var rotation := Vector3.ZERO
	var scale := Vector3.ONE
	func pose() -> Transform3D: return Transform3D(Basis.from_euler(rotation).scaled_local(scale), position)

var ch: String
var color: int
var look: Dictionary
var home := Vector3.ZERO
var size := 1.0
var away := false
var root := Joint.new()
var pivot := Joint.new()
var body := Joint.new()
var solid: Solid
## The balloon behind the letter.
var carrier: Node2D
var clock := randf() * 0.4
var shake := 0.0

func _init(letter: String, colour: int, theme: Dictionary) -> void:
	ch = letter
	color = colour
	look = theme
	solid = Solid.new(ch, look.font, look.finish, Looks.colors_of(color))
	body.position.y = 0.5 + FEET
	add_child(solid)

## Draws the letter where its joints are.
func show_pose() -> void:
	var t := root.pose()
	if solid.visible: solid.pose(t * pivot.pose() * body.pose())
	if is_instance_valid(carrier):
		var p := t * Vector3(0, size * 0.55, -0.3)
		carrier.position = Vector2(p.x, p.y)
		carrier.rotation = root.rotation.z

static func width_of(letter: String, name: String) -> float: return Solid.shape(letter, name)[0]
func centre() -> Vector3: return home + Vector3(0, 0.55 * size, 0)
func miss() -> void: shake = 1

func update(dt: float) -> void:
	shake = maxf(0, shake - dt / 0.4)
	if away: return
	clock += dt
	root.position = home
	pivot.scale = Vector3.ONE * size
	pivot.rotation.z = sin(shake * PI * 4) * 0.09 * shake
	body.rotation.y = sin(clock * 0.9) * 0.08
	show_pose()

## A move that runs from 0 to 1 and ends with the letter.
func move(time: float, step: Callable, done := Callable()) -> void:
	var t := create_tween()
	t.tween_method(func(k: float): step.call(k); show_pose(), 0.0, 1.0, time)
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
	solid.hide()
	var parts: Array = []
	var centres := Solid.seeds_of(ch, look.font)
	for i in 6:
		var part := Solid.new(ch, look.font, look.finish, Looks.colors_of(color), i)
		add_child(part)
		parts.append([part, centres[i], randf_range(1.2, 2.6) * -signf(centres[i].x)])
	var middle := centre()
	var step := func(k: float) -> void:
		# A short beat with the seams open lets the child see what happens.
		var open := minf(1, k / 0.1)
		var t := maxf(0, k - 0.16) * 1.5
		for p in parts:
			var c: Vector2 = p[1]
			var at := middle + Vector3(c.x * (size + open * 0.5 + 3.5 * t), c.y * (size + open * 0.5) + (4.5 + c.y * 5) * t - 9.5 * t * t, -minf(1, t * 2) * 1.2)
			p[0].pose(Transform3D(Basis.from_euler(Vector3(0, p[2] * t * 0.4, p[2] * t)).scaled_local(Vector3.ONE * size), at) * Transform3D(Basis.IDENTITY, Vector3(-c.x, -c.y, 0)))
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
		root.position = home + Vector3(0, lift + 2.1 * 4 * k * (0.62 - k) * 1.6, 0)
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
		root.position = home + Vector3(dir * t, 9.5 * Looks.ease_out(t), 0)
		pivot.rotation.z = -dir * 0.35 * t, queue_free)
