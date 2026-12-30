## The keyboard on the screen, two buttons and the garland that counts the hits.
class_name Keys extends Control

signal pressed(ch: String)
signal sound_pressed
signal theme_pressed

const INK := Color("#2b1a5a")
const HINT := Color("#ffc94d")
var font: FontFile = load("res://ui/fredoka.woff2")
var icons := { theme = load("res://ui/theme.svg"), sound = load("res://ui/sound_on.svg"), mute = load("res://ui/sound_off.svg") }
var touch := DisplayServer.is_touchscreen_available()
## The area of every key and button.
var areas := {}
var down := {}
var wanted := ""
var hint := false
var muted := false
var solved := 0
## The height of the keys as a part of the screen, or 0 when none stay on it.
var share := 0.0
var clock := 0.0
## One pixel of a web page.
var unit := 1.0
var safe := Rect2()
var white := StyleBoxFlat.new()

func _ready() -> void:
	set_anchors_and_offsets_preset(PRESET_FULL_RECT)
	mouse_filter = MOUSE_FILTER_IGNORE
	white.shadow_color = Color(0, 0, 0, 0.22)
	resized.connect(arrange)
	arrange()

func arrange() -> void:
	var w := size.x
	var h := size.y
	if w < 1 or h < 1: return
	unit = clampf(minf(w, h) / 380, 0.7, 4) if touch else DisplayServer.screen_get_scale()
	safe = Rect2(Vector2.ZERO, size)
	if OS.has_feature("android"):
		var free := DisplayServer.get_display_safe_area()
		safe = safe.intersection(Rect2(free.position, free.size))
	areas = {}
	var lying := w > h
	var columns := 13 if lying else 7
	var gap := Vector2(0.006 * w, 0.016 * h) if lying else Vector2(0.016 * w, 0.008 * h)
	var side := 0.01 * w if lying else 0.02 * w
	var left := maxf(side, safe.position.x)
	var right := maxf(side, w - safe.end.x)
	var tall := 0.155 * h if lying else maxf(0.066 * h, 44 * unit)
	if not touch:
		tall = 0.075 * h
		left = maxf(left, w / 2 - 560 * unit)
		right = left
	var wide := (w - left - right - gap.x * (columns - 1)) / columns
	var rows := ceili(26.0 / columns)
	var bottom := maxf(12 * unit, h - safe.end.y + 6 * unit)
	var top := h - bottom - rows * tall - (rows - 1) * gap.y
	for i in 26:
		var row := i / columns
		# The five keys of the last row of a phone held upright stand in the middle.
		var column := i % columns + (1 if columns == 7 and row == 3 else 0)
		areas[char(65 + i)] = Rect2(left + column * (wide + gap.x), top + row * (tall + gap.y), wide, tall)
	share = (h - top + 10 * unit) / h if touch else 0.0
	var corner := Vector2(safe.end.x - 72 * unit, safe.position.y + 16 * unit)
	areas["sound"] = Rect2(corner, Vector2.ONE * 56 * unit)
	areas["theme"] = Rect2(corner - Vector2(66 * unit, 0), Vector2.ONE * 56 * unit)
	white.set_corner_radius_all(roundi(8 * unit))
	queue_redraw()

func _input(event: InputEvent) -> void:
	if event is InputEventScreenTouch:
		if not event.pressed:
			down.erase(event.index)
			queue_redraw()
			return
		for key in areas:
			if key.length() == 1 and not visible_keys(): continue
			if not areas[key].grow(3 * unit).has_point(event.position): continue
			down[event.index] = key
			queue_redraw()
			match key:
				"sound": sound_pressed.emit()
				"theme": theme_pressed.emit()
				_: pressed.emit(key)
			return
	elif event is InputEventKey and event.pressed and not event.echo:
		var ch := char(event.unicode).to_upper() if event.unicode else ""
		if ch >= "A" and ch <= "Z": pressed.emit(ch)

func visible_keys() -> bool: return touch or hint

func show_state(want: String, help: bool, hits: int, mute: bool) -> void:
	if want == wanted and help == hint and hits == solved and mute == muted: return
	wanted = want
	hint = help
	solved = hits
	muted = mute
	queue_redraw()

func _process(dt: float) -> void:
	clock += dt
	if hint: queue_redraw()

func _draw() -> void:
	for key in areas:
		var letter: bool = key.length() == 1
		if letter and not visible_keys(): continue
		var area: Rect2 = areas[key]
		var held: bool = key in down.values()
		var call: bool = letter and hint and key == wanted
		if held: area.position.y += 3 * unit
		if call: area = area.grow(area.size.y * 0.06 * absf(sin(clock * 2.9)))
		white.bg_color = HINT if call else Color.WHITE
		white.shadow_size = 0 if held else 1
		white.shadow_offset = Vector2(0, 3 * unit)
		draw_style_box(white, area)
		if letter:
			var points := roundi(minf(area.size.y * 0.55, area.size.x * 0.62))
			var wide := font.get_string_size(key, HORIZONTAL_ALIGNMENT_LEFT, -1, points).x
			var middle := area.get_center()
			draw_string(font, Vector2(middle.x - wide / 2, middle.y + points * 0.35), key, HORIZONTAL_ALIGNMENT_LEFT, -1, points, INK)
		else:
			var icon: Texture2D = icons.theme if key == "theme" else icons.mute if muted else icons.sound
			draw_texture_rect(icon, Rect2(area.get_center() - Vector2.ONE * 15 * unit, Vector2.ONE * 30 * unit), false)
	var flag := clampf(size.x * 0.022, 14 * unit, 26 * unit)
	var from := Vector2(size.x / 2 - (flag + 5 * unit) * 5, safe.position.y + (0.0 if size.x > size.y else 80 * unit))
	for i in 10:
		var x := from.x + i * (flag + 5 * unit)
		draw_colored_polygon(PackedVector2Array([Vector2(x, from.y), Vector2(x + flag, from.y), Vector2(x + flag / 2, from.y + flag * 1.15)]), Looks.colors_of(i)[1] if i < solved else Color(1, 1, 1, 0.55))
