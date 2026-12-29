import { FREDOKA } from './letter.ts';

/** A letter as a flat drawing, in the colour of the text around it. The web font has no Ą, Ć or Ś, the shapes of the game do. */
export function flatLetter(ch: string) {
  const { body, width } = FREDOKA.letters[ch]!, ys = body.flat(2).map(([, y]) => y!);
  // Every letter gets room for a mark above and below, so all are equally large.
  const w = Math.max(1, width) + 0.1, top = -0.92, height = 1.68;
  if (Math.max(...ys) > -top || Math.min(...ys) < top - height) throw new Error(`${ch} does not fit`);
  const d = body.flat().map((ring) => `M${ring.map(([x, y]) => `${x!.toFixed(3)} ${(-y!).toFixed(3)}`).join('L')}Z`).join('');
  return `<svg class="flat" viewBox="${-w / 2} ${top} ${w} ${height}" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${d}"/></svg>`;
}
