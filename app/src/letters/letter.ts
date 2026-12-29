import * as THREE from 'three';
import { mergeVertices, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import data from './outlines.json';

type Ring = number[][];
interface Outline { width: number; body: Ring[][]; white: Ring[][]; navy: Ring[][] }
const outlines = data as unknown as Record<string, Outline>;

export const ALL_LETTERS = Object.keys(outlines);
export const PALETTE: [light: string, dark: string][] = [
  ['#ff7a59', '#e8114a'], ['#ffd23f', '#ff8800'], ['#7be05a', '#0f9d4c'],
  ['#4cc9ff', '#1560f0'], ['#ff7ad9', '#c9128f'], ['#b48bff', '#6420d8'], ['#3fe0bd', '#00808c'],
];

/**
 * Litera to trzy pełne, zamknięte bryły wciśnięte jedna w drugą jak emaliowana przypinka:
 * granatowa podkładka, na niej biała, na niej kolorowa litera. Przednie ściany leżą na różnych
 * głębokościach i żadne dwie się nie pokrywają, więc nie migoczą i nie rozjeżdżają się przy obrocie.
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

export function layerGeometry(ch: string, layer: Layer): THREE.BufferGeometry {
  const key = `${ch}:${layer}`;
  let geometry = cache.get(key);
  if (!geometry) {
    const { back, front, bevel } = LAYERS[layer];
    const raw = new THREE.ExtrudeGeometry(outlines[ch]![layer].map(toShape), {
      depth: front - back - 2 * bevel, bevelEnabled: true, bevelThickness: bevel,
      bevelSize: bevel, bevelOffset: -bevel, bevelSegments: layer === 'body' ? 6 : 2,
    });
    raw.translate(0, 0, back + bevel);
    raw.deleteAttribute('uv');
    raw.deleteAttribute('normal');
    // Wygładza krzywizny, a zostawia ostre tylko prawdziwe krawędzie.
    geometry = toCreasedNormals(mergeVertices(raw, 1e-5), THREE.MathUtils.degToRad(40));
    cache.set(key, geometry);
  }
  return geometry;
}

const plates = {
  navy: new THREE.MeshStandardMaterial({ color: '#2b1a5a', roughness: 0.6 }),
  white: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6 }),
};

const bodies = PALETTE.map(([light, dark]) => {
  const m = new THREE.MeshPhysicalMaterial({ roughness: 0.38, clearcoat: 0.5, clearcoatRoughness: 0.25 });
  // Gradient liczony w shaderze, dzięki czemu wszystkie kolory dzielą jedną geometrię.
  m.onBeforeCompile = (s) => {
    s.uniforms.uLight = { value: new THREE.Color(light) };
    s.uniforms.uDark = { value: new THREE.Color(dark) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vH;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvH = position.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vH;\nuniform vec3 uLight, uDark;')
      .replace('#include <color_fragment>', 'diffuseColor.rgb = mix(uDark, uLight, smoothstep(-0.5, 0.5, vH));');
  };
  return m;
});

export const letterWidth = (ch: string) => outlines[ch]!.width;

export function makeLetter(ch: string, color: number): THREE.Group {
  const group = new THREE.Group();
  for (const layer of Object.keys(LAYERS) as Layer[]) {
    const mesh = new THREE.Mesh(layerGeometry(ch, layer), layer === 'body' ? bodies[color % bodies.length] : plates[layer]);
    mesh.castShadow = layer === 'navy';
    group.add(mesh);
  }
  return group;
}
