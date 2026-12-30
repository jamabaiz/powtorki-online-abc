#!/bin/sh
# Copies what both versions have in common from ../godot-balloons. Run it once before opening this project.
cd "$(dirname "$0")" && f=../godot-balloons
cp $f/looks.gd $f/keys.gd $f/sounds.gd . && cp -r $f/sounds $f/voice $f/ui . && cp $f/data/room.res $f/data/OFL.txt data/
