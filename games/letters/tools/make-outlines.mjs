// Fonts (OFL) -> src/letters/*.json: the letter shape and two enlarged plates.
// Unit: letter height = 1, centred on (0,0).
import { readFileSync, writeFileSync } from 'node:fs';
import * as opentype from 'opentype.js';
import ClipperLib from 'clipper-lib';
import { ShapePath } from 'three';

// The game teaches with Fredoka. Balloons mix in the others, named by their looks.
const FONTS = [
  { file: 'outlines', font: 'fredoka', weight: 700, curve: 20 },
  { file: 'shapes/block', font: 'bungee', weight: 400, curve: 8, digits: 4 },
  { file: 'shapes/plump', font: 'chango', weight: 400, curve: 8, digits: 4 },
  { file: 'shapes/slanted', font: 'shrikhand', weight: 400, curve: 8, digits: 4 },
  { file: 'shapes/slab', font: 'alfa-slab-one', weight: 400, curve: 8, digits: 4 },
];
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const WHITE = 0.045;
const NAVY = 0.08;
const S = 1e6; // Clipper works on integers

const { Clipper, ClipperOffset, ClipType, PolyType, PolyFillType, JoinType, EndType, PolyTree, JS } = ClipperLib;

const union = (paths) => {
  const c = new Clipper();
  c.AddPaths(paths, PolyType.ptSubject, true);
  const tree = new PolyTree();
  c.Execute(ClipType.ctUnion, tree, PolyFillType.pftNonZero, PolyFillType.pftNonZero);
  return JS.PolyTreeToExPolygons(tree);
};
const grow = (paths, r) => {
  const o = new ClipperOffset(2, 0.0001 * S);
  o.AddPaths(paths, JoinType.jtRound, EndType.etClosedPolygon);
  const out = [];
  o.Execute(out, r * S);
  return out;
};
const clean = (path) => Clipper.CleanPolygon(path, 0.00015 * S);
const ring = (path) => clean(path).map(({ X, Y }) => [X / S, Y / S]);

for (const { file: target, font: name, weight, curve, digits } of FONTS) {
  const file = readFileSync(new URL(import.meta.resolve(`@fontsource/${name}/files/${name}-latin-${weight}-normal.woff`)));
  const font = (opentype.parse ?? opentype.default.parse)(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));
  const result = {};
  for (const ch of LETTERS) {
    const path = new ShapePath();
    for (const c of font.charToGlyph(ch).path.commands) {
      if (c.type === 'M') path.moveTo(c.x, c.y);
      if (c.type === 'L') path.lineTo(c.x, c.y);
      if (c.type === 'Q') path.quadraticCurveTo(c.x1, c.y1, c.x, c.y);
      if (c.type === 'C') path.bezierCurveTo(c.x1, c.y1, c.x2, c.y2, c.x, c.y);
    }
    const contours = path.toShapes().map((s) => s.extractPoints(curve));
    const all = contours.flatMap((c) => c.shape);
    const [x0, x1] = [Math.min(...all.map((p) => p.x)), Math.max(...all.map((p) => p.x))];
    const [y0, y1] = [Math.min(...all.map((p) => p.y)), Math.max(...all.map((p) => p.y))];
    const k = 1 / (y1 - y0);
    const conv = (pts, ccw) => {
      const p = pts.map((q) => ({ X: Math.round((q.x - (x0 + x1) / 2) * k * S), Y: Math.round((q.y - (y0 + y1) / 2) * k * S) }));
      return Clipper.Orientation(p) === ccw ? p : p.reverse();
    };
    const paths = contours.flatMap((c) => [conv(c.shape, true), ...c.holes.map((h) => conv(h, false))]);
    const body = union(paths);
    // Plates have no holes: the inside of R, B or O shows an even white ground instead of outline scraps.
    const plate = (r) => union(grow(paths, r)).map((p) => [ring(p.outer)]);
    result[ch] = {
      width: (x1 - x0) * k,
      body: body.map((p) => [ring(p.outer), ...p.holes.map(ring)]),
      white: plate(WHITE),
      navy: plate(NAVY),
    };
  }
  writeFileSync(new URL(`../src/letters/${target}.json`, import.meta.url), JSON.stringify(result, (_, v) => (digits && typeof v === 'number' ? Number(v.toFixed(digits)) : v)));
  console.log(target, Object.keys(result).length, 'letters');
}
