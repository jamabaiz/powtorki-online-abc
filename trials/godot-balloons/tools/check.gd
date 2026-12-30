## Plays 45 hits with the rules of the game and checks what the child would see. Exits with 1 when something is wrong.
extends Node

var failed := 0

func check(what: String, good: bool) -> void:
	if good: return
	failed += 1
	print("FAILED: ", what)

func _ready() -> void:
	var game: Node = load("res://main.tscn").instantiate()
	game.keys.touch = true
	add_child(game)
	RenderingServer.render_loop_enabled = false
	await get_tree().create_timer(3.5).timeout
	check("five balloons at the start", game.floating.size() == 5)
	var wrong := ""
	for ch in game.LETTERS: if not ch in game.letters: wrong = ch
	game.press(wrong)
	check("a wrong key pops nothing", game.solved == 0 and game.misses == 1)
	game.press(wrong)
	check("two wrong keys bring the hint", game.keys.hint and game.keys.wanted == game.floating[0].letter.ch)
	var seen := [game.theme]
	for hit in 45:
		var waited := 0.0
		while (game.floating.is_empty() or game.floating[0].age < 0.35) and waited < 8:
			await get_tree().create_timer(0.1).timeout
			waited += 0.1
		check("a balloon comes after hit %d" % hit, waited < 8)
		var texts: Array = game.floating.map(func(b): return b.letter.ch)
		for t in texts: check("no letter twice", texts.count(t) == 1)
		check("no balloon too many", game.floating.size() <= game.left())
		game.press(texts[0])
		check("hit %d counts" % hit, game.solved == hit + 1)
		if game.solved % 10 == 0: check("nothing is left at the end of a series", game.floating.is_empty() and game.coming == 0)
		if seen[-1] != game.theme: seen.append(game.theme)
		await get_tree().create_timer(0.3).timeout
	check("all themes in order", seen == ["pastoral", "disco", "space", "underwater", "pastoral"])
	await get_tree().create_timer(4).timeout
	var letters := game.get_children().filter(func(n): return n is Letter)
	check("letters that left are gone", letters.size() == game.floating.size())
	print("checked: %d hits, themes %s, %d nodes, %d wrong" % [game.solved, seen, get_tree().get_node_count(), failed])
	get_tree().quit(1 if failed else 0)
