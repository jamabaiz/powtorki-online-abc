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
