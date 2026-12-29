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
  /** The letters in the wagons of a train. `text` has those at `gaps`, which the child puts back. */
  wagons?: readonly string[];
  gaps?: readonly number[];
}

export const WAGONS = 4;
/** The name of the recording of a letter. */
export const letterId = (language: Language, letter: string) => `${language}/letter/${letter.toLowerCase()}`;

/** With fewer syllables than this from the chosen letters, all syllables stay in play. */
export const MIN_SYLLABLES = 4;
/** The syllables that can be made of the letters in play. */
export function syllablesInPlay(language: Language, choice: Choice): readonly string[] {
  const { syllables } = PACKS[language], letters = lettersInPlay(language, choice);
  const fitting = syllables.filter((syllable) => [...syllable].every((ch) => letters.includes(ch)));
  return fitting.length >= MIN_SYLLABLES ? fitting : syllables;
}

/** Every train that carries a piece of the alphabet, with one empty wagon or two. Only letters in play are missing. */
function trains(language: Language, choice: Choice): Task[] {
  const { alphabet, letters } = PACKS[language], inPlay = lettersInPlay(language, choice);
  // Letters with marks have their places in the alphabet only once the parent has chosen them.
  const line = letters.filter((ch) => alphabet.includes(ch) || inPlay.includes(ch));
  return line.slice(WAGONS - 1).flatMap((_, first) => {
    const wagons = line.slice(first, first + WAGONS), can = wagons.flatMap((ch, i) => (inPlay.includes(ch) ? [i] : []));
    return [...can.map((i) => [i]), ...can.flatMap((i) => can.filter((j) => j > i).map((j) => [i, j]))].map((gaps) => ({
      id: `${language}/train/${wagons[0]!.toLowerCase()}-${gaps.map((i) => i + 1).join('-')}`, text: gaps.map((i) => wagons[i]).join(''), wagons, gaps,
    }));
  });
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
  if (mode === 'train') return trains(language, choice);
  if (mode === 'syllables') return syllablesInPlay(language, choice).map((text) => ({ id: `${language}/syllable/${text.toLowerCase()}`, text }));
  return lettersInPlay(language, choice).map((text) => ({ id: letterId(language, text), text }));
}
