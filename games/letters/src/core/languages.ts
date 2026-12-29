export type Language = 'pl' | 'en';
export const LANGUAGES: readonly Language[] = ['pl', 'en'];

export type Mode = 'letters' | 'syllables' | 'words' | 'pictures' | 'balloons';

/** What one learning language brings: its letters, the modes that suit it and its syllables. */
export interface LanguagePack {
  alphabet: readonly string[];
  modes: readonly Mode[];
  syllables: readonly string[];
}

// Pairs that hardly ever occur in Polish words.
const RARE_IN_POLISH = new Set(['JI', 'JY', 'KY', 'GY', 'LY']);
const polishSyllables = [...'BCDFGHJKLMNPRSTWZ']
  .flatMap((consonant) => [...'AEIOUY'].map((vowel) => consonant + vowel))
  .filter((syllable) => !RARE_IN_POLISH.has(syllable));

export const PACKS: Readonly<Record<Language, LanguagePack>> = {
  // Diacritics come later, so every Polish word and syllable is spelled without them.
  pl: { alphabet: [...'ABCDEFGHIJKLMNOPRSTUWYZ'], modes: ['letters', 'syllables', 'words', 'pictures', 'balloons'], syllables: polishSyllables },
  // English spelling does not split into regular syllables. Short words do that job.
  en: { alphabet: [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'], modes: ['letters', 'words', 'pictures', 'balloons'], syllables: [] },
};
