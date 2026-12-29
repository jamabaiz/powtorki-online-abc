// Fonts (OFL) -> src/letters/*.json: the letter shape and two enlarged plates.
// Unit: letter height = 1, centred on (0,0).
import { readFileSync, writeFileSync } from 'node:fs';
import * as opentype from 'opentype.js';
import ClipperLib from 'clipper-lib';
import { ShapePath } from 'three';

// The game teaches with Fredoka. Balloons mix in the others, named by their looks.
const FONTS = [
  { file: 'outlines', font: 'fredoka', weight: 700, curve: 20, digits: 5 },
  { file: 'shapes/block', font: 'bungee', weight: 400, curve: 8, digits: 4 },
  { file: 'shapes/plump', font: 'chango', weight: 400, curve: 8, digits: 4 },
  { file: 'shapes/slab', font: 'alfa-slab-one', weight: 400, curve: 8, digits: 4 },
];
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', WITH_MARKS = 'ĄĆĘŁŃÓŚŹŻ';
/** Only Fredoka has these. A sign keeps its own size next to the digits. */
const DIGITS = '0123456789', SIGNS = '+−=';
const WHITE = 0.045;
const NAVY = 0.08;
/** A hole has the lines of the outside only when this much is left inside the white one, about the width of a line. */
const ROOM = 0.042;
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
const cut = (paths, holes) => {
  const c = new Clipper(), tree = new PolyTree();
  c.AddPaths(paths, PolyType.ptSubject, true);
  if (holes.length) c.AddPaths(holes, PolyType.ptClip, true);
  c.Execute(ClipType.ctDifference, tree, PolyFillType.pftNonZero, PolyFillType.pftNonZero);
  return JS.PolyTreeToExPolygons(tree);
};
const clean = (path) => Clipper.CleanPolygon(path, 0.00015 * S);
const shift = (paths, dx, dy) => paths.map((p) => p.map(({ X, Y }) => ({ X: X + dx, Y: Y + dy })));
const box = (paths) => { const x = paths.flat().map((p) => p.X), y = paths.flat().map((p) => p.Y); return { x0: Math.min(...x), x1: Math.max(...x), y0: Math.min(...y), y1: Math.max(...y) }; };
const ring = (path) => clean(path).map(({ X, Y }) => [X / S, Y / S]);

/** Both parts of a font: the basic Latin letters and the rest. */
const open = (name, weight, part) => {
  const file = readFileSync(new URL(import.meta.resolve(`@fontsource/${name}/files/${name}-${part}-${weight}-normal.woff`)));
  return (opentype.parse ?? opentype.default.parse)(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));
};
/** Some fonts have no Polish marks. Then the acute comes from Ó, the dot from the full stop, and the tail is drawn here. */
const MARKS = { Ą: 'tail', Ę: 'tail', Ć: 'acute', Ń: 'acute', Ó: 'acute', Ś: 'acute', Ź: 'acute', Ż: 'dot' };
const GAP = 0.07;
/** A tail that hangs from the foot of a letter: a thick curve with round ends. */
const TAIL = Array.from({ length: 13 }, (_, i) => { const a = Math.PI * (0.62 + (i / 12) * 0.98); return { X: Math.round((0.1 + Math.cos(a) * 0.1) * S), Y: Math.round(Math.sin(a) * 0.115 * S) }; });

for (const { file: target, font: name, weight, curve, digits } of FONTS) {
  const parts = ['latin', 'latin-ext'].map((part) => open(name, weight, part));
  const has = (ch) => parts.find((font) => font.charToGlyphIndex(ch) > 0);
  /** The outline of a character in font units, with holes the other way round. */
  const outline = (ch) => {
    const path = new ShapePath();
    for (const c of has(ch).charToGlyph(ch).path.commands) {
      if (c.type === 'M') path.moveTo(c.x, c.y);
      if (c.type === 'L') path.lineTo(c.x, c.y);
      if (c.type === 'Q') path.quadraticCurveTo(c.x1, c.y1, c.x, c.y);
      if (c.type === 'C') path.bezierCurveTo(c.x1, c.y1, c.x2, c.y2, c.x, c.y);
    }
    return path.toShapes().map((s) => s.extractPoints(curve));
  };
  /** `like` is the letter that sets the scale, so A is as large in Ą as it is alone. */
  const paths = (ch, like = ch, centre = like) => {
    const all = outline(like).flatMap((c) => c.shape), wide = outline(centre).flatMap((c) => c.shape);
    const [x0, x1] = [Math.min(...wide.map((p) => p.x)), Math.max(...wide.map((p) => p.x))];
    const [y0, y1] = [Math.min(...all.map((p) => p.y)), Math.max(...all.map((p) => p.y))];
    const k = 1 / (y1 - y0);
    const conv = (pts, ccw) => {
      const p = pts.map((q) => ({ X: Math.round((q.x - (x0 + x1) / 2) * k * S), Y: Math.round((q.y - (y0 + y1) / 2) * k * S) }));
      return Clipper.Orientation(p) === ccw ? p : p.reverse();
    };
    return outline(ch).flatMap((c) => [conv(c.shape, true), ...c.holes.map((h) => conv(h, false))]);
  };
  const top = 0.5 * S;
  const mark = (kind, letter) => {
    const { x0, x1 } = box(letter);
    if (kind === 'tail') {
      // Under the right leg of A, under the middle of E.
      const o = new ClipperOffset(2, 0.0001 * S), out = [], right = x1 - 0.13 * S;
      o.AddPath(TAIL, JoinType.jtRound, EndType.etOpenRound);
      o.Execute(out, 0.052 * S);
      return shift(out, right - 0.1 * S, -0.5 * S - 0.045 * S);
    }
    const drawn = kind === 'dot' ? paths('.', 'O') : paths('Ó', 'O').filter((p) => box([p]).y0 > 0.45 * S);
    // Corners rounder than the bevel of a letter. In a sharper one the bevel would cross itself.
    const source = grow(grow(drawn, -0.04), 0.04);
    const b = box(source);
    return shift(source, (x0 + x1) / 2 - (b.x0 + b.x1) / 2 + (kind === 'acute' ? 0.03 * S : 0), top + GAP * S - b.y0);
  };
  const plain = (ch) => (ch === 'Ł' ? ch : ch.normalize('NFD')[0]);
  const result = {};
  for (const ch of LETTERS + WITH_MARKS + (name === 'fredoka' ? DIGITS + SIGNS : '')) {
    const base = plain(ch), sign = SIGNS.includes(ch);
    // A font without Ć gets all its marks from here, so they look alike.
    const native = ch === base || (has(ch) && has('Ć'));
    const letter = sign ? paths(ch, '0', ch) : native ? paths(ch, base) : paths(base);
    // The font leaves tiny scraps where the two rings of 8 meet. They go when the shape swells, shrinks and swells again.
    const smooth = (all) => grow(grow(grow(union(all).flatMap((p) => [p.outer, ...p.holes]), 0.02), -0.04), 0.02);
    const body = union(ch === '8' ? smooth(letter) : native ? letter : [...letter, ...mark(MARKS[ch], letter)]);
    const turned = (h) => (Clipper.Orientation(h) ? h : [...h].reverse());
    // The holes of O, D or P have the same two lines inside as the letter has outside. A and B have no room for them:
    // their plates have no holes, so the inside is an even white ground instead of outline scraps.
    const roomy = body.flatMap((p) => p.holes).map(turned).filter((h) => grow([h], -WHITE - ROOM).length);
    // What would be thinner than a hair goes.
    const inner = (r) => grow(grow(roomy, -r - 0.012), 0.012);
    const edge = (r) => union(grow(body.flatMap((p) => [p.outer, ...p.holes]), r)), plate = (r, more = []) => cut(union([...edge(r).map((p) => p.outer), ...more]).map((p) => p.outer), inner(r)).map((p) => [ring(p.outer), ...p.holes.map(ring)]);
    // The gap that a mark closes over N is white ground too.
    const closed = grow(edge(NAVY).flatMap((p) => p.holes.map(turned)), NAVY - WHITE + 0.002);
    const { x0, x1 } = box(ch === base ? letter : paths(base));
    result[ch] = {
      width: (x1 - x0) / S,
      body: body.map((p) => [ring(p.outer), ...p.holes.map(ring)]),
      white: plate(WHITE, closed),
      navy: plate(NAVY),
    };
  }
  writeFileSync(new URL(`../src/letters/${target}.json`, import.meta.url), JSON.stringify(result, (_, v) => (typeof v === 'number' ? Number(v.toFixed(digits)) : v)));
  console.log(target, Object.keys(result).length, 'shapes');
}
