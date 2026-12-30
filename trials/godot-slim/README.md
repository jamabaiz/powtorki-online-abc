# A small Godot for the balloons

The engine of the two trials, built from the sources of Godot 4.8 without what they do not use, and a way to put it on a hosting that compresses only text. The steps follow [How to minify Godot's build size](https://popcar.bearblog.dev/how-to-minify-godots-build-size/).

| What a visitor downloads, 2026-12-30 | Engine | Game | Everything |
|---|---|---|---|
| First trial on Jan's hosting, which sends .wasm and .pck as they are | 32.0 MB | 6.1 MB | 38.2 MB |
| `../godot-balloons`, real 3D | 2.69 MB | 0.69 MB | 3.5 MB |
| `../godot-balloons-flat`, fake 3D, `disable_3d=yes` | 2.62 MB | 0.97 MB | 3.7 MB |

Leaving 3D out of the engine saves only 0.07 MB once the unused classes are gone.

## Build

On Linux, with `curl`, `python3`, `patch`, `unzip` and `xz`, and Java 17 or newer for Android:

    ./build.sh web        # the engine for browsers, about 10 minutes on four cores
    ./build.sh game       # the balloons on that engine, ready for a hosting: build/site
    ./build.sh android    # the engine for Android, about 12 minutes

The script fetches Godot, Emscripten and the Android tools in fixed versions, builds, and leaves the result in `build/`, where the export presets of the trials look for it. With `2d` as a second word it does the same for the engine without 3D.

For the Android app, after `./build.sh android`: open `../godot-balloons` in the editor of Godot 4.8 and choose Project > Export > Android. The editor has to know where the Android SDK and a signing key are (Editor Settings > Export > Android).

## Change

| To | Edit |
|---|---|
| put something back into the engine, such as physics | `flags`, each option has a comment. New kinds of nodes also go into the list in `profile.py`, or the game stops with an unknown class |
| take a newer Godot | the versions and checksums at the top of `build.sh`. The release page of Godot has the checksums, `SHA512-SUMS.txt`. The versions of the Android tools stand in `platform/android/java/app/config.gradle` in the sources |
| use it for another game | `project` in `build.sh`, and `custom_template/release` in the export preset of that game |

| File | What it is for |
|---|---|
| `build.sh` | All steps |
| `flags` | Options of the engine |
| `classes.gd`, `profile.py` | List the classes that are left out |
| `android-no-vulkan.patch` | The only change to the sources of Godot |
| `pack.py`, `unpack.js` | Pack an export with Brotli, and unpack it in the browser. With `?pomiar` in the address the game shows its speed, and `?pomiar&bez-limitu` starts it without the limit of 60 pictures |

The hosting sends `.wasm` and `.pck` files as they are, so `pack.py` stores them packed. Browsers that cannot unpack Brotli themselves load a 0.1 MB unpacker first. The app for Android takes 10.5 MB, and 32.3 MB with the official engine.

## Good to know

- `brotli=no` means no WOFF2 fonts and no default font: fonts must be real TTF files, and `gui/theme/custom_font` must be set.
- With `disable_3d`, QuadMesh and the other ready-made meshes are gone.
