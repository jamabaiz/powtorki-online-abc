// Fredoka (OFL) has only Ó and Ł of the Polish letters. This makes the others from its own letters and marks,
// for the texts of the page -> src/letters/marks.otf. The letters of the games come from make-outlines.mjs.
import { readFileSync, writeFileSync } from 'node:fs';
import * as opentype from 'opentype.js';
import ClipperLib from 'clipper-lib';

const WEIGHT = 600; // the one in style.css
const { Font, Glyph, Path, parse } = opentype.default ?? opentype;
const file = readFileSync(new URL(import.meta.resolve(`@fontsource/fredoka/files/fredoka-latin-${WEIGHT}-normal.woff`)));
const fredoka = parse(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));

/** The contours of a letter, each as its own list of commands. */
const contours = (ch) => fredoka.charToGlyph(ch).path.commands.reduce((all, c) => { if (c.type === 'M') all.push([]); all.at(-1).push(c); return all; }, []);
const box = (commands) => { const p = new Path(); p.commands = commands; return p.getBoundingBox(); };
const shift = (commands, dx, dy) => commands.map((c) => ({ ...c, ...Object.fromEntries(['x', 'x1', 'x2'].filter((k) => k in c).map((k) => [k, c[k] + dx])), ...Object.fromEntries(['y', 'y1', 'y2'].filter((k) => k in c).map((k) => [k, c[k] + dy])) }));
const middle = (b) => (b.x1 + b.x2) / 2;

/** The mark over ó or Ó, as far from the letter as there. */
const acute = (letter, capital) => {
  const from = capital ? 'Ó' : 'ó', all = contours(from), mark = all.toSorted((a, b) => box(b).y1 - box(a).y1)[0], o = box(contours(capital ? 'O' : 'o').flat());
  return shift(mark, middle(letter) - middle(o), letter.y2 - o.y2);
};
/** The dot of i. */
const dot = (letter, capital) => {
  const mark = contours('i').toSorted((a, b) => box(b).y1 - box(a).y1)[0], b = box(mark);
  return shift(mark, middle(letter) - middle(b), capital ? letter.y2 + 45 - b.y1 : 0);
};
/** A thick curve with round ends that hangs from the foot of a letter. */
const tail = (letter, capital, at) => {
  const { ClipperOffset, JoinType, EndType } = ClipperLib, size = capital ? 1 : 0.9, S = 1000;
  const curve = Array.from({ length: 17 }, (_, i) => { const a = Math.PI * (0.62 + (i / 16) * 0.98); return { X: Math.round((Math.cos(a) * 70) * size * S), Y: Math.round(Math.sin(a) * 78 * size * S) }; });
  const o = new ClipperOffset(2, 0.5 * S), out = [];
  o.AddPath(curve, JoinType.jtRound, EndType.etOpenRound);
  o.Execute(out, 33 * size * S);
  const [x, y] = [letter.x1 + (letter.x2 - letter.x1) * at, -42 * size];
  // Filled like the other contours of the font, which run clockwise.
  const points = ClipperLib.Clipper.Orientation(out[0]) ? out[0].toReversed() : out[0];
  return [...points.map((p, i) => ({ type: i ? 'L' : 'M', x: Math.round(p.X / S + x), y: Math.round(p.Y / S + y) })), { type: 'Z' }];
};
const MARKS = { ą: ['a', tail, 0.86], ę: ['e', tail, 0.6], ć: ['c', acute], ń: ['n', acute], ś: ['s', acute], ź: ['z', acute], ż: ['z', dot] };
const NAMES = { ą: 'aogonek', ę: 'eogonek', ć: 'cacute', ń: 'nacute', ś: 'sacute', ź: 'zacute', ż: 'zdotaccent' };
const CAPITAL_AT = { Ą: 0.86, Ę: 0.62 };

const glyphs = [new Glyph({ name: '.notdef', unicode: 0, advanceWidth: 500, path: new Path() })];
for (const [small, [base, mark, at]] of Object.entries(MARKS)) for (const capital of [false, true]) {
  const ch = capital ? small.toUpperCase() : small, plain = capital ? base.toUpperCase() : base, letter = contours(plain).flat();
  const path = new Path();
  path.commands = [...letter, ...mark(box(letter), capital, CAPITAL_AT[ch] ?? at)];
  glyphs.push(new Glyph({ name: capital ? NAMES[small][0].toUpperCase() + NAMES[small].slice(1) : NAMES[small], unicode: ch.codePointAt(0), advanceWidth: fredoka.charToGlyph(plain).advanceWidth, path }));
}
const font = new Font({
  familyName: 'ABC Marks', styleName: 'SemiBold', unitsPerEm: fredoka.unitsPerEm, ascender: fredoka.ascender, descender: fredoka.descender, glyphs,
  copyright: 'Copyright 2016 The Fredoka Project Authors (https://github.com/hafontia/Fredoka-One). Polish letters added.',
  license: 'This Font Software is licensed under the SIL Open Font License, Version 1.1.', licenseURL: 'https://scripts.sil.org/OFL',
});
const data = Buffer.from(font.toArrayBuffer());
writeFileSync(new URL('../src/letters/marks.otf', import.meta.url), data);
console.log('marks.otf', glyphs.length - 1, 'letters', data.length, 'bytes');
