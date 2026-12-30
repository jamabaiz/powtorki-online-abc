// The renderer, the light, the camera and the clock. Everything on the stage goes through here.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { calm, runTweens } from './motion.ts';
import { createPace } from './pace.ts';
import { createQuality } from './quality.ts';
import { GROUND } from './scenes.ts';

const renderer = new THREE.WebGLRenderer({ canvas: document.querySelector<HTMLCanvasElement>('#stage')!, antialias: true });
renderer.shadowMap.enabled = true;
export const scene = new THREE.Scene();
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
/** The size of the stage, and how far its picture is lifted, or lowered below 0. */
export const view = { w: 1, h: 2 * 14 * Math.tan(THREE.MathUtils.degToRad(17.5)), raised: 0 };
const onResize: (() => void)[] = [];
export const whenResized = (f: () => void) => { onResize.push(f); };
/** Dots of the picture for one of the page. A phone is looked at closely and has few of them, so it gets more. A picture as fine as the screen would only heat it. */
const SHARPNESS = innerWidth * innerHeight < 500_000 ? 2 : 1.5;
const quality = createQuality(Math.min(devicePixelRatio, SHARPNESS), ({ pixelRatio, shadows }) => {
  sunLight.castShadow = shadows;
  renderer.setPixelRatio(pixelRatio);
});
function resize() {
  renderer.setPixelRatio(quality.settings.pixelRatio);
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  view.w = view.h * camera.aspect;
  onResize.forEach((f) => f());
}
addEventListener('resize', resize);

const parts: ((dt: number, time: number) => void)[] = [];
/** Calls `part` before every frame. */
export const onFrame = (part: (typeof parts)[number]) => { parts.push(part); };

const DISTANCE = 14;
let distance = DISTANCE;
/** Lifts the picture so that the letters stand above `share` of the screen, counted from its lower edge. `close` leaves no room below them, and lowers the picture where the keys are low. */
export function lift(share: number, close = false) {
  const before = view.raised;
  view.raised = share && Math.min(2, Math.max(close ? -0.8 : 0, share * view.h + (close ? 0.02 : 0.12) - (GROUND + view.h / 2)));
  if (before !== view.raised) onResize.forEach((f) => f());
}
/** The only camera move: a slow, slight zoom. Short tasks bring it closer, long ones take it back. */
export function frame(letters?: number) { distance = calm || !letters ? DISTANCE : DISTANCE - 0.9 + Math.min(6, letters - 1) * 0.28; }
/** Where a point of the stage lands on screen: -1 is the left edge, 1 the right. */
export const screenX = (x: number) => new THREE.Vector3(x, 0, 0).project(camera).x;
export const screenY = (y: number) => new THREE.Vector3(0, y, 0).project(camera).y;
let pass: (dt: number, time: number) => void = () => {};
/** For tests: stops the clock of the game, while drawing goes on. Only `skip` lets time pass then. */
export const clock = { stopped: false };
/** For tests: lets seconds pass at once, without drawing. */
export function skip(seconds: number) {
  for (let t = 0; t < seconds; t += 1 / 30) pass(1 / 30, performance.now() / 1000 + t);
  // Drawing would do this. Without it, touches look for things where they were in the last picture.
  scene.updateMatrixWorld();
  camera.updateMatrixWorld();
}
export function start(update: (dt: number) => void) {
  pass = (dt, time) => {
    runTweens(dt);
    update(dt);
    parts.forEach((part) => part(dt, time));
    camera.position.z += (distance - camera.position.z) * (1 - Math.exp(-dt * 2.2));
    camera.position.y -= (camera.position.y + view.raised) * (1 - Math.exp(-dt * 5));
  };
  resize();
  let last = performance.now();
  const due = createPace();
  renderer.setAnimationLoop((now) => {
    if (!due(now)) return;
    const time = now - last;
    last = now;
    quality.frame(time);
    // A slow machine draws fewer pictures, but the game keeps its pace. After a longer break it does not jump ahead.
    for (let left = clock.stopped ? 0 : Math.min(0.25, time / 1000); left > 0; left -= 0.05) pass(Math.min(0.05, left), now / 1000 - left);
    renderer.render(scene, camera);
  });
}

const ray = new THREE.Raycaster();
/** Which of the objects lies under a point of the page. The nearest comes first. */
export function under(x: number, y: number, objects: THREE.Object3D[]) {
  ray.setFromCamera(new THREE.Vector2((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), camera);
  const hit = ray.intersectObjects(objects)[0]?.object;
  return objects.findIndex((o) => { for (let at = hit; at; at = at.parent!) if (at === o) return true; return false; });
}
export const addToStage = (o: THREE.Object3D) => { scene.add(o); };
/** Takes an object off the stage and frees the memory of everything that was cut only for it. */
export function removeFromStage(o: THREE.Object3D) {
  o.removeFromParent();
  o.traverse((part) => {
    const { geometry, material } = part as THREE.Mesh;
    (part.userData.release as (() => void) | undefined)?.();
    if (!part.userData.own) return;
    geometry.dispose();
    for (const m of [material].flat()) m.dispose();
  });
}
/** For tests and measurements. */
export const stageInfo = () => ({ objects: scene.children.length, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, quality: quality.settings });
