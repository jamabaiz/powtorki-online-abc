// For reviews and tests, at the address with ?review at the end: shows any motion or theme at once. Visitors never load it.
import type { Step } from '@abc/shared/core/album.ts';
import { THEMES } from '@abc/shared/core/themes.ts';
import { letterWidth } from '@abc/shared/letters/letter.ts';
import { dropTile, party } from '@abc/shared/page/goal.ts';
import { common } from '@abc/shared/page/text.ts';
import { CLEARS, EXIT_NAMES, GROUND, pieces, play, screenX, screenY, sound, stageInfo, type Actor } from '@abc/shared/theatre/index.ts';
import type { Mode } from '../core/modes.ts';
import { albums } from './modes.ts';
import { backstage as b, useTheme } from './play.ts';
import { ui } from './text.ts';

let startGame: (mode: Mode) => void, leaveGame: () => void;
const demos: Record<string, () => void> = {
  ...Object.fromEntries(THEMES.map((t) => [`${ui.modes.balloons}: ${common.themes[t]}`, () => { if (b.mode !== 'balloons') startGame('balloons'); useTheme(t); }])),
  [ui.miss]: () => demo((a) => a.miss()),
  ...Object.fromEntries(EXIT_NAMES.map((n) => [ui.exits[n], () => demo((a) => b.leave(a, n), CLEARS[n])])),
  [ui.celebration]: party,
  ...Object.fromEntries(THEMES.map((t) => [common.themes[t], () => { if (!b.mode) startGame('letters'); useTheme(t); }])),
  [ui.tile]: () => skip(false),
  [ui.picture]: () => skip(true),
  [ui.forget]: () => { albums.forget(); leaveGame(); },
};
/** Finishes tasks at once, up to the next tile or to the end of the picture. */
function skip(whole: boolean) {
  if (!b.round || !b.goal.album?.current) { if (!b.goal.album?.current) startGame('letters'); if (b.goal.album!.current) b.later(1.6, () => skip(whole)); return; }
  let step: Step;
  do { step = b.goal.album.advance(); if (whole && step.tile !== undefined && step.picture === undefined) dropTile(step.tile); } while (whole ? step.picture === undefined : step.tile === undefined);
  b.goal.save();
  if (step.picture === undefined) return b.goal.uncover(step.tile!);
  b.drop();
  b.goal.finishPicture(step.tile!, step.picture);
}
function demo(act: (a: Actor) => void, gone = 0) {
  const a = b.round?.actors[0];
  if (b.mode !== 'letters' || !a?.root.visible) { if (b.mode !== 'letters') startGame('letters'); return b.later(1.6, () => demo(act, gone)); }
  act(a);
  if (gone) { b.drop(false); b.later(gone, b.next); }
}

/** Opens the panel. `start` and `leave` are the ways of the website into a mode and out of it. */
export function openReview(start: typeof startGame, leave: typeof leaveGame) {
  [startGame, leaveGame] = [start, leave];
  const panel = document.querySelector<HTMLElement>('#review')!, list = panel.querySelector('div')!;
  panel.hidden = false;
  list.innerHTML = Object.keys(demos).map((n) => `<button>${n}</button>`).join('');
  list.addEventListener('click', (e) => { const button = (e.target as HTMLElement).closest('button'); if (button) { play.unlock(); demos[button.textContent!]!(); button.blur(); } });
}

const edge = (a: Actor, side: number) => screenX(a.home.x + (side * letterWidth(a.ch) * a.size) / 2);
declare global { interface Window { game: unknown } }
window.game = {
  demos, wanted: b.wanted, stage: stageInfo,
  solved: () => b.goal.solved, theme: () => sound.theme, lastExit: () => b.lastExit, balloonTheme: () => b.balloonTheme,
  dresses: () => b.floating.map(({ actor: { dress } }) => `${dress.font?.name} ${dress.finish}`),
  /** Where the task begins and ends on the screen. */
  edges: () => b.round && { left: edge(b.round.actors[0]!, -1), right: edge(b.round.actors.at(-1)!, 1) },
  /** Where the first letter begins and ends, from the top of the screen, from 0 to 1. */
  heights: () => { const a = b.round?.actors[0]; return a && { top: (1 - screenY(a.home.y + 1.05 * a.size)) / 2, bottom: (1 - screenY(a.home.y + 0.05 * a.size)) / 2 }; },
  /** The middles of the lines under hidden letters, on the screen. */
  pegs: () => b.round?.pegs.map((p) => screenX(p.position.x)) ?? [],
  /** How far from the top of the screen letters stand, from 0 to 1. */
  ground: () => (1 - screenY(GROUND)) / 2,
  /** From where to where each solid of each piece reaches, back to front. */
  cuts: (ch: string) => pieces(ch).map((p) => p.parts.filter((s) => s.geometry.attributes.position!.count).map(({ geometry }) => { geometry.computeBoundingBox(); return [geometry.boundingBox!.min.z, geometry.boundingBox!.max.z]; })),
};
