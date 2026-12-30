// Pictures as stickers with a cut edge.
import * as THREE from 'three';
import { loadPicture, partsOf } from '@abc/assets/pictures.ts';
import { scene } from './engine.ts';

const { sin, cos, PI } = Math;
const n = 512, EDGE = 60;
/** The outline is the picture stamped around itself. Fewer stamps leave teeth on thin parts, such as the stem of a cherry. */
const STAMPS = 90;
const make = () => { const c = document.createElement('canvas'); c.width = c.height = n; return [c, c.getContext('2d')!] as const; };
type Place = [x: number, y: number, size: number];
/** Where the parts of a picture stand and how large they are, from the back to the front. A single one fills the square. */
const PLACES: Record<number, Place[]> = {
  1: [[0, 0, 1]],
  3: [[-0.03, 0.03, 0.64], [0.39, 0.03, 0.64], [0.16, 0.29, 0.71]],
};
/** Draws a picture, or a part of one, with the same white and navy outline as the letters. */
function draw(o: CanvasRenderingContext2D, image: HTMLImageElement, [x, y, size]: Place) {
  const [art, a] = make();
  const side = n - 2 * EDGE;
  a.drawImage(image, EDGE + x * side, EDGE + y * side, size * side, size * side);
  for (const [color, r] of [['#2b1a5a', 34], ['#ffffff', 22]] as const) {
    const [mask, m] = make();
    m.drawImage(art, 0, 0); m.globalCompositeOperation = 'source-in'; m.fillStyle = color; m.fillRect(0, 0, n, n);
    for (let i = 0; i < STAMPS; i++) o.drawImage(mask, cos((i / STAMPS) * PI * 2) * r, sin((i / STAMPS) * PI * 2) * r);
  }
  o.drawImage(art, 0, 0);
}
/** Covers a picture with thin white paper, so it is pale but stays in front of the scenery. */
function fade(o: CanvasRenderingContext2D) { o.globalCompositeOperation = 'source-atop'; o.fillStyle = '#ffffff94'; o.fillRect(0, 0, n, n); }
/** The same picture on the stage a few times needs one texture. */
const maps = new Map<string, { map: THREE.CanvasTexture; users: number }>();
function mapOf(picture: string, pale = false) {
  const key = picture + (pale ? ' pale' : '');
  let entry = maps.get(key);
  if (!entry) {
    const [out, o] = make();
    const map = new THREE.CanvasTexture(out);
    map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    Promise.all(partsOf(picture).map(loadPicture)).then((all) => { all.forEach((image, i) => draw(o, image, PLACES[all.length]![i]!)); if (pale) fade(o); map.needsUpdate = true; }, () => { /* no connection: the task can be solved without it */ });
    maps.set(key, entry = { map, users: 0 });
  }
  entry.users++;
  return entry.map;
}
function letGo(picture: string, pale: boolean) {
  const key = picture + (pale ? ' pale' : ''), entry = maps.get(key)!;
  if (--entry.users) return;
  entry.map.dispose();
  maps.delete(key);
}
/** A picture on the stage. It is empty for the moment in which its file loads. */
export function sticker(picture: string, size: number) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: mapOf(picture), transparent: true, alphaTest: 0.4 }));
  mesh.castShadow = true;
  mesh.userData.own = true;
  mesh.userData.release = () => letGo(picture, false);
  scene.add(mesh);
  return mesh;
}
/** Makes a sticker pale, or bright again. */
export function setPale(mesh: THREE.Mesh, picture: string, pale: boolean) {
  (mesh.material as THREE.MeshBasicMaterial).map = mapOf(picture, pale);
  (mesh.userData.release as () => void)();
  mesh.userData.release = () => letGo(picture, pale);
}

const badges = new Map<number, THREE.CanvasTexture>();
/** A round label with a number, for a thing that has been counted. */
export function badge(n: number) {
  let map = badges.get(n);
  if (!map) {
    const c = document.createElement('canvas'), x = c.getContext('2d')!;
    c.width = c.height = 128;
    for (const [color, r] of [['#ffffff', 63], ['#2b1a5a', 54]] as const) { x.fillStyle = color; x.beginPath(); x.arc(64, 64, r, 0, PI * 2); x.fill(); }
    x.fillStyle = '#ffffff'; x.font = '600 78px Fredoka, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    x.fillText(String(n), 64, 92);
    map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    badges.set(n, map);
  }
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
  mesh.renderOrder = 2;
  mesh.userData.own = true;
  return mesh;
}
