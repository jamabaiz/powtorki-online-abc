// Paper scraps, bubbles underwater, puffs of icing sugar, leaves and snowflakes: one mesh for all of a kind, whatever their number. Powder has its own file.
import * as THREE from 'three';
import { onFrame, scene } from './engine.ts';
import { calm, rand } from './motion.ts';
import { LIT, puffMaterial } from './paper.ts';
import { sprinkle } from './powder.ts';
import { flat } from './prop.ts';
import { look } from './scenery.ts';
import { GROUND } from './scenes.ts';

const { sin, cos, PI, min } = Math;
const SCRAPS = 420;
const paper = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), SCRAPS);
const bubbles = new THREE.InstancedMesh(flat('themes/underwater/bubble'), new THREE.MeshBasicMaterial(), SCRAPS);
const leaves = new THREE.InstancedMesh(flat('themes/forest/leaf'), paper.material, SCRAPS);
const flakes = new THREE.InstancedMesh(flat('themes/winter/flake'), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), SCRAPS);
const puffs = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), puffMaterial(), SCRAPS);
const KINDS = { paper, bubbles, puffs, leaves, flakes };
for (const mesh of Object.values(KINDS)) { mesh.frustumCulled = false; scene.add(mesh); }
type Kind = keyof typeof KINDS;
const scraps = Array.from({ length: SCRAPS }, () => ({ life: 0, gravity: 0, as: 'paper' as Kind, p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), s: new THREE.Vector3(), spin: 0, sway: 0 }));
let nextScrap = 0;
const tint = new THREE.Color(), WHITE = new THREE.Color('#ffffff');
export function burst(at: THREE.Vector3, count: number, colors: string[], speed: number, spread = 0.3, up = 2) {
  const { as = 'paper', gravity, colors: own } = look().scraps, bubble = as === 'bubbles', sugar = as === 'puffs', cutOut = as === 'leaves' || as === 'flakes';
  // Leaves and snow have colours of their own.
  colors = bubble || cutOut ? own : [...colors, ...own];
  if (as === 'powder') return sprinkle(at, count * 20, colors, speed * 0.9, spread, up * 0.7, gravity);
  const mesh = KINDS[as];
  if (sugar) { count *= 2; speed *= 0.6; up *= 0.5; }
  for (let i = 0; i < (calm ? count / 4 : count); i++) {
    const n = nextScrap++ % SCRAPS, c = scraps[n]!, a = rand(0, PI * 2), v = speed * rand(0.35, 1);
    c.as = as; c.gravity = gravity;
    c.life = bubble ? rand(1.4, 3) : 3;
    c.p.set(at.x + rand(-spread, spread), at.y + rand(-spread, spread), at.z + rand(0.1, 0.3));
    c.v.set(cos(a) * v, sin(a) * v + up, rand(-1.2, 0.2));
    c.r.set(rand(0, 6), rand(0, 6), rand(0, 6));
    if (bubble) c.s.setScalar(rand(0.14, 0.5)); else if (sugar) c.s.setScalar(rand(0, 1) < 0.2 ? rand(0.7, 1.5) : rand(0.08, 0.26)); else if (cutOut) c.s.setScalar(rand(0.22, 0.5)); else c.s.set(rand(0.1, 0.2), rand(0.14, 0.3), 1);
    c.spin = rand(4, 9); c.sway = rand(0, 6);
    mesh.setColorAt(n, tint.set(colors[i % colors.length]!).lerp(WHITE, sugar ? 0.45 : 0).multiplyScalar(as === 'paper' || as === 'leaves' ? LIT : 1));
  }
  mesh.instanceColor!.needsUpdate = true;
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
      c.v.multiplyScalar(drag); c.v.y -= c.gravity * dt;
      c.p.addScaledVector(c.v, dt); c.p.x += sin(c.life * 5 + c.sway) * 0.7 * dt;
      c.r.x += c.spin * dt; c.r.y += c.spin * 0.6 * dt;
      if (c.p.y < GROUND - 1) c.life = 0;
    }
    // Paper shrinks away. A bubble swells a little and is gone.
    const k = c.life <= 0 ? 0 : c.as === 'bubbles' ? 1 + 0.35 * (1 - min(1, c.life / 0.12)) : min(1, c.life / 0.4);
    m4.compose(c.p, c.as === 'bubbles' || c.as === 'puffs' ? upright : quat.setFromEuler(c.r), size.copy(c.s).multiplyScalar(k));
    for (const kind of Object.keys(KINDS) as Kind[]) KINDS[kind].setMatrixAt(i, c.as === kind ? m4 : none);
  });
  // A kind that does not fly now is not drawn at all.
  for (const kind of Object.keys(KINDS) as Kind[]) { KINDS[kind].instanceMatrix.needsUpdate = true; KINDS[kind].visible = scraps.some((c) => c.life > 0 && c.as === kind); }
});
