// Powder, such as crushed chalk: thousands of grains that the graphics card moves by itself.
import * as THREE from 'three';
import { onFrame, scene } from './engine.ts';
import { calm, rand } from './motion.ts';

const { sin, cos, PI, sqrt } = Math;
/** Two celebrations at once. */
const GRAINS = 9000;
/** Seconds that a grain can be seen, and how fast the air slows it down. */
const LIFE = 2.6, DRAG = 3.4;
const values = (size: number) => new THREE.BufferAttribute(new Float32Array(GRAINS * size), size).setUsage(THREE.DynamicDrawUsage);
const at = values(3), speed = values(3), tint = values(3), born = values(2);
(born.array as Float32Array).fill(-99);
const material = new THREE.ShaderMaterial({
  uniforms: { now: { value: 0 }, gravity: { value: 5 }, tall: { value: 1 } },
  transparent: true, depthWrite: false,
  vertexShader: `
    attribute vec3 speed, tint; attribute vec2 born;
    uniform float now, gravity, tall;
    varying vec3 color; varying float seen;
    void main() {
      float t = now - born.x, slowed = (1.0 - exp(-${DRAG.toFixed(1)} * t)) / ${DRAG.toFixed(1)};
      vec3 p = position + speed * slowed;
      p.y -= gravity * (t - slowed) / ${DRAG.toFixed(1)};
      vec4 seat = modelViewMatrix * vec4(p, 1.0);
      gl_Position = projectionMatrix * seat;
      seen = t < 0.0 || t > ${LIFE.toFixed(1)} ? 0.0 : 1.0 - smoothstep(${(LIFE * 0.6).toFixed(2)}, ${LIFE.toFixed(1)}, t);
      // A grain is never smaller than a dot of the screen, or it would flicker.
      gl_PointSize = seen > 0.0 ? max(1.6, born.y * tall * projectionMatrix[1][1] * 0.5 / -seat.z) : 0.0;
      color = tint;
    }`,
  fragmentShader: `
    varying vec3 color; varying float seen;
    void main() {
      if (seen <= 0.0 || length(gl_PointCoord - 0.5) > 0.5) discard;
      gl_FragColor = vec4(color, seen);
      #include <colorspace_fragment>
    }`,
});
const { now, gravity: pull, tall } = material.uniforms as Record<'now' | 'gravity' | 'tall', { value: number }>;
const grains = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', at).setAttribute('speed', speed).setAttribute('tint', tint).setAttribute('born', born), material);
const canvas = new THREE.Vector2();
grains.frustumCulled = false; grains.visible = false;
grains.onBeforeRender = (renderer) => { tall.value = renderer.getDrawingBufferSize(canvas).y; };
scene.add(grains);

let next = 0, last = -99;
const color = new THREE.Color(), WHITE = new THREE.Color('#ffffff');
/** Throws a cloud of grains. Most start slowly, so the cloud is thick in the middle and thin outside. */
export function sprinkle(from: THREE.Vector3, count: number, colors: readonly string[], fast: number, spread: number, up: number, gravity: number) {
  if (calm) count /= 4;
  pull.value = gravity; last = now.value;
  for (let i = 0; i < count; i++) {
    const n = next++ % GRAINS, a = rand(0, PI * 2), v = fast * rand(0, 1) ** 1.5, b = rand(0, PI * 2), r = spread * sqrt(rand(0, 1));
    at.setXYZ(n, from.x + cos(b) * r, from.y + sin(b) * r, from.z + rand(0.1, 0.3));
    speed.setXYZ(n, cos(a) * v, sin(a) * v + up * rand(0.6, 1), rand(-0.8, 0.2));
    color.set(colors[i % colors.length]!).lerp(WHITE, rand(0.25, 0.65));
    tint.setXYZ(n, color.r, color.g, color.b);
    born.setXY(n, now.value, rand(0.018, 0.05));
  }
  for (const part of [at, speed, tint, born]) part.needsUpdate = true;
}
onFrame((dt) => { now.value += dt; grains.visible = now.value - last < LIFE; });
