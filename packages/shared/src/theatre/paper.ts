// Shapes cut from paper.
import * as THREE from 'three';
import { skyline, type Layer, type Point } from './scenes.ts';

let grain: THREE.Texture | undefined;
function paperGrain() {
  if (grain) return grain;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!, d = g.createImageData(256, 256);
  for (let i = 0; i < d.data.length; i += 4) { const v = 243 + Math.random() * 12; d.data.set([v, v, v, 255], i); }
  g.putImageData(d, 0, 0);
  grain = new THREE.CanvasTexture(c);
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  grain.repeat.set(0.35, 0.35);
  grain.colorSpace = THREE.SRGBColorSpace;
  return grain;
}
/** Balances the lights so that paper shows the colour as given. */
export const LIT = 0.88;
export const paper = (color: string, lighter = 1) =>
  new THREE.MeshLambertMaterial({ color: new THREE.Color(color).multiplyScalar(LIT * lighter), map: paperGrain(), side: THREE.DoubleSide });
export function cut(shape: THREE.Shape, color: string, depth = 0.05) {
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 40 }), [paper(color), paper(color, 1.25)]);
  m.castShadow = m.receiveShadow = true;
  m.userData.own = true;
  return m;
}
export const polygon = (p: Point[]) => new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x, y)));
export const disc = (r: number) => { const s = new THREE.Shape(); s.absarc(0, 0, r, 0, Math.PI * 2, false); return s; };
/** A sheet with round corners. With `rim` it is only a frame of that width. */
export function sheet(w: number, h: number, r: number, rim = 0) {
  const trace = <T extends THREE.Path>(p: T, w: number, h: number, r: number) => {
    const [x, y] = [w / 2, h / 2];
    p.absarc(x - r, y - r, r, 0, Math.PI / 2, false); p.absarc(r - x, y - r, r, Math.PI / 2, Math.PI, false);
    p.absarc(r - x, r - y, r, Math.PI, Math.PI * 1.5, false); p.absarc(x - r, r - y, r, Math.PI * 1.5, Math.PI * 2, false);
    p.closePath();
    return p;
  };
  const shape = trace(new THREE.Shape(), w, h, r);
  if (rim) shape.holes.push(trace(new THREE.Path(), w - 2 * rim, h - 2 * rim, Math.max(0.01, r - rim)));
  return shape;
}
export function layerMesh(l: Layer) {
  const m = cut(polygon([...skyline(l, 19), [21, -12], [-21, -12]]), l.color);
  m.position.z = l.z;
  return m;
}
/** A line of even width along the top edge of a layer. */
export function edgeGeometry(l: Layer, width: number) {
  const top = skyline(l, 19), at: number[] = [];
  top.slice(1).forEach(([x, y], i) => {
    const [px, py] = top[i]!, d = Math.hypot(x - px, y - py) || 1, ux = ((x - px) / d) * (width / 2), uy = ((y - py) / d) * (width / 2);
    const [a, b, c, e] = [[px - ux - uy, py - uy + ux], [px - ux + uy, py - uy - ux], [x + ux + uy, y + uy - ux], [x + ux - uy, y + uy + ux]] as const;
    for (const p of [a, b, c, a, c, e]) at.push(p[0]!, p[1]!, 0);
  });
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
}
/** A soft round spot of light. */
let spotMap: THREE.Texture | undefined;
export function spot() {
  if (!spotMap) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d')!, r = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, '#fff'); r.addColorStop(0.55, '#ffffffb0'); r.addColorStop(1, '#fff0');
    x.fillStyle = r; x.fillRect(0, 0, 128, 128);
    spotMap = new THREE.CanvasTexture(c);
  }
  return new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: spotMap, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false }));
}
/** A paper fish that swims to the right. */
export function fishMesh(color: string, fin: string) {
  const body = new THREE.Shape(); body.absellipse(0, 0, 0.6, 0.36, 0, Math.PI * 2, false, 0);
  const tail = cut(polygon([[-0.45, 0], [-1, 0.36], [-0.88, 0], [-1, -0.36]]), fin), eye = cut(disc(0.06), '#2b1a5a', 0.01), side = cut(polygon([[0.05, 0.02], [-0.25, 0.16], [-0.2, -0.14]]), fin, 0.02);
  tail.position.z = -0.03; eye.position.set(0.34, 0.08, 0.06); side.position.z = 0.06;
  return new THREE.Group().add(cut(body, color), tail, eye, side);
}
/** A paper rocket that flies to the right. */
export function rocketMesh() {
  const hull = new THREE.Shape(); hull.moveTo(-0.6, -0.26); hull.lineTo(0.3, -0.26); hull.quadraticCurveTo(0.8, -0.16, 1, 0); hull.quadraticCurveTo(0.8, 0.16, 0.3, 0.26); hull.lineTo(-0.6, 0.26);
  const fins = cut(polygon([[-0.25, 0.2], [-0.85, 0.62], [-0.7, 0], [-0.85, -0.62], [-0.25, -0.2]]), '#ff5f7e'), pane = cut(disc(0.14), '#7fd8ff', 0.02), fire = cut(polygon([[-0.68, 0.16], [-1.25, 0], [-0.68, -0.16]]), '#ffc94d');
  fins.position.z = fire.position.z = -0.05; pane.position.set(0.25, 0, 0.06);
  return new THREE.Group().add(cut(hull, '#ffffff'), fins, pane, fire);
}
/** A strand of seaweed that grows from y = 0. */
export function weedMesh(height: number, color: string) {
  const side = (s: number) => Array.from({ length: 25 }, (_, i): Point => { const k = i / 24; return [Math.sin(k * 7) * 0.16 + s * 0.17 * (1 - k * k), k * height]; });
  return cut(polygon([...side(-1), ...side(1).reverse()]), color);
}
export function cloudMesh(color: string) {
  const puffs = [[-1, 0.5], [-0.2, 0.85], [0.8, 0.6]] as const, top: Point[] = [];
  for (let x = -1.5; x <= 1.4; x += 0.05) top.push([x, Math.max(0, ...puffs.map(([c, r]) => Math.sqrt(Math.max(0, r * r - (x - c) ** 2))))]);
  return cut(polygon([...top, [1.4, 0], [-1.5, 0]]), color, 0.04);
}
export function star(r: number) {
  return polygon(Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5 + Math.PI / 2, k = i % 2 ? r * 0.48 : r; return [Math.cos(a) * k, Math.sin(a) * k] as Point; }));
}
