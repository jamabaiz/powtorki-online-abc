// A row of letters, digits and signs, some of which the child fills in.
import * as THREE from 'three';
import type { Area } from '../page/area.ts';
import { letterWidth } from '../letters/letter.ts';
import { Actor, FEET, colorsOf } from './actor.ts';
import { addToStage, removeFromStage } from './engine.ts';
import { CLEARS, EXITS, type Exit } from './exits.ts';
import { lineUp } from './layout.ts';
import { calm, ease, tween } from './motion.ts';
import { cut, sheet } from './paper.ts';
import { GROUND } from './scenes.ts';
import { burst } from './scraps.ts';

const { sin, max, min, PI } = Math;
/** `blank` is an unpainted letter to write over, `ready` a painted one to find on the keyboard, `box` an empty place, `frame` a box that holds something else than a letter, and `given` is there from the start. */
export interface Cell { ch: string; as: 'given' | 'blank' | 'ready' | 'box' | 'frame' }
const boxed = ({ as }: Cell) => as === 'box' || as === 'frame';
export const cells = (text: string, as: Cell['as'] = 'given'): Cell[] => [...text].map((ch) => ({ ch, as }));
/** All boxes are equally wide, so an empty one does not give away what belongs there. */
const BOX = 0.92;
/** The white and navy paper around a letter, for a letter of the height 1. */
const OUTLINE = 0.08;
/** The middle of a box above the feet of its letter, and how far it reaches from there. */
const BOX_MIDDLE = 0.5 + FEET, BOX_REACH = 0.6;
/** The colour of the box that comes next. */
const NEXT = '#ffb400';
interface Box { frame: THREE.Group; rim: THREE.Mesh; shake: number }
export class Row {
  actors: Actor[];
  private boxes: (Box | undefined)[];
  /** The places that the child fills, in order. */
  private open: number[];
  private clock = 0;
  private waiting = -1;
  /** `inside` puts the row in something that moves. */
  constructor(private cells: Cell[], private hue: number, private inside?: (o: THREE.Object3D) => void) {
    this.actors = cells.map(({ ch, as }, i) => new Actor(ch, hue + i, as !== 'blank'));
    this.boxes = cells.map((cell) => {
      if (!boxed(cell)) return undefined;
      const frame = new THREE.Group(), rim = cut(sheet(BOX * 1.04, 2 * BOX_REACH, 0.2, 0.09), cell.as === 'frame' ? NEXT : '#ffffff', 0.05), inner = cut(sheet(BOX, 1.16, 0.18), '#f3edff', 0.02);
      frame.add(rim, inner);
      frame.scale.setScalar(0.001);
      addToStage(frame);
      return { frame, rim, shake: 0 };
    });
    this.open = cells.flatMap(({ as }, i) => (as === 'given' || as === 'frame' ? [] : [i]));
    if (inside) { this.actors.forEach((a) => inside(a.root)); this.boxes.forEach((b) => b && inside(b.frame)); }
  }
  /** Fits the row into a place whose middle is at `x` and whose lower edge is at `y`. */
  place(x: number, y: number, width: number, height: number, z = 0) {
    const { size, feet, xs } = lineUp(this.cells.map((c) => c.ch).join(''), height, width, this.cells.map((c) => (boxed(c) ? BOX : letterWidth(c.ch))));
    this.size = size;
    const reach = this.cells.map((c) => (boxed(c) ? BOX * 0.52 : letterWidth(c.ch) / 2 + OUTLINE) * size), tall = this.cells.map((c) => (boxed(c) ? BOX_REACH : 0.5 + OUTLINE)), low = y + feet - GROUND;
    this.bounds = { left: x + min(...xs.map((c, i) => c - reach[i]!)), right: x + max(...xs.map((c, i) => c + reach[i]!)), bottom: low + (BOX_MIDDLE - max(...tall)) * size, top: low + (BOX_MIDDLE + max(...tall)) * size };
    this.middles = xs.map((c) => [x + c, low + BOX_MIDDLE * size]);
    this.actors.forEach((a, i) => a.place(x + xs[i]!, y + feet - GROUND, size, z));
    this.boxes.forEach((b, i) => b?.frame.position.set(x + xs[i]!, y + feet - GROUND + BOX_MIDDLE * size, z - 0.12));
  }
  /** Fits it like `place`, but so that nothing of it, not even the outline, leaves the area. It stands on the lower edge. */
  fill(area: Area, height: number) {
    const wide = area.right - area.left, centre = (area.left + area.right) / 2;
    let x = centre, y = area.bottom, width = wide;
    // The outline grows with the letters, so the first try shows how much room it needs.
    for (let i = 0; i < 3; i++) {
      this.place(x, y, width, height);
      width -= max(0, this.bounds.right - this.bounds.left - wide); x += centre - (this.bounds.left + this.bounds.right) / 2; y += area.bottom - this.bounds.bottom;
    }
  }
  size = 1;
  /** The middle of each place. */
  middles: [x: number, y: number][] = [];
  /** What it covers, with the outline of its letters. */
  bounds: Area = { left: 0, right: 0, top: 0, bottom: 0 };
  private grown = 0;
  /** Boxes that belong to something moving are there at once. */
  enter(wait = 0) {
    this.actors.forEach((a, i) => { if (!boxed(this.cells[i]!)) if (this.inside) { a.root.visible = true; a.mood = 'resting'; } else a.enter(wait + i * 0.05, 'resting'); });
    if (this.inside) this.grown = 1; else tween(0.4, (k) => { this.grown = ease.back(k); }, undefined, wait + 0.15);
  }
  /** Marks the place that comes next. */
  await(position: number) {
    const i = this.open[position] ?? -1;
    if (i === this.waiting) return;
    this.waiting = i; this.clock = 0;
    this.boxes.forEach((b, j) => { if (b && this.cells[j]!.as === 'box') for (const m of b.rim.material as THREE.MeshLambertMaterial[]) m.color.set(i === j ? NEXT : '#ffffff'); });
    this.actors.forEach((a, j) => { if (['blank', 'ready'].includes(this.cells[j]!.as) && a.mood !== 'away') a.mood = i === j ? 'waiting' : 'resting'; });
  }
  hit(position: number) {
    const i = this.open[position]!, a = this.actors[i]!, box = this.boxes[i];
    if (!box) return a.fill();
    removeFromStage(box.frame);
    this.boxes[i] = undefined;
    a.enter(0, 'resting');
    burst(a.root.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, a.size * 0.55, 0)), 8, colorsOf(this.hue + i), 5, 0.4);
  }
  miss(position: number) {
    const i = this.open[position]!, box = this.boxes[i];
    if (box) box.shake = 1; else this.actors[i]!.miss();
  }
  leave(exit: Exit) {
    this.boxes.forEach((b) => b && removeFromStage(b.frame));
    this.boxes = [];
    this.actors.forEach((a, i) => { a.mood = 'away'; tween(0.001, () => {}, () => EXITS[exit](a), i * 0.05); });
    return CLEARS[exit] + this.actors.length * 0.05;
  }
  update(dt: number) {
    this.clock += dt;
    this.actors.forEach((a) => a.update(dt));
    this.boxes.forEach((b, i) => {
      if (!b) return;
      b.shake = max(0, b.shake - dt / 0.4);
      const t = (this.clock % 2.6) - 2, hop = (i === this.waiting || (this.waiting >= 0 && this.cells[i]!.as === 'frame')) && t > 0 && !calm ? sin((t / 0.6) * PI) * 0.06 : 0;
      b.frame.scale.setScalar(max(0.001, this.size * this.grown * (1 + hop)));
      b.frame.rotation.z = sin(b.shake * PI * 4) * 0.12 * b.shake;
    });
  }
  remove() { this.actors.forEach((a) => a.remove()); this.boxes.forEach((b) => b && removeFromStage(b.frame)); }
}
