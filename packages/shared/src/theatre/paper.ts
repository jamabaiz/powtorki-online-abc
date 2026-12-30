// Shapes cut from paper.
import * as THREE from 'three';
import ClipperLib from 'clipper-lib';

const { ClipperOffset, JoinType, EndType, PolyTree, JS } = ClipperLib;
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
/** Clipper counts in whole numbers, so lengths grow by this much for it. */
const FINE = 1e4;
/** A line of even width along the top of a landscape layer, which is all of it that lies above -10. It is one shape without overlaps, round at every bend. */
export function edgeGeometry(layer: THREE.Shape[], width: number) {
  const line = new ClipperOffset(2, 0.002 * FINE), tree = new PolyTree();
  for (const s of layer) line.AddPath(s.getPoints().filter(({ y }) => y > -10).map(({ x, y }) => ({ X: Math.round(x * FINE), Y: Math.round(y * FINE) })), JoinType.jtRound, EndType.etOpenButt);
  line.Execute(tree, (width / 2) * FINE);
  return new THREE.ShapeGeometry(JS.PolyTreeToExPolygons(tree).map(({ outer, holes }) => {
    const [shape, ...inner] = [outer, ...holes].map((ring) => polygon(ring.map(({ X, Y }): Point => [X / FINE, Y / FINE])));
    shape!.holes.push(...inner);
    return shape!;
  }));
}
let chalkGrain: THREE.CanvasTexture | undefined;
/** Chalk catches only the bumps of a board, so what it draws has small gaps. */
function grainOfChalk() {
  if (chalkGrain) return chalkGrain;
  const n = 256, c = document.createElement('canvas'), g = c.getContext('2d')!, d = g.createImageData(n, n);
  c.width = c.height = n;
  for (let i = 0; i < d.data.length; i += 4) { const v = 95 + Math.random() * 230; d.data.set([v, v, v, 255], i); }
  g.putImageData(d, 0, 0);
  chalkGrain = new THREE.CanvasTexture(c);
  chalkGrain.wrapS = chalkGrain.wrapT = THREE.RepeatWrapping;
  chalkGrain.repeat.set(0.32, 0.32);
  return chalkGrain;
}
/** A flat shape as if drawn with chalk. */
export function chalk(shape: THREE.ShapeGeometry, color: string, opacity: number) {
  const m = new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ color, alphaMap: grainOfChalk(), transparent: true, opacity, depthWrite: false }));
  m.userData.own = true;
  return m;
}
let wiped: THREE.CanvasTexture | undefined;
/** Where a sponge has gone over a board: broad, very faint arcs. */
export function smudges() {
  if (!wiped) {
    const c = document.createElement('canvas'), g = c.getContext('2d')!, { random } = Math;
    c.width = 1024; c.height = 512;
    g.lineCap = 'round';
    // Many thin layers instead of a blur, which Safari does not have on a canvas.
    for (let i = 0; i < 24; i++) {
      const w = 60 + random() * 90, x = w + 70 + random() * (884 - 2 * w), y = 140 + random() * 260, wide = 40 + random() * 40, strength = 0.005 + random() * 0.007;
      for (let k = 1; k <= 8; k++) {
        g.strokeStyle = `rgba(255,255,255,${strength})`; g.lineWidth = (wide * k) / 8;
        g.beginPath(); g.moveTo(x - w, y + 30); g.quadraticCurveTo(x, y - 60, x + w, y + 20); g.stroke();
      }
    }
    wiped = new THREE.CanvasTexture(c);
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(44, 19), new THREE.MeshBasicMaterial({ map: wiped, transparent: true, depthWrite: false }));
  m.userData.own = true;
  return m;
}
/** A puff of icing sugar, thick in the middle and without an edge. */
export function puffMaterial() {
  const c = document.createElement('canvas'), x = c.getContext('2d')!, r = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  c.width = c.height = 64;
  for (let i = 0; i <= 8; i++) r.addColorStop(i / 8, `rgba(255,255,255,${(1 - i / 8) ** 2})`);
  x.fillStyle = r; x.fillRect(0, 0, 64, 64);
  return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: 0.8, depthWrite: false });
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
