// A paper train that runs to the left. Its size is 1 for a letter in a wagon.
import * as THREE from 'three';
import { onFrame, removeFromStage, scene, view } from './engine.ts';
import { calm, ease, rand, tween } from './motion.ts';
import { cut, disc, polygon, sheet } from './paper.ts';
import { play } from './sound.ts';

/** How far the engine reaches in front of its middle. */
const NOSE = 0.76;
const ENGINE = 1.41, WAGON = 1.16, SPACE = 0.09, FLOOR = 0.3;
/** One way in or out, in seconds. */
export const RIDE = 1.7;
const COLORS = ['#7be05a', '#4cc9ff', '#ffb347', '#ff8ed4', '#b48bff', '#3fe0bd', '#ffd23f'];
const dark = '#2b1a5a';

function part(shape: THREE.Shape, color: string, x: number, y: number, z: number, depth = 0.05) { const m = cut(shape, color, depth); m.position.set(x, y, z); return m; }
function wheel(r: number, x: number) {
  const g = new THREE.Group();
  g.add(part(disc(r), dark, 0, 0, 0), part(disc(r * 0.62), '#ffffff', 0, 0, 0.055, 0.01), ...[0, 1].map((i) => { const spoke = part(polygon([[-r * 0.62, -r * 0.12], [r * 0.62, -r * 0.12], [r * 0.62, r * 0.12], [-r * 0.62, r * 0.12]]), dark, 0, 0, 0.06 + i * 0.004, 0.01); spoke.rotation.z = (i * Math.PI) / 2; return spoke; }));
  g.position.set(x, r, 0.2);
  g.userData.r = r;
  return g;
}
function engine() {
  const g = new THREE.Group(), block = (x: number, y: number, w: number, h: number) => polygon([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);
  g.add(
    part(block(-0.55, FLOOR, 0.66, 0.42), '#1560f0', 0, 0, 0.02), part(block(-0.55, FLOOR + 0.3, 0.66, 0.12), '#4cc9ff', 0, 0, 0.08, 0.01),
    part(polygon([[-0.42, 0.7], [-0.24, 0.7], [-0.19, 1.06], [-0.47, 1.06]]), dark, 0, 0, 0), part(block(-0.53, 1.04, 0.4, 0.12), '#ff7a59', 0, 0, 0.03),
    part(disc(0.11), '#ffc94d', -0.04, 0.72, 0),
    part(block(0.06, FLOOR, 0.54, 0.86), '#e8114a', 0, 0, 0.05), part(sheet(0.34, 0.32, 0.05), '#d8f6ff', 0.33, 0.87, 0.1, 0.02), part(block(0, 1.13, 0.68, 0.14), '#ff7a59', 0, 0, 0.08),
    part(polygon([[-0.55, 0.4], [-0.55, 0.12], [-0.76, 0.12]]), '#ffc94d', 0, 0, 0.04), part(block(-0.55, 0.2, 1.15, 0.12), dark, 0, 0, 0.1),
  );
  const wheels = [wheel(0.15, -0.38), wheel(0.15, -0.04), wheel(0.21, 0.37)];
  g.add(...wheels);
  return { g, wheels };
}
function wagon(color: string) {
  const g = new THREE.Group(), w = WAGON;
  g.add(part(sheet(w, 1.02, 0.1), color, 0, FLOOR + 0.51, 0), part(sheet(w, 1.02, 0.1, 0.055), '#ffffff', 0, FLOOR + 0.51, 0.05, 0.02), part(polygon([[-w / 2 - SPACE, 0.22], [w / 2, 0.22], [w / 2, 0.32], [-w / 2 - SPACE, 0.32]]), dark, 0, 0, 0.03));
  const wheels = [wheel(0.15, -0.32), wheel(0.15, 0.32)];
  g.add(...wheels);
  return { g, wheels };
}

/** Paper smoke. It stays where it left the chimney. */
interface Cloud { mesh: THREE.Mesh; age: number; life: number; size: number; drift: number }
let clouds: Cloud[] = [];
onFrame((dt) => {
  clouds = clouds.filter((c) => {
    c.age += dt;
    const k = c.age / c.life;
    if (k >= 1) { removeFromStage(c.mesh); return false; }
    c.mesh.position.x += c.drift * dt;
    c.mesh.position.y += c.size * (4.4 - 2.4 * k) * dt;
    // Paper does not fade: it grows, and then it shrinks away.
    c.mesh.scale.setScalar(Math.max(0.001, c.size * (0.45 + 0.75 * ease.out(Math.min(1, k * 1.6))) * (k > 0.6 ? 1 - ((k - 0.6) / 0.4) ** 2 : 1)));
    return true;
  });
});

export type Train = ReturnType<typeof createTrain>;
export function createTrain(wagons: number, hue = 0) {
  const root = new THREE.Group(), front = engine(), cars = Array.from({ length: wagons }, (_, i) => wagon(COLORS[(hue + i) % COLORS.length]!));
  const length = ENGINE + wagons * (WAGON + SPACE);
  root.add(front.g, ...cars.map((c) => c.g));
  front.g.position.x = -length / 2 + NOSE;
  cars.forEach((c, i) => { c.g.position.x = -length / 2 + ENGINE + SPACE + WAGON / 2 + i * (WAGON + SPACE); });
  const wheels = [front, ...cars].flatMap((c) => c.wheels);
  let size = 1, home = 0, offset = 0, speed = 0, wait = 0.4;
  scene.add(root);
  const move = (to: number, dt: number) => {
    const by = to - offset;
    offset = to;
    speed = dt ? Math.abs(by) / dt : 0;
    root.position.x = home + offset;
    wheels.forEach((w) => { w.rotation.z -= by / size / w.userData.r; });
  };
  const away = () => view.w / 2 + (length * size) / 2 + 0.4;
  return {
    root, length,
    /** The place for letters in a wagon, counted from the middle of its lower edge. */
    seat: { y: FLOOR + 0.1, width: WAGON * 0.86, height: 0.78 },
    /** How far the middle of a wagon at the stop is from the middle of the stage. */
    stop: (i: number) => home + cars[i]!.g.position.x * size,
    /** What is put in a wagon rides and hops with it. */
    board(i: number, o: THREE.Object3D) { cars[i]!.g.add(o); },
    place(x: number, y: number, s: number) { home = x; size = s; root.scale.setScalar(s); root.position.set(x + offset, y, 0); },
    arrive(done?: () => void) {
      if (calm) { done?.(); return; }
      play.steam([0, 0.13, 0.28, 0.45, 0.65, 0.89, 1.18, 1.55]);
      const from = away();
      move(from, 0);
      tween(RIDE, (k, dt) => move(from * (1 - k) ** 3, dt), () => { speed = 0; done?.(); });
    },
    /** Whistles, leaves the stage and is gone. */
    depart() {
      play.whistle();
      if (calm) { this.remove(); return; }
      play.steam([0.35, 0.72, 1.02, 1.26, 1.45, 1.6, 1.73, 1.85]);
      const to = -away();
      tween(RIDE, (k, dt) => move(to * k ** 2.6, dt), () => this.remove(), 0.25);
    },
    /** One wagon jumps, so a child looks at it. */
    hop(i: number) { const { g } = cars[i]!; tween(0.32, (k) => { g.position.y = Math.sin(k * Math.PI) * 0.16; }); },
    /** Thick smoke on the way, a small cloud now and then at the stop. */
    update(dt: number) {
      wait -= dt;
      if (calm || wait > 0 || !root.parent) return;
      const driving = speed > 0.5, mesh = cut(disc(1), '#ffffff', 0.03), s = size * (driving ? 0.27 : 0.17) * rand(0.8, 1.2);
      wait = driving ? 0.09 : 0.95;
      mesh.position.set(root.position.x + (front.g.position.x - 0.33) * size, root.position.y + 1.2 * size, -0.3 - rand(0, 0.3));
      mesh.scale.setScalar(0.001);
      scene.add(mesh);
      clouds.push({ mesh, age: 0, life: driving ? 1.3 : 1.9, size: s, drift: size * rand(0.15, 0.5) });
    },
    /** The seconds until the way out is free for the next one. */
    clears: calm ? 0.1 : RIDE + 0.3,
    remove() { removeFromStage(root); },
  };
}
