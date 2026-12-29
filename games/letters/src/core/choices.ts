import { LANGUAGES, type Language } from '@abc/shared/core/languages.ts';
import { PACKS } from './languages.ts';

/** The longest own word. Longer ones would be too small to read on a phone. */
export const MAX_OWN_WORD = 12;
const MAX_OWN_WORDS = 50;

/** What a parent chose for one learning language. Empty lists leave the game as it is. */
export interface Choice {
  letters: readonly string[];
  words: readonly string[];
}
export type Choices = Partial<Record<Language, Choice>>;
export const NO_CHOICE: Choice = { letters: [], words: [] };

/** Every letter the game can show. Names borrow letters: MAX in Polish, ZOŚKA in English. */
const DRAWN = new Set(LANGUAGES.flatMap((language) => PACKS[language].letters));

/** The letters in play. Without a choice these are the ones the language starts with. */
export const lettersInPlay = (language: Language, { letters }: Choice) => (letters.length ? letters : PACKS[language].alphabet);

/** An own word as the game shows it, or null when it cannot be typed letter by letter. */
export function readWord(text: string): string | null {
  const word = text.trim().normalize('NFC').toLocaleUpperCase('en');
  return word.length >= 2 && word.length <= MAX_OWN_WORD && [...word].every((ch) => DRAWN.has(ch)) ? word : null;
}

const VERSION = 1;
export const writeChoices = (choices: Choices) => JSON.stringify({ version: VERSION, choices });

/** Reads what `writeChoices` wrote. Anything damaged is left out. */
export function readChoices(text: string | null): Choices {
  const choices: Choices = {};
  try {
    const saved = JSON.parse(text ?? 'null');
    if (saved?.version !== VERSION) return choices;
    for (const language of LANGUAGES) {
      const { letters, words } = saved.choices?.[language] ?? {};
      const list = (value: unknown) => (Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : []);
      choices[language] = {
        letters: PACKS[language].letters.filter((ch) => list(letters).includes(ch)),
        words: [...new Set(list(words).flatMap((word) => readWord(word) ?? []))].slice(0, MAX_OWN_WORDS),
      };
    }
  } catch { /* damaged text */ }
  return choices;
}
