import { PACKS, type Language, type LanguagePack } from '@abc/languages/index.ts';

export type Mode = 'letters' | 'syllables' | 'words' | 'pictures' | 'balloons' | 'train';
/** What a mode needs from a language, in the order of the menu. */
const NEEDS: Record<Mode, keyof LanguagePack> = { letters: 'alphabet', syllables: 'syllables', words: 'words', pictures: 'words', balloons: 'alphabet', train: 'alphabet' };
export const MODES = Object.keys(NEEDS) as readonly Mode[];
/** The modes of a language. English has no syllables, because its spelling does not split into regular ones. */
export const modesOf = (language: Language) => MODES.filter((mode) => PACKS[language][NEEDS[mode]]);
