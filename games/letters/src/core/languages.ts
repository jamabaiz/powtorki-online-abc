export type Language = 'pl' | 'en';
export const LANGUAGES: readonly Language[] = ['pl', 'en'];

export type Mode = 'letters' | 'syllables' | 'words' | 'pictures' | 'balloons';

/** What one learning language brings: its letters, the modes that suit it and its syllables. */
export interface LanguagePack {
  /** The letters a child starts with. */
  alphabet: readonly string[];
  /** All letters, in the order of the alphabet. A parent chooses from these. */
  letters: readonly string[];
  modes: readonly Mode[];
  syllables: readonly string[];
}

// Pairs that hardly ever occur in Polish words.
const RARE_IN_POLISH = new Set(['JI', 'JY', 'KY', 'GY', 'LY']);
const polishSyllables = [...'BCDFGHJKLMNPRSTWZ']
  .flatMap((consonant) => [...'AEIOUY'].map((vowel) => consonant + vowel))
  .filter((syllable) => !RARE_IN_POLISH.has(syllable));

export const PACKS: Readonly<Record<Language, LanguagePack>> = {
  // Letters with diacritics come later, when the parent adds them, so the ready words and syllables are spelled without them.
  pl: { alphabet: [...'ABCDEFGHIJKLMNOPRSTUWYZ'], letters: [...'AĄBCĆDEĘFGHIJKLŁMNŃOÓPRSŚTUWYZŹŻ'], modes: ['letters', 'syllables', 'words', 'pictures', 'balloons'], syllables: polishSyllables },
  // English spelling does not split into regular syllables. Short words do that job.
  en: { alphabet: [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'], letters: [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'], modes: ['letters', 'words', 'pictures', 'balloons'], syllables: [] },
};
