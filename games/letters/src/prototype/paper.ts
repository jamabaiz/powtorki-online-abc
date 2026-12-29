// Paper theatre scenery: every scene is a few cut-paper layers behind the stage strip.
import * as THREE from 'three';
import type { Mode } from '../core/languages.ts';
import type { Theme } from '../core/themes.ts';

type Kind = 'hills' | 'waves' | 'houses' | 'pines' | 'peaks' | 'clouds';
export interface Layer { kind: Kind; color: string; y: number; amp: number; z: number }
export interface Scene { sky: string; sun: string; sunX: number; sunY: number; strip: string; layers: Layer[]; night?: boolean; clouds?: boolean }

const three = (kinds: [Kind, Kind, Kind], colors: [string, string, string], ys: [number, number, number], amps: [number, number, number]): Layer[] =>
  kinds.map((kind, i) => ({ kind, color: colors[i]!, y: ys[i]!, amp: amps[i]!, z: [-5, -3.6, -2.2][i]! }));

export const SCENES: Record<Mode, Scene> = {
  letters: { sky: '#c4e9e4', sun: '#ffc94d', sunX: 4.8, sunY: 2.9, strip: '#17605f', clouds: true,
    layers: three(['hills', 'hills', 'pines'], ['#a3dac6', '#74c3a6', '#3f9c86'], [-0.2, -1.2, -2.2], [0.8, 0.7, 0.9]) },
  syllables: { sky: '#ffdccb', sun: '#ff8f66', sunX: -5, sunY: 0.5, strip: '#17456b', clouds: true,
    layers: three(['waves', 'waves', 'waves'], ['#8fcbd3', '#5aa9c2', '#2f7ea6'], [-0.9, -1.6, -2.2], [0.3, 0.36, 0.42]) },
  words: { sky: '#dcd8f7', sun: '#ffe08a', sunX: 5.2, sunY: 3, strip: '#3b2e80', clouds: true,
    layers: three(['houses', 'houses', 'hills'], ['#bdb2ec', '#9486d8', '#6d5dba'], [-0.7, -1.7, -2.2], [1.7, 1.4, 0.35]) },
  pictures: { sky: '#34468c', sun: '#fff0b8', sunX: -5.2, sunY: 2.8, strip: '#121c45', night: true,
    layers: three(['peaks', 'pines', 'hills'], ['#4a63ad', '#30508f', '#223a70'], [-0.8, -1.6, -2.2], [2, 1.2, 0.45]) },
  balloons: { sky: '#a5d9f5', sun: '#ffd35c', sunX: 5.2, sunY: 3, strip: '#2f78b0',
    layers: three(['peaks', 'clouds', 'clouds'], ['#86c0e6', '#d6eefb', '#ffffff'], [-1.1, -1.9, -2.7], [2, 0.8, 0.8]) },
};

export const NEON = ['#ff5fb8', '#45e0ff', '#ffe45c', '#8dff8a'];
/** A theme keeps the landscape of the mode and changes its colours. The stage adds what lives in it. */
const night = (s: Scene, look: Pick<Scene, 'sky' | 'sun' | 'strip'>, colors: [string, string, string], stars = false): Scene =>
  ({ ...s, ...look, sunX: Math.sign(s.sunX) * 4.6, sunY: 2.7, night: stars, clouds: false, layers: s.layers.map((l, i) => ({ ...l, color: colors[i]! })) });
const THEMED: Record<Theme, (s: Scene) => Scene> = {
  pastoral: (s) => s,
  disco: (s) => night(s, { sky: '#2c1f63', sun: '#d9d4ff', strip: '#140c36' }, ['#443089', '#352374', '#241758']),
  space: (s) => night(s, { sky: '#141b4d', sun: '#ff9a5e', strip: '#0c1033' }, ['#6f6bb3', '#524f96', '#383775'], true),
  underwater: (s) => night(s, { sky: '#43b4d3', sun: '#d8f6ff', strip: '#b98a4e' }, ['#2f95bd', '#2179a3', '#175f87']),
};
export const sceneOf = (mode: Mode, theme: Theme): Scene => THEMED[theme](SCENES[mode]);

type Point = [number, number];
const noise = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

/** Top edge of a layer from -w to w. */
export function skyline({ kind, y, amp, z }: Layer, w: number): Point[] {
  const p: Point[] = [];
  const s = -z * 3.7;
  if (kind === 'hills') for (let x = -w; x <= w; x += 0.2) p.push([x, y + amp * (0.6 * Math.sin(x * 0.42 + s) + 0.4 * Math.sin(x * 0.23 + s * 2))]);
  if (kind === 'waves') for (let x = -w; x <= w; x += 0.06) p.push([x, y + amp * Math.abs(Math.sin(x * 0.95 + s))]);
  if (kind === 'clouds') for (let x = -w; x <= w; x += 0.08) {
    let h = 0;
    for (let i = Math.floor(x / 1.5) - 1; i <= Math.floor(x / 1.5) + 2; i++) {
      const r = 1 + noise(i + s) * 0.6, d = x - i * 1.5;
      if (Math.abs(d) < r) h = Math.max(h, Math.sqrt(r * r - d * d));
    }
    p.push([x, y + amp * h]);
  }
  if (kind === 'peaks') for (let x = -w, i = 0; x <= w; i++) {
    const top = y + amp * (0.45 + noise(i + s) * 0.55), half = 1.5 + noise(i * 3 + s);
    p.push([x, y], [x + half - 0.12, top - 0.12], [x + half, top - 0.05], [x + half + 0.12, top - 0.12]);
    x += half * 2;
  }
  if (kind === 'pines') for (let x = -w, i = 0; x <= w; i++) {
    const g = y + 0.25 * Math.sin(x * 0.5 + s), h = amp * (0.7 + noise(i + s) * 0.7), b = h * 0.3;
    if (noise(i * 7 + s) > 0.35) {
      p.push([x, g], [x + b * 0.45, g + h * 0.45], [x + b * 0.25, g + h * 0.45], [x + b, g + h], [x + b * 1.75, g + h * 0.45], [x + b * 1.55, g + h * 0.45], [x + b * 2, g]);
      x += b * 2.15;
    } else { p.push([x, g]); x += 0.5 + noise(i) * 0.8; }
  }
  if (kind === 'houses') for (let x = -w, i = 0; x <= w; i++) {
    const b = 0.8 + noise(i + s) * 0.8, h = y + amp * (0.35 + noise(i * 5 + s) * 0.5);
    if (noise(i * 9 + s) < 0.65) p.push([x, h], [x - 0.08, h], [x + b / 2, h + b * 0.5], [x + b + 0.08, h], [x + b, h]);
    else p.push([x, h + 0.4], [x + b, h + 0.4]);
    x += b; p.push([x, y + amp * 0.3], [x + 0.14, y + amp * 0.3]); x += 0.14;
  }
  return p;
}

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
  return m;
}
export const polygon = (p: Point[]) => new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x, y)));
export const disc = (r: number) => { const s = new THREE.Shape(); s.absarc(0, 0, r, 0, Math.PI * 2, false); return s; };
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
/** The same scene as a small picture for a menu ticket. */
export function sceneSvg(s: Scene) {
  const paths = s.layers.map((l) => `<path fill="${l.color}" d="M${skyline(l, 5).map(([x, y]) => `${x.toFixed(2)} ${(-y).toFixed(2)}`).join('L')}L6 5L-6 5Z"/>`);
  return `<svg viewBox="-3.4 -3.2 6.8 6.4" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect x="-9" y="-9" width="18" height="18" fill="${s.sky}"/><circle cx="${Math.sign(s.sunX) * 2.1}" cy="-2" r=".7" fill="${s.sun}"/>${paths.join('')}</svg>`;
}
