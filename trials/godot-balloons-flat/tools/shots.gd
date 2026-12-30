## Plays the game by itself and saves pictures of every theme into the folder given after `--`.
extends Node

func _ready() -> void:
	var to: String = OS.get_cmdline_user_args()[0]
	var game: Node = load("res://main.tscn").instantiate()
	game.get_node(".").keys.touch = true
	add_child(game)
	# Draws only what is saved. Needs --fixed-fps 60, and must go if the game gets GPU particles.
	RenderingServer.render_loop_enabled = false
	for theme in Looks.THEMES:
		if theme != game.theme: game.change_theme(theme)
		await get_tree().create_timer(4).timeout
		await save(to.path_join(theme + ".png"))
		game.press(game.floating[1].letter.ch)
		await get_tree().create_timer(0.4).timeout
		await save(to.path_join(theme + "-hit.png"))
	get_tree().quit()

func save(path: String) -> void:
	RenderingServer.render_loop_enabled = true
	for i in 5: await RenderingServer.frame_post_draw
	RenderingServer.render_loop_enabled = false
	get_viewport().get_texture().get_image().save_png(path)
