#!/usr/bin/env bash
# Builds the small Godot from nothing, on Linux: fetches the tools and sources in fixed versions, checks them, and compiles.
#
#   ./build.sh web            the engine for browsers       -> build/3d.zip
#   ./build.sh android        the engine for Android        -> build/3d.apk
#   ./build.sh game           the balloons for a hosting    -> build/site  (needs the engine for browsers)
#
# A second word, 2d, does the same for the engine without 3D and for ../godot-balloons-flat.
# Everything fetched goes to ~/.cache/godot-slim, or to the folder in $WORK: about 3.5 GB, and 3 GB more for Android.
# What is there already is not fetched again. To start afresh, delete that folder.
set -euo pipefail

GODOT=4.8
EMSCRIPTEN=6.0.12          # the version that Godot 4.8 was tried with
NDK=29.0.14206865          # these three are asked for in platform/android/java/app/config.gradle
BUILD_TOOLS=36.1.0
PLATFORM=android-36
SOURCES_SHA512=759ffe8910d93e2c06f32019ae88ccaf71992e06cd6da8dbad331b7213533e99e91309a8e4954850a0b56bef052ce74a6758e7ee1fe9ceae02947a77c404938f
EDITOR_SHA512=3b56f9fe8f0ea24c9af9ed820d6f7897664aef4aa0fba5fa8cfc2ed6022782bba1a7a1ca69b940e680b0e942b3e154c651db1609c9eb9c96f31f2fad8352193b

here=$(cd "$(dirname "$0")" && pwd)
work=${WORK:-$HOME/.cache/godot-slim}
what=${1:-} kind=${2:-3d}
jobs=${JOBS:-$(nproc)}
[[ $what =~ ^(web|android|game)$ && $kind =~ ^(2d|3d)$ ]] || { sed -n '2,11s/^# \{0,1\}//p' "$0"; exit 1; }
mkdir -p "$work" "$here/build"

say() { printf '\n== %s\n' "$*"; }
need() { for t in "$@"; do command -v "$t" >/dev/null || { echo "Missing on this computer: $t"; exit 1; }; done; }
# fetch <address> <file> [sha512]: a half-fetched file never gets the final name.
fetch() {
  [ -f "$work/$2" ] && return
  curl -fL --retry 4 -o "$work/$2.part" "$1"
  [ -z "${3:-}" ] || echo "$3  $work/$2.part" | sha512sum -c --quiet
  mv "$work/$2.part" "$work/$2"
}
need curl tar xz unzip patch python3

release=https://github.com/godotengine/godot/releases/download/$GODOT-stable
python=$work/python/bin/python
if [ ! -x "$work/python/bin/scons" ]; then
  say "Python tools"
  python3 -m venv "$work/python"
  "$python" -m pip install -q scons==4.11.1 zstandard==0.26.0 brotli==1.2.1
fi
export PATH=$work/python/bin:$PATH

editor=$work/Godot_v$GODOT-stable_linux.x86_64
if [ ! -x "$editor" ]; then
  say "Godot $GODOT, the ready-made editor"
  fetch "$release/$(basename "$editor").zip" editor.zip $EDITOR_SHA512
  unzip -qo "$work/editor.zip" -d "$work"
fi

sources() {
  src=$work/source-$kind
  if [ ! -f "$src/.patched" ]; then
    say "Sources of Godot $GODOT"
    fetch "$release/godot-$GODOT-stable.tar.xz" source.tar.xz $SOURCES_SHA512
    rm -rf "$src"; mkdir "$src"
    tar xf "$work/source.tar.xz" -C "$src" --strip-components 1
    patch -d "$src" -p1 < "$here/android-no-vulkan.patch"
    touch "$src/.patched"
  fi
  say "Classes that are left out"
  "$editor" --headless -s "$here/classes.gd" -- "$work/classes.txt" >/dev/null
  python3 "$here/profile.py" "$work/classes.txt" "$kind" "$work/$kind.gdbuild"
  mapfile -t options < <(grep -v '^#' "$here/flags" | grep .)
  options+=("build_profile=$work/$kind.gdbuild" progress=no "-j$jobs")
  [ "$kind" = 3d ] || options+=(disable_3d=yes)
}

case $what in
web)
  if [ ! -f "$work/emsdk/.ready" ]; then
    say "Emscripten $EMSCRIPTEN"
    fetch "https://github.com/emscripten-core/emsdk/archive/refs/tags/$EMSCRIPTEN.tar.gz" emsdk.tar.gz
    rm -rf "$work/emsdk"; mkdir "$work/emsdk"
    tar xf "$work/emsdk.tar.gz" -C "$work/emsdk" --strip-components 1
    "$work/emsdk/emsdk" install $EMSCRIPTEN
    "$work/emsdk/emsdk" activate $EMSCRIPTEN
    touch "$work/emsdk/.ready"
  fi
  sources
  # shellcheck disable=SC1091
  source "$work/emsdk/emsdk_env.sh" >/dev/null 2>&1
  say "Compiling for browsers"
  cd "$src"
  scons platform=web threads=no use_closure_compiler=yes javascript_eval=no "${options[@]}"
  cp bin/godot.web.template_release.wasm32.nothreads.zip "$here/build/$kind.zip"
  say "Done: $here/build/$kind.zip"
  ;;
android)
  need java
  export ANDROID_HOME=${ANDROID_HOME:-$work/android}
  if [ ! -d "$ANDROID_HOME/ndk/$NDK" ] || [ ! -d "$ANDROID_HOME/build-tools/$BUILD_TOOLS" ] || [ ! -d "$ANDROID_HOME/platforms/$PLATFORM" ]; then
    say "Android SDK. Google asks you to accept its licences here."
    tools=$ANDROID_HOME/cmdline-tools/latest
    if [ ! -x "$tools/bin/sdkmanager" ]; then
      fetch https://dl.google.com/android/repository/commandlinetools-linux-17093898_latest.zip android-tools.zip
      mkdir -p "$ANDROID_HOME/cmdline-tools"
      unzip -qo "$work/android-tools.zip" -d "$ANDROID_HOME/cmdline-tools"
      mv "$ANDROID_HOME/cmdline-tools/cmdline-tools" "$tools"
    fi
    "$tools/bin/sdkmanager" --sdk_root="$ANDROID_HOME" "ndk;$NDK" "build-tools;$BUILD_TOOLS" "platforms;$PLATFORM"
  fi
  sources
  say "Compiling for Android"
  cd "$src"
  scons platform=android arch=arm64 swappy=no "${options[@]}"
  cd platform/android/java
  # The servers with the Java libraries sometimes turn a request away, and what has arrived is kept.
  for try in 1 2 3; do ./gradlew generateGodotTemplates -q && break; [ $try -lt 3 ]; sleep 20; done
  cp "$src/bin/android_release.apk" "$here/build/$kind.apk"
  say "Done: $here/build/$kind.apk"
  ;;
game)
  [ -f "$here/build/$kind.zip" ] || { echo "First: ./build.sh web $kind"; exit 1; }
  project=$here/../godot-balloons
  [ "$kind" = 3d ] || { project=$here/../godot-balloons-flat; sh "$project/shared.sh"; }
  if [ ! -d "$work/unpacker" ]; then
    fetch https://registry.npmjs.org/brotli-dec-wasm/-/brotli-dec-wasm-2.3.2.tgz unpacker.tgz e47fa4f1e54b20963a078a253761cff50cc903172995fd2357b9969e4a71bce49e504f4da60ddd436a602e7df46bd31414736ba358929ad76ee9535d95bf9323
    mkdir "$work/unpacker"
    tar xf "$work/unpacker.tgz" -C "$work/unpacker" --strip-components 1
  fi
  say "Export"
  rm -rf "$project/build/web" "$here/build/site"; mkdir -p "$project/build/web"
  "$editor" --headless --path "$project" --import >/dev/null 2>&1 || true
  "$editor" --headless --path "$project" --export-release Web build/web/index.html
  "$python" "$here/pack.py" "$project/build/web" "$work/unpacker" "$here/build/site"
  say "Done: put the contents of $here/build/site into a folder on the hosting"
  ;;
esac
