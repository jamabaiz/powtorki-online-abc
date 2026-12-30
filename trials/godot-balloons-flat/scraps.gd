## Paper scraps, and bubbles underwater: one mesh for all of a kind, whatever their number.
class_name Scraps extends Node2D

const COUNT := 420
const GONE := Transform2D(Vector2.ZERO, Vector2.ZERO, Vector2.ZERO)
class Scrap:
	var life := 0.0
	var kind := 0
	var at: Vector3
	var speed: Vector3
	var turn: Vector3
	var size: Vector3
	var spin: float
	var sway: float

var scraps: Array[Scrap] = []
var next := 0
var look: Dictionary
var kinds: Array[MultiMesh] = []

func _ready() -> void:
	var paper := Paper.Sheet.new().polygon(PackedVector2Array([Vector2(-0.5, -0.5), Vector2(0.5, -0.5), Vector2(0.5, 0.5), Vector2(-0.5, 0.5)]), Color.WHITE).mesh()
	var bubble := Paper.Sheet.new().band(Paper.arc(0.5, 0.5, 0, TAU, 20), Paper.arc(0.4, 0.4, 0, TAU, 20), Color.WHITE).polygon(Paper.disc(0.08, Vector2(-0.17, 0.17)), Color.WHITE, 0.01).mesh()
	for mesh in [paper, bubble]:
		var many := MultiMesh.new()
		many.transform_format = MultiMesh.TRANSFORM_2D
		many.use_colors = true
		many.mesh = mesh
		many.instance_count = COUNT
		var node := MultiMeshInstance2D.new()
		node.multimesh = many
		many.custom_aabb = AABB(Vector3(-20, -20, -1), Vector3(40, 40, 2))
		Stage.one.plane(0.2).add_child(node)
		kinds.append(many)
		for i in COUNT: many.set_instance_transform_2d(i, GONE)
	for i in COUNT: scraps.append(Scrap.new())

func burst(at: Vector3, count: int, colors: Array, speed: float, spread := 0.3, up := 2.0) -> void:
	var bubbles: bool = look.get("bubbles", false)
	colors = look.scraps if bubbles else colors + look.scraps
	for i in count:
		var n := next % COUNT
		next += 1
		var c := scraps[n]
		if c.life > 0: kinds[c.kind].set_instance_transform_2d(n, GONE)
		var v := Vector2.from_angle(randf() * TAU) * speed * randf_range(0.35, 1)
		c.kind = 1 if bubbles else 0
		c.life = randf_range(1.4, 3) if bubbles else 3.0
		c.at = at + Vector3(randf_range(-spread, spread), randf_range(-spread, spread), randf_range(0.1, 0.3))
		c.speed = Vector3(v.x, v.y + up, randf_range(-1.2, 0.2))
		c.turn = Vector3(randf(), randf(), randf()) * 6
		c.size = Vector3.ONE * randf_range(0.14, 0.5) if bubbles else Vector3(randf_range(0.1, 0.2), randf_range(0.14, 0.3), 1)
		c.spin = randf_range(4, 9)
		c.sway = randf() * 6
		kinds[c.kind].set_instance_color(n, colors[i % colors.size()])

func _process(dt: float) -> void:
	var drag := exp(-dt * 2.6)
	for i in COUNT:
		var c := scraps[i]
		if c.life <= 0: continue
		c.life -= dt
		c.speed *= drag
		c.speed.y -= (-5.0 if c.kind else look.gravity) * dt
		c.at += c.speed * dt
		c.at.x += sin(c.life * 5 + c.sway) * 0.7 * dt
		c.turn += Vector3(c.spin, c.spin * 0.6, 0) * dt
		if c.at.y < Scenery.GROUND - 1: c.life = 0
		# Paper shrinks away. A bubble swells a little and is gone.
		var k := 0.0 if c.life <= 0 else 1 + 0.35 * (1 - minf(1, c.life / 0.12)) if c.kind else minf(1, c.life / 0.4)
		var basis := Basis.IDENTITY if c.kind else Basis.from_euler(c.turn)
		basis = basis.scaled_local(c.size * k)
		# What the eye sees of a turned sheet: its sides without their depth.
		kinds[c.kind].set_instance_transform_2d(i, Transform2D(Vector2(basis.x.x, basis.x.y), Vector2(basis.y.x, basis.y.y), Vector2(c.at.x, c.at.y)))
