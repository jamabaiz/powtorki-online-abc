## Effects, voices and music, each on a bus of its own.
class_name Sounds extends Node

const VOICES := 3
var effects: Array[AudioStreamPlayer] = []
var voices: Array[AudioStreamPlayer] = []
var music := AudioStreamPlayer.new()
var turn := 0
var on := true
var theme := "pastoral"
var hush: Tween

func _init() -> void:
	for name in ["Effects", "Voice", "Music"]:
		AudioServer.add_bus()
		AudioServer.set_bus_name(AudioServer.bus_count - 1, name)
	AudioServer.set_bus_volume_db(AudioServer.get_bus_index("Music"), linear_to_db(0.25))
	for i in 8: effects.append(_player("Effects"))
	add_child(music)
	music.bus = "Music"

func _player(bus: String) -> AudioStreamPlayer:
	var p := AudioStreamPlayer.new()
	p.bus = bus
	add_child(p)
	return p

func toggle() -> void:
	on = not on
	AudioServer.set_bus_mute(0, not on)

func play_music(of: String) -> void:
	theme = of
	var stream: AudioStreamOggVorbis = load("res://sounds/music_%s.ogg" % of)
	stream.loop = true
	music.stream = stream
	music.play()

func effect(name: String) -> void:
	turn = (turn + 1) % effects.size()
	effects[turn].stream = load("res://sounds/%s.wav" % name)
	effects[turn].play()
func hit(step: int) -> void: effect("hit_%s_%d" % [theme, step % 7])
func party() -> void: effect("party_disco" if theme == "disco" else "party")

## A quick child hears each letter to its end: the older ones go on, a little quieter, under the newest.
func say(ch: String) -> void:
	await get_tree().create_timer(0.1).timeout
	voices = voices.filter(func(v): return is_instance_valid(v) and v.playing)
	while voices.size() >= VOICES: voices.pop_front().queue_free()
	for v in voices: v.volume_db = linear_to_db(0.6)
	var p := _player("Voice")
	p.stream = load("res://voice/%s.mp3" % ch.to_lower())
	p.play()
	p.finished.connect(p.queue_free)
	voices.append(p)
	# The music steps back while a voice speaks.
	if hush: hush.kill()
	hush = create_tween()
	hush.tween_property(music, "volume_db", linear_to_db(0.3), 0.15)
	hush.tween_interval(p.stream.get_length())
	hush.tween_property(music, "volume_db", 0.0, 0.8)
