// What each theme adds to the paper scene and how things move in it. A new theme is one more entry in LOOKS.
import * as THREE from 'three';
import type { Theme } from '../core/themes.ts';
import type { FontName } from '../letters/fonts.ts';
import type { Finish } from '../letters/letter.ts';
import type { Exit } from './exits.ts';
import { view } from './engine.ts';
import { rand } from './motion.ts';
import { cut, disc, edgeGeometry, fishMesh, polygon, rocketMesh, spot, weedMesh } from './paper.ts';
import { GROUND, NEON, type Scene } from './scenes.ts';

const { sin, cos, PI, pow } = Math;
type Add = (m: THREE.Object3D, wait: number, from?: number) => void;
type Lights = ((time: number) => void)[];

function disco(add: Add, s: Scene, x: number): Lights {
  const lights: Lights = [];
  s.layers.forEach((l, i) => {
    const line = new THREE.MeshBasicMaterial(), glow = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.22, depthFunc: THREE.LessDepth });
    const edge = new THREE.Group().add(new THREE.Mesh(edgeGeometry(l, 0.34), glow), new THREE.Mesh(edgeGeometry(l, 0.07), line));
    edge.children[1]!.position.z = 0.01;
    edge.position.z = l.z + 0.07;
    add(edge, 0.12 + i * 0.1);
    const from = new THREE.Color(NEON[i]!), to = new THREE.Color(NEON[(i + 1) % NEON.length]!);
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
  const planet = new THREE.Group(), ring = (from: number, to: number) => {
    const r = new THREE.Shape(); r.absellipse(0, 0, 1.75, 0.5, from, to, false, 0); r.absellipse(0, 0, 1.35, 0.3, to, from, true, 0);
    return cut(r, '#ffe3b0', 0.03);
  };
  const front = ring(PI, PI * 2), back = ring(0, PI), band = cut(polygon([[-0.96, 0.3], [0.96, 0.3], [0.99, 0.12], [-0.99, 0.12]]), '#ffb98a', 0.02);
  front.position.z = 0.16; back.position.z = -0.1; band.position.z = 0.05;
  planet.add(cut(disc(1), s.sun), band, front, back);
  planet.rotation.z = 0.35;
  planet.position.set(x, s.sunY, -5.9);
  add(planet, 0.2);
  const moon = new THREE.Group().add(cut(disc(0.5), '#d9d8f2'));
  for (const [cx, cy, r] of [[-0.15, 0.12, 0.13], [0.2, -0.1, 0.09], [-0.05, -0.25, 0.07]] as const) { const c = cut(disc(r), '#b5b3dc', 0.01); c.position.set(cx, cy, 0.05); moon.add(c); }
  moon.position.set(-x * 0.62, 3.5, -6);
  add(moon, 0.3);
  const rocket = rocketMesh();
  rocket.position.set(-11, 1.7, -5.4); rocket.rotation.z = 0.12; rocket.scale.setScalar(0.75);
  drifting.push(rocket); add(rocket, 0.4);
  return [(t) => { planet.rotation.z = 0.35 + sin(t * 0.2) * 0.06; }];
}
/** Light from the surface, bubbles, fish and seaweed. */
function underwater(add: Add, s: Scene, _x: number, drifting: THREE.Object3D[]): Lights {
  const lights: Lights = [];
  for (let i = 0; i < 5; i++) {
    const ray = new THREE.Mesh(new THREE.ShapeGeometry(polygon([[-0.4, 0], [0.4, 0], [1.3, -11], [-1.3, -11]])), new THREE.MeshBasicMaterial({ color: s.sun, transparent: true, opacity: 0.13, depthWrite: false }));
    ray.position.set(-8 + i * 4, 6.5, -6.6 + i * 0.01);
    add(ray, 0.1, 8);
    lights.push((t) => { ray.rotation.z = 0.2 + sin(t * 0.25 + i) * 0.07; });
  }
  for (let i = 0; i < 14; i++) {
    const r = rand(0.07, 0.2), o = new THREE.Shape(); o.absarc(0, 0, r, 0, PI * 2, false);
    o.holes.push(new THREE.Path().absarc(0, 0, r * 0.72, 0, PI * 2, true) as THREE.Path);
    const bubble = cut(o, '#ffffff', 0.02), wrap = new THREE.Group().add(bubble), a = rand(0, 9), x = -9 + i * 1.4;
    wrap.position.z = i % 3 ? -4.2 : -1.6;
    add(wrap, 0.3);
    lights.push((t) => bubble.position.set(x + sin(t * 0.8 + a) * 0.2, ((t * 0.45 + a) % 9) - 3.5, 0));
  }
  for (const [x, y, k, color, fin] of [[-7, 2.6, 0.8, '#ffb347', '#ff7b54'], [2.5, 3.6, 0.55, '#ff8fb8', '#e0558f'], [8, 1.4, 0.65, '#ffe066', '#ffb020']] as const) {
    const fish = fishMesh(color, fin);
    fish.position.set(x, y, -5.3); fish.scale.setScalar(k);
    drifting.push(fish); add(fish, 0.3);
    lights.push((t) => { fish.rotation.z = sin(t * 0.9 + x) * 0.08; });
  }
  for (const [u, h, color] of [[-0.47, 3.4, '#1f9c7a'], [-0.41, 2.3, '#2fb58c'], [0.42, 2.7, '#2fb58c'], [0.48, 3.7, '#1f9c7a']] as const) {
    const weed = weedMesh(h, color);
    weed.position.set(u * view.w * 1.05, GROUND - 0.4, -1);
    add(weed, 0.35);
    lights.push((t) => { weed.rotation.z = sin(t * 0.7 + u * 9) * 0.07; });
  }
  return lights;
}

interface Look {
  /** Adds what lives in the scene. Returns what changes with time. */
  decorate: (add: Add, scene: Scene, sunX: number, drifting: THREE.Object3D[]) => Lights;
  /** How scraps fly and which colours join those of the letter. Bubbles replace them underwater, in these colours only. */
  scraps: { gravity: number; colors: string[]; bubbles?: boolean };
  /** The balloon mode: the font, the material and the exit of its letters, how fast and how far they sway, and what carries them. */
  balloons: { font: FontName; finish: Finish; exit: Exit; pace: number; sway: number; bubble?: boolean };
  /** The move of the awaited letter: how long it stands still, how often it moves and how, `t` seconds after it began. */
  idle: { still: number; every: number; move: (t: number) => { y?: number; sq?: number; lean?: number } };
}
export const LOOKS: Record<Theme, Look> = {
  pastoral: {
    decorate: () => [], scraps: { gravity: 6.5, colors: [] },
    balloons: { font: 'fredoka', finish: 'enamel', exit: 'puzzle', pace: 1, sway: 1 },
    /** One small hop. */
    idle: { still: 1.8, every: 2.6, move: (t) => {
      if (t < 0.14) return { sq: sin((t / 0.14) * PI) * 0.09 };
      if (t < 0.5) { const h = (t - 0.14) / 0.36; return { y: sin(h * PI) * 0.1, sq: -sin(h * PI) * 0.05 }; }
      return t < 0.68 ? { sq: sin(((t - 0.5) / 0.18) * PI) * 0.06 } : {};
    } },
  },
  disco: {
    decorate: disco, scraps: { gravity: 6.5, colors: NEON },
    balloons: { font: 'block', finish: 'neon', exit: 'confetti', pace: 1.6, sway: 1.2 },
    /** Two steps to the side and back. */
    idle: { still: 1.4, every: 2.6, move: (t) => { const k = (t / 1.2) * PI * 2; return { lean: -sin(k) * 0.1, y: Math.abs(sin(k)) * 0.05 }; } },
  },
  space: {
    decorate: space, scraps: { gravity: 1.3, colors: ['#ffe9a8', '#ffffff'] },
    balloons: { font: 'slab', finish: 'metal', exit: 'flip', pace: 0.5, sway: 1.9 },
    /** Floats up as if it weighed nothing and comes down slowly. */
    idle: { still: 1.2, every: 4, move: (t) => { const k = t / 2.8; return { y: pow(sin(k * PI), 2) * 0.16, lean: sin(k * PI * 2) * 0.07 }; } },
  },
  underwater: {
    decorate: underwater, scraps: { gravity: -5, colors: ['#ffffff', '#d8f6ff', '#ffffff'], bubbles: true },
    balloons: { font: 'plump', finish: 'jelly', exit: 'leap', pace: 0.8, sway: 1.4, bubble: true },
    /** Sways like seaweed. */
    idle: { still: 1, every: 4, move: (t) => { const k = t / 3; return { lean: sin(k * PI * 4) * 0.08 * sin(k * PI), sq: -sin(k * PI * 2) * 0.02 }; } },
  },
};
