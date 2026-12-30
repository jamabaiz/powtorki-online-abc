## The readout of speed for the trial app. The same numbers, counted the same way, are in ../measure/meter.ts.
class_name Meter extends Control

## Milliseconds that the numbers on the screen look back.
const PERIOD := 10000.0
const ENOUGH := 60.0
var camera: Camera3D
var font: Font = load("res://ui/meter.ttf")
## Each frame: when, how long after the one before, and how long the processor worked on it.
var frames: Array[Vector3] = []
var began := 0.0
var last := 0.0
var shown := 0.0
var limited := true
## Pictures a second that the screen can show. A browser does not tell, so they are counted at the start, without the limit.
var counted := 0.0
var counting := OS.has_feature("web")
var full := false
var testing := false
var lines: PackedStringArray = []
var results: PackedStringArray = []
var buttons := {}
var unit := 1.0

static func now() -> float: return Time.get_ticks_usec() / 1000.0
static func pl(n: float, digits := 1) -> String: return String.num(n, digits).pad_decimals(digits).replace(".", ",")

func _ready() -> void:
	process_priority = -1000
	set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	mouse_filter = MOUSE_FILTER_IGNORE
	RenderingServer.frame_post_draw.connect(_drawn)
	get_viewport().size_changed.connect(apply)
	apply()

## The size of the 3D picture at some number of dots for one pixel of a web page.
func picture(sharpness: float) -> Vector2i:
	return Vector2i((Vector2(get_window().size) * minf(1, sharpness / density())).floor())

## Android counts 160 dots to an inch as 1, and so do browsers there. Its screen_get_scale() is a smaller number.
func density() -> float: return maxf(1, DisplayServer.screen_get_dpi() / 160.0 if OS.has_feature("android") else DisplayServer.screen_get_scale())

func apply() -> void:
	Engine.max_fps = int(ENOUGH) if limited and not counting else 0
	get_viewport().scaling_3d_scale = 1.0 if full else minf(1, 1.5 / density())
	frames.clear()
	last = 0
	queue_redraw()

func _process(_dt: float) -> void: began = now()

func _drawn() -> void:
	if testing: return
	var end := now()
	# A longer gap is a break: the app was in the background.
	if last and began - last < 1000: frames.append(Vector3(began, began - last, end - began))
	last = began
	while frames and began - frames[0].x > PERIOD: frames.pop_front()
	if counting:
		if frames.is_empty() or began - frames[0].x < 3000: return
		var gaps := frames.filter(func(f): return began - f.x < 2000).map(func(f): return f.y)
		gaps.sort()
		# Clocks in browsers are coarse, so all gaps close to the middle one count.
		var middle: float = gaps[gaps.size() / 2]
		gaps = gaps.filter(func(g): return absf(g - middle) <= maxf(1, middle * 0.2))
		counted = 1000.0 * gaps.size() / gaps.reduce(func(a, b): return a + b)
		counting = false
		apply()
		return
	if end - shown < 500 or frames.is_empty(): return
	shown = end
	show_numbers()

func show_numbers() -> void:
	var rate := DisplayServer.screen_get_refresh_rate()
	if counted: rate = counted
	var refresh := 1000 / (rate if rate > 0 else 60.0)
	var steps := maxi(1, floori(1000 / ENOUGH / refresh + 0.4)) if limited else 1
	var sum := Vector3.ZERO
	var most := Vector3.ZERO
	var late := 0
	for f in frames:
		sum += f
		most = most.max(f)
		if f.y > steps * refresh * 1.5: late += 1
	sum /= frames.size()
	var size_3d := picture(density() if full else 1.5)
	lines = [
		"GODOT: %d klatek/s, ekran %d Hz" % [roundi(1000 / sum.y), roundi(1000 / refresh)],
		"klatka: średnio %s ms, najdłuższa %s ms" % [pl(sum.y), pl(most.y)],
		"spóźnione: %d z %d" % [late, frames.size()],
		"procesor: średnio %s ms, najwięcej %s ms" % [pl(sum.z), pl(most.z)],
		"obraz 3D: %d×%d" % [size_3d.x, size_3d.y],
	]
	queue_redraw()

## The time of one picture, from the first command until the graphics chip has finished it.
func run() -> void:
	testing = true
	results.clear()
	queue_redraw()
	Engine.max_fps = 0
	var root := get_viewport()
	var copy := SubViewport.new()
	copy.msaa_3d = root.msaa_3d
	copy.render_target_update_mode = SubViewport.UPDATE_DISABLED
	var eye := Camera3D.new()
	copy.add_child(eye)
	add_child(copy)
	for sharpness in [1.5, density()]:
		copy.size = picture(sharpness)
		var times: Array[float] = []
		var count := 2
		var start := now()
		# The first second lets the phone speed up its clocks.
		while now() - start < 3500:
			await get_tree().process_frame
			eye.fov = camera.fov
			eye.far = camera.far
			eye.global_transform = camera.global_transform
			eye.current = true
			var from := now()
			RenderingServer.viewport_set_update_mode(root.get_viewport_rid(), RenderingServer.VIEWPORT_UPDATE_DISABLED)
			RenderingServer.viewport_set_update_mode(copy.get_viewport_rid(), RenderingServer.VIEWPORT_UPDATE_ALWAYS)
			for i in count: RenderingServer.force_draw(false)
			RenderingServer.viewport_set_update_mode(copy.get_viewport_rid(), RenderingServer.VIEWPORT_UPDATE_DISABLED)
			RenderingServer.viewport_set_update_mode(root.get_viewport_rid(), RenderingServer.VIEWPORT_UPDATE_ALWAYS)
			# Drawing the window without showing it ends with glFinish, which waits for everything drawn before.
			root.disable_3d = true
			RenderingServer.force_draw(false)
			root.disable_3d = false
			var extra := reading(copy)
			var each := (now() - from - 2 * extra) / count
			if from - start > 1000: times.append(each)
			count = clampi(roundi(100 / each), 2, 200)
		times.sort()
		results.append("%d×%d: %s ms" % [copy.size.x, copy.size.y, pl(times[times.size() / 2], 2) if times else "?"])
		queue_redraw()
	copy.queue_free()
	testing = false
	apply()

## In a browser glFinish does not wait, but reading the picture does. Gives the time of the reading alone.
static func reading(from: Viewport) -> float:
	if not OS.has_feature("web"): return 0
	from.get_texture().get_image()
	var ready := now()
	from.get_texture().get_image()
	return now() - ready

func _input(event: InputEvent) -> void:
	# A touch also comes as a click that the engine makes up.
	var click: bool = event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT and event.device != InputEvent.DEVICE_ID_EMULATION
	if not ((event is InputEventScreenTouch or click) and event.pressed): return
	for name in buttons:
		if not buttons[name].has_point(event.position): continue
		get_viewport().set_input_as_handled()
		if testing: return
		match name:
			"limit": limited = not limited; apply()
			"sharp": full = not full; apply()
			"test": run()
		return

func _draw() -> void:
	unit = clampf(minf(size.x, size.y) / 380, 0.7, 4)
	var points := roundi(11 * unit)
	var line := 15 * unit
	var pad := 7 * unit
	var at := Vector2(6, 6) * unit
	if OS.has_feature("android"): at += Vector2(DisplayServer.get_display_safe_area().position)
	var below := ["Jeden obraz 3D:"] + Array(results) if results else []
	var labels := { limit = "Limit: 60" if limited else "Limit: brak", sharp = "Ostrość: pełna" if full else "Ostrość: 1,5", test = "Mierzę…" if testing else "Test" }
	var wide := func(s: String) -> float: return font.get_string_size(s, HORIZONTAL_ALIGNMENT_LEFT, -1, points).x
	var w := 200 * unit
	for s in Array(lines) + below: w = maxf(w, wide.call(s))
	draw_rect(Rect2(at, Vector2(w + 2 * pad, (lines.size() + below.size()) * line + 34 * unit + 2 * pad)), Color(0, 0, 0, 0.73))
	var pen := at + Vector2(pad, pad)
	var write := func(s: String, to: Vector2) -> void: draw_string(font, to + Vector2(0, line * 0.78), s, HORIZONTAL_ALIGNMENT_LEFT, -1, points)
	for s in lines:
		write.call(s, pen)
		pen.y += line
	pen.y += 4 * unit
	var x := pen.x
	for name in labels:
		var area := Rect2(x, pen.y, wide.call(labels[name]) + 16 * unit, 26 * unit)
		draw_rect(area, Color(1, 1, 1, 0.2))
		draw_string(font, area.position + Vector2(8 * unit, 17 * unit), labels[name], HORIZONTAL_ALIGNMENT_LEFT, -1, points)
		buttons[name] = area
		x += area.size.x + 5 * unit
	pen.y += 30 * unit
	for s in below:
		write.call(s, pen)
		pen.y += line
