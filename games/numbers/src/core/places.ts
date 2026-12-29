import type { Random } from '@abc/shared/core/deck.ts';

const DOTS: Record<number, readonly number[]> = { 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
/** How far a thing may stand from the middle of its cell, and how large it may be, in cells. Together they keep things apart. */
const STRAY = 0.07;
export const LARGEST = 1 - 2 * STRAY;

/** The grid with the largest cells for so many things in an area of the given proportions. */
export function gridFor(cells: number, aspect: number) {
  let best = { columns: 1, rows: cells, size: 0 };
  for (let rows = 1; rows <= cells; rows++) {
    const columns = Math.ceil(cells / rows), size = Math.min(aspect / columns, 1 / rows);
    if (size > best.size + 1e-9) best = { columns, rows, size };
  }
  return best;
}
/** Random numbers that come again for the same seed, so things stay in their order when the screen turns. */
export function seeded(seed: number): Random {
  return () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
}
/** Where things stand, in columns and rows from the upper left corner: like the dots on a die, or scattered. */
export function places(count: number, dice: boolean, aspect: number, seed: number) {
  if (dice && DOTS[count]) return { columns: 3, rows: 3, at: DOTS[count].map((cell) => [(cell % 3) + 0.5, Math.floor(cell / 3) + 0.5] as const) };
  // Some free cells make the picture less even, so it has to be counted.
  const { columns, rows } = gridFor(count > 9 ? count : Math.max(6, count + 2), aspect), random = seeded(seed);
  const cells = Array.from({ length: columns * rows }, (_, i) => i);
  for (let i = cells.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [cells[i], cells[j]] = [cells[j]!, cells[i]!]; }
  const stray = () => 0.5 + (random() * 2 - 1) * STRAY;
  return { columns, rows, at: cells.slice(0, count).map((cell) => [(cell % columns) + stray(), Math.floor(cell / columns) + stray()] as const) };
}
