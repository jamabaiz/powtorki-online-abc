import { FREDOKA, type Font } from './letter.ts';

/** Fetches the fonts that only balloons use, so they do not slow down the start of the game. */
export async function balloonFonts(): Promise<Font[]> {
  const shapes = await Promise.all([import('./shapes/block.json'), import('./shapes/plump.json'), import('./shapes/slanted.json'), import('./shapes/slab.json')]);
  return [FREDOKA, ...['block', 'plump', 'slanted', 'slab'].map((name, i) => ({ name, letters: shapes[i]!.default as unknown as Font['letters'] }))];
}
