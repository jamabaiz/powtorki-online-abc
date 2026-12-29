// The five ways a letter leaves the stage.
import * as THREE from 'three';
import ClipperLib from 'clipper-lib';
import { LAYERS, letterWidth, makeLetter } from '../letters/letter';
import data from '../letters/outlines.json';
import { colorsOf, type Actor } from './actor.ts';
import { scene } from './engine.ts';
import { after, ease, rand, tween } from './motion.ts';
import { cut, disc, polygon } from './paper.ts';
import { GROUND } from './scenes.ts';
import { burst } from './scraps.ts';

const { sin, PI, min, max } = Math;
const { Clipper, ClipType, PolyType, PolyFillType, PolyTree, JS } = ClipperLib;
type Ring = number[][];
const outlines = data as unknown as Record<string, Record<keyof typeof LAYERS, Ring[][]>>;
const toPath = (r: Ring) => r.map(([x, y]) => ({ X: Math.round(x! * 1e5), Y: Math.round(y! * 1e5) }));
/** Splits a letter into puzzle-like pieces that keep the outline and the colour. */
const pieceCache = new Map<string, { center: THREE.Vector2; parts: { layer: keyof typeof LAYERS; geometry: THREE.BufferGeometry }[] }[]>();
export function pieces(ch: string) {
  let result = pieceCache.get(ch);
  if (result) return result;
  const w = letterWidth(ch) / 2;
  const seeds = [[-w * 0.6, 0.34], [w * 0.55, 0.3], [-w * 0.45, -0.02], [w * 0.6, -0.08], [-w * 0.55, -0.36], [w * 0.4, -0.38]];
  result = seeds.map(([sx, sy], i) => {
    // A Voronoi cell: the box clipped by the bisector with every other seed.
    let cell: Ring = [[-2, -2], [2, -2], [2, 2], [-2, 2]];
    seeds.forEach(([ox, oy], j) => {
      if (i === j) return;
      const nx = ox! - sx!, ny = oy! - sy!, d = ((ox! ** 2 + oy! ** 2) - (sx! ** 2 + sy! ** 2)) / 2;
      const side = (p: number[]) => p[0]! * nx + p[1]! * ny - d;
      cell = cell.flatMap((p, k) => {
        const q = cell[(k + 1) % cell.length]!, a = side(p), b = side(q), out: Ring = a <= 0 ? [p] : [];
        if ((a < 0 && b > 0) || (a > 0 && b < 0)) { const t = a / (a - b); out.push([p[0]! + (q[0]! - p[0]!) * t, p[1]! + (q[1]! - p[1]!) * t]); }
        return out;
      });
    });
    // The solids of a letter reach into each other. That is hidden in a whole letter, but a cut lays all
    // three open in one plane, where they would flicker. So in a piece each one begins where the last one ends.
    let filled = -Infinity;
    const parts = (Object.keys(LAYERS) as (keyof typeof LAYERS)[]).map((layer) => {
      const c = new Clipper();
      for (const poly of outlines[ch]![layer]) c.AddPaths(poly.map(toPath), PolyType.ptSubject, true);
      c.AddPath(toPath(cell), PolyType.ptClip, true);
      const tree = new PolyTree();
      c.Execute(ClipType.ctIntersection, tree, PolyFillType.pftNonZero, PolyFillType.pftNonZero);
      const shapes = JS.PolyTreeToExPolygons(tree).map((p) => {
        const s = polygon(p.outer.map((q) => [q.X / 1e5, q.Y / 1e5]));
        s.holes.push(...p.holes.map((h) => new THREE.Path(h.map((q) => new THREE.Vector2(q.X / 1e5, q.Y / 1e5)))));
        return s;
      });
      const { front } = LAYERS[layer], back = Math.max(LAYERS[layer].back, filled);
      filled = front;
      const geometry = new THREE.ExtrudeGeometry(shapes, { depth: front - back, bevelEnabled: false });
      geometry.translate(0, 0, back);
      return { layer, geometry };
    });
    return { center: new THREE.Vector2(sx, sy), parts };
  });
  pieceCache.set(ch, result);
  return result;
}

export const EXITS = {
  /** Crouches, then leaps out through the top of the stage. */
  leap(a: Actor) {
    const from = a.home.clone(), dir = rand(-1, 1);
    tween(0.95, (k) => {
      if (k < 0.24) { const s = sin((k / 0.24) * PI * 0.5) * 0.28; a.pivot.scale.set(a.size * (1 + s), a.size * (1 - s), a.size); return; }
      const t = (k - 0.24) / 0.76, st = 0.2 * (1 - t);
      a.pivot.scale.set(a.size * (1 - st), a.size * (1 + st), a.size);
      a.root.position.set(from.x + dir * t, from.y + 9.5 * ease.out(t), from.z);
      a.pivot.rotation.z = -dir * 0.35 * t;
    }, () => a.remove());
    after(0.24, () => burst(from, 14, colorsOf(a.color), 5, 0.5, 3));
  },
  /** Comes apart into six large pieces that drop behind the strip. */
  puzzle(a: Actor) {
    const materials = Object.fromEntries((Object.keys(LAYERS) as (keyof typeof LAYERS)[]).map((l, i) => [l, (makeLetter(a.ch, a.color).children[i] as THREE.Mesh).material]));
    const center = a.center();
    a.remove();
    for (const p of pieces(a.ch)) {
      const g = new THREE.Group();
      for (const { layer, geometry } of p.parts) { const m = new THREE.Mesh(geometry, materials[layer] as THREE.Material); m.position.set(-p.center.x, -p.center.y, 0); g.add(m); }
      g.scale.setScalar(a.size);
      const at = new THREE.Vector3(center.x + p.center.x * a.size, center.y + p.center.y * a.size, center.z);
      const v = new THREE.Vector3(p.center.x * 7, 4.5 + p.center.y * 5, 0), spin = rand(1.2, 2.6) * -Math.sign(p.center.x);
      scene.add(g);
      tween(1.5, (k) => {
        // A short beat with the seams open lets the child see what happens. Then the pieces move back, behind the next letter.
        const open = min(1, k / 0.1), t = max(0, k - 0.16) * 1.5;
        g.position.set(at.x + p.center.x * open * 0.5 + v.x * t * 0.5, at.y + p.center.y * open * 0.5 + v.y * t - 9.5 * t * t, at.z - min(1, t * 2) * 1.2);
        g.rotation.set(0, spin * t * 0.4, spin * t);
      }, () => scene.remove(g));
    }
  },
  /** Swells and bursts into paper scraps of its own two colours. */
  confetti(a: Actor) {
    tween(0.2, (k) => a.pivot.scale.setScalar(a.size * (1 + 0.16 * ease.out(k))), () => {
      a.remove();
      burst(a.center(), Math.round(24 + 26 * min(3, a.size)), [...colorsOf(a.color), '#ffffff'], 11, a.size * 0.3, 4);
    });
  },
  /** A paper balloon picks it up. */
  balloon(a: Actor) {
    const b = paperBalloon(colorsOf(a.color + 3)[1], a.size * 0.36);
    b.position.y = a.size * 1.95;
    b.position.z = -0.1;
    a.root.add(b);
    const from = a.home.clone(), sway = rand(0.4, 0.8);
    tween(0.3, (k) => b.scale.setScalar(max(0.001, ease.back(k))));
    tween(1.6, (k) => {
      a.root.position.set(from.x + sin(k * 5) * sway * k, from.y + 11 * ease.in(k) + 0.9 * k, from.z);
      a.root.rotation.z = sin(k * 7) * 0.07;
    }, () => a.remove(), 0.3);
  },
  /** One full somersault and a dive back into the slot. */
  flip(a: Actor) {
    const from = a.home.clone();
    a.letter.position.y = 0;
    tween(0.95, (k) => {
      // From high up the dive goes deeper, so it always ends behind the strip.
      const lift = 0.55 * a.size - max(0, from.y - GROUND) * k * k;
      a.root.position.set(from.x, from.y + lift + 2.1 * 4 * k * (0.62 - k) * 1.6, from.z);
      a.pivot.rotation.x = -PI * 2 * ease.out(min(1, k / 0.7));
    }, () => a.remove());
  },
};
export type Exit = keyof typeof EXITS;
/** How long the next task waits, so two letters never overlap. */
export const CLEARS: Record<Exit, number> = { leap: 0.5, puzzle: 0.75, confetti: 0.35, balloon: 1.15, flip: 0.75 };
export const EXIT_NAMES = Object.keys(EXITS) as Exit[];

export function paperBalloon(color: string, r: number) {
  const g = new THREE.Group(), s = new THREE.Shape();
  s.moveTo(0, -1.2 * r);
  s.bezierCurveTo(-0.75 * r, -0.8 * r, -1.05 * r, -0.2 * r, -1.02 * r, 0.2 * r);
  s.bezierCurveTo(-0.98 * r, 0.85 * r, -0.5 * r, 1.2 * r, 0, 1.2 * r);
  s.bezierCurveTo(0.5 * r, 1.2 * r, 0.98 * r, 0.85 * r, 1.02 * r, 0.2 * r);
  s.bezierCurveTo(1.05 * r, -0.2 * r, 0.75 * r, -0.8 * r, 0, -1.2 * r);
  const knot = cut(polygon([[0, -1.1 * r], [-0.16 * r, -1.42 * r], [0.16 * r, -1.42 * r]]), color, 0.04);
  const string = new THREE.Mesh(new THREE.PlaneGeometry(0.03, r * 1.3), new THREE.MeshLambertMaterial({ color: '#ffffff' }));
  string.position.set(0, -2 * r, -0.02);
  string.userData.own = true;
  g.add(cut(s, color, 0.06), knot, string);
  return g;
}

/** What carries a letter underwater instead of a balloon. */
export function paperBubble(r: number) {
  const g = new THREE.Group(), rim = disc(r);
  rim.holes.push(new THREE.Path().absarc(0, 0, r * 0.92, 0, PI * 2, true));
  const film = new THREE.Mesh(new THREE.CircleGeometry(r * 0.94, 40), new THREE.MeshBasicMaterial({ color: '#d8f6ff', transparent: true, opacity: 0.35 }));
  film.userData.own = true;
  const shine = cut(disc(r * 0.13), '#ffffff', 0.02);
  shine.position.set(-r * 0.48, r * 0.5, 0.04);
  g.add(film, cut(rim, '#ffffff', 0.04), shine);
  return g;
}
