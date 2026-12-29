// A letter on the stage: entrance, idle, hit and miss. It leaves with one of the exits.
import * as THREE from 'three';
import { PALETTE, makeLetter, type Dress } from '../letters/letter.ts';
import { removeFromStage, scene } from './engine.ts';
import { calm, ease, rand, tween } from './motion.ts';
import { look } from './scenery.ts';
import { burst } from './scraps.ts';

const { sin, PI, max } = Math;
export const colorsOf = (i: number) => PALETTE[i % PALETTE.length]!;
const blank = new THREE.MeshStandardMaterial({ color: '#d5cfe6', roughness: 0.75 });
/** A letter stands this far over the ground, so that its outline is seen. */
export const FEET = 0.05;
export class Actor {
  root = new THREE.Group();
  /** Rotates and squashes around the feet. */
  pivot = new THREE.Group();
  letter: THREE.Group;
  private body: THREE.Mesh;
  private paint: THREE.Material;
  mood: 'away' | 'waiting' | 'resting' = 'away';
  home = new THREE.Vector3();
  size = 1;
  private clock = rand(0, 0.4);
  shake = 0;
  constructor(public ch: string, public color: number, painted = true, public dress: Dress = {}) {
    this.letter = makeLetter(ch, color, dress);
    this.letter.position.y = 0.5 + FEET;
    this.body = this.letter.children[2] as THREE.Mesh;
    this.paint = this.body.material as THREE.Material;
    if (!painted) this.body.material = blank;
    this.pivot.add(this.letter);
    this.root.add(this.pivot);
    this.root.visible = false;
    scene.add(this.root);
  }
  place(x: number, y: number, size: number, z = 0) { this.home.set(x, y, z); this.size = size; this.root.position.copy(this.home); this.pivot.scale.setScalar(size); }
  center() { return this.home.clone().add(new THREE.Vector3(0, 0.55 * this.size, 0)); }
  /** Entrance: rises out of the slot behind the strip, overshoots once, settles. `above` is how far over the strip it will stand. */
  enter(wait = 0, mood: Actor['mood'] = 'waiting', above = 0) {
    tween(calm ? 0.2 : 0.55, (k) => {
      this.root.visible = true;
      const e = ease.back(k);
      this.root.position.y = this.home.y - (1 - e) * (this.size * 1.3 + (e < 1 ? above : 0));
      const stretch = sin(k * PI) * 0.1;
      this.pivot.scale.set(this.size * (1 - stretch), this.size * (1 + stretch), this.size);
    }, () => { this.mood = mood; this.clock = 0; }, wait);
  }
  /** Idle: still for two seconds, then one small hop. Only the awaited letter moves. */
  update(dt: number) {
    this.shake = max(0, this.shake - dt / 0.4);
    if (this.mood === 'away') return;
    this.clock += dt;
    const { idle } = look(), t = (this.clock % idle.every) - idle.still;
    const { y = 0, sq = 0, lean = 0 } = this.mood === 'waiting' && t > 0 && !calm ? idle.move(t) : {};
    this.root.position.set(this.home.x, this.home.y + y * this.size, this.home.z);
    this.pivot.scale.set(this.size * (1 + sq), this.size * (1 - sq), this.size);
    this.pivot.rotation.z = lean + sin(this.shake * PI * 4) * 0.09 * this.shake;
    this.letter.rotation.y = sin(this.clock * 0.9) * (this.mood === 'waiting' ? 0.22 : 0.08);
  }
  /** Shows the letter unpainted, as a hint. */
  blank() { this.body.material = blank; }
  /** Miss: shakes its head once. No sound of failure, nothing is lost. */
  miss() { this.shake = 1; }
  /** Hit inside a word: the blank letter gets its colour and presses down. */
  fill() {
    this.body.material = this.paint;
    this.mood = 'away';
    tween(0.28, (k) => { const s = sin(k * PI) * 0.14; this.pivot.scale.set(this.size * (1 + s), this.size * (1 - s), this.size); this.root.position.y = this.home.y; this.pivot.rotation.z = 0; }, () => { this.mood = 'resting'; });
    burst(this.center(), 10, colorsOf(this.color), 5, this.size * 0.3);
  }
  remove() { removeFromStage(this.root); }
}
