## The balloons of the letters game: five in the air, a key pops one, ten hits bring the next theme.
extends Node3D

const LETTERS := "ABCDEFGHIJKLMNOPRSTUWYZ"
const BALLOONS := 5
const SERIES := 10
const DISTANCE := 14.0
const HEIGHTS := [0.6, -0.7, 1.4, -0.4, 0.9]
const STAGE_HEIGHT := 8.8289

class Balloon:
	var letter: Letter
	var carrier: Node3D
	var slot: int
	var phase := randf() * 6
	var age := 0.0

var camera := Camera3D.new()
var scenery := Scenery.new()
var scraps := Scraps.new()
var sounds := Sounds.new()
var keys := Keys.new()
var theme := "pastoral"
var floating: Array[Balloon] = []
var deck: Array = []
var last := ""
## The letters of the five places. A popped one stays until its next balloon comes.
var letters: Array[String] = []
var popped := {}
var hue := 0
var solved := 0
var misses := 0
var quiet := 0.0
## Balloons of one theme. Those still to come stay away when the theme changes.
var wave := 0
var coming := 0
var sway := 1.0
var width := 10.0
var raised := 0.0

func _ready() -> void:
	_light()
	camera.fov = 35
	camera.far = 60
	camera.position.z = DISTANCE
	add_child(camera)
	for part in [scenery, scraps, sounds]: add_child(part)
	var layer := CanvasLayer.new()
	add_child(layer)
	layer.add_child(keys)
	# The readout of speed is in the Android app, and in a browser when the address ends with ?pomiar.
	# On a computer, start the game with `-- --meter`.
	if OS.has_feature("meter") or "--meter" in OS.get_cmdline_user_args():
		var meter := Meter.new()
		meter.camera = camera
		layer.add_child(meter)
	keys.pressed.connect(press)
	keys.sound_pressed.connect(func(): sounds.toggle(); show_keys())
	keys.theme_pressed.connect(func(): change_theme(Looks.next(theme)))
	get_viewport().size_changed.connect(measure)
	measure()
	camera.position.y = -raised
	start_theme(theme, 0.7)

func _light() -> void:
	# One light for the letters, and one for the shadows on the paper. See Paper.SHADER.
	for shadow in [false, true]:
		var sun := DirectionalLight3D.new()
		sun.look_at_from_position(Vector3(-5, 8, 12), Vector3.ZERO)
		sun.light_color = Color("#fff6e6")
		sun.light_energy = 0.4775
		sun.light_cull_mask = 1 if shadow else 2
		sun.shadow_enabled = shadow
		sun.shadow_blur = 1.5
		sun.shadow_bias = 0.03
		sun.shadow_normal_bias = 0.6
		sun.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL
		sun.directional_shadow_max_distance = 30
		add_child(sun)
	# The room shines and is mirrored in the shaders. See Paper.ROOM.
	var env := Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color.BLACK
	env.reflected_light_source = Environment.REFLECTION_SOURCE_DISABLED
	var world := WorldEnvironment.new()
	world.environment = env
	add_child(world)

func measure() -> void:
	var size := get_viewport().get_visible_rect().size
	width = STAGE_HEIGHT * size.x / size.y
	scenery.width = width
	keys.arrange.call_deferred()
	(func(): raised = clampf(keys.share * STAGE_HEIGHT + 0.12 - (Scenery.GROUND + STAGE_HEIGHT / 2), 0, 2) if keys.share else 0.0).call_deferred()

# ---------- rules ----------
func draw_letter() -> String:
	while true:
		if deck.is_empty():
			deck = Array(LETTERS.split(""))
			deck.shuffle()
			if deck[-1] == last: deck.reverse()
		last = deck.pop_back()
		var taken := false
		for i in letters.size(): taken = taken or (not popped.has(i) and letters[i] == last)
		if not taken: return last
	return ""

## How many hits are missing to the next theme. No more balloons go up than that.
func left() -> int: return SERIES - solved % SERIES

func press(ch: String) -> void:
	if floating.is_empty(): return
	var found := floating.filter(func(b): return b.age > 0.3 and b.letter.ch == ch)
	if found:
		pop(found[0])
	# The letter of a balloon that is still on its way is neither right nor wrong.
	elif not letters.has(ch):
		misses += 1
		quiet = 0
		sounds.effect("miss")
		for b in floating: b.letter.miss()
	show_keys()

func pop(b: Balloon) -> void:
	floating.erase(b)
	popped[b.slot] = true
	misses = 0
	quiet = 0
	sounds.hit(solved)
	sounds.say(b.letter.ch)
	solved += 1
	b.carrier.queue_free()
	scraps.burst(b.letter.centre(), 20, Looks.colors_of(hue) + [Color.WHITE], 8, 0.6, 1)
	b.letter.leave(scraps.burst)
	if solved % SERIES == 0:
		celebrate()
		later(2, func(): change_theme(Looks.next(theme)))
	elif floating.size() + coming < left():
		float_up(b.slot, maxf(0.5, Looks.CLEARS[b.letter.look.exit]), true)

# ---------- balloons ----------
## Calls after some seconds, unless the theme has changed by then.
func later(wait: float, what: Callable) -> void:
	var mine := wave
	get_tree().create_timer(wait).timeout.connect(func(): if mine == wave: what.call())

func start_theme(name: String, wait: float) -> void:
	theme = name
	wave += 1
	coming = 0
	letters = []
	popped = {}
	misses = 0
	quiet = 0
	var look: Dictionary = Looks.LOOKS[theme]
	scraps.look = look
	scenery.show_theme(theme)
	sounds.play_music(theme)
	for i in BALLOONS: letters.append(draw_letter())
	for i in mini(BALLOONS, left()): float_up(i, wait + i * 0.18, false)
	show_keys()

## Balloons that are still in the air fly away before new ones come.
func change_theme(name: String) -> void:
	for b in floating:
		var from := b.letter.home
		b.letter.away = true
		b.letter.move(1, func(k: float): b.letter.position = from + Vector3(0, 9 * Looks.ease_in(k), 0), b.letter.queue_free)
	floating = []
	start_theme(name, 1)

func float_up(slot: int, wait: float, again: bool) -> void:
	coming += 1
	later(wait, func():
		coming -= 1
		if again:
			letters[slot] = draw_letter()
			popped.erase(slot)
		var look: Dictionary = Looks.LOOKS[theme]
		var size := minf(1.35, width / 5 / 1.9)
		var b := Balloon.new()
		b.slot = slot
		b.letter = Letter.new(letters[slot], hue, look)
		hue += 1
		# A wide letter is made smaller, so it stays inside its balloon.
		b.letter.size = size * minf(1, 1.1 / Letter.width_of(letters[slot], look.font))
		b.letter.home.y = -7
		b.carrier = Paper.bubble(size * 1.05) if look.get("bubbles", false) else Paper.balloon(Looks.colors_of(hue + 2)[0], size * 0.92)
		b.carrier.position = Vector3(0, b.letter.size * 0.55, -0.3)
		b.letter.add_child(b.carrier)
		b.letter.update(0)
		add_child(b.letter)
		floating.append(b)
		show_keys())

func celebrate() -> void:
	sounds.party()
	var garland := Node3D.new()
	var count := maxi(7, roundi(width / 1.1))
	for i in count:
		var u := (i + 0.5) / count
		var flag := Paper.Sheet.new().polygon(PackedVector2Array([Vector2(-0.36, 0), Vector2(0.36, 0), Vector2(0, -0.85)]), Looks.colors_of(i)[1], 0.03).done()
		flag.position = Vector3((u - 0.5) * width * 1.04, STAGE_HEIGHT / 2 - raised - 0.15 - sin(u * PI) * 0.75, -0.9)
		flag.rotation.z = -(u - 0.5) * 0.5
		garland.add_child(flag)
	garland.position.y = 2.5
	add_child(garland)
	var t := garland.create_tween()
	t.tween_method(func(k: float): garland.position.y = 2.5 * (1 - Looks.ease_back(k)), 0.0, 1.0, 0.6)
	t.tween_interval(2.4)
	t.tween_method(func(k: float): garland.position.y = 2.5 * Looks.ease_in(k), 0.0, 1.0, 0.4)
	t.tween_callback(garland.queue_free)
	var all := []
	for pair in Looks.PALETTE: all.append_array(pair)
	get_tree().create_timer(0.25).timeout.connect(func():
		for side in [-1, 1]: scraps.burst(Vector3(side * width * 0.42, Scenery.GROUND, 0), 110, all, 13, 0.4, 11))

func show_keys() -> void:
	var help := not floating.is_empty() and (quiet >= 6 or misses >= 2)
	var shown := SERIES if solved and solved % SERIES == 0 and floating.is_empty() else solved % SERIES
	keys.show_state(floating[0].letter.ch if floating else "", help, shown, not sounds.on)

## Makes the letters and the next theme ahead of time, a little in each frame, so nothing has to wait for them.
func _prepare() -> void:
	scenery.prepare(Looks.next(theme))
	if Engine.get_process_frames() % 2: return
	for i in 2:
		if Letter.font(Looks.LOOKS[theme if i == 0 else Looks.next(theme)].font).prepare(): return

func _process(dt: float) -> void:
	dt = minf(dt, 0.1)
	if floating: quiet += dt
	show_keys()
	var look: Dictionary = Looks.LOOKS[theme]
	_prepare()
	# Changes gently, so letters in the air do not jump when the theme does.
	sway += (look.sway - sway) * (1 - exp(-dt * 1.5))
	for b in floating:
		b.age += dt
		b.phase += dt * look.pace
		var rise := Looks.ease_out(minf(1, b.age / 1.6))
		b.letter.home = Vector3((b.slot - 2) * width / 5.3 + sin(b.phase * 0.5) * 0.15 * sway, -7 + (7 + HEIGHTS[b.slot]) * rise + sin(b.phase * 0.8) * 0.18 * sway, 0)
		b.letter.rotation.z = sin(b.phase * 0.7) * 0.05 * sway
		b.letter.update(dt)
	camera.position.y -= (camera.position.y + raised) * (1 - exp(-dt * 5))
