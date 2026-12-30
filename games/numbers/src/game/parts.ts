// What the tasks are built of: things to count, and sheets of paper.
import * as THREE from 'three';
import { rowsFor } from '../core/places.ts';
import { heightOf, middle, widthOf, type Area } from '@abc/shared/page/area.ts';
import { addToStage, badge, calm, cut, ease, removeFromStage, setPale, sheet, sticker, tween, view } from '@abc/shared/theatre/index.ts';

const { sin, max, min, PI } = Math;
/** The most room between things and the number below them. */
const NEAR = 0.15;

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
  constructor(public picture: string) { this.mesh = sticker(picture, 1); this.mesh.scale.setScalar(0.001); }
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
  private fade(pale: boolean) { if (pale !== this.pale) setPale(this.mesh, this.picture, this.pale = pale); }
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
  /** Cuts it anew. What lies farther back is a little larger, so it looks as large as asked and stays in line with the things on it. */
  cut(x: number, y: number, parts: [shape: THREE.Shape, color: string, z: number][]) {
    this.clear();
    for (const [shape, color, z] of parts) {
      const m = cut(shape, color, 0.04), back = -(z + 0.04) / 14;
      m.position.set(x * back, (y + view.raised) * back, z); m.scale.set(1 + back, 1 + back, 1);
      this.group.add(m);
    }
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
