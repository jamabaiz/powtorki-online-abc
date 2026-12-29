// Paper scraps: one mesh for all of them, whatever their number.
import * as THREE from 'three';
import { onFrame, scene } from './engine.ts';
import { calm, rand } from './motion.ts';
import { LIT } from './paper.ts';
import { look } from './scenery.ts';
import { GROUND } from './scenes.ts';

const { sin, cos, PI, min } = Math;
const SCRAPS = 420;
const scrapMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), SCRAPS);
scrapMesh.frustumCulled = false;
scene.add(scrapMesh);
const scraps = Array.from({ length: SCRAPS }, () => ({ life: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), s: new THREE.Vector3(), spin: 0, sway: 0 }));
let nextScrap = 0;
const tint = new THREE.Color();
export function burst(at: THREE.Vector3, count: number, colors: string[], speed: number, spread = 0.3, up = 2) {
  colors = [...colors, ...look().scraps.colors];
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
onFrame((dt) => {
  scraps.forEach((c, i) => {
    if (c.life > 0) {
      c.life -= dt;
      const drag = Math.exp(-dt * 2.6);
      c.v.multiplyScalar(drag); c.v.y -= look().scraps.gravity * dt;
      c.p.addScaledVector(c.v, dt); c.p.x += sin(c.life * 5 + c.sway) * 0.7 * dt;
      c.r.x += c.spin * dt; c.r.y += c.spin * 0.6 * dt;
      if (c.p.y < GROUND - 1) c.life = 0;
    }
    scrapMesh.setMatrixAt(i, m4.compose(c.p, quat.setFromEuler(c.r), c.life > 0 ? size.copy(c.s).multiplyScalar(min(1, c.life / 0.4)) : zero));
  });
  scrapMesh.instanceMatrix.needsUpdate = true;
});
