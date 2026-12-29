// Pictures as stickers with a cut edge.
import * as THREE from 'three';
import { scene } from './engine.ts';

const { sin, cos, PI } = Math;
/** Draws the system emoji, until the game has its own pictures, with the same white and navy outline as the letters. */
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
  mesh.userData.own = mesh.userData.ownMap = true;
  scene.add(mesh);
  return mesh;
}
