# A small Godot for the balloons

The engine of the two trials, built from the sources of Godot 4.8 without what they do not use, and a way to put it on a hosting that compresses only text. The steps follow [How to minify Godot's build size](https://popcar.bearblog.dev/how-to-minify-godots-build-size/).

| What a visitor downloads, 2026-12-30 | Engine | Game | Everything |
|---|---|---|---|
| First trial on Jan's hosting, which sends .wasm and .pck as they are | 32.0 MB | 6.1 MB | 38.2 MB |
| `../godot-balloons`, real 3D | 2.69 MB | 0.69 MB | 3.5 MB |
| `../godot-balloons-flat`, fake 3D, `disable_3d=yes` | 2.62 MB | 0.97 MB | 3.7 MB |

Leaving 3D out of the engine saves only 0.07 MB once the unused classes are gone.

| File | What it is for |
|---|---|
| `flags` | Options of the build |
| `classes.gd`, `profile.py` | List the classes that are left out |
| `pack.py`, `unpack.js` | Pack an export with Brotli, and unpack it in the browser. With `?pomiar` in the address the game shows its speed, and `?pomiar&bez-limitu` starts it without the limit of 60 pictures |

## Build

    godot --headless -s classes.gd -- classes.txt
    python3 profile.py classes.txt 3d 3d.gdbuild        # or 2d
    # in the sources of Godot 4.8-stable, with Emscripten 6.0.12 and the Python modules scons and zstandard:
    scons $(cat flags) build_profile=3d.gdbuild         # for 2d also: disable_3d=yes

Put the zip from `bin/` into `build/3d.zip` or `build/2d.zip` here; the export presets of the trials look for it there. After the export:

    python3 pack.py ../godot-balloons/build/web <folder of the npm package brotli-dec-wasm> <result>

`pack.py` needs the Python module brotli. Browsers that cannot unpack Brotli themselves load a 0.1 MB unpacker first.

## Android

    scons platform=android arch=arm64 swappy=no vulkan=no build_profile=3d.gdbuild <flags without the web ones>
    cd platform/android/java && ./gradlew generateGodotTemplates    # needs scons on the PATH

Put `bin/android_release.apk` into `build/3d.apk` or `build/2d.apk` here. The app takes 10.5 MB in both versions, and 32.3 MB with the official engine.

## Good to know

- `brotli=no` means no WOFF2 fonts and no default font: fonts must be real TTF files, and `gui/theme/custom_font` must be set.
- With `disable_3d`, QuadMesh and the other ready-made meshes are gone.
- For Android, `vulkan=no` needs a one-line fix: in `display_server_android.cpp`, `free_vulkan_global_context()` must stand inside `#ifdef VULKAN_ENABLED`.
