// The paper theatre: scenery, letters, scraps and motion. It knows no rules of the game.
export { Actor, FEET, colorsOf } from './actor.ts';
export { celebrate } from './celebration.ts';
export { addToStage, clock, frame, lift, removeFromStage, screenX, screenY, skip, stageInfo, start, under, view, whenResized } from './engine.ts';
export { CLEARS, EXITS, EXIT_NAMES, paperBalloon, paperBubble, pieces, slateBalloon, type Exit } from './exits.ts';
export { evenWidths, lineUp, lying, onPhone, standing } from './layout.ts';
export { LoadedTrain } from './loaded.ts';
export { after, calm, ease, tween } from './motion.ts';
export { cut, disc, polygon, sheet } from './paper.ts';
export { look, showScene } from './scenery.ts';
export { prop } from './prop.ts';
export { GROUND, NEON, sceneOf, sceneSvg, type SceneName } from './scenes.ts';
export { Row, cells, type Cell } from './row.ts';
export { burst } from './scraps.ts';
export { CHANNELS, audible, mix, play, silence, sound, speak, type Channel } from './sound.ts';
export { badge, setPale, sticker } from './sticker.ts';
