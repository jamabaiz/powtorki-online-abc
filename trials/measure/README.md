# Speed readout for the trials

Shows the same numbers in the web game (`meter.ts`) and in the Godot trial (`../godot-balloons/meter.gd`), so they can be compared on a phone. The game itself is not changed: `apply.mjs` puts the readout into a copy of the repository.

```sh
git archive HEAD | tar x -C <empty folder>
node trials/measure/apply.mjs <that folder>
cd <that folder> && npm ci && npm run build
```

| On the screen | Meaning |
|---|---|
| klatek/s, klatka | Pictures a second and the time between them, over the last 10 s, as the program sees them |
| spóźnione | Pictures that came more than half a step late |
| procesor | Work of the game's main thread for one picture. In Godot it includes the commands for the graphics chip. In a browser another process gives those, so that part is missing: do not compare this line between the two |
| Jeden obraz 3D | The button Test draws many pictures in a row and waits until the graphics chip has finished them. The time of one, processor and graphics chip together, at the same two resolutions in both apps. **This one can be compared** |

Neither Android WebView nor Godot's OpenGL ES renderer is relied on for the time of the graphics chip alone: Godot 4.8 reads it only from desktop OpenGL.

In a browser the Godot trial shows the readout when its address ends with `?pomiar`. The build of the web game above can lie in a folder of its own on the same site: it keeps its progress apart from the real game. For a fair comparison use the same browser and the same size of window.

Both start with 60 pictures a second and 1.5 dots for a CSS pixel, as the web game has. Godot keeps to 60 with a timer (`Engine.max_fps`), the web game by leaving out refreshes of the screen.
