// What the tasks are built of: a row of digits and signs, things to count, and sheets of paper.
import * as THREE from 'three';
import { rowsFor } from '../core/places.ts';
import { letterWidth } from '@abc/shared/letters/letter.ts';
import { Actor, CLEARS, EXITS, GROUND, addToStage, badge, burst, calm, colorsOf, cut, ease, lineUp, removeFromStage, setPale, sheet, sticker, tween, view, type Exit } from '@abc/shared/theatre/index.ts';

const { sin, max, min, PI } = Math;
/** The most room between things and the number below them. */
const NEAR = 0.15;

// ---------- the free part of the stage ----------
/** A part of the stage between two heights. */
export interface Area { left: number; right: number; top: number; bottom: number }
const goal = document.querySelector<HTMLElement>('#goal')!, garland = document.querySelector<HTMLElement>('#progress')!, tools = document.querySelector<HTMLElement>('#tools')!;
const lower = (e: HTMLElement) => (e.offsetParent === null && e.offsetHeight === 0 ? 0 : e.offsetTop + e.offsetHeight);
/** What the hidden picture and the buttons leave free. On a wide screen it is the middle, on a narrow one everything below them. */
export function freeArea(): Area {
  const unit = view.h / innerHeight, wide = innerWidth > innerHeight * 1.2;
  const left = wide ? goal.offsetLeft + max(goal.offsetWidth, 116) + 18 : 12, right = wide ? tools.offsetLeft - 18 : innerWidth - 12;
  const top = wide ? 14 : max(lower(goal), lower(tools), lower(garland)) + 12;
  // On a large screen the middle of the task is the middle of the stage.
  const side = wide && innerHeight > 480 ? max(left, innerWidth - right) : 0;
  return { left: (max(left, side) - innerWidth / 2) * unit, right: (min(right, innerWidth - side) - innerWidth / 2) * unit, top: view.h / 2 - view.raised - top * unit, bottom: GROUND + 0.06 };
}
export const widthOf = (a: Area) => a.right - a.left, heightOf = (a: Area) => a.top - a.bottom, middle = (a: Area) => (a.left + a.right) / 2;

// ---------- digits and signs ----------
/** `blank` is an unpainted letter to write over, `ready` a painted one to find on the keyboard, `box` an empty place, and `given` is there from the start. */
export interface Cell { ch: string; as: 'given' | 'blank' | 'ready' | 'box' }
export const cells = (text: string, as: Cell['as'] = 'given'): Cell[] => [...text].map((ch) => ({ ch, as }));
/** All boxes are equally wide, so an empty one does not give away its digit. */
const BOX = 0.92;
/** The white and navy paper around a letter, for a letter of the height 1. */
const OUTLINE = 0.08;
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
    this.boxes = cells.map(({ as }) => {
      if (as !== 'box') return undefined;
      const frame = new THREE.Group(), rim = cut(sheet(BOX * 1.04, 1.2, 0.2, 0.09), '#ffffff', 0.05), inner = cut(sheet(BOX, 1.16, 0.18), '#f3edff', 0.02);
      frame.add(rim, inner);
      frame.scale.setScalar(0.001);
      addToStage(frame);
      return { frame, rim, shake: 0 };
    });
    this.open = cells.flatMap(({ as }, i) => (as === 'given' ? [] : [i]));
    if (inside) { this.actors.forEach((a) => inside(a.root)); this.boxes.forEach((b) => b && inside(b.frame)); }
  }
  /** Fits the row into a place whose middle is at `x` and whose lower edge is at `y`. */
  place(x: number, y: number, width: number, height: number, z = 0) {
    const { size, feet, xs } = lineUp(this.cells.map((c) => c.ch).join(''), height, width, this.cells.map((c) => (c.as === 'box' ? BOX : letterWidth(c.ch))));
    this.size = size;
    const reach = this.cells.map(({ ch, as }) => (as === 'box' ? BOX * 0.52 : letterWidth(ch) / 2 + OUTLINE) * size), low = y + feet - GROUND;
    this.bounds = { left: x + min(...xs.map((c, i) => c - reach[i]!)), right: x + max(...xs.map((c, i) => c + reach[i]!)), bottom: low - OUTLINE * size, top: low + (this.boxes.some(Boolean) ? 1.15 : 1 + OUTLINE) * size };
    this.actors.forEach((a, i) => a.place(x + xs[i]!, y + feet - GROUND, size, z));
    this.boxes.forEach((b, i) => b?.frame.position.set(x + xs[i]!, y + feet - GROUND + 0.55 * size, z - 0.12));
  }
  /** Fits it like `place`, but so that nothing of it, not even the outline, leaves the area. It stands on the lower edge. */
  fill(area: Area, height: number) {
    let x = middle(area), y = area.bottom, width = widthOf(area);
    // The outline grows with the letters, so the first try shows how much room it needs.
    for (let i = 0; i < 3; i++) {
      this.place(x, y, width, height);
      width -= max(0, widthOf(this.bounds) - widthOf(area)); x += middle(area) - middle(this.bounds); y += area.bottom - this.bounds.bottom;
    }
  }
  size = 1;
  /** What it covers, with the outline of its letters. */
  bounds: Area = { left: 0, right: 0, top: 0, bottom: 0 };
  private grown = 0;
  /** Boxes that belong to something moving are there at once. */
  enter(wait = 0) {
    this.actors.forEach((a, i) => { if (this.cells[i]!.as !== 'box') if (this.inside) { a.root.visible = true; a.mood = 'resting'; } else a.enter(wait + i * 0.05, 'resting'); });
    if (this.inside) this.grown = 1; else tween(0.4, (k) => { this.grown = ease.back(k); }, undefined, wait + 0.15);
  }
  /** Marks the place that comes next. */
  await(position: number) {
    const i = this.open[position] ?? -1;
    if (i === this.waiting) return;
    this.waiting = i; this.clock = 0;
    this.boxes.forEach((b, j) => { if (b) for (const m of b.rim.material as THREE.MeshLambertMaterial[]) m.color.set(i === j ? '#ffb400' : '#ffffff'); });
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
      const t = (this.clock % 2.6) - 2, hop = i === this.waiting && t > 0 && !calm ? sin((t / 0.6) * PI) * 0.06 : 0;
      b.frame.scale.setScalar(max(0.001, this.size * this.grown * (1 + hop)));
      b.frame.rotation.z = sin(b.shake * PI * 4) * 0.12 * b.shake;
    });
  }
  remove() { this.actors.forEach((a) => a.remove()); this.boxes.forEach((b) => b && removeFromStage(b.frame)); }
}

// ---------- things ----------
export class Thing {
  mesh: THREE.Mesh;
  /** It has been counted. */
  number = 0;
  private tag?: THREE.Mesh;
  private size = 1;
  private shown = 0;
  private bump = 0;
  private shake = 0;
  constructor(public emoji: string) { this.mesh = sticker(emoji, 1); this.mesh.scale.setScalar(0.001); }
  place(x: number, y: number, size: number, z = 0) { this.mesh.position.set(x, y, z); this.size = size; }
  show(wait = 0) { tween(calm ? 0.05 : 0.32, (k) => { this.shown = ease.back(k); }, undefined, wait); }
  hide(wait = 0) { tween(calm ? 0.05 : 0.22, (k) => { this.shown = 1 - ease.in(k); }, undefined, wait); }
  count(n: number) {
    this.uncount();
    this.number = n;
    this.tag = badge(n);
    this.tag.position.set(0.3, -0.3, 0.02); this.tag.scale.setScalar(0.44);
    this.mesh.add(this.tag);
    this.jump();
  }
  uncount() { if (this.tag) removeFromStage(this.tag); this.tag = undefined; this.number = 0; }
  jump() { this.bump = 1; }
  wrong() { this.shake = 1; }
  /** Makes it pale, so it does not count. */
  dim() { this.fade(true); }
  bright() { this.fade(false); }
  private pale = false;
  private fade(pale: boolean) { if (pale !== this.pale) setPale(this.mesh, this.emoji, this.pale = pale); }
  update(dt: number) {
    this.bump = max(0, this.bump - dt / 0.35); this.shake = max(0, this.shake - dt / 0.4);
    this.mesh.scale.setScalar(max(0.001, this.size * this.shown * (1 + sin(this.bump * PI) * 0.2)));
    this.mesh.rotation.z = sin(this.shake * PI * 4) * 0.2 * this.shake;
  }
  remove() { removeFromStage(this.mesh); }
}
/** Lines things up in the middle of the area, close to its lower edge, where the number stands. It returns their upper edge. */
export function inRows(things: Thing[], area: Area, largest: number, rows = rowsFor(things.length, widthOf(area) / heightOf(area))) {
  const step = min(widthOf(area) / rows[0]!, heightOf(area) / rows.length, largest), top = area.bottom + rows.length * step + min(NEAR, (heightOf(area) - rows.length * step) / 2);
  let i = 0;
  rows.forEach((length, row) => { for (let x = 0; x < length; x++) things[i++]?.place(middle(area) + (x - (length - 1) / 2) * step, top - (row + 0.5) * step, step * 0.94); });
  return top;
}

// ---------- paper ----------
/** A sheet of paper whose size may change with the screen. */
export class Paper {
  group = new THREE.Group();
  private shown = 0;
  private bump = 0;
  constructor() { addToStage(this.group); this.group.scale.setScalar(0.001); }
  /** Cuts it anew. */
  cut(x: number, y: number, parts: [shape: THREE.Shape, color: string, z: number][]) {
    this.clear();
    for (const [shape, color, z] of parts) { const m = cut(shape, color, 0.04); m.position.z = z; this.group.add(m); }
    this.group.position.set(x, y, 0);
  }
  /** A clear pane with a bright edge instead, which keeps what stands on it apart from any scenery. */
  glaze({ left, right, top, bottom }: Area) {
    this.clear();
    // It stands a little farther away, so it has to be larger to look as large as asked.
    const z = -0.4, far = 1 - z / 14, w = (right - left) * far, h = (top - bottom) * far;
    for (const [shape, opacity] of [[sheet(w, h, 0.45), 0.3], [sheet(w, h, 0.45, 0.025), 0.55]] as const) {
      const m = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity, depthWrite: false }));
      m.position.z = z; m.renderOrder = -1; m.userData.own = true;
      this.group.add(m);
    }
    this.group.position.set(((left + right) / 2) * far, ((top + bottom) / 2 + view.raised) * far - view.raised, 0);
  }
  private clear() { [...this.group.children].forEach(removeFromStage); }
  show(wait = 0) { tween(calm ? 0.05 : 0.35, (k) => { this.shown = ease.back(k); }, undefined, wait); }
  hide() { tween(calm ? 0.05 : 0.22, (k) => { this.shown = 1 - ease.in(k); }); }
  jump() { this.bump = 1; }
  update(dt: number) { this.bump = max(0, this.bump - dt / 0.35); this.group.scale.setScalar(max(0.001, this.shown * (1 + sin(this.bump * PI) * 0.05))); }
  remove() { removeFromStage(this.group); }
}
