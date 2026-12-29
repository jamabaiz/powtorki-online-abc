// For reviews and tests, at the address with ?review at the end: shows any motion or theme at once. Visitors never load it.
import type { Step } from '../core/album.ts';
import { THEMES } from '../core/themes.ts';
import { letterWidth } from '../letters/letter';
import { CLEARS, EXIT_NAMES, GROUND, pieces, play, screenX, screenY, stageInfo, type Actor } from '../theatre/index.ts';
import { dropTile, forget } from './album.ts';
import { leaveGame, startGame } from './menu.ts';
import { backstage as b, party, useTheme } from './play.ts';
import { ui } from './text.ts';

const demos: Record<string, () => void> = {
  ...Object.fromEntries(THEMES.map((t) => [`${ui.modes.balloons}: ${ui.themes[t]}`, () => { if (b.mode !== 'balloons') startGame('balloons'); useTheme(t); }])),
  [ui.miss]: () => demo((a) => a.miss()),
  ...Object.fromEntries(EXIT_NAMES.map((n) => [ui.exits[n], () => demo((a) => b.leave(a, n), CLEARS[n])])),
  [ui.celebration]: party,
  ...Object.fromEntries(THEMES.map((t) => [ui.themes[t], () => { if (!b.mode) startGame('letters'); useTheme(t); }])),
  [ui.tile]: () => skip(false),
  [ui.picture]: () => skip(true),
  [ui.forget]: () => { forget(); leaveGame(); },
};
/** Finishes tasks at once, up to the next tile or to the end of the picture. */
function skip(whole: boolean) {
  if (!b.round || !b.album?.current) { if (!b.album?.current) startGame('letters'); if (b.album!.current) b.later(1.6, () => skip(whole)); return; }
  let step: Step;
  do { step = b.album.advance(); if (whole && step.tile !== undefined && step.picture === undefined) dropTile(step.tile); } while (whole ? step.picture === undefined : step.tile === undefined);
  b.save();
  if (step.picture === undefined) return b.uncover(step.tile!);
  b.drop();
  b.finishPicture(step.tile!, step.picture);
}
function demo(act: (a: Actor) => void, gone = 0) {
  const a = b.round?.actors[0];
  if (b.mode !== 'letters' || !a?.root.visible) { if (b.mode !== 'letters') startGame('letters'); return b.later(1.6, () => demo(act, gone)); }
  act(a);
  if (gone) { b.drop(false); b.later(gone, b.next); }
}

const panel = document.querySelector<HTMLElement>('#review')!, list = panel.querySelector('div')!;
panel.hidden = false;
list.innerHTML = Object.keys(demos).map((n) => `<button>${n}</button>`).join('');
list.addEventListener('click', (e) => { const button = (e.target as HTMLElement).closest('button'); if (button) { play.unlock(); demos[button.textContent!]!(); button.blur(); } });

const edge = (a: Actor, side: number) => screenX(a.home.x + (side * letterWidth(a.ch) * a.size) / 2);
declare global { interface Window { game: unknown } }
window.game = {
  demos, wanted: b.wanted, stage: stageInfo,
  solved: () => b.solved, lastExit: () => b.lastExit, balloonTheme: () => b.balloonTheme,
  dresses: () => b.floating.map(({ actor: { dress } }) => `${dress.font?.name} ${dress.finish}`),
  /** Where the task begins and ends on the screen. */
  edges: () => b.round && { left: edge(b.round.actors[0]!, -1), right: edge(b.round.actors.at(-1)!, 1) },
  /** How far from the top of the screen letters stand, from 0 to 1. */
  ground: () => (1 - screenY(GROUND)) / 2,
  /** From where to where each solid of each piece reaches, back to front. */
  cuts: (ch: string) => pieces(ch).map((p) => p.parts.filter((s) => s.geometry.attributes.position!.count).map(({ geometry }) => { geometry.computeBoundingBox(); return [geometry.boundingBox!.min.z, geometry.boundingBox!.max.z]; })),
};
