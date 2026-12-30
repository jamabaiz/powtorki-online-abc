// What each theme adds to the paper scene and how things move in it. A new theme is one more entry in LOOKS.
import * as THREE from 'three';
import type { Theme } from '../core/themes.ts';
import type { FontName } from '../letters/fonts.ts';
import type { Finish } from '../letters/letter.ts';
import type { Carrier, Exit } from './exits.ts';
import { view } from './engine.ts';
import { rand } from './motion.ts';
import { chalk, cut, edgeGeometry, paper, polygon, smudges, spot } from './paper.ts';
import { cheer, farm, forest, orchard, playground, winter } from './outdoors.ts';
import { flat, prop, read } from './prop.ts';
import { GROUND, NEON, type Scene } from './scenes.ts';

const { sin, cos, PI, pow } = Math;
export type Add = (m: THREE.Object3D, wait: number, from?: number) => void;
export type Lights = ((time: number) => void)[];

function disco(add: Add, s: Scene, x: number): Lights {
  const lights: Lights = [];
  s.layers.forEach((l, i) => {
    const line = new THREE.MeshBasicMaterial(), glow = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.22 });
    const edge = new THREE.Group().add(new THREE.Mesh(edgeGeometry(l.shapes, 0.34), glow), new THREE.Mesh(edgeGeometry(l.shapes, 0.07), line));
    edge.children[1]!.position.z = 0.01;
    edge.position.z = l.z + 0.07;
    add(edge, 0.12 + i * 0.1);
    const from = new THREE.Color(s.lines![i]!), to = new THREE.Color(s.lines![(i + 1) % s.lines!.length]!);
    lights.push((t) => { line.color.lerpColors(from, to, 0.5 - 0.5 * cos(t * 0.35 + i)); glow.color.copy(line.color); });
  });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 22, 13), new THREE.MeshStandardMaterial({ color: s.sun, metalness: 1, roughness: 0.18, flatShading: true, envMapIntensity: 2.4 }));
  const cord = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 5), new THREE.MeshBasicMaterial({ color: s.sun }));
  cord.position.y = 3.4;
  const hung = new THREE.Group().add(ball, cord);
  hung.position.set(x, s.sunY, -5.7);
  add(hung, 0.3, 8);
  lights.push((t) => { ball.rotation.y = t * 0.35; });
  for (let i = 0; i < 9; i++) {
    const m = spot(), a = rand(0, 6), r = rand(1.1, 2.2);
    m.material.color.set(NEON[i % NEON.length]!);
    m.scale.setScalar(r);
    const wrap = new THREE.Group().add(m);
    wrap.position.z = -6.7;
    add(wrap, 0.4);
    lights.push((t) => m.position.set((i - 4) * 2.4 + sin(t * 0.22 + a) * 1.6, 2.4 + sin(t * 0.17 + a * 2) * 2, 0));
  }
  return lights;
}
/** A ringed planet, a small moon and a rocket on its way. */
function space(add: Add, s: Scene, x: number, drifting: THREE.Object3D[]): Lights {
  const planet = prop('themes/space/planet');
  planet.rotation.z = 0.35;
  planet.position.set(x, s.sunY, -5.9);
  add(planet, 0.2);
  const moon = prop('themes/space/moon');
  moon.position.set(-x * 0.62, 3.5, -6);
  add(moon, 0.3);
  const rocket = prop('themes/space/rocket');
  rocket.position.set(-11, 1.7, -5.4); rocket.rotation.z = 0.12; rocket.scale.setScalar(0.75);
  drifting.push(rocket); add(rocket, 0.4);
  return [(t) => { planet.rotation.z = 0.35 + sin(t * 0.2) * 0.06; }];
}
/** Light from the surface, bubbles, fish and seaweed. */
function underwater(add: Add, s: Scene, _x: number, drifting: THREE.Object3D[]): Lights {
  const lights: Lights = [];
  for (let i = 0; i < 5; i++) {
    const ray = new THREE.Mesh(new THREE.ShapeGeometry(polygon([[-0.16, 3], [0.16, 3], [1.3, -11], [-1.3, -11]])), new THREE.MeshBasicMaterial({ color: s.sun, transparent: true, opacity: 0.13, depthWrite: false }));
    ray.position.set(-8 + i * 4, 6.5, -6.6 + i * 0.01);
    add(ray, 0.1, 8);
    lights.push((t) => { ray.rotation.z = 0.2 + sin(t * 0.25 + i) * 0.07; });
  }
  for (let i = 0; i < 14; i++) {
    const r = rand(0.07, 0.2) * 2, bubble = prop('themes/underwater/bubble', {}, 0.02), wrap = new THREE.Group().add(bubble), a = rand(0, 9), x = -9 + i * 1.4;
    bubble.scale.set(r, r, 1);
    wrap.position.z = i % 3 ? -4.2 : -1.6;
    add(wrap, 0.3);
    lights.push((t) => bubble.position.set(x + sin(t * 0.8 + a) * 0.2, ((t * 0.45 + a) % 9) - 3.5, 0));
  }
  for (const [x, y, k, body, fin] of [[-7, 2.6, 0.8, '#ffb347', '#ff7b54'], [2.5, 3.6, 0.55, '#ff8fb8', '#e0558f'], [8, 1.4, 0.65, '#ffe066', '#ffb020']] as const) {
    const fish = prop('themes/underwater/fish', { body, fin });
    fish.position.set(x, y, -5.3); fish.scale.setScalar(k);
    drifting.push(fish); add(fish, 0.3);
    lights.push((t) => { fish.rotation.z = sin(t * 0.9 + x) * 0.08; });
  }
  for (const [u, h, color] of [[-0.47, 3.4, '#1f9c7a'], [-0.41, 2.3, '#2fb58c'], [0.42, 2.7, '#2fb58c'], [0.48, 3.7, '#1f9c7a']] as const) {
    const weed = prop('themes/underwater/weed', { weed: color });
    weed.scale.y = h;
    weed.position.set(u * view.w * 1.05, GROUND - 0.4, -1);
    add(weed, 0.35);
    lights.push((t) => { weed.rotation.z = sin(t * 0.7 + u * 9) * 0.07; });
  }
  return lights;
}

let ring = () => {};
/** A blackboard with the landscape in chalk, a bell, a paper plane, and things on the desk. Never letters: a child would take them for the task. */
function school(add: Add, s: Scene, x: number, drifting: THREE.Object3D[]): Lights {
  const lights: Lights = [], side = Math.sign(x);
  /** On a narrow screen everything is smaller, so the board stays calm. */
  const k = Math.min(1, view.w / 13), hung = 0.5 + k / 2;
  const wiped = smudges();
  wiped.position.z = -6.9;
  add(wiped, 0, 0);
  s.layers.forEach((l, i) => {
    const line = chalk(edgeGeometry(l.shapes, 0.09), s.lines![i]!, 0.52);
    line.position.z = l.z + 0.07;
    add(line, 0.12 + i * 0.1);
  });
  const sun = chalk(flat('themes/school/sun'), '#ffe28a', 0.8);
  sun.position.set(-x * 1.02, 2.9, -6.6); sun.scale.setScalar(hung);
  add(sun, 0.2);
  lights.push((t) => { sun.rotation.z = sin(t * 0.25) * 0.12; });
  const bell = prop('themes/school/bell');
  bell.scale.setScalar(0.85 * hung); bell.position.set(x, 3.75, -5.4);
  add(bell, 0.3, 8);
  // It swings for a moment and rests again. A celebration rings it.
  let now = 0, rung = -99;
  ring = () => { rung = now; };
  lights.push((t) => {
    now = t;
    const k = t % 14, r = t - rung;
    bell.rotation.z = r < 3 ? sin(r * 11) * 0.34 * (1 - r / 3) : k < 3 ? sin(k * 6) * 0.14 * (1 - k / 3) : 0;
  });
  for (const { name, color, shapes } of read('themes/school/desk').parts) {
    // The front of the desk is the front sheet of the scene.
    if (name === 'desk') continue;
    const board = cut(shapes, color, 0.06), back = name === 'ledge';
    board.position.z = back ? -1.86 : 0.78;
    add(board, back ? 0.15 : 0);
  }
  const chalks = prop('themes/school/chalks');
  chalks.position.set(side * -0.2 * view.w, -1.78, -1.75); chalks.scale.set(k, k, 1);
  add(chalks, 0.3);
  const stand = (path: string, u: number, y: number, size: number, turn = 0) => {
    const thing = prop(path);
    thing.scale.set(size * k, size * k, 1); thing.rotation.z = turn; thing.position.set(u * view.w * 1.04, GROUND + y * k, -1);
    add(thing, 0.35);
  };
  stand('themes/school/books', -0.43, -0.05, 0.95); stand('themes/school/apple', -0.435, 0.92, 0.62); stand('themes/school/pencils', 0.445, -0.05, 0.85);
  const plane = prop('themes/school/plane');
  plane.position.set(-3.4, 1.9, -5); plane.scale.setScalar(0.62);
  drifting.push(plane); add(plane, 0.4);
  lights.push((t) => { plane.rotation.z = 0.14 + sin(t * 0.8) * 0.09; });
  for (let i = 0; i < 16; i++) {
    const m = spot(0.5), a = rand(0, 9), at = -8 + i * 1.07;
    m.scale.setScalar(rand(0.05, 0.12));
    const wrap = new THREE.Group().add(m);
    wrap.position.z = -4.4;
    add(wrap, 0.4);
    lights.push((t) => m.position.set(at + sin(t * 0.3 + a) * 0.5, 4 - ((t * 0.12 + a) % 6), 0));
  }
  return lights;
}

/** Icing over every hill, a doughnut in the sky, and lollipops, a cane and a cake at the sides. */
function sweets(add: Add, s: Scene, x: number): Lights {
  const lights: Lights = [], k = Math.min(1, view.w / 13);
  s.layers.forEach((l, i) => {
    const icing = paper(ICING[i]!), group = new THREE.Group(), top = l.shapes.flatMap((shape) => shape.getPoints()).filter(({ y }) => y > -10);
    const heightAt = (x: number) => Math.max(...top.slice(1).flatMap((b, j) => { const a = top[j]!, low = Math.min(a.x, b.x), high = Math.max(a.x, b.x); return x < low || x > high ? [] : [high === low ? Math.max(a.y, b.y) : a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x)]; }));
    const drips: THREE.Shape[] = [];
    for (let at = -13; at < 13; at += rand(0.42, 0.75)) {
      const r = rand(0.09, 0.15), long = rand(0.12, 0.5), y = heightAt(at);
      if (!Number.isFinite(y)) continue;
      const drip = new THREE.Shape();
      drip.moveTo(at - r, y); drip.lineTo(at - r, y - long); drip.absarc(at, y - long, r, PI, PI * 2, false); drip.lineTo(at + r, y); drip.closePath();
      drips.push(drip);
    }
    for (const g of [edgeGeometry(l.shapes, [0.28, 0.24, 0.15][i]!), new THREE.ShapeGeometry(drips)]) { const m = new THREE.Mesh(g, icing); m.userData.own = true; group.add(m); }
    group.position.z = l.z + 0.12;
    add(group, 0.12 + i * 0.1);
  });
  const { color, shapes } = read('themes/sweets/chocolate').parts.find((p) => p.name === 'pieces')!, pieces = cut(shapes, color, 0.05);
  pieces.position.z = 0.77;
  add(pieces, 0);
  const donut = prop('themes/sweets/donut');
  donut.position.set(x, s.sunY, -5.7); donut.scale.set(0.5 + k / 2, 0.5 + k / 2, 1);
  add(donut, 0.2);
  lights.push((t) => { donut.rotation.z = t * 0.06; });
  const stand = (path: string, u: number, size: number, colors = {}) => {
    const thing = prop(path, colors);
    thing.scale.set(size * k, size * k, 1); thing.position.set(u * view.w * 1.04, GROUND - 0.1, -1);
    add(thing, 0.35);
    return thing;
  };
  const sticks = [stand('themes/sweets/lollipop', -0.44, 0.64), stand('themes/sweets/lollipop', -0.38, 0.46, { candy: '#8f6be8', swirl: '#ddd0ff' }), stand('themes/sweets/cane', 0.36, 0.8)];
  stand('themes/sweets/cupcake', 0.44, 0.72);
  sticks.forEach((m, i) => lights.push((t) => { m.rotation.z = sin(t * 0.6 + i * 2) * 0.035; }));
  return lights;
}
const ICING = ['#fff0dc', '#ffdcb8', '#ff9fc4'];

interface Look {
  /** Adds what lives in the scene. Returns what changes with time. */
  decorate: (add: Add, scene: Scene, sunX: number, drifting: THREE.Object3D[]) => Lights;
  /** How scraps fly and which colours join those of the letter. Bubbles, leaves and flakes replace them, in these colours only, puffs of icing sugar and powder of chalk. */
  scraps: { gravity: number; colors: string[]; as?: 'bubbles' | 'puffs' | 'powder' | 'leaves' | 'flakes' };
  /** The balloon mode: the font, the material and the exit of its letters, how fast and how far they sway, and what carries them. */
  balloons: { font: FontName; finish: Finish; exit: Exit; pace: number; sway: number; carrier: Carrier };
  /** What the scenery does in a celebration. */
  cheer?: () => void;
  /** The move of the awaited letter: how long it stands still, how often it moves and how, `t` seconds after it began. */
  idle: { still: number; every: number; move: (t: number) => { y?: number; sq?: number; lean?: number } };
}
const BALLOON: Carrier = { drawing: 'modes/balloons/balloon', size: 0.92 };
export const LOOKS: Record<Theme, Look> = {
  pastoral: {
    decorate: () => [], scraps: { gravity: 6.5, colors: [] },
    balloons: { font: 'fredoka', finish: 'enamel', exit: 'puzzle', pace: 1, sway: 1, carrier: BALLOON },
    /** One small hop. */
    idle: { still: 1.8, every: 2.6, move: (t) => {
      if (t < 0.14) return { sq: sin((t / 0.14) * PI) * 0.09 };
      if (t < 0.5) { const h = (t - 0.14) / 0.36; return { y: sin(h * PI) * 0.1, sq: -sin(h * PI) * 0.05 }; }
      return t < 0.68 ? { sq: sin(((t - 0.5) / 0.18) * PI) * 0.06 } : {};
    } },
  },
  disco: {
    decorate: disco, scraps: { gravity: 6.5, colors: NEON },
    balloons: { font: 'block', finish: 'neon', exit: 'confetti', pace: 1.6, sway: 1.2, carrier: BALLOON },
    /** Two steps to the side and back. */
    idle: { still: 1.4, every: 2.6, move: (t) => { const k = (t / 1.2) * PI * 2; return { lean: -sin(k) * 0.1, y: Math.abs(sin(k)) * 0.05 }; } },
  },
  space: {
    decorate: space, scraps: { gravity: 1.3, colors: ['#ffe9a8', '#ffffff'] },
    balloons: { font: 'slab', finish: 'metal', exit: 'flip', pace: 0.5, sway: 1.9, carrier: BALLOON },
    /** Floats up as if it weighed nothing and comes down slowly. */
    idle: { still: 1.2, every: 4, move: (t) => { const k = t / 2.8; return { y: pow(sin(k * PI), 2) * 0.16, lean: sin(k * PI * 2) * 0.07 }; } },
  },
  sweets: {
    decorate: sweets, scraps: { gravity: 0.6, colors: ['#ffffff', '#fff6dc'], as: 'puffs' },
    balloons: { font: 'plump', finish: 'candy', exit: 'confetti', pace: 0.9, sway: 1.2, carrier: { drawing: 'themes/sweets/balloon', size: 0.94 } },
    /** Wobbles like jelly. */
    idle: { still: 1.6, every: 3, move: (t) => ({ sq: sin(t * 13) * 0.07 * pow(Math.max(0, 1 - t / 1.3), 2) }) },
  },
  school: {
    decorate: school, scraps: { gravity: 7, colors: ['#ffffff', '#fff6dc'], as: 'powder' },
    balloons: { font: 'fredoka', finish: 'chalk', exit: 'confetti', pace: 0.9, sway: 1.1, carrier: { drawing: 'themes/school/balloon', size: 0.96 } },
    cheer: () => ring(),
    /** Stands on its toes twice, like a child who knows the answer. */
    idle: { still: 1.6, every: 2.9, move: (t) => { const k = t / 1.1; return k < 1 ? { y: Math.abs(sin(k * PI * 2)) * 0.09, sq: -Math.abs(sin(k * PI * 2)) * 0.05, lean: sin(k * PI) * 0.05 } : {}; } },
  },
  underwater: {
    decorate: underwater, scraps: { gravity: -5, colors: ['#ffffff', '#d8f6ff', '#ffffff'], as: 'bubbles' },
    balloons: { font: 'plump', finish: 'jelly', exit: 'leap', pace: 0.8, sway: 1.4, carrier: { drawing: 'modes/balloons/bubble', size: 1.05 } },
    /** Sways like seaweed. */
    idle: { still: 1, every: 4, move: (t) => { const k = t / 3; return { lean: sin(k * PI * 4) * 0.08 * sin(k * PI), sq: -sin(k * PI * 2) * 0.02 }; } },
  },
  forest: {
    decorate: forest, scraps: { gravity: 1.6, colors: ['#f0a63a', '#d9682e', '#8fbf4a', '#c7432e', '#ffd257'], as: 'leaves' }, cheer,
    balloons: { font: 'slab', finish: 'wood', exit: 'confetti', pace: 0.8, sway: 1.2, carrier: { drawing: 'themes/forest/acorn', size: 1 } },
    /** Looks to one side and to the other, like the owl. */
    idle: { still: 1.7, every: 3.2, move: (t) => { const k = t / 1.5; return k < 1 ? { lean: sin(k * PI * 2) * 0.09, sq: Math.abs(sin(k * PI * 2)) * 0.03 } : {}; } },
  },
  winter: {
    decorate: winter, scraps: { gravity: 1.1, colors: ['#ffffff', '#e4f4ff', '#c9e9ff'], as: 'flakes' }, cheer,
    balloons: { font: 'plump', finish: 'ice', exit: 'puzzle', pace: 0.7, sway: 1.2, carrier: { drawing: 'themes/winter/bauble', size: 1.05 } },
    /** Waddles like a penguin. */
    idle: { still: 1.6, every: 3, move: (t) => { const k = t / 1.3; return k < 1 ? { lean: sin(k * PI * 4) * 0.075, y: Math.abs(sin(k * PI * 4)) * 0.035 } : {}; } },
  },
  playground: {
    decorate: playground, scraps: { gravity: 6.5, colors: ['#ef4d5a', '#ffc93c', '#3fa9f0', '#3fbf8f'] }, cheer,
    balloons: { font: 'fredoka', finish: 'enamel', exit: 'leap', pace: 1.3, sway: 1.7, carrier: { drawing: 'themes/playground/kite', size: 1.14 } },
    /** Bounces like a ball, lower each time. */
    idle: { still: 1.5, every: 2.9, move: (t) => {
      let from = 0;
      for (const [time, high] of [[0.5, 0.22], [0.36, 0.11], [0.24, 0.05]] as const) {
        const k = (t - from) / time;
        if (k < 1) return { y: high * 4 * k * (1 - k), sq: k < 0.15 || k > 0.85 ? high * 0.35 : 0 };
        from += time;
      }
      return {};
    } },
  },
  farm: {
    decorate: farm, scraps: { gravity: 5, colors: ['#ffd34a', '#f2c14a', '#d99a2e'] }, cheer,
    balloons: { font: 'block', finish: 'boards', exit: 'flip', pace: 0.9, sway: 1, carrier: { drawing: 'themes/farm/sunflower', size: 1.08 } },
    /** Bows twice, like a hen that finds a grain. */
    idle: { still: 1.7, every: 3, move: (t) => { const k = t / 1; return k < 1 ? { lean: -Math.abs(sin(k * PI * 2)) * 0.1, sq: Math.abs(sin(k * PI * 2)) * 0.05 } : {}; } },
  },
  orchard: {
    decorate: orchard, scraps: { gravity: 2, colors: ['#d9682e', '#f0a63a', '#c7432e', '#ffd257', '#a8432a'], as: 'leaves' }, cheer,
    balloons: { font: 'fredoka', finish: 'polish', exit: 'puzzle', pace: 0.8, sway: 1.1, carrier: { drawing: 'themes/orchard/balloon', size: 1.05, colors: ['#e5383b', '#ffc93c', '#9ccc3f', '#ff7a4a'] } },
    /** Swings like an apple on its twig. */
    idle: { still: 1.4, every: 3.4, move: (t) => { const k = t / 2; return k < 1 ? { lean: sin(k * PI * 4) * 0.1 * (1 - k) } : {}; } },
  },
};
