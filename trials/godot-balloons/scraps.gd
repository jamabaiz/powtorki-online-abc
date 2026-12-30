## Paper scraps, and bubbles underwater: one mesh for all of a kind, whatever their number.
class_name Scraps extends Node3D

const COUNT := 420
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

func _init() -> void:
	var paper := QuadMesh.new()
	var bubble := Paper.Sheet.new().band(Paper.arc(0.5, 0.5, 0, TAU, 20), Paper.arc(0.4, 0.4, 0, TAU, 20), Color.WHITE, 0).polygon(Paper.disc(0.08, Vector2(-0.17, 0.17)), Color.WHITE, 0.001).tool.commit()
	for mesh in [paper, bubble]:
		var many := MultiMesh.new()
		many.transform_format = MultiMesh.TRANSFORM_3D
		many.use_colors = true
		many.mesh = mesh
		many.instance_count = COUNT
		var node := MultiMeshInstance3D.new()
		node.multimesh = many
		node.material_override = Paper.paper()
		node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		node.custom_aabb = AABB(Vector3(-20, -20, -20), Vector3(40, 40, 40))
		add_child(node)
		kinds.append(many)
		for i in COUNT: many.set_instance_transform(i, Transform3D(Basis.from_scale(Vector3.ZERO), Vector3.ZERO))
	for i in COUNT: scraps.append(Scrap.new())

func burst(at: Vector3, count: int, colors: Array, speed: float, spread := 0.3, up := 2.0) -> void:
	var bubbles: bool = look.get("bubbles", false)
	colors = look.scraps if bubbles else colors + look.scraps
	for i in count:
		var n := next % COUNT
		next += 1
		var c := scraps[n]
		if c.life > 0: kinds[c.kind].set_instance_transform(n, Transform3D(Basis.from_scale(Vector3.ZERO), Vector3.ZERO))
		var v := Vector2.from_angle(randf() * TAU) * speed * randf_range(0.35, 1)
		c.kind = 1 if bubbles else 0
		c.life = randf_range(1.4, 3) if bubbles else 3.0
		c.at = at + Vector3(randf_range(-spread, spread), randf_range(-spread, spread), randf_range(0.1, 0.3))
		c.speed = Vector3(v.x, v.y + up, randf_range(-1.2, 0.2))
		c.turn = Vector3(randf(), randf(), randf()) * 6
		c.size = Vector3.ONE * randf_range(0.14, 0.5) if bubbles else Vector3(randf_range(0.1, 0.2), randf_range(0.14, 0.3), 1)
		c.spin = randf_range(4, 9)
		c.sway = randf() * 6
		kinds[c.kind].set_instance_color(n, Color(colors[i % colors.size()], 0.8))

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
		kinds[c.kind].set_instance_transform(i, Transform3D(basis.scaled_local(c.size * k), c.at))
