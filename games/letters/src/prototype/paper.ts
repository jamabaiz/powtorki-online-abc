// Paper theatre scenery: every scene is a few cut-paper layers behind the stage strip.
import * as THREE from 'three';
import type { Mode } from '../core/languages.ts';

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
