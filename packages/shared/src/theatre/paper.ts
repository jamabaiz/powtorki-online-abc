// Shapes cut from paper.
import * as THREE from 'three';

export type Point = [number, number];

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
export function cut(shape: THREE.Shape | THREE.Shape[], color: string, depth = 0.05) {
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
/** The upper outline of a landscape layer. */
export const topOf = (layer: THREE.Shape[]) => layer.flatMap((s) => s.getPoints()).filter(({ y }) => y > -10).map(({ x, y }): Point => [x, y]);
let chalkGrain: THREE.CanvasTexture | undefined;
/** Chalk catches only the bumps of the board, so its line has small gaps. */
function chalk() {
  if (chalkGrain) return chalkGrain;
  const n = 256, c = document.createElement('canvas'), g = c.getContext('2d')!;
  c.width = c.height = n;
  const d = g.createImageData(n, n);
  for (let i = 0; i < d.data.length; i += 4) { const v = 95 + Math.random() * 230; d.data.set([v, v, v, 255], i); }
  g.putImageData(d, 0, 0);
  chalkGrain = new THREE.CanvasTexture(c);
  chalkGrain.wrapS = chalkGrain.wrapT = THREE.RepeatWrapping;
  return chalkGrain;
}
/** A chalk line through the points, one unbroken band whose width changes a little. */
export function chalkLine(points: Point[], width: number, color: string, opacity: number) {
  const at: number[] = [], uv: number[] = [], index: number[] = [], last = points.length - 1, closed = Math.hypot(points[0]![0] - points[last]![0], points[0]![1] - points[last]![1]) < 0.01;
  points.forEach(([x, y], i) => {
    const p = points[i ? i - 1 : closed ? last - 1 : 0]!, q = points[i < last ? i + 1 : closed ? 1 : last]!;
    const unit = (a: number, b: number) => { const d = Math.hypot(a, b) || 1; return [a / d, b / d] as const; };
    const [ax, ay] = unit(x - p[0], y - p[1]), [bx, by] = unit(q[0] - x, q[1] - y), [tx, ty] = unit(ax + bx, ay + by);
    const half = (width / 2) * (0.85 + 0.3 * Math.abs(Math.sin(i * 1.7))) / Math.max(0.5, Math.abs(tx * (ax || bx) + ty * (ay || by)));
    for (const s of [-1, 1]) { const u = x - ty * half * s, v = y + tx * half * s; at.push(u, v, 0); uv.push(u * 0.32, v * 0.32); }
    if (i < last) index.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
  });
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(at, 3)).setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, alphaMap: chalk(), transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false }));
  m.userData.own = true;
  return m;
}
/** A puff of chalk dust, thick in the middle and without an edge. */
export function dustMaterial() {
  const c = document.createElement('canvas'), x = c.getContext('2d')!, r = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  c.width = c.height = 64;
  for (let i = 0; i <= 8; i++) r.addColorStop(i / 8, `rgba(255,255,255,${(1 - i / 8) ** 2})`);
  x.fillStyle = r; x.fillRect(0, 0, 64, 64);
  return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: 0.8, depthWrite: false });
}
/** Where a sponge has gone over the board: broad, very faint arcs. */
let wiped: THREE.CanvasTexture | undefined;
export function smudges() {
  if (!wiped) {
    const c = document.createElement('canvas'), g = c.getContext('2d')!;
    c.width = 1024; c.height = 512;
    g.lineCap = 'round'; g.filter = 'blur(14px)';
    for (let i = 0; i < 24; i++) {
      g.strokeStyle = `rgba(255,255,255,${0.03 + Math.random() * 0.05})`; g.lineWidth = 24 + Math.random() * 30;
      const w = 60 + Math.random() * 90, x = w + 60 + Math.random() * (904 - 2 * w), y = 130 + Math.random() * 280;
      g.beginPath(); g.moveTo(x - w, y + 30); g.quadraticCurveTo(x, y - 60, x + w, y + 20); g.stroke();
    }
    wiped = new THREE.CanvasTexture(c);
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(44, 19), new THREE.MeshBasicMaterial({ map: wiped, transparent: true, depthWrite: false }));
  m.userData.own = true;
  return m;
}
/** A line of even width along the top of a landscape layer, which is all of it that lies above -10. */
export function edgeGeometry(layer: THREE.Shape[], width: number) {
  const top = layer.flatMap((s) => s.getPoints()).filter(({ y }) => y > -10), at: number[] = [];
  top.slice(1).forEach(({ x, y }, i) => {
    const { x: px, y: py } = top[i]!, d = Math.hypot(x - px, y - py) || 1, ux = ((x - px) / d) * (width / 2), uy = ((y - py) / d) * (width / 2);
    const [a, b, c, e] = [[px - ux - uy, py - uy + ux], [px - ux + uy, py - uy - ux], [x + ux + uy, y + uy - ux], [x + ux - uy, y + uy + ux]] as const;
    for (const p of [a, b, c, a, c, e]) at.push(p[0]!, p[1]!, 0);
  });
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
}
/** A soft round spot of light. */
let spotMap: THREE.Texture | undefined;
export function spot(opacity = 0.4) {
  if (!spotMap) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d')!, r = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, '#fff'); r.addColorStop(0.55, '#ffffffb0'); r.addColorStop(1, '#fff0');
    x.fillStyle = r; x.fillRect(0, 0, 128, 128);
    spotMap = new THREE.CanvasTexture(c);
  }
  return new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: spotMap, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
}
