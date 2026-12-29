import type { Language } from '@abc/shared/core/languages.ts';

/** The words for 0 to 10. */
export const NUMBERS: Readonly<Record<Language, readonly string[]>> = {
  pl: ['ZERO', 'JEDEN', 'DWA', 'TRZY', 'CZTERY', 'PIĘĆ', 'SZEŚĆ', 'SIEDEM', 'OSIEM', 'DZIEWIĘĆ', 'DZIESIĘĆ'],
  en: ['ZERO', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE', 'TEN'],
};
/** The name of a recording. */
export const voiceOf = (language: Language, n: number) => `${language}/number/${n}`;
/** Whole numbers from `a` to `b`, both included. */
export const numbers = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
