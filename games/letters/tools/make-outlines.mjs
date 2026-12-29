// Fredoka (OFL) -> src/letters/outlines.json: the letter shape and two enlarged plates.
// Unit: letter height = 1, centred on (0,0).
import { readFileSync, writeFileSync } from 'node:fs';
import * as opentype from 'opentype.js';
import ClipperLib from 'clipper-lib';
import { ShapePath } from 'three';

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const WHITE = 0.045;
const NAVY = 0.08;
const WHITE_GAP = 0.01;
const NAVY_GAP = 0.018;
const S = 1e6; // Clipper works on integers

const file = readFileSync(new URL(import.meta.resolve('@fontsource/fredoka/files/fredoka-latin-700-normal.woff')));
const font = (opentype.parse ?? opentype.default.parse)(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));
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

const result = {};
for (const ch of LETTERS) {
  const path = new ShapePath();
  for (const c of font.charToGlyph(ch).path.commands) {
    if (c.type === 'M') path.moveTo(c.x, c.y);
    if (c.type === 'L') path.lineTo(c.x, c.y);
    if (c.type === 'Q') path.quadraticCurveTo(c.x1, c.y1, c.x, c.y);
    if (c.type === 'C') path.bezierCurveTo(c.x1, c.y1, c.x2, c.y2, c.x, c.y);
  }
  const contours = path.toShapes().map((s) => s.extractPoints(20));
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
  // The outline runs only around the outside. Every opening is cut through both plates, slightly
  // wider than in the letter, so the background shows through A, B or O with no rim inside.
  const outers = body.map((p) => p.outer);
  const positive = (h) => (Clipper.Orientation(h) ? h : [...h].reverse());
  const holes = body.flatMap((p) => p.holes).map(positive);
  // In G the outline itself would close the wide bay, so it is opened again. The narrow bays of S
  // stay outlined: they are too small for both plates, and a cut there would leave a stray notch.
  const closedBy = (r) => union(grow(outers, r)).flatMap((p) => p.holes).map(positive);
  const bays = closedBy(NAVY).length ? closedBy(WHITE) : [];
  const plate = (r, gap) => {
    const c = new Clipper(), tree = new PolyTree();
    c.AddPaths(grow(outers, r), PolyType.ptSubject, true);
    if (holes.length) c.AddPaths(grow(holes, gap), PolyType.ptClip, true);
    if (bays.length) c.AddPaths(grow(bays, WHITE + gap), PolyType.ptClip, true);
    c.Execute(ClipType.ctDifference, tree, PolyFillType.pftNonZero, PolyFillType.pftNonZero);
    return JS.PolyTreeToExPolygons(tree).map((p) => [ring(p.outer), ...p.holes.map(ring)]);
  };
  result[ch] = {
    width: (x1 - x0) * k,
    body: body.map((p) => [ring(p.outer), ...p.holes.map(ring)]),
    white: plate(WHITE, WHITE_GAP),
    navy: plate(NAVY, NAVY_GAP),
  };
}
writeFileSync(new URL('../src/letters/outlines.json', import.meta.url), JSON.stringify(result));
console.log(Object.keys(result).length, 'letters');
