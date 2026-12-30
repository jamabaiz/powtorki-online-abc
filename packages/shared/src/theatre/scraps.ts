// Paper scraps, and bubbles underwater: one mesh for all of a kind, whatever their number.
import * as THREE from 'three';
import { onFrame, scene } from './engine.ts';
import { calm, rand } from './motion.ts';
import { LIT, disc } from './paper.ts';
import { LOOKS } from './looks.ts';
import { look } from './scenery.ts';
import { GROUND } from './scenes.ts';

const { sin, cos, PI, min } = Math;
const SCRAPS = 420;
const rim = disc(0.5), shine = new THREE.Shape().absarc(-0.17, 0.17, 0.08, 0, PI * 2, false) as THREE.Shape;
rim.holes.push(new THREE.Path().absarc(0, 0, 0.4, 0, PI * 2, true) as THREE.Path);
const paper = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), SCRAPS);
const bubbles = new THREE.InstancedMesh(new THREE.ShapeGeometry([rim, shine], 10), new THREE.MeshBasicMaterial(), SCRAPS);
for (const mesh of [paper, bubbles]) { mesh.frustumCulled = false; scene.add(mesh); }
const scraps = Array.from({ length: SCRAPS }, () => ({ life: 0, bubble: false, p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), s: new THREE.Vector3(), spin: 0, sway: 0 }));
let nextScrap = 0;
const tint = new THREE.Color();
export function burst(at: THREE.Vector3, count: number, colors: string[], speed: number, spread = 0.3, up = 2) {
  const { bubbles: bubble = false, colors: own } = look().scraps;
  colors = bubble ? own : [...colors, ...own];
  for (let i = 0; i < (calm ? count / 4 : count); i++) {
    const n = nextScrap++ % SCRAPS, c = scraps[n]!, a = rand(0, PI * 2), v = speed * rand(0.35, 1);
    c.bubble = bubble;
    c.life = bubble ? rand(1.4, 3) : 3;
    c.p.set(at.x + rand(-spread, spread), at.y + rand(-spread, spread), at.z + rand(0.1, 0.3));
    c.v.set(cos(a) * v, sin(a) * v + up, rand(-1.2, 0.2));
    c.r.set(rand(0, 6), rand(0, 6), rand(0, 6));
    if (bubble) c.s.setScalar(rand(0.14, 0.5)); else c.s.set(rand(0.1, 0.2), rand(0.14, 0.3), 1);
    c.spin = rand(4, 9); c.sway = rand(0, 6);
    (bubble ? bubbles : paper).setColorAt(n, tint.set(colors[i % colors.length]!).multiplyScalar(bubble ? 1 : LIT));
  }
  (bubble ? bubbles : paper).instanceColor!.needsUpdate = true;
}
const m4 = new THREE.Matrix4(), quat = new THREE.Quaternion(), upright = new THREE.Quaternion(), none = new THREE.Matrix4().makeScale(0, 0, 0), size = new THREE.Vector3();
/** Whether any scrap flies, and whether one flew in the pass before. */
let flying = true;
onFrame((dt) => {
  const flew = flying;
  flying = scraps.some((c) => c.life > 0);
  // Most of the time nothing flies, and then the graphics card needs no news. The last pass of a flight clears it away.
  if (!flying && !flew) return;
  scraps.forEach((c, i) => {
    if (c.life > 0) {
      c.life -= dt;
      const drag = Math.exp(-dt * 2.6);
      c.v.multiplyScalar(drag); c.v.y -= (c.bubble ? LOOKS.underwater : look()).scraps.gravity * dt;
      c.p.addScaledVector(c.v, dt); c.p.x += sin(c.life * 5 + c.sway) * 0.7 * dt;
      c.r.x += c.spin * dt; c.r.y += c.spin * 0.6 * dt;
      if (c.p.y < GROUND - 1) c.life = 0;
    }
    // Paper shrinks away. A bubble swells a little and is gone.
    const k = c.life <= 0 ? 0 : c.bubble ? 1 + 0.35 * (1 - min(1, c.life / 0.12)) : min(1, c.life / 0.4);
    m4.compose(c.p, c.bubble ? upright : quat.setFromEuler(c.r), size.copy(c.s).multiplyScalar(k));
    paper.setMatrixAt(i, c.bubble ? none : m4); bubbles.setMatrixAt(i, c.bubble ? m4 : none);
  });
  paper.instanceMatrix.needsUpdate = bubbles.instanceMatrix.needsUpdate = true;
});
