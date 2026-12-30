// The scene behind the letters. A new one rises from the slot while the old one sinks.
import * as THREE from 'three';
import type { Theme } from '../core/themes.ts';
import { onFrame, removeFromStage, scene, view } from './engine.ts';
import { LOOKS } from './looks.ts';
import { after, calm, ease, rand, tween } from './motion.ts';
import { LIT, cut, disc, paper, polygon } from './paper.ts';
import { prop } from './prop.ts';
import { sceneOf, type SceneName } from './scenes.ts';

const { min } = Math;
const skyColor = new THREE.Color(sceneOf('meadow').sky).multiplyScalar(LIT);
const sky = new THREE.Mesh(new THREE.ShapeGeometry(polygon([[-30, -17], [30, -17], [30, 17], [-30, 17]])), paper(sceneOf('meadow').sky));
sky.position.z = -7;
sky.receiveShadow = true;
scene.add(sky);
let current = LOOKS.pastoral;
/** The look of the theme on stage now. */
export const look = () => current;
let decor: { group: THREE.Group; drifting: THREE.Object3D[]; lights: ((time: number) => void)[] } | undefined;
export function showScene(name: SceneName, theme: Theme = 'pastoral') {
  const s = sceneOf(name, theme);
  current = LOOKS[theme];
  const old = decor;
  old?.group.children.forEach((m, i) => { const y = m.position.y; tween(0.45, (k) => { m.position.y = y - 13 * ease.in(k); }, undefined, i * 0.04); });
  if (old) after(0.9, () => { old.group.traverse((o) => { if (o instanceof THREE.Mesh) o.userData.own = true; }); removeFromStage(old.group); });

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
  s.layers.forEach((l, i) => { const layer = cut(l.shapes, l.color); layer.position.z = l.z; if (s.drawn) layer.castShadow = layer.receiveShadow = false; add(layer, 0.12 + i * 0.1); });
  if (s.above === 'clouds') for (const [x, y, k] of [[-6, 2.7, 0.9], [1.6, 4, 0.6], [8.5, 1.5, 0.7]] as const) {
    const c = prop('themes/pastoral/cloud', {}, 0.04);
    c.position.set(x, y, -5.6); c.scale.setScalar(k);
    drifting.push(c); add(c, 0.3);
  }
  if (s.above === 'stars') for (let i = 0; i < 16; i++) {
    const t = prop('themes/space/star', {}, 0.02), r = rand(0.09, 0.2);
    t.scale.set(r, r, 1);
    t.position.set(-9 + i * 1.25 + rand(-0.4, 0.4), rand(1.2, 5), -6.4);
    add(t, 0.3 + i * 0.02);
  }
  const strip = cut(s.front, s.strip, 0.06);
  strip.position.z = 0.7;
  add(strip, 0);
  scene.add(group);
  decor = { group, drifting, lights: current.decorate(add, s, s.sunX * side, drifting) };
  decor.lights.forEach((f) => f(0));
  skyColor.set(s.sky).multiplyScalar(LIT);
  document.documentElement.style.setProperty('--strip', s.strip);
}
onFrame((dt, time) => {
  sky.material.color.lerp(skyColor, 1 - Math.exp(-dt * 6));
  if (calm) return;
  decor?.lights.forEach((f) => f(time));
  decor?.drifting.forEach((c, i) => { c.position.x += dt * (0.12 + i * 0.04); if (c.position.x > 13) c.position.x = -13; });
});
