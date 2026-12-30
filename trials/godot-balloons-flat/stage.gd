## The stage as a camera with a fov of 35 degrees would see it from 14 units away, though everything on it is flat.
class_name Stage extends Node2D

const EYE := 14.0
const HEIGHT := 8.8289
static var one: Stage
var planes := {}
## How high the camera is.
var eye := 0.0

func _init() -> void: one = self

static func nearness(z: float) -> float: return EYE / (EYE - z)

## Things at one depth. Those further away are smaller and move less when the camera does.
func plane(z: float) -> Node2D:
	if not planes.has(z):
		var p := Node2D.new()
		p.scale = Vector2.ONE * nearness(z)
		p.position.y = -eye * nearness(z)
		p.z_index = roundi(z * 100)
		planes[z] = p
		add_child(p)
	return planes[z]

func raise(y: float) -> void:
	if y == eye: return
	eye = y
	for z in planes: planes[z].position.y = -y * nearness(z)

func fit(size: Vector2) -> void:
	position = size / 2
	scale = Vector2(1, -1) * size.y / HEIGHT
