import * as THREE from 'three';
import { mergeVertices, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import data from '@abc/assets/letters/fredoka.json' with { type: 'json' };

type Ring = number[][];
interface Outline { width: number; body: Ring[][]; white: Ring[][]; navy: Ring[][] }
export interface Font { name: string; letters: Record<string, Outline> }
/** The font the game teaches with. */
export const FREDOKA: Font = { name: 'fredoka', letters: data as unknown as Font['letters'] };

export const ALL_LETTERS = Object.keys(FREDOKA.letters);
export const PALETTE: [light: string, dark: string][] = [
  ['#ff7a59', '#e8114a'], ['#ffd23f', '#ff8800'], ['#7be05a', '#0f9d4c'],
  ['#4cc9ff', '#1560f0'], ['#ff7ad9', '#c9128f'], ['#b48bff', '#6420d8'], ['#3fe0bd', '#00808c'],
];

/**
 * A letter is three closed solids pressed into each other like an enamel pin: a navy plate,
 * a white plate and the coloured letter. Their front faces sit at different depths and never
 * coincide, so they neither flicker nor drift apart when the letter turns.
 */
export const LAYERS = {
  navy: { back: -0.13, front: -0.05, bevel: 0.012 },
  white: { back: -0.11, front: -0.01, bevel: 0.012 },
  body: { back: -0.09, front: 0.13, bevel: 0.035 },
} as const;
export type Layer = keyof typeof LAYERS;

const cache = new Map<string, THREE.BufferGeometry>();

const toShape = ([outer, ...holes]: Ring[]) => {
  const points = (r: Ring) => r.map(([x, y]) => new THREE.Vector2(x, y));
  const shape = new THREE.Shape(points(outer!));
  shape.holes.push(...holes.map((h) => new THREE.Path(points(h))));
  return shape;
};

/**
 * Makes the two faces of a solid flat for the light. Smoothing also bends the light at their rims, and the long triangles
 * between the rims carry that across the face, where it looks like splinters.
 */
function flatten(geometry: THREE.BufferGeometry, back: number, front: number) {
  const { position, normal } = geometry.attributes as Record<'position' | 'normal', THREE.BufferAttribute>;
  for (let i = 0; i < position.count; i++) {
    const z = position.getZ(i), side = Math.abs(z - front) < 1e-4 ? 1 : Math.abs(z - back) < 1e-4 ? -1 : 0;
    if (side) normal.setXYZ(i, 0, 0, side);
  }
}

export function layerGeometry(ch: string, layer: Layer, font = FREDOKA): THREE.BufferGeometry {
  const key = `${font.name}:${ch}:${layer}`;
  let geometry = cache.get(key);
  if (!geometry) {
    const { back, front, bevel } = LAYERS[layer];
    const raw = new THREE.ExtrudeGeometry(font.letters[ch]![layer].map(toShape), {
      depth: front - back - 2 * bevel, bevelEnabled: true, bevelThickness: bevel,
      bevelSize: bevel, bevelOffset: -bevel, bevelSegments: layer === 'body' ? 6 : 2,
    });
    raw.translate(0, 0, back + bevel);
    raw.deleteAttribute('uv');
    raw.deleteAttribute('normal');
    // Smooths curves and keeps only real edges sharp.
    geometry = toCreasedNormals(mergeVertices(raw, 1e-5), THREE.MathUtils.degToRad(40));
    flatten(geometry, back, front);
    cache.set(key, geometry);
  }
  return geometry;
}

/** What a letter is made of. The game teaches with enamel, each balloon theme has its own. */
interface Material { body: THREE.MeshPhysicalMaterialParameters; shade?: number; glow?: number; chalk?: boolean; stripes?: boolean; rim?: (light: string) => THREE.Material }
const gloss = { roughness: 0.38, clearcoat: 0.5, clearcoatRoughness: 0.25 };
const FINISHES = {
  enamel: { body: gloss },
  /** A dark letter with a rim of light in its own colour. */
  neon: { body: { ...gloss, clearcoat: 1 }, shade: 0.5, glow: 0.25, rim: (light) => new THREE.MeshBasicMaterial({ color: light }) },
  metal: { body: { metalness: 0.8, roughness: 0.2, envMapIntensity: 2.2 }, glow: 0.18 },
  jelly: { body: { roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.03, transparent: true, opacity: 0.8 }, glow: 0.22 },
  /** Hard candy with white stripes. */
  candy: { body: { roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 }, glow: 0.12, stripes: true },
  /** Drawn on a slate: no plates, matte, with the grain of the board in it. */
  chalk: { body: { roughness: 1, transparent: true }, glow: 0.3, chalk: true },
} satisfies Record<string, Material>;
export type Finish = keyof typeof FINISHES;
/** The font and the material of a letter. */
export interface Dress { font?: Font; finish?: Finish }

const navy = new THREE.MeshStandardMaterial({ color: '#2b1a5a', roughness: 0.6 });
const white = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6 });

function bodyMaterial([light, dark]: [string, string], { body, shade = 1, glow = 0, chalk = false, stripes = false }: Material) {
  const m = new THREE.MeshPhysicalMaterial(body);
  // The gradient lives in the shader so all colours share one geometry.
  m.onBeforeCompile = (s) => {
    s.uniforms.uLight = { value: new THREE.Color(light).multiplyScalar(shade) };
    s.uniforms.uDark = { value: new THREE.Color(dark).multiplyScalar(shade) };
    s.uniforms.uGlow = { value: glow };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vH;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvH = position.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vH;\nuniform vec3 uLight, uDark;\nuniform float uGlow;')
      .replace('#include <color_fragment>', 'diffuseColor.rgb = mix(uDark, uLight, smoothstep(-0.5, 0.5, vH));')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * uGlow;');
  };
  if (stripes) {
    const enamel = m.onBeforeCompile;
    m.onBeforeCompile = (s, r) => {
      enamel(s, r);
      s.vertexShader = s.vertexShader.replace('varying float vH;', 'varying float vH, vStripe;').replace('vH = position.y;', 'vH = position.y; vStripe = (position.x + position.y) * 3.1;');
      s.fragmentShader = s.fragmentShader.replace('varying float vH;', 'varying float vH, vStripe;')
        .replace('smoothstep(-0.5, 0.5, vH));', `smoothstep(-0.5, 0.5, vH));
float wave = abs(fract(vStripe) - 0.5), soft = fwidth(vStripe);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), 0.8 * smoothstep(0.34 - soft, 0.34 + soft, wave));`);
    };
    m.customProgramCacheKey = () => 'candy';
  }
  if (chalk) {
    const enamel = m.onBeforeCompile;
    m.onBeforeCompile = (s, r) => {
      enamel(s, r);
      s.vertexShader = s.vertexShader.replace('varying float vH;', 'varying float vH;\nvarying vec2 vAt;').replace('vH = position.y;', 'vH = position.y; vAt = position.xy;');
      s.fragmentShader = s.fragmentShader.replace('varying float vH;', `varying float vH;
varying vec2 vAt;
float dot1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float cloudy(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dot1(i), dot1(i + vec2(1, 0)), f.x), mix(dot1(i + vec2(0, 1)), dot1(i + 1.0), f.x), f.y); }`)
        .replace('smoothstep(-0.5, 0.5, vH));', `smoothstep(-0.5, 0.5, vH));
vec2 along = mat2(0.82, 0.57, -0.57, 0.82) * vAt;
float strokes = cloudy(along * vec2(5.0, 38.0)), grain = cloudy(vAt * 75.0);
diffuseColor.rgb = mix(uLight, vec3(1.0), 0.22);
diffuseColor.a = mix(0.72, 1.0, smoothstep(0.2, 0.52, strokes * 0.6 + grain * 0.4));`);
    };
    m.customProgramCacheKey = () => 'chalk';
  }
  return m;
}
const nothing = new THREE.MeshBasicMaterial({ visible: false });
const materials = new Map<string, Record<Layer, THREE.Material>>();
function materialsOf(color: number, finish: Finish) {
  const index = color % PALETTE.length, key = `${finish}:${index}`;
  let set = materials.get(key);
  if (!set) {
    const made: Material = FINISHES[finish], pair = PALETTE[index]!;
    materials.set(key, set = { navy: made.chalk ? nothing : navy, white: made.chalk ? nothing : made.rim?.(pair[0]) ?? white, body: bodyMaterial(pair, made) });
  }
  return set;
}

export const letterWidth = (ch: string, font = FREDOKA) => font.letters[ch]!.width;

/** How far a mark reaches above and below the letter, whose own height is 1. */
export function letterReach(ch: string, font = FREDOKA) {
  const ys = font.letters[ch]!.body.flat(2).map(([, y]) => y!);
  return { above: Math.max(0, Math.max(...ys) - 0.5), below: Math.max(0, -0.5 - Math.min(...ys)) };
}

export function makeLetter(ch: string, color: number, { font = FREDOKA, finish = 'enamel' }: Dress = {}): THREE.Group {
  const group = new THREE.Group(), made = materialsOf(color, finish);
  for (const layer of Object.keys(LAYERS) as Layer[]) {
    const mesh = new THREE.Mesh(layerGeometry(ch, layer, font), made[layer]);
    mesh.castShadow = layer === 'navy' && finish !== 'chalk';
    group.add(mesh);
  }
  return group;
}
