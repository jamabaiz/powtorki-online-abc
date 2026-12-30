// The landscapes: a sky, a sun, three cut layers and the front sheet, each in one file of assets/scenes.
import { read } from './prop.ts';
import type * as THREE from 'three';
import type { Theme } from '../core/themes.ts';

/** Where letters stand. */
export const GROUND = -2.05;

/** Games choose one for each of their modes. */
export type SceneName = 'meadow' | 'sea' | 'town' | 'night' | 'sky' | 'dunes' | 'reef' | 'orchard' | 'candy';
const LAYERS = ['back', 'middle', 'front'] as const;
/** `path` is the layer as in the file, `shapes` are ready for the stage. */
export interface Layer { color: string; z: number; shapes: THREE.Shape[]; path: string }
/** `lines` are the colours of the edges of the layers. A `drawn` landscape is chalk on a blackboard: it throws no shadows. The sun is only in a `bright` one. */
export interface Scene { bright?: boolean; drawn?: boolean; lines?: readonly string[]; sky: string; sun: string; sunX: number; sunY: number; strip: string; front: THREE.Shape[]; layers: Layer[]; above: 'clouds' | 'stars' | null }

function readScene(name: SceneName): Scene {
  const { parts, root } = read(`scenes/${name}`), part = (name: string) => parts.find((p) => p.name === name)!, sun = part('sun').element;
  return {
    bright: true, sky: part('sky').color, sun: part('sun').color, sunX: Number(sun.getAttribute('cx')) / 100, sunY: -Number(sun.getAttribute('cy')) / 100,
    strip: part('strip').color, front: part('strip').shapes, above: root.getAttribute('data-above') as Scene['above'],
    layers: LAYERS.map((layer, i) => ({ color: part(layer).color, z: [-5, -3.6, -2.2][i]!, shapes: part(layer).shapes, path: part(layer).element.getAttribute('d')! })),
  };
}
const scenes = new Map<SceneName, Scene>();

export const NEON = ['#ff5fb8', '#45e0ff', '#ffe45c', '#8dff8a'];
/** A theme keeps the landscape and changes its colours. The stage adds what lives in it. */
const dark = (s: Scene, look: Pick<Scene, 'sky' | 'sun' | 'strip'>, colors: [string, string, string], above: Scene['above'] = null): Scene =>
  ({ ...s, ...look, bright: false, sunX: Math.sign(s.sunX) * 4.6, sunY: 2.7, above, layers: s.layers.map((l, i) => ({ ...l, color: colors[i]! })) });
/** Outdoors by day, so the sun stays in the sky. */
const day = (...of: Parameters<typeof dark>): Scene => ({ ...dark(...of), bright: true });
const CHALK = ['#bfe3ff', '#d9f2c8', '#ffffff'];
const THEMED: Record<Theme, (s: Scene) => Scene> = {
  pastoral: (s) => s,
  disco: (s) => ({ ...dark(s, { sky: '#2c1f63', sun: '#d9d4ff', strip: '#140c36' }, ['#443089', '#352374', '#241758']), lines: NEON }),
  space: (s) => dark(s, { sky: '#141b4d', sun: '#ff9a5e', strip: '#0c1033' }, ['#6f6bb3', '#524f96', '#383775'], 'stars'),
  underwater: (s) => dark(s, { sky: '#43b4d3', sun: '#d8f6ff', strip: '#b98a4e' }, ['#2f95bd', '#2179a3', '#175f87']),
  /** Vanilla, caramel and chocolate under a raspberry sky. The front sheet is a bar of chocolate. */
  sweets: (s) => ({ ...dark(s, { sky: '#f58fb4', sun: '#b05fd0', strip: '#5e3222' }, ['#ffcf96', '#dd9250', '#8a4f35'], 'clouds'), front: read('themes/sweets/chocolate').parts.find((p) => p.name === 'bar')!.shapes }),
  // The front sheet is the top of a desk, so it is straight.
  school: (s) => ({ ...dark(s, { sky: '#2f6f59', sun: '#f2b134', strip: '#c48a4f' }, ['#33755e', '#2d6a55', '#28604d']), drawn: true, lines: CHALK, front: read('themes/school/desk').parts.find((p) => p.name === 'desk')!.shapes }),
  forest: (s) => dark(s, { sky: '#d3ecb9', sun: '#fff3b0', strip: '#4a3a24' }, ['#8cc48a', '#5fa56a', '#3c8052']),
  winter: (s) => day(s, { sky: '#a9d8f2', sun: '#fff3c4', strip: '#6d9cc9' }, ['#bcdcf2', '#d8ebf8', '#ffffff']),
  playground: (s) => day(s, { sky: '#8fdcff', sun: '#ffd23f', strip: '#e0903c' }, ['#c8ec8f', '#9fdb6c', '#6fc257'], 'clouds'),
  farm: (s) => day(s, { sky: '#c9eefa', sun: '#ffb52e', strip: '#7a5228' }, ['#a8d672', '#f4d35e', '#e0ac3a'], 'clouds'),
  orchard: (s) => day(s, { sky: '#ffe6c4', sun: '#ff8f4a', strip: '#5e3524' }, ['#f2bd6b', '#e0914a', '#b5673a']),
};
export function sceneOf(name: SceneName, theme: Theme = 'pastoral'): Scene {
  let scene = scenes.get(name);
  if (!scene) scenes.set(name, scene = readScene(name));
  return THEMED[theme](scene);
}

/** The same scene as a small picture for a menu ticket. */
export function sceneSvg(name: SceneName) {
  const s = sceneOf(name), layers = s.layers.map((l) => `<path fill="${l.color}" d="${l.path}"/>`).join('');
  return `<svg viewBox="-340 -320 680 640" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect x="-900" y="-900" width="1800" height="1800" fill="${s.sky}"/><circle cx="${Math.sign(s.sunX) * 210}" cy="-200" r="70" fill="${s.sun}"/>${layers}</svg>`;
}
