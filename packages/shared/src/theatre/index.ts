// The paper theatre: scenery, letters, scraps and motion. It knows no rules of the game.
export { Actor, colorsOf } from './actor.ts';
export { celebrate } from './celebration.ts';
export { addToStage, frame, lift, removeFromStage, screenX, screenY, stageInfo, start, view, whenResized } from './engine.ts';
export { CLEARS, EXITS, EXIT_NAMES, paperBalloon, paperBubble, pieces, type Exit } from './exits.ts';
export { lineUp, lying, onPhone, standing } from './layout.ts';
export { after, ease, tween } from './motion.ts';
export { cut, polygon } from './paper.ts';
export { look, showScene } from './scenery.ts';
export { GROUND, NEON, SCENES, sceneOf, sceneSvg, skyline, type SceneName } from './scenes.ts';
export { burst } from './scraps.ts';
export { play, sound, speak } from './sound.ts';
export { sticker } from './sticker.ts';
