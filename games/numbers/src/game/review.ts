// For tests, at the address with ?review at the end. Visitors never load it.
import * as THREE from 'three';
import { letterWidth } from '@abc/shared/letters/letter.ts';
import { clock, screenX, screenY, skip, sound, stageInfo } from '@abc/shared/theatre/index.ts';
import { backstage as b, wanted } from './play.ts';

const at = ({ x, y }: { x: number; y: number }) => [((screenX(x) + 1) / 2) * innerWidth, ((1 - screenY(y)) / 2) * innerHeight];
declare global { interface Window { numbers: unknown } }
window.numbers = {
  wanted, skip, clock, theme: () => sound.theme, stage: stageInfo, task: () => (b.open ? b.session.task : null), hint: () => b.session.hint, given: () => b.session.given, solved: () => b.goal.solved,
  /** Things on the stage: where they are, how large, and which number they have. */
  things: () => b.board?.things.map(({ picture, number, mesh: { position, scale } }) => ({ picture, number, x: position.x, y: position.y, size: scale.x, at: at(position) })),
  food: () => b.board?.given.map((f) => at(f.mesh.position)),
  /** What each row covers, in pixels. */
  rows: () => b.board?.rows.map(({ bounds: { left, right, top, bottom } }) => [at({ x: left, y: top }), at({ x: right, y: bottom })].flat()),
  /** Where the outermost letters end on the screen, from -1 to 1. */
  edges: () => {
    const all = b.board!.rows.flatMap((r) => r.actors).map((a) => [a.root.getWorldPosition(new THREE.Vector3()).x, (letterWidth(a.ch) * a.size) / 2] as const);
    return { left: screenX(Math.min(...all.map(([x, half]) => x - half))), right: screenX(Math.max(...all.map(([x, half]) => x + half))) };
  },
};
