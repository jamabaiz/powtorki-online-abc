import { PACKS, firstLettersOf, lettersOf, voiceId, type Language } from '@abc/languages/index.ts';
import { NO_CHOICE, lettersInPlay, type Choice } from './choices.ts';
import { modesOf, type Mode } from './modes.ts';

export interface Task {
  /** Stable name, also that of its recording: `en/word/cat`. */
  id: string;
  /** The letters to type, one key each. */
  text: string;
  /** The name of a file in assets/pictures. */
  picture?: string;
  /** A word that the parent added. It comes more often than the others. */
  own?: boolean;
  /** The letters in the wagons of a train. `text` has those at `gaps`, which the child puts back. */
  wagons?: readonly string[];
  gaps?: readonly number[];
}

export const WAGONS = 4;

/** With fewer syllables than this from the chosen letters, all syllables stay in play. */
export const MIN_SYLLABLES = 4;
/** The syllables that can be made of the letters in play. */
export function syllablesInPlay(language: Language, choice: Choice): readonly string[] {
  const { syllables = [] } = PACKS[language], letters = lettersInPlay(language, choice);
  const fitting = syllables.filter((syllable) => [...syllable].every((ch) => letters.includes(ch)));
  return fitting.length >= MIN_SYLLABLES ? fitting : syllables;
}

/** Every train that carries a piece of the alphabet, with one empty wagon or two. Only letters in play are missing. */
function trains(language: Language, choice: Choice): Task[] {
  // Plain letters always keep their places. One with a mark rides along, Ą after A, only while it is in play.
  const inPlay = lettersInPlay(language, choice), first = firstLettersOf(language);
  const line = lettersOf(language).filter((ch) => first.includes(ch) || inPlay.includes(ch));
  return line.slice(WAGONS - 1).flatMap((_, start) => {
    const wagons = line.slice(start, start + WAGONS), can = wagons.flatMap((ch, i) => (inPlay.includes(ch) ? [i] : []));
    return [...can.map((i) => [i]), ...can.flatMap((i) => can.filter((j) => j > i).map((j) => [i, j]))].map((gaps) => ({
      id: `${language}/train/${wagons[0]!.toLowerCase()}-${gaps.map((i) => i + 1).join('-')}`, text: gaps.map((i) => wagons[i]).join(''), wagons, gaps,
    }));
  });
}

/** Every task of a mode, in a fixed order. */
export function tasks(mode: Mode, language: Language, choice: Choice = NO_CHOICE): Task[] {
  if (!modesOf(language).includes(mode)) throw new Error(`Mode ${mode} is not available in ${language}`);
  if (mode === 'words' || mode === 'pictures') {
    const words: Task[] = Object.entries(PACKS[language].words!).map(([picture, text]) => ({ id: voiceId(language, 'word', picture), text, picture }));
    // Without a picture there is nothing to guess an own word from, so it stays out of the pictures mode.
    if (mode === 'pictures') return words;
    const own = choice.words.map((text) => ({ ...(words.find((word) => word.text === text) ?? { id: `${language}/own/${text.toLowerCase()}`, text }), own: true }));
    return [...words.filter((word) => !choice.words.includes(word.text)), ...own];
  }
  if (mode === 'train') return trains(language, choice);
  if (mode === 'syllables') return syllablesInPlay(language, choice).map((text) => ({ id: voiceId(language, 'syllable', text), text }));
  return lettersInPlay(language, choice).map((text) => ({ id: voiceId(language, 'letter', text), text }));
}
