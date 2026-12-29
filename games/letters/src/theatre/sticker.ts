// Pictures as stickers with a cut edge.
import * as THREE from 'three';
import { loadPicture } from '../pictures/index.ts';
import { scene } from './engine.ts';

const { sin, cos, PI } = Math;
const n = 512, EDGE = 60;
const make = () => { const c = document.createElement('canvas'); c.width = c.height = n; return [c, c.getContext('2d')!] as const; };
/** Draws a picture with the same white and navy outline as the letters. */
function draw(o: CanvasRenderingContext2D, image: HTMLImageElement) {
  const [art, a] = make();
  a.drawImage(image, EDGE, EDGE, n - 2 * EDGE, n - 2 * EDGE);
  for (const [color, r] of [['#2b1a5a', 34], ['#ffffff', 22]] as const) {
    const [mask, m] = make();
    m.drawImage(art, 0, 0); m.globalCompositeOperation = 'source-in'; m.fillStyle = color; m.fillRect(0, 0, n, n);
    for (let i = 0; i < 48; i++) o.drawImage(mask, cos((i / 48) * PI * 2) * r, sin((i / 48) * PI * 2) * r);
  }
  o.drawImage(art, 0, 0);
}
/** A picture on the stage. It is empty for the moment in which its file loads. */
export function sticker(emoji: string, size: number) {
  const [out, o] = make();
  const map = new THREE.CanvasTexture(out);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.4 }));
  loadPicture(emoji).then((image) => { draw(o, image); map.needsUpdate = true; }, () => { /* no connection: the word can be typed without it */ });
  mesh.castShadow = true;
  mesh.userData.own = mesh.userData.ownMap = true;
  scene.add(mesh);
  return mesh;
}
