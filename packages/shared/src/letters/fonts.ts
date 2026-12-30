import { FREDOKA, type Font } from './letter.ts';

export type FontName = 'fredoka' | 'block' | 'plump' | 'slab';
const fonts: Partial<Record<FontName, Font>> = { fredoka: FREDOKA };
let fetching: Promise<void> | undefined;

/** Fetches the fonts that only balloons use, so they do not slow down the start of the game. */
export function fetchFonts() {
  fetching ??= Promise.all([import('@abc/assets/letters/block.json'), import('@abc/assets/letters/plump.json'), import('@abc/assets/letters/slab.json')]).then((shapes) => {
    (['block', 'plump', 'slab'] as const).forEach((name, i) => { fonts[name] = { name, letters: shapes[i]!.default as unknown as Font['letters'] }; });
  }, () => { fetching = undefined; });
}
/** Until a font arrives, or without a connection, Fredoka takes its place. */
export const fontNamed = (name: FontName): Font => fonts[name] ?? FREDOKA;
