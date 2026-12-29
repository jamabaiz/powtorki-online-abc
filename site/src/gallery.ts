// Stage 1: gallery for judging letter quality. A key enlarges one letter, a click or Esc shows all.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ALL_LETTERS, LAYERS, PALETTE, layerGeometry, letterWidth, makeLetter, type Layer } from '@abc/shared/letters/letter.ts';

const renderer = new THREE.WebGLRenderer({ canvas: document.querySelector<HTMLCanvasElement>('#stage')!, antialias: true });
const scene = new THREE.Scene();
scene.background = new THREE.Color('#9fdcff');
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.55;
const sun = new THREE.DirectionalLight('#fff6e6', 1.5);
sun.position.set(-3, 6, 8);
scene.add(sun, new THREE.HemisphereLight('#ffffff', '#cfe8ff', 0.5));
const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
camera.position.z = 14;

const letters = ALL_LETTERS.map((ch, i) => {
  const mesh = makeLetter(ch, i % PALETTE.length);
  scene.add(mesh);
  return { ch, mesh };
});
let single: string | null = null;
let fixedAngle: number | null = null;

function layout() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  const h = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const w = h * camera.aspect;
  const cols = Math.max(3, Math.round(Math.sqrt((letters.length * w) / h)));
  const rows = Math.ceil(letters.length / cols);
  letters.forEach(({ ch, mesh }, i) => {
    mesh.visible = !single || single === ch;
    const size = single ? Math.min(h * 0.75, (w * 0.8) / letterWidth(ch)) : Math.min((h / rows) * 0.72, (w / cols) * 0.62);
    mesh.scale.setScalar(size);
    mesh.position.set(single ? 0 : ((i % cols) + 0.5) * (w / cols) - w / 2, single ? 0 : h / 2 - (Math.floor(i / cols) + 0.5) * (h / rows), 0);
  });
}
const show = (ch: string | null) => { single = ch; layout(); };

addEventListener('resize', layout);
addEventListener('click', () => show(null));
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey) return;
  const ch = e.key.toUpperCase();
  if (ALL_LETTERS.includes(ch)) show(ch);
  else if (e.key === 'Escape') show(null);
});
layout();
renderer.setAnimationLoop((t) => {
  letters.forEach(({ mesh }, i) => { mesh.rotation.set(0.05, fixedAngle ?? Math.sin(t / 900 + i * 0.4) * 0.55, 0); });
  renderer.render(scene, camera);
});

/** Hooks for tests/letters. */
declare global { interface Window { abcLetters: unknown } }
window.abcLetters = {
  letters: ALL_LETTERS, layers: Object.keys(LAYERS), show, angle: (a: number | null) => { fixedAngle = a; },
  /** Number of edges shared by an odd number of triangles (0 = watertight solid). */
  openEdges(ch: string, layer: Layer) {
    const p = layerGeometry(ch, layer).getAttribute('position');
    const id = (i: number) => [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 1e5)).join();
    const edges = new Map<string, number>();
    for (let i = 0; i < p.count; i += 3) {
      const t = [id(i), id(i + 1), id(i + 2)];
      if (new Set(t).size < 3) continue;
      for (let k = 0; k < 3; k++) {
        const e = [t[k], t[(k + 1) % 3]].sort().join('|');
        edges.set(e, (edges.get(e) ?? 0) + 1);
      }
    }
    return [...edges.values()].filter((n) => n % 2).length;
  },
};
