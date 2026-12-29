// Where the letters of a line stand.
import { letterReach, letterWidth } from '../letters/letter.ts';
import { GROUND } from './scenes.ts';

/** On a phone the letters are close to the eyes, so they need less of the screen. The same sizes as in style.css. */
export const lying = matchMedia('(max-height: 480px) and (orientation: landscape)');
export const standing = matchMedia('(max-width: 600px) and (orientation: portrait)');
export const onPhone = () => lying.matches || standing.matches;

const GAP = 0.24;
/** One width for every letter of a line, so they stand at equal distances. It is as small as the widest neighbours allow, and at least `least`. */
export function evenWidths(text: string, least: number) {
  const own = [...text].map((ch) => letterWidth(ch)), pairs = [own[0]!, ...own].map((w, i) => (w + (own[i] ?? w)) / 2);
  return own.map(() => Math.max(least, ...pairs));
}
/** Fits a line of letters into the given height and width, in the middle of the stage: their size, the place of their feet and heads, and the middle of each. `widths` may give a letter another width than its own. */
export function lineUp(text: string, height: number, width: number, widths = [...text].map((ch) => letterWidth(ch))) {
  const reach = [...text].map((ch) => letterReach(ch));
  const total = widths.reduce((a, b) => a + b, 0) + GAP * (text.length - 1);
  const above = Math.max(...reach.map((r) => r.above)), below = Math.max(...reach.map((r) => r.below));
  // With its marks a letter is as tall as a plain one, so it stays clear of the buttons and of the picture.
  const size = Math.min(height / (1 + above + below), width / (total + 0.1));
  let x = (-total * size) / 2;
  // The tail of Ą would hide behind the strip, so the whole word stands higher.
  return { size, feet: GROUND + below * size, head: GROUND + (1 + above + below) * size, xs: widths.map((w) => { const c = x + (w * size) / 2; x += (w + GAP) * size; return c; }) };
}
