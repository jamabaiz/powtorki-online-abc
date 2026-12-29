// Fredoka (OFL) -> src/letters/outlines.json: the letter shape and two enlarged plates.
// Unit: letter height = 1, centred on (0,0).
import { readFileSync, writeFileSync } from 'node:fs';
import * as opentype from 'opentype.js';
import ClipperLib from 'clipper-lib';
import { ExtrudeGeometry, Path, Shape, ShapePath, Vector2 } from 'three';
import { extrusion } from '../src/letters/layers.ts';

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
// The white and the navy line are equally wide, outside and inside.
const WHITE = 0.04;
const NAVY = 0.08;
// Room for the background inside an opening, next to both outlines. Measured as the radius of the
// largest circle that fits in the opening of the letter.
const OPENING = NAVY + 0.05;
// The opening of A grows most. It also moves up, so the crossbar keeps its thickness.
const LIFT = { A: 0.045 };
/** Smallest corner radius of a letter, more than the bevel in letter.ts. */
const ROUND = 0.042;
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
const subtract = (paths, cuts) => {
  const c = new Clipper(), tree = new PolyTree();
  c.AddPaths(paths, PolyType.ptSubject, true);
  if (cuts.length) c.AddPaths(cuts, PolyType.ptClip, true);
  c.Execute(ClipType.ctDifference, tree, PolyFillType.pftNonZero, PolyFillType.pftNonZero);
  return JS.PolyTreeToExPolygons(tree);
};
const grow = (paths, r) => {
  const o = new ClipperOffset(2, 0.0001 * S);
  o.AddPaths(paths, JoinType.jtRound, EndType.etClosedPolygon);
  const out = [];
  o.Execute(out, r * S);
  return out;
};
/** Shrinks the shape until nothing is left. */
const inradius = (path) => {
  let fits = 0, gone = 0.5;
  while (gone - fits > 0.0005) {
    const r = (fits + gone) / 2;
    if (grow([path], -r).length) fits = r; else gone = r;
  }
  return fits;
};
const ring = (path, tolerance) => Clipper.CleanPolygon(path, tolerance * S).map(({ X, Y }) => [X / S, Y / S]);
/**
 * Clipper polygons -> rings of points. For some sets of points three.js skips a thin triangle and
 * the solid gets a crack. Then the points are thinned out a little more until every triangle is there.
 */
const rings = (shapes, layer) => shapes.map((p) => {
  for (let tolerance = 0.00015; tolerance < 0.0006; tolerance += 0.00003) {
    const all = [ring(p.outer, tolerance), ...p.holes.map((h) => ring(h, tolerance))];
    const shape = new Shape(all[0].map(([x, y]) => new Vector2(x, y)));
    shape.holes = all.slice(1).map((r) => new Path(r.map(([x, y]) => new Vector2(x, y))));
    // Two caps, and two triangles for each side of each step from the back to the front.
    const points = all.flat().length, options = extrusion(layer);
    const triangles = new ExtrudeGeometry(shape, options).getAttribute('position').count / 3;
    if (triangles === 2 * (points + 2 * p.holes.length - 2) + 2 * points * (2 * options.bevelSegments + 1)) return all;
  }
  throw new Error('This outline cannot be cut into triangles');
});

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
  // Small openings are enlarged until the same outline fits inside as outside.
  const letter = union(paths);
  const holes = letter.flatMap((p) => p.holes).map((h) => {
    const hole = Clipper.Orientation(h) ? h : [...h].reverse();
    const lifted = hole.map(({ X, Y }) => ({ X, Y: Y + (LIFT[ch] ?? 0) * S }));
    return grow([lifted], Math.max(0, OPENING - inradius(hole)))[0];
  });
  const outers = letter.map((p) => p.outer);
  // The outline closes the bay of G into one more opening. It needs the same room.
  const closed = holes.length ? [] : union(grow(outers, NAVY)).flatMap((p) => p.holes).map((h) => grow([[...h].reverse()], NAVY)[0]);
  const opened = subtract(outers, [...holes, ...closed.map((bay) => grow([bay], Math.max(0, OPENING - inradius(bay)))[0])]);
  // Enlarging an opening sharpens the corners next to it. The bevel needs them round.
  const flat = (shapes) => shapes.flatMap((p) => [p.outer, ...p.holes]);
  const body = union(grow(grow(flat(opened), -ROUND), ROUND));
  const plate = (r, layer) => rings(union(grow(flat(body), r)), layer);
  result[ch] = {
    width: (x1 - x0) * k,
    body: rings(body, 'body'),
    white: plate(WHITE, 'white'),
    navy: plate(NAVY, 'navy'),
  };
}
writeFileSync(new URL('../src/letters/outlines.json', import.meta.url), JSON.stringify(result));
console.log(Object.keys(result).length, 'letters');
