// The paper theatre: scenery, letters, paper scraps and the motion rules of the design.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import ClipperLib from 'clipper-lib';
import data from '../letters/outlines.json';
import { LAYERS, PALETTE, letterWidth, makeLetter } from '../letters/letter';
import { LIT, NEON, SCENES, cloudMesh, cut, disc, edgeGeometry, layerMesh, fishMesh, paper, polygon, rocketMesh, sceneOf, spot, star, weedMesh } from './paper';
import type { Theme } from '../core/themes.ts';
import type { Mode } from '../core/languages.ts';

export const GROUND = -2.05;
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const { sin, cos, PI, min, max, pow } = Math;
export const ease = {
  in: (k: number) => k * k * k,
  out: (k: number) => 1 - pow(1 - k, 3),
  /** Overshoots once and settles. */
  back: (k: number) => 1 + 2.2 * pow(k - 1, 3) + 1.2 * pow(k - 1, 2),
};

// ---------- renderer ----------
const renderer = new THREE.WebGLRenderer({ canvas: document.querySelector<HTMLCanvasElement>('#stage')!, antialias: true });
renderer.shadowMap.enabled = true;
const scene = new THREE.Scene();
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.55;
const sunLight = new THREE.DirectionalLight('#fff6e6', 1.5);
sunLight.position.set(-5, 8, 12);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
sunLight.shadow.radius = 3;
sunLight.shadow.intensity = 0.5;
sunLight.shadow.bias = -0.0006;
sunLight.shadow.normalBias = 0.02;
Object.assign(sunLight.shadow.camera, { left: -13, right: 13, top: 9, bottom: -9, near: 1, far: 34 });
scene.add(sunLight, new THREE.HemisphereLight('#ffffff', '#e4e8ff', 0.5));
const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 60);
camera.position.z = 14;
export const view = { w: 1, h: 2 * 14 * Math.tan(THREE.MathUtils.degToRad(17.5)) };
let onResize = () => {};
export const whenResized = (f: () => void) => { onResize = f; };
function resize() {
  renderer.setPixelRatio(min(devicePixelRatio, 1.5));
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  view.w = view.h * camera.aspect;
  onResize();
}
addEventListener('resize', resize);

// ---------- timeline ----------
interface Tween { wait: number; age: number; time: number; step: (k: number, dt: number) => void; done?: () => void }
let tweens: Tween[] = [];
export function tween(time: number, step: Tween['step'], done?: () => void, wait = 0) { tweens.push({ wait, age: 0, time, step, done }); }
export const after = (wait: number, f: () => void) => tween(0.001, () => {}, f, wait);

// ---------- scenery ----------
const skyColor = new THREE.Color(SCENES.letters.sky).multiplyScalar(LIT);
const sky = new THREE.Mesh(new THREE.ShapeGeometry(polygon([[-30, -17], [30, -17], [30, 17], [-30, 17]])), paper(SCENES.letters.sky));
sky.position.z = -7;
sky.receiveShadow = true;
scene.add(sky);
let decor: { group: THREE.Group; drifting: THREE.Object3D[]; lights: ((time: number) => void)[] } | undefined;
let theme: Theme = 'pastoral';
type Add = (m: THREE.Object3D, wait: number, from?: number) => void;
type Lights = ((time: number) => void)[];
/** Neon edges, a turning mirror ball and spots of light. Everything changes slowly: nothing flashes. */
function disco(add: Add, s: (typeof SCENES)[Mode], x: number): Lights {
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
function space(add: Add, s: (typeof SCENES)[Mode], x: number, drifting: THREE.Object3D[]): Lights {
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
function underwater(add: Add, s: (typeof SCENES)[Mode], _x: number, drifting: THREE.Object3D[]): Lights {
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
const EXTRAS = { pastoral: () => [], disco, space, underwater } satisfies Record<Theme, (add: Add, s: (typeof SCENES)[Mode], x: number, drifting: THREE.Object3D[]) => Lights>;
/** How scraps fly and which colours join those of the letter. */
const AIR: Record<Theme, { gravity: number; colors: string[] }> = {
  pastoral: { gravity: 6.5, colors: [] },
  disco: { gravity: 6.5, colors: NEON },
  space: { gravity: 1.3, colors: ['#ffe9a8', '#ffffff'] },
  underwater: { gravity: -1.6, colors: ['#d8f6ff', '#ffffff'] },
};
/** One move of the awaited letter. `t` is the time since it began to move, `still` how long it waits before. */
const IDLE: Record<Theme, { still: number; every: number; move: (t: number) => { y?: number; sq?: number; lean?: number } }> = {
  pastoral: { still: 1.8, every: 2.6, move: (t) => {
    if (t < 0.14) return { sq: sin((t / 0.14) * PI) * 0.09 };
    if (t < 0.5) { const h = (t - 0.14) / 0.36; return { y: sin(h * PI) * 0.1, sq: -sin(h * PI) * 0.05 }; }
    return t < 0.68 ? { sq: sin(((t - 0.5) / 0.18) * PI) * 0.06 } : {};
  } },
  /** Two steps to the side and back. */
  disco: { still: 1.4, every: 2.6, move: (t) => { const k = (t / 1.2) * PI * 2; return { lean: -sin(k) * 0.1, y: Math.abs(sin(k)) * 0.05 }; } },
  /** Floats up as if it weighed nothing and comes down slowly. */
  space: { still: 1.2, every: 4, move: (t) => { const k = t / 2.8; return { y: pow(sin(k * PI), 2) * 0.16, lean: sin(k * PI * 2) * 0.07 }; } },
  /** Sways like seaweed. */
  underwater: { still: 1, every: 4, move: (t) => { const k = t / 3; return { lean: sin(k * PI * 4) * 0.08 * sin(k * PI), sq: -sin(k * PI * 2) * 0.02 }; } },
};
export function showScene(mode: Mode, look: Theme = 'pastoral') {
  const s = sceneOf(mode, look);
  theme = look;
  const old = decor;
  old?.group.children.forEach((m, i) => { const y = m.position.y; tween(0.45, (k) => { m.position.y = y - 13 * ease.in(k); }, undefined, i * 0.04); });
  if (old) after(0.9, () => { scene.remove(old.group); old.group.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); });

  const group = new THREE.Group(), drifting: THREE.Object3D[] = [];
  const add = (m: THREE.Object3D, wait: number, from = -11) => {
    const y = m.position.y;
    m.position.y = y + from;
    group.add(m);
    tween(calm ? 0.01 : 0.8, (k) => { m.position.y = y + from * (1 - ease.back(k)); }, undefined, (old ? 0.4 : 0) + wait);
  };
  const side = min(1, view.w / 15);
  const sun = new THREE.Group();
  const halo = cut(disc(1.35), s.sky, 0.04), face = cut(disc(0.95), s.sun, 0.04);
  (halo.material as THREE.MeshLambertMaterial[]).forEach((m) => m.color.lerp(new THREE.Color(s.sun).multiplyScalar(LIT), 0.35));
  face.position.z = 0.25;
  sun.add(halo, face);
  sun.position.set(s.sunX * side, s.sunY, -6);
  if (theme === 'pastoral') add(sun, 0.1);
  s.layers.forEach((l, i) => add(layerMesh(l), 0.12 + i * 0.1));
  if (s.clouds) for (const [x, y, k] of [[-6, 2.7, 0.9], [1.6, 4, 0.6], [8.5, 1.5, 0.7]] as const) {
    const c = cloudMesh('#ffffff');
    c.position.set(x, y, -5.6); c.scale.setScalar(k);
    drifting.push(c); add(c, 0.3);
  }
  if (s.night) for (let i = 0; i < 16; i++) {
    const t = cut(star(rand(0.09, 0.2)), '#ffe9a8', 0.02);
    t.position.set(-9 + i * 1.25 + rand(-0.4, 0.4), rand(1.2, 5), -6.4);
    add(t, 0.3 + i * 0.02);
  }
  const strip = cut(polygon([[-21, 0], ...Array.from({ length: 141 }, (_, i) => { const x = -21 + i * 0.3; return [x, 0.05 * sin(x * 1.7) + 0.03 * sin(x * 0.6)] as [number, number]; }), [21, -9], [-21, -9]]), s.strip, 0.06);
  strip.position.set(0, GROUND - 0.02, 0.7);
  add(strip, 0);
  scene.add(group);
  decor = { group, drifting, lights: EXTRAS[theme](add, s, s.sunX * side, drifting) };
  decor.lights.forEach((f) => f(0));
  skyColor.set(s.sky).multiplyScalar(LIT);
  document.documentElement.style.setProperty('--strip', s.strip);
}

// ---------- paper scraps ----------
const SCRAPS = 420;
const scrapMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), SCRAPS);
scrapMesh.frustumCulled = false;
scene.add(scrapMesh);
const scraps = Array.from({ length: SCRAPS }, () => ({ life: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), s: new THREE.Vector3(), spin: 0, sway: 0 }));
let nextScrap = 0;
const tint = new THREE.Color();
export function burst(at: THREE.Vector3, count: number, colors: string[], speed: number, spread = 0.3, up = 2) {
  colors = [...colors, ...AIR[theme].colors];
  for (let i = 0; i < (calm ? count / 4 : count); i++) {
    const n = nextScrap++ % SCRAPS, c = scraps[n]!, a = rand(0, PI * 2), v = speed * rand(0.35, 1);
    c.life = 3;
    c.p.set(at.x + rand(-spread, spread), at.y + rand(-spread, spread), at.z + rand(0.1, 0.3));
    c.v.set(cos(a) * v, sin(a) * v + up, rand(-1.2, 0.2));
    c.r.set(rand(0, 6), rand(0, 6), rand(0, 6));
    c.s.set(rand(0.1, 0.2), rand(0.14, 0.3), 1);
    c.spin = rand(4, 9); c.sway = rand(0, 6);
    scrapMesh.setColorAt(n, tint.set(colors[i % colors.length]!).multiplyScalar(LIT));
  }
  scrapMesh.instanceColor!.needsUpdate = true;
}
const m4 = new THREE.Matrix4(), quat = new THREE.Quaternion(), zero = new THREE.Vector3(), size = new THREE.Vector3();
function updateScraps(dt: number) {
  scraps.forEach((c, i) => {
    if (c.life > 0) {
      c.life -= dt;
      const drag = Math.exp(-dt * 2.6);
      c.v.multiplyScalar(drag); c.v.y -= AIR[theme].gravity * dt;
      c.p.addScaledVector(c.v, dt); c.p.x += sin(c.life * 5 + c.sway) * 0.7 * dt;
      c.r.x += c.spin * dt; c.r.y += c.spin * 0.6 * dt;
      if (c.p.y < GROUND - 1) c.life = 0;
    }
    scrapMesh.setMatrixAt(i, m4.compose(c.p, quat.setFromEuler(c.r), c.life > 0 ? size.copy(c.s).multiplyScalar(min(1, c.life / 0.4)) : zero));
  });
  scrapMesh.instanceMatrix.needsUpdate = true;
}

// ---------- letters ----------
export const colorsOf = (i: number) => PALETTE[i % PALETTE.length]!;
const blank = new THREE.MeshStandardMaterial({ color: '#d5cfe6', roughness: 0.75 });
export class Actor {
  root = new THREE.Group();
  /** Rotates and squashes around the feet. */
  pivot = new THREE.Group();
  letter: THREE.Group;
  private body: THREE.Mesh;
  private paint: THREE.Material;
  mood: 'away' | 'waiting' | 'resting' = 'away';
  home = new THREE.Vector3();
  size = 1;
  private clock = rand(0, 0.4);
  shake = 0;
  constructor(public ch: string, public color: number, painted = true) {
    this.letter = makeLetter(ch, color);
    this.letter.position.y = 0.55;
    this.body = this.letter.children[2] as THREE.Mesh;
    this.paint = this.body.material as THREE.Material;
    if (!painted) this.body.material = blank;
    this.pivot.add(this.letter);
    this.root.add(this.pivot);
    this.root.visible = false;
    scene.add(this.root);
  }
  place(x: number, y: number, size: number, z = 0) { this.home.set(x, y, z); this.size = size; this.root.position.copy(this.home); this.pivot.scale.setScalar(size); }
  center() { return this.home.clone().add(new THREE.Vector3(0, 0.55 * this.size, 0)); }
  /** Entrance: rises out of the slot behind the strip, overshoots once, settles. */
  enter(wait = 0, mood: Actor['mood'] = 'waiting') {
    tween(calm ? 0.2 : 0.55, (k) => {
      this.root.visible = true;
      const e = ease.back(k);
      this.root.position.y = this.home.y - (1 - e) * this.size * 1.3;
      const stretch = sin(k * PI) * 0.1;
      this.pivot.scale.set(this.size * (1 - stretch), this.size * (1 + stretch), this.size);
    }, () => { this.mood = mood; this.clock = 0; }, wait);
  }
  /** Idle: still for two seconds, then one small hop. Only the awaited letter moves. */
  update(dt: number) {
    this.shake = max(0, this.shake - dt / 0.4);
    if (this.mood === 'away') return;
    this.clock += dt;
    const idle = IDLE[theme], t = (this.clock % idle.every) - idle.still;
    const { y = 0, sq = 0, lean = 0 } = this.mood === 'waiting' && t > 0 && !calm ? idle.move(t) : {};
    this.root.position.set(this.home.x, this.home.y + y * this.size, this.home.z);
    this.pivot.scale.set(this.size * (1 + sq), this.size * (1 - sq), this.size);
    this.pivot.rotation.z = lean + sin(this.shake * PI * 4) * 0.09 * this.shake;
    this.letter.rotation.y = sin(this.clock * 0.9) * (this.mood === 'waiting' ? 0.22 : 0.08);
  }
  /** Shows the letter unpainted, as a hint. */
  blank() { this.body.material = blank; }
  /** Miss: shakes its head once. No sound of failure, nothing is lost. */
  miss() { this.shake = 1; }
  /** Hit inside a word: the blank letter gets its colour and presses down. */
  fill() {
    this.body.material = this.paint;
    this.mood = 'away';
    tween(0.28, (k) => { const s = sin(k * PI) * 0.14; this.pivot.scale.set(this.size * (1 + s), this.size * (1 - s), this.size); this.root.position.y = this.home.y; this.pivot.rotation.z = 0; }, () => { this.mood = 'resting'; });
    burst(this.center(), 10, colorsOf(this.color), 5, this.size * 0.3);
  }
  remove() { scene.remove(this.root); }
}

// ---------- exits ----------
const { Clipper, ClipType, PolyType, PolyFillType, PolyTree, JS } = ClipperLib;
type Ring = number[][];
const outlines = data as unknown as Record<string, Record<keyof typeof LAYERS, Ring[][]>>;
const toPath = (r: Ring) => r.map(([x, y]) => ({ X: Math.round(x! * 1e5), Y: Math.round(y! * 1e5) }));
/** Splits a letter into puzzle-like pieces that keep the outline and the colour. */
const pieceCache = new Map<string, { center: THREE.Vector2; parts: { layer: keyof typeof LAYERS; geometry: THREE.BufferGeometry }[] }[]>();
function pieces(ch: string) {
  let result = pieceCache.get(ch);
  if (result) return result;
  const w = letterWidth(ch) / 2;
  const seeds = [[-w * 0.6, 0.34], [w * 0.55, 0.3], [-w * 0.45, -0.02], [w * 0.6, -0.08], [-w * 0.55, -0.36], [w * 0.4, -0.38]];
  result = seeds.map(([sx, sy], i) => {
    // A Voronoi cell: the box clipped by the bisector with every other seed.
    let cell: Ring = [[-2, -2], [2, -2], [2, 2], [-2, 2]];
    seeds.forEach(([ox, oy], j) => {
      if (i === j) return;
      const nx = ox! - sx!, ny = oy! - sy!, d = ((ox! ** 2 + oy! ** 2) - (sx! ** 2 + sy! ** 2)) / 2;
      const side = (p: number[]) => p[0]! * nx + p[1]! * ny - d;
      cell = cell.flatMap((p, k) => {
        const q = cell[(k + 1) % cell.length]!, a = side(p), b = side(q), out: Ring = a <= 0 ? [p] : [];
        if ((a < 0 && b > 0) || (a > 0 && b < 0)) { const t = a / (a - b); out.push([p[0]! + (q[0]! - p[0]!) * t, p[1]! + (q[1]! - p[1]!) * t]); }
        return out;
      });
    });
    const parts = (Object.keys(LAYERS) as (keyof typeof LAYERS)[]).map((layer) => {
      const c = new Clipper();
      for (const poly of outlines[ch]![layer]) c.AddPaths(poly.map(toPath), PolyType.ptSubject, true);
      c.AddPath(toPath(cell), PolyType.ptClip, true);
      const tree = new PolyTree();
      c.Execute(ClipType.ctIntersection, tree, PolyFillType.pftNonZero, PolyFillType.pftNonZero);
      const shapes = JS.PolyTreeToExPolygons(tree).map((p) => {
        const s = polygon(p.outer.map((q) => [q.X / 1e5, q.Y / 1e5]));
        s.holes.push(...p.holes.map((h) => new THREE.Path(h.map((q) => new THREE.Vector2(q.X / 1e5, q.Y / 1e5)))));
        return s;
      });
      const { back, front } = LAYERS[layer];
      const geometry = new THREE.ExtrudeGeometry(shapes, { depth: front - back, bevelEnabled: false });
      geometry.translate(0, 0, back);
      return { layer, geometry };
    });
    return { center: new THREE.Vector2(sx, sy), parts };
  });
  pieceCache.set(ch, result);
  return result;
}

export const EXITS = {
  /** Crouches, then leaps out through the top of the stage. */
  leap(a: Actor) {
    const from = a.home.clone(), dir = rand(-1, 1);
    tween(0.95, (k) => {
      if (k < 0.24) { const s = sin((k / 0.24) * PI * 0.5) * 0.28; a.pivot.scale.set(a.size * (1 + s), a.size * (1 - s), a.size); return; }
      const t = (k - 0.24) / 0.76, st = 0.2 * (1 - t);
      a.pivot.scale.set(a.size * (1 - st), a.size * (1 + st), a.size);
      a.root.position.set(from.x + dir * t, from.y + 9.5 * ease.out(t), from.z);
      a.pivot.rotation.z = -dir * 0.35 * t;
    }, () => a.remove());
    after(0.24, () => burst(from, 14, colorsOf(a.color), 5, 0.5, 3));
  },
  /** Comes apart into six large pieces that drop behind the strip. */
  puzzle(a: Actor) {
    const materials = Object.fromEntries((Object.keys(LAYERS) as (keyof typeof LAYERS)[]).map((l, i) => [l, (makeLetter(a.ch, a.color).children[i] as THREE.Mesh).material]));
    const center = a.center();
    a.remove();
    for (const p of pieces(a.ch)) {
      const g = new THREE.Group();
      for (const { layer, geometry } of p.parts) { const m = new THREE.Mesh(geometry, materials[layer] as THREE.Material); m.position.set(-p.center.x, -p.center.y, 0); g.add(m); }
      g.scale.setScalar(a.size);
      const at = new THREE.Vector3(center.x + p.center.x * a.size, center.y + p.center.y * a.size, center.z);
      const v = new THREE.Vector3(p.center.x * 7, 4.5 + p.center.y * 5, 0), spin = rand(1.2, 2.6) * -Math.sign(p.center.x);
      scene.add(g);
      tween(1.5, (k) => {
        // A short beat with the seams open lets the child see what happens.
        const open = min(1, k / 0.1), t = max(0, k - 0.16) * 1.5;
        g.position.set(at.x + p.center.x * open * 0.5 + v.x * t * 0.5, at.y + p.center.y * open * 0.5 + v.y * t - 9.5 * t * t, at.z - t * 0.25);
        g.rotation.set(0, spin * t * 0.4, spin * t);
      }, () => scene.remove(g));
    }
  },
  /** Swells and bursts into paper scraps of its own two colours. */
  confetti(a: Actor) {
    tween(0.2, (k) => a.pivot.scale.setScalar(a.size * (1 + 0.16 * ease.out(k))), () => {
      a.remove();
      burst(a.center(), Math.round(24 + 26 * min(3, a.size)), [...colorsOf(a.color), '#ffffff'], 11, a.size * 0.3, 4);
    });
  },
  /** A paper balloon picks it up. */
  balloon(a: Actor) {
    const b = paperBalloon(colorsOf(a.color + 3)[1], a.size * 0.36);
    b.position.y = a.size * 1.95;
    b.position.z = -0.1;
    a.root.add(b);
    const from = a.home.clone(), sway = rand(0.4, 0.8);
    tween(0.3, (k) => b.scale.setScalar(max(0.001, ease.back(k))));
    tween(1.6, (k) => {
      a.root.position.set(from.x + sin(k * 5) * sway * k, from.y + 11 * ease.in(k) + 0.9 * k, from.z);
      a.root.rotation.z = sin(k * 7) * 0.07;
    }, () => a.remove(), 0.3);
  },
  /** One full somersault and a dive back into the slot. */
  flip(a: Actor) {
    const from = a.home.clone();
    a.letter.position.y = 0;
    tween(0.95, (k) => {
      const lift = 0.55 * a.size;
      a.root.position.set(from.x, from.y + lift + 2.1 * 4 * k * (0.62 - k) * 1.6, from.z);
      a.pivot.rotation.x = -PI * 2 * ease.out(min(1, k / 0.7));
    }, () => a.remove());
  },
};
export type Exit = keyof typeof EXITS;
/** How long the next task waits, so two letters never overlap. */
export const CLEARS: Record<Exit, number> = { leap: 0.5, puzzle: 0.75, confetti: 0.35, balloon: 1.15, flip: 0.75 };
export const EXIT_NAMES = Object.keys(EXITS) as Exit[];

export function paperBalloon(color: string, r: number) {
  const g = new THREE.Group(), s = new THREE.Shape();
  s.moveTo(0, -1.2 * r);
  s.bezierCurveTo(-0.75 * r, -0.8 * r, -1.05 * r, -0.2 * r, -1.02 * r, 0.2 * r);
  s.bezierCurveTo(-0.98 * r, 0.85 * r, -0.5 * r, 1.2 * r, 0, 1.2 * r);
  s.bezierCurveTo(0.5 * r, 1.2 * r, 0.98 * r, 0.85 * r, 1.02 * r, 0.2 * r);
  s.bezierCurveTo(1.05 * r, -0.2 * r, 0.75 * r, -0.8 * r, 0, -1.2 * r);
  const knot = cut(polygon([[0, -1.1 * r], [-0.16 * r, -1.42 * r], [0.16 * r, -1.42 * r]]), color, 0.04);
  const string = new THREE.Mesh(new THREE.PlaneGeometry(0.03, r * 1.3), new THREE.MeshLambertMaterial({ color: '#ffffff' }));
  string.position.set(0, -2 * r, -0.02);
  g.add(cut(s, color, 0.06), knot, string);
  return g;
}

// ---------- picture stickers ----------
/** The prototype draws the system emoji with the same white and navy outline as the letters. */
export function sticker(emoji: string, size: number) {
  const n = 512, make = () => { const c = document.createElement('canvas'); c.width = c.height = n; return [c, c.getContext('2d')!] as const; };
  const [art, a] = make();
  a.font = '330px "Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
  a.textAlign = 'center'; a.textBaseline = 'middle';
  a.fillText(emoji, n / 2, n / 2 + 24);
  const [out, o] = make();
  for (const [color, r] of [['#2b1a5a', 34], ['#ffffff', 22]] as const) {
    const [mask, m] = make();
    m.drawImage(art, 0, 0); m.globalCompositeOperation = 'source-in'; m.fillStyle = color; m.fillRect(0, 0, n, n);
    for (let i = 0; i < 48; i++) o.drawImage(mask, cos((i / 48) * PI * 2) * r, sin((i / 48) * PI * 2) * r);
  }
  o.drawImage(art, 0, 0);
  const map = new THREE.CanvasTexture(out);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.4 }));
  mesh.castShadow = true;
  scene.add(mesh);
  return mesh;
}
export const addToStage = (o: THREE.Object3D) => scene.add(o);
export const removeFromStage = (o: THREE.Object3D) => scene.remove(o);

// ---------- celebration ----------
/** A garland drops in, two paper cannons fire once, the garland leaves. */
export function celebrate() {
  const g = new THREE.Group(), n = Math.max(7, Math.round(view.w / 1.1));
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n, f = cut(polygon([[-0.36, 0], [0.36, 0], [0, -0.85]]), colorsOf(i)[1], 0.03);
    f.position.set((u - 0.5) * view.w * 1.04, view.h / 2 - 0.15 - sin(u * PI) * 0.75, -0.9);
    f.rotation.z = -(u - 0.5) * 0.5;
    g.add(f);
  }
  scene.add(g);
  tween(0.6, (k) => { g.position.y = 2.5 * (1 - ease.back(k)); });
  tween(0.4, (k) => { g.position.y = 2.5 * ease.in(k); }, () => scene.remove(g), 3);
  const colors = PALETTE.flat();
  for (const s of [-1, 1]) after(0.25, () => burst(new THREE.Vector3(s * view.w * 0.42, GROUND, 0), 110, colors, 13, 0.4, 11));
}

// ---------- loop ----------
const DISTANCE = 14;
let distance = DISTANCE;
/** The only camera move: a slow, slight zoom. Short tasks bring it closer, long ones take it back. */
export function frame(letters?: number) { distance = calm || !letters ? DISTANCE : DISTANCE - 0.9 + min(6, letters - 1) * 0.28; }
/** Where a point of the stage lands on screen: -1 is the left edge, 1 the right. */
export const screenX = (x: number) => new THREE.Vector3(x, 0, 0).project(camera).x;
export function start(update: (dt: number) => void) {
  resize();
  let last = performance.now();
  renderer.setAnimationLoop((now) => {
    const dt = min(0.05, (now - last) / 1000);
    last = now;
    const active = tweens;
    tweens = [];
    for (const t of active) {
      if (t.wait > 0) { t.wait -= dt; tweens.push(t); continue; }
      t.age += dt;
      const k = min(1, t.age / t.time);
      t.step(k, dt);
      if (k < 1) tweens.push(t); else t.done?.();
    }
    update(dt);
    updateScraps(dt);
    sky.material.color.lerp(skyColor, 1 - Math.exp(-dt * 6));
    if (!calm) decor?.drifting.forEach((c, i) => { c.position.x += dt * (0.12 + i * 0.04); if (c.position.x > 13) c.position.x = -13; });
    if (!calm) decor?.lights.forEach((f) => f(now / 1000));
    camera.position.z += (distance - camera.position.z) * (1 - Math.exp(-dt * 2.2));
    renderer.render(scene, camera);
  });
}
