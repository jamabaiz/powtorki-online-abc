import type { Language } from '@abc/shared/core/languages.ts';
import { NO_CHOICE, lettersInPlay, type Choice } from './choices.ts';
import { CONCEPTS } from './concepts.ts';
import { PACKS, type Mode } from './languages.ts';

export interface Task {
  /** Stable name, also used to find the recording later: `en/word/cat`. */
  id: string;
  /** The letters to type, one key each. */
  text: string;
  picture?: string;
  /** A word that the parent added. It comes more often than the others. */
  own?: boolean;
}

/** With fewer syllables than this from the chosen letters, all syllables stay in play. */
export const MIN_SYLLABLES = 4;
/** The syllables that can be made of the letters in play. */
export function syllablesInPlay(language: Language, choice: Choice): readonly string[] {
  const { syllables } = PACKS[language], letters = lettersInPlay(language, choice);
  const fitting = syllables.filter((syllable) => [...syllable].every((ch) => letters.includes(ch)));
  return fitting.length >= MIN_SYLLABLES ? fitting : syllables;
}

/** Every task of a mode, in a fixed order. */
export function tasks(mode: Mode, language: Language, choice: Choice = NO_CHOICE): Task[] {
  if (!PACKS[language].modes.includes(mode)) throw new Error(`Mode ${mode} is not available in ${language}`);
  if (mode === 'words' || mode === 'pictures') {
    const words: Task[] = CONCEPTS.flatMap(({ id, picture, words }) => (words[language] ? [{ id: `${language}/word/${id}`, text: words[language], picture }] : []));
    // Without a picture there is nothing to guess an own word from, so it stays out of the pictures mode.
    if (mode === 'pictures') return words;
    const own = choice.words.map((text) => ({ ...(words.find((word) => word.text === text) ?? { id: `${language}/own/${text.toLowerCase()}`, text }), own: true }));
    return [...words.filter((word) => !choice.words.includes(word.text)), ...own];
  }
  const [kind, texts] = mode === 'syllables' ? ['syllable', syllablesInPlay(language, choice)] : ['letter', lettersInPlay(language, choice)];
  return texts.map((text) => ({ id: `${language}/${kind}/${text.toLowerCase()}`, text }));
}
