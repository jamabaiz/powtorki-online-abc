# Trial: balloons in Godot

The balloons of the letters game, rebuilt in Godot 4.8 (GDScript, Compatibility renderer) to compare it with the web version. It is not part of the game and is in no release.

What is in it: five balloons with Polish letters, the four themes with their fonts, materials and exits, voices, effects, music, the garland, the hint and the keyboard for a phone. Left out: the menu, other modes, English, letters with marks, the parent screen and volume sliders. The palette button turns to the next theme.

| File | What it holds |
|---|---|
| `game.gd` | Rules, balloons and the stage |
| `letter.gd` | A letter: its material and the ways it leaves |
| `letter_set.gd` | Makes the solid letters from outlines, a tenth of the data of finished meshes |
| `scenery.gd`, `paper.gd`, `scraps.gd` | The paper scene and what flies in it |
| `looks.gd` | Colours and numbers of the themes |
| `keys.gd`, `sounds.gd` | The screen keyboard, and everything heard |
| `data`, `sounds` | Shapes, light, music and effects, exported from the web game by `tools/bake.js` and `tools/convert.gd` |

## Run and check

    godot --path .
    godot --headless --fixed-fps 60 res://tools/check.tscn

The first time, run `godot --headless --import`. The check plays 45 hits with the rules of the game. `res://tools/shots.tscn` saves pictures of every theme: give it `--fixed-fps 60` and, after `--`, a folder.

## Export

The web and Android exports use a small engine built for them: run `../godot-slim/build.sh` first, see [../godot-slim](../godot-slim/README.md).

    godot --headless --export-release Web build/web/index.html
    godot --headless --export-release Android build/literki-godot-test.apk

Android needs the SDK with build-tools 36.1.0, Java 17 or newer, and the key in `GODOT_ANDROID_KEYSTORE_RELEASE_PATH`, `_USER` and `_PASSWORD`.

The Android app also shows a readout of speed, see [../measure](../measure/README.md). On a computer: start the game with `-- --meter`.

## What turned up

- This renderer adds lights with shadows in a second pass, after the conversion to sRGB, which burns out bright colours. `paper.gd` works around it.
- By default, web exports play only finished sounds, not ones made while playing (docs of Godot, "Audio playback"), so music and effects are files. The music is a loop of 16 bars instead of an endless tune.
- The room mirrored in the letters is sampled in the shader. The sky of this renderer looked darker than the light in the web game.

Letter shapes: SIL OFL 1.1 (`data/OFL.txt`, `ui/OFL.txt`). Voices: CC BY-NC 4.0 (`voice/LICENSE.txt`).
