import { CONCEPTS } from './concepts.ts';
import { PACKS, type Language, type Mode } from './languages.ts';

export interface Task {
  /** Stable name, also used to find the recording later: `en/word/cat`. */
  id: string;
  /** The letters to type, one key each. */
  text: string;
  picture?: string;
}

/** Every task of a mode, in a fixed order. */
export function tasks(mode: Mode, language: Language): Task[] {
  const pack = PACKS[language];
  if (!pack.modes.includes(mode)) throw new Error(`Mode ${mode} is not available in ${language}`);
  if (mode === 'words' || mode === 'pictures') {
    return CONCEPTS.flatMap(({ id, picture, words }) => (words[language] ? [{ id: `${language}/word/${id}`, text: words[language], picture }] : []));
  }
  const [kind, texts] = mode === 'syllables' ? ['syllable', pack.syllables] : ['letter', pack.alphabet];
  return texts.map((text) => ({ id: `${language}/${kind}/${text.toLowerCase()}`, text }));
}
