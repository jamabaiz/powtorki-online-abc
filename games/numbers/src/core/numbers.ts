import { PACKS, voiceId, type Language } from '@abc/languages/index.ts';

/** The words for 0 to 10, as the game shows them, or none when the language does not bring them. */
export const numberWords = (language: Language): readonly string[] => (PACKS[language].numbers ?? []).slice(0, 11).map((word) => word.toUpperCase());
/** The name of a recording. */
export const voiceOf = (language: Language, n: number) => voiceId(language, 'number', n);
/** Whole numbers from `a` to `b`, both included. */
export const numbers = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
