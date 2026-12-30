// What lives in the themes outdoors: the forest, winter, the playground, the farm and the orchard.
import * as THREE from 'three';
import { view } from './engine.ts';
import type { Add, Lights } from './looks.ts';
import { rand } from './motion.ts';
import { LIT, polygon } from './paper.ts';
import { flat, solid } from './prop.ts';
import { GROUND, type Layer, type Scene } from './scenes.ts';

const { sin, cos, abs, floor, max, min, PI } = Math;
type Decorate = (add: Add, s: Scene, sunX: number) => Lights;

/** Second of the stage clock, and the one at which the last celebration began. */
let now = 0, began = -99;
export const cheer = () => { began = now; };
/** From 1 at the start of a celebration down to 0 when it is over. */
const joy = () => max(0, 1 - (now - began) / 4);
/** Small jumps for joy. */
const hop = (t: number, high = 0.35) => abs(sin(t * 7)) * high * min(1, joy() * 2);

/** How high a landscape layer is at `x`. Where it has a roof, that is the roof. */
function top(layer: Layer, x: number) {
  let high = -9;
  for (const shape of layer.shapes) {
    const points = shape.getPoints();
    points.forEach((a, i) => {
      const b = points[(i + 1) % points.length]!;
      if (a.x !== b.x && min(a.x, b.x) <= x && x <= max(a.x, b.x)) high = max(high, a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x));
    });
  }
  return high;
}
/** Sets the drawings of a theme on the stage. */
function setter(add: Add, s: Scene) {
  /** On a narrow screen everything is smaller, so the middle stays free for the letters. */
  const k = max(0.5, min(1, view.w / 13));
  /** From -0.5 at the left edge of the screen to 0.5 at the right one, at any depth. */
  const across = (u: number, z: number) => (u * view.w * (14 - z)) / 14;
  /** The place belongs to a holder, which rises with the scenery. What is returned moves around that place. */
  const set = (thing: THREE.Object3D, u: number, y: number, z: number, size: number, wait: number, from?: number) => {
    const holder = new THREE.Group().add(thing);
    holder.position.set(across(u, z), y, z);
    thing.scale.set(size, abs(size), 1);
    add(holder, wait, from);
    return thing;
  };
  return {
    k, across,
    /** Stands behind a layer, 0 at the back and 2 in front, so its foot is hidden, but never sinks into the ground. A size below 0 turns it round. */
    behind(layer: number, path: string, u: number, size: number, colors: Record<string, string> = {}, deep = 0.1) {
      const l = s.layers[layer]!, z = l.z - 0.25 - rand(0, 0.05), x = across(u, l.z), wide = 0.4 * abs(size) * k;
      // The lowest place under it counts, so nothing stands on the point of a roof or of a mountain.
      return set(solid(path, colors), u, max(GROUND - 0.1, min(...[-1, -0.5, 0, 0.5, 1].map((side) => top(l, x + side * wide))) - deep), z, size * k, 0.2 + layer * 0.1);
    },
    /** Stands in front of the landscape, behind the front sheet. */
    near: (path: string, u: number, size: number, y = 0, z = -1, colors: Record<string, string> = {}) => set(solid(path, colors), u, GROUND - 0.06 + y * k, z, size * k, 0.35),
    /** Hangs in the air. */
    air: (path: string, u: number, y: number, z: number, size: number, colors: Record<string, string> = {}) => set(solid(path, colors), u, y, z, size * k, 0.3, 8),
  };
}
/** Many small things of one kind that sink slowly, all in one mesh. `place` says where each is at a time. */
function fall(add: Add, shape: THREE.BufferGeometry, colors: string[], count: number, size: [number, number], place: (i: number, t: number, at: THREE.Object3D) => void): (t: number) => void {
  const mesh = new THREE.InstancedMesh(shape, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), count), one = new THREE.Object3D(), tint = new THREE.Color();
  mesh.frustumCulled = false;
  mesh.userData.own = true;
  mesh.userData.release = () => mesh.dispose();
  const sizes = Array.from({ length: count }, () => rand(...size));
  for (let i = 0; i < count; i++) mesh.setColorAt(i, tint.set(colors[i % colors.length]!).multiplyScalar(LIT));
  add(mesh, 0.3, 9);
  return (t) => {
    for (let i = 0; i < count; i++) { one.scale.setScalar(sizes[i]!); place(i, t, one); one.updateMatrix(); mesh.setMatrixAt(i, one.matrix); }
    mesh.instanceMatrix.needsUpdate = true;
  };
}
/** Always the same number from 0 to 1 for the same `i`. */
const lot = (i: number, n = 1) => { const v = sin(i * 127.1 + n * 311.7) * 43758.5453; return v - floor(v); };
/** Leaves that let go now and then, each on its own way. */
const leaves = (add: Add, colors: string[], count: number) => fall(add, flat('themes/forest/leaf'), colors, count, [0.26, 0.42], (i, t, leaf) => {
  const time = 11 + lot(i) * 6, k = ((t + lot(i, 2) * time) % time) / time;
  leaf.position.set((lot(i, 3) - 0.5) * view.w * 1.2 + sin(t * 1.1 + i) * 0.7, 5.4 - k * 9.5, i % 2 ? -4.4 : -2.1);
  leaf.rotation.set(sin(t * 1.3 + i) * 0.7, cos(t * 0.9 + i * 2) * 0.8, sin(t * 1.1 + i + 1) * 0.8);
});

/** Tall trunks in the mist with light between them, an owl that blinks, a deer and a moose, and what grows on the ground. */
export const forest: Decorate = (add, s, sunX) => {
  const lights: Lights = [(t) => { now = t; }], side = Math.sign(sunX), { k, across, behind, near } = setter(add, s);
  for (let i = 0; i < 4; i++) {
    const ray = new THREE.Mesh(new THREE.ShapeGeometry(polygon([[-0.2, 3], [0.2, 3], [1.1, -11], [-1.1, -11]])), new THREE.MeshBasicMaterial({ color: s.sun, transparent: true, opacity: 0.2, depthWrite: false }));
    ray.userData.own = true;
    ray.position.set(side * (1 + i * 2.4) + across(0, -6), 6.5, -6.6 + i * 0.01);
    add(ray, 0.1, 8);
    lights.push((t) => { ray.rotation.z = -side * 0.45 + sin(t * 0.2 + i) * 0.04; });
  }
  const mist = { bark: '#a5c79a', shade: '#98bd90', knot: '#8bb185', moss: '#9fd08c' }, dim = { bark: '#7d8a5a', shade: '#6f7c50', knot: '#616d46', moss: '#79b24a' };
  for (const [u, size] of [[-0.46, 0.55], [-0.3, 0.4], [-0.09, 0.5], [0.13, 0.38], [0.29, 0.52], [0.45, 0.42]] as const) behind(0, 'themes/forest/trunk', u, u > 0.2 ? -size : size, mist, 0.4).scale.y = 1;
  for (const u of [-0.385, 0.375]) behind(1, 'themes/forest/trunk', u, u < 0 ? 0.72 : -0.72, dim, 0.4).scale.y = 1;
  for (const u of [-0.53, 0.53]) near('themes/forest/trunk', u, u < 0 ? 1.05 : -1.05, 0, -1.5).scale.y = 1.05;
  const moose = behind(0, 'themes/forest/moose', side * 0.2, -side * 0.5, {}, 0.12), deer = behind(1, 'themes/forest/deer', -side * 0.22, side * 0.58, {}, 0.12);
  lights.push((t) => { moose.rotation.z = sin(t * 0.4) * 0.018; deer.rotation.z = sin(t * 0.55 + 1) * 0.022; deer.position.y = hop(t); });
  // The owl sits on a branch of a trunk at the side. Its lids are a drawing of their own.
  const owl = new THREE.Group(), lids = solid('themes/forest/lids', {}, 0.01);
  lids.position.z = 0.24;
  owl.add(solid('themes/forest/owl', {}, 0.03), lids);
  owl.scale.set(-side * 0.72 * k, 0.72 * k, 1);
  owl.position.set(across(-side * 0.4, -3.2), 0.5 + 0.85 * (1 - k), -3.2);
  add(owl, 0.4, 8);
  lights.push((t) => { const b = t % 5.3; lids.visible = (b > 2 && b < 2.16) || (b > 2.36 && b < 2.5); owl.rotation.z = sin(t * 0.5) * 0.02 + sin(t * 9) * 0.05 * joy(); });
  near('themes/forest/fern', -0.44, 0.95); near('themes/forest/fern', 0.47, 0.8);
  near('themes/forest/mushrooms', side * 0.4, 0.78, 0, -0.9); near('themes/forest/berries', -side * 0.36, 0.72, 0, -0.95);
  lights.push(leaves(add, ['#e8b04a', '#8fbf4a', '#d9822e'], 7));
  return lights;
};

/** Snow that falls slowly on firs, a snowman and a penguin, an igloo and a Christmas tree. */
export const winter: Decorate = (add, s, sunX) => {
  const lights: Lights = [(t) => { now = t; }], side = Math.sign(sunX), { behind, near } = setter(add, s);
  const far = { trunk: '#8d8fa8', low: '#8fc0c9', high: '#9bcad1', snow: '#f4fbff' };
  for (const [u, size] of [[-0.47, 0.8], [-0.36, 0.6], [-0.06, 0.55], [0.09, 0.7], [0.34, 0.62], [0.46, 0.85]] as const) behind(0, 'themes/winter/fir', u, size, far, 0.2);
  for (const [u, size] of [[-0.42, 1.15], [-0.31, 0.85], [0.3, 0.8], [0.43, 1.2]] as const) behind(1, 'themes/winter/fir', u, size, {}, 0.15);
  behind(1, 'themes/winter/igloo', -side * 0.17, side * 0.78, {}, 0.12);
  const tree = behind(2, 'themes/winter/christmas-tree', side * 0.33, 0.95, {}, 0.1);
  const snowman = near('themes/winter/snowman', -side * 0.42, side * 0.82), penguin = near('themes/winter/penguin', side * 0.435, 0.72);
  near('themes/winter/snowballs', -side * 0.315, 0.5, 0, -0.9);
  lights.push((t) => {
    const w = t % 9;
    penguin.rotation.z = (w < 2 ? sin(w * PI * 3) * 0.07 * sin((w / 2) * PI) : 0) + sin(t * 9) * 0.1 * joy();
    penguin.position.y = hop(t, 0.3);
    snowman.rotation.z = sin(t * 0.7) * 0.012 + sin(t * 5) * 0.05 * joy();
    tree.rotation.z = sin(t * 6) * 0.03 * joy();
  });
  lights.push(fall(add, new THREE.CircleGeometry(1, 10), ['#ffffff'], 70, [0.035, 0.085], (i, t, flake) => {
    const z = [-5.6, -4.2, -2, -0.6][i % 4]!, tall = 11;
    flake.position.set((lot(i, 3) - 0.5) * (view.w + 2) * (1 - z / 14) + sin(t * 0.6 + i) * 0.35, 5.6 - ((t * (0.35 + lot(i) * 0.3) + lot(i, 2) * tall) % tall), z);
  }));
  return lights;
};

/** A slide, a teddy on a swing, a sandpit, a ball that bounces and a kite in the wind. */
export const playground: Decorate = (add, s, sunX) => {
  const lights: Lights = [(t) => { now = t; }], side = Math.sign(sunX), { k, behind, near, air } = setter(add, s);
  behind(2, 'themes/playground/slide', -side * 0.34, side * 1.12, {}, 0.12);
  const frame = behind(2, 'themes/playground/frame', side * 0.345, 1, {}, 0.12), swing = solid('themes/playground/swing', {}, 0.03);
  swing.position.set(0, 2.7, 0.12);
  frame.add(swing);
  // Wound on by a celebration, it swings higher.
  let far = 0.2;
  lights.push((t) => { far += (0.2 + 0.45 * min(1, joy() * 2) - far) * 0.03; swing.rotation.z = sin(t * 1.7) * far; });
  near('themes/playground/sandpit', side * 0.42, 0.95, 0, -1.2); near('themes/playground/bucket', side * 0.36, 0.55, 0.12, -0.9);
  const ball = near('themes/playground/ball', -side * 0.42, 0.82);
  lights.push((t) => {
    const b = t % 8, high = b < 0.7 ? 0.5 * 4 * (b / 0.7) * (1 - b / 0.7) : b < 1.2 ? 0.22 * 4 * ((b - 0.7) / 0.5) * (1 - (b - 0.7) / 0.5) : 0;
    ball.position.y = (high + hop(t, 0.9)) * k;
  });
  for (const [u, y, size, paper, z] of [[-side * 0.2, 3.1, 0.8, '#ef4d5a', -5.2], [side * 0.14, 3.7, 0.55, '#8a5bd6', -5.6]] as const) {
    const kite = air('themes/playground/kite', u, y, z, size, { paper });
    lights.push((t) => { kite.position.x = sin(t * 0.5 + u * 9) * 0.5; kite.position.y = sin(t * 0.8 + u * 5) * 0.2; kite.rotation.z = -0.25 + sin(t * 0.9 + u * 7) * 0.14 + sin(t * 8) * 0.1 * joy(); });
  }
  return lights;
};

/** A barn, a tractor that drives past, hens and a chick, a fence, hay and sunflowers. */
export const farm: Decorate = (add, s, sunX) => {
  const lights: Lights = [(t) => { now = t; }], side = Math.sign(sunX), { k, behind, near } = setter(add, s);
  behind(1, 'themes/farm/silo', -side * 0.42, 0.85, {}, 0.15); behind(1, 'themes/farm/barn', -side * 0.31, 0.9, {}, 0.15);
  behind(1, 'themes/farm/hay', side * 0.36, 0.72, {}, 0.12); behind(1, 'themes/farm/hay', side * 0.45, 0.55, {}, 0.12);
  const tractor = new THREE.Group(), big = solid('themes/farm/wheel', {}, 0.03), small = solid('themes/farm/wheel', {}, 0.03), size = 0.6 * k;
  big.position.set(-0.52, 0.46, 0.12); small.position.set(0.8, 0.3, 0.12); small.scale.set(0.64, 0.64, 1);
  tractor.add(solid('themes/farm/tractor', {}, 0.03), big, small);
  tractor.scale.set(size, size, 1);
  tractor.position.set(0, GROUND - 0.08, -2);
  add(new THREE.Group().add(tractor), 0.4);
  const wide = view.w * 0.6 + 1.5, start = rand(0.3, 1.7) * wide;
  lights.push((t) => {
    // It drives past slowly and is away for as long as it takes to come back.
    const gone = t * 0.42 + start;
    tractor.position.x = (gone % (3 * wide)) - wide;
    big.rotation.z = -gone / (0.48 * size); small.rotation.z = -gone / (0.31 * size);
  });
  near('themes/farm/fence', -0.46, 0.8, 0, -1.6); near('themes/farm/fence', 0.46, 0.8, 0, -1.6);
  near('themes/farm/sunflower', -0.475, 0.62, 1.55, -1.3); near('themes/farm/sunflower', 0.475, 0.55, 1.35, -1.3);
  const birds = [near('themes/farm/hen', side * 0.41, -side * 0.72, 0, -0.9), near('themes/farm/hen', -side * 0.42, side * 0.62, 0, -0.9), near('themes/farm/chick', -side * 0.335, side * 0.62, 0, -0.85)];
  // One after another they pick a grain.
  birds.forEach((bird, i) => {
    const faces = Math.sign(bird.scale.x);
    lights.push((t) => { const p = (t + i * 2.3) % 7; bird.rotation.z = -faces * (p < 1.2 ? abs(sin((p / 1.2) * PI * 2)) * 0.34 : 0); bird.position.y = hop(t + i, 0.3) * k; });
  });
  return lights;
};

/** Trees full of apples in autumn colours, a ladder, baskets that apples drop into, bees and a hedgehog. */
export const orchard: Decorate = (add, s, sunX) => {
  const lights: Lights = [(t) => { now = t; }], side = Math.sign(sunX), { k, across, behind, near } = setter(add, s);
  for (const [u, size, crown, light] of [[-0.44, 0.62, '#d9822e', '#eda24a'], [-0.24, 0.52, '#c75a30', '#dd7a45'], [0.06, 0.5, '#e0a035', '#f0bd5a'], [0.25, 0.56, '#c75a30', '#dd7a45'], [0.45, 0.64, '#d9822e', '#eda24a']] as const) behind(0, 'themes/orchard/tree', u, size, { crown, light }, 0.15);
  const tree = behind(2, 'themes/orchard/tree', -side * 0.36, 1.15, {}, 0.15), other = behind(2, 'themes/orchard/tree', side * 0.4, -1.02, { crown: '#7fa23a', light: '#9dbd4e', apple: '#ffc93c', shine: '#fff0b0' }, 0.15);
  const ladder = near('themes/orchard/ladder', side * 0.335, 0.92, 0.2, -1.9);
  ladder.rotation.z = -side * 0.16;
  near('themes/orchard/basket', side * 0.43, 0.78);
  near('themes/orchard/basket', -side * 0.34, 0.86);
  const rim = GROUND + 0.6 * k, hedgehog = near('themes/orchard/hedgehog', -side * 0.45, side * 0.55, 0, -0.85);
  const apple = solid('themes/orchard/apple', {}, 0.03), twig = GROUND + 1.9 * k;
  apple.scale.set(0.42 * k, 0.42 * k, 1);
  const holder = new THREE.Group().add(apple);
  holder.position.set(across(-side * 0.34, -1.15), 0, -1.15);
  add(holder, 0.4);
  let shaken = 0;
  lights.push((t) => {
    // It ripens, lets go and lands among the others. In a celebration one follows the other.
    const p = (t + (shaken += joy() * 0.03)) % 8, ripe = min(1, p / 1.5), drop = max(0, (p - 6.4) / 0.6);
    apple.visible = drop < 1;
    apple.scale.set(0.42 * k * ripe, 0.42 * k * ripe, 1);
    apple.position.y = twig + (rim - twig) * min(1, drop) ** 2;
    apple.rotation.z = p > 5 && p < 6.4 ? sin(p * 14) * 0.12 : 0;
    tree.rotation.z = sin(t * 0.5) * 0.008 + sin(t * 12) * 0.02 * joy(); other.rotation.z = sin(t * 0.45 + 2) * 0.008 + sin(t * 12) * 0.02 * joy();
    hedgehog.position.y = hop(t, 0.2) * k;
  });
  for (const [u, y, a] of [[-0.12, 2.5, 0], [0.2, 3.2, 2.4]] as const) {
    const bee = solid('themes/orchard/bee', {}, 0.02), turn = (t: number) => across(u, -4.6) + sin(t * 0.45 + a) * 1.7;
    bee.position.z = -4.6;
    add(new THREE.Group().add(bee), 0.4, 8);
    lights.push((t) => {
      const right = cos(t * 0.45 + a) > 0 ? 1 : -1;
      bee.position.x = turn(t); bee.position.y = y + sin(t * 0.9 + a) * 0.45 + sin(t * 5) * 0.05;
      bee.scale.set(right * 0.5 * max(0.7, k), 0.5 * max(0.7, k), 1);
    });
  }
  lights.push(leaves(add, ['#d9682e', '#f0a63a', '#c7432e'], 6));
  return lights;
};
