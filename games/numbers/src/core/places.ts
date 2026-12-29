import type { Random } from '@abc/shared/core/deck.ts';

/** How far a thing may stand from the middle of its cell, and how large it may be, in cells. Together they keep things apart. */
const STRAY = 0.07;
export const LARGEST = 1 - 2 * STRAY;

/** So many things in so many rows, as even as possible, the longer rows first. */
const split = (count: number, rows: number) => Array.from({ length: rows }, (_, i) => Math.ceil((count - i) / rows));
/** How many things stand in each row. Up to four are seen at a glance in one row, up to ten are two halves, and more fill the area as large as they can. */
export function rowsFor(count: number, aspect: number) {
  if (count <= 4) return [count];
  let best = split(count, 2);
  const size = (rows: number[]) => Math.min(aspect / rows[0]!, 1 / rows.length);
  if (count > 10) for (let rows = 3; rows <= 5; rows++) { const next = split(count, rows); if (size(next) > size(best) + 1e-9) best = next; }
  return best;
}
/** Random numbers that come again for the same seed, so things stay in their order when the screen turns. */
export function seeded(seed: number): Random {
  return () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
}
/** Where things stand, in columns and rows from the upper left corner. They stray a little from their rows, and nobody can tell the first from the last. */
export function places(count: number, aspect: number, seed: number) {
  const rows = rowsFor(count, aspect), columns = rows[0]!, random = seeded(seed), stray = () => (random() * 2 - 1) * STRAY;
  const at = rows.flatMap((length, y) => Array.from({ length }, (_, x) => [(columns - length) / 2 + x + 0.5 + stray(), y + 0.5 + stray()] as const));
  for (let i = at.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [at[i], at[j]] = [at[j]!, at[i]!]; }
  return { columns, rows: rows.length, at };
}
