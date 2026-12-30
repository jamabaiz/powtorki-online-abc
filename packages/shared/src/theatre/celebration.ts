import * as THREE from 'three';
import { PALETTE } from '../letters/letter.ts';
import { colorsOf } from './actor.ts';
import { removeFromStage, scene, view } from './engine.ts';
import { after, ease, tween } from './motion.ts';
import { cut, polygon } from './paper.ts';
import { look } from './scenery.ts';
import { GROUND } from './scenes.ts';
import { burst } from './scraps.ts';

const { sin, PI } = Math;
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
  look().cheer?.();
  tween(0.6, (k) => { g.position.y = 2.5 * (1 - ease.back(k)); });
  tween(0.4, (k) => { g.position.y = 2.5 * ease.in(k); }, () => removeFromStage(g), 3);
  const colors = PALETTE.flat();
  for (const s of [-1, 1]) after(0.25, () => burst(new THREE.Vector3(s * view.w * 0.42, GROUND, 0), 110, colors, 13, 0.4, 11));
}
