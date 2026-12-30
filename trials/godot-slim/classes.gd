## godot --headless -s classes.gd -- <classes.txt>: every class of the engine, its parent and the part it belongs to.
extends SceneTree
func _init():
	var f := FileAccess.open(OS.get_cmdline_user_args()[0], FileAccess.WRITE)
	for c in ClassDB.get_class_list(): f.store_line("%s %s %d" % [c, ClassDB.get_parent_class(c), ClassDB.class_get_api_type(c)])
	quit()
