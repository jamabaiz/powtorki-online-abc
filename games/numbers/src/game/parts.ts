// What the tasks are built of: things to count, and sheets of paper.
import * as THREE from 'three';
import { heightOf, middle, widthOf, type Area } from '@abc/shared/page/area.ts';
import { addToStage, badge, calm, cut, ease, removeFromStage, sticker, tween } from '@abc/shared/theatre/index.ts';

const { sin, max, min, PI } = Math;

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
  dim() { this.paint(0.35); }
  bright() { this.paint(1); }
  private paint(opacity: number) {
    const m = this.mesh.material as THREE.MeshBasicMaterial;
    m.opacity = opacity; m.alphaTest = 0.4 * opacity; m.needsUpdate = true;
    this.mesh.castShadow = opacity === 1;
  }
  update(dt: number) {
    this.bump = max(0, this.bump - dt / 0.35); this.shake = max(0, this.shake - dt / 0.4);
    this.mesh.scale.setScalar(max(0.001, this.size * this.shown * (1 + sin(this.bump * PI) * 0.2)));
    this.mesh.rotation.z = sin(this.shake * PI * 4) * 0.2 * this.shake;
  }
  remove() { removeFromStage(this.mesh); }
}
/** Lines things up in rows, at most `columns` in each. It fills the area from its middle. */
export function inRows(things: Thing[], area: Area, columns: number, largest: number, z = 0) {
  const rows = Math.ceil(things.length / columns), wide = min(columns, things.length), step = min(widthOf(area) / wide, heightOf(area) / rows, largest);
  const left = middle(area) - ((wide - 1) * step) / 2, top = (area.top + area.bottom) / 2 + ((rows - 1) * step) / 2;
  things.forEach((t, i) => t.place(left + (i % columns) * step, top - Math.floor(i / columns) * step, step * 0.94, z));
  return step;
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
    [...this.group.children].forEach(removeFromStage);
    for (const [shape, color, z] of parts) { const m = cut(shape, color, 0.04); m.position.z = z; this.group.add(m); }
    this.group.position.set(x, y, 0);
  }
  show(wait = 0) { tween(calm ? 0.05 : 0.35, (k) => { this.shown = ease.back(k); }, undefined, wait); }
  hide() { tween(calm ? 0.05 : 0.22, (k) => { this.shown = 1 - ease.in(k); }); }
  jump() { this.bump = 1; }
  update(dt: number) { this.bump = max(0, this.bump - dt / 0.35); this.group.scale.setScalar(max(0.001, this.shown * (1 + sin(this.bump * PI) * 0.05))); }
  remove() { removeFromStage(this.group); }
}
