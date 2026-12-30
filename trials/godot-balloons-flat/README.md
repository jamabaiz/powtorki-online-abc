# Trial: balloons in fake 3D

The same game as [../godot-balloons](../godot-balloons/README.md), for an engine without 3D. Run `./shared.sh` once: it copies the files that both have in common.

- A letter is one square with `solid.gdshader`. For every pixel the shader follows a ray through the letter, which is only a map of distances from its edges. So it turns, falls apart and shines like a solid one.
- `tools/sdf.py` makes the maps in `data` and `data/places.gd` from the outlines of the web game.
- The scene is flat paper at different depths (`stage.gd`). Shadows of the balloons are painted by the shader in `paper.gd`.

Checks, pictures and exports work as in the other trial.
