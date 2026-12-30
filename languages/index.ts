// The learning languages. Everything about one of them is in its folder, for all games: language.json, the flag and the
// recordings. A new language is a new folder and one more line here.
import en from './en/language.json' with { type: 'json' };
import pl from './pl/language.json' with { type: 'json' };

/** What a language brings. A mode is in the menu only if its language has the part that the mode needs. */
export interface LanguagePack {
  /** Its name and what a child learns with it, in the language of the interface. */
  name: string;
  learn: string;
  /** The voice that reads it. */
  voice: string;
  /** All letters in their order, each with the way a voice reads its name. Sounds between slashes are read as they are. */
  alphabet: Readonly<Record<string, string>>;
  /** The letters a child starts with. A parent adds the others. */
  firstLetters: string;
  syllables?: readonly string[];
  /** The word for a picture of assets/pictures, by the name of the picture. A picture without a good word is left out. */
  words?: Readonly<Record<string, string>>;
  /** The words for 0, 1, 2 and so on. */
  numbers?: readonly string[];
}

const ALL = { pl, en };
export type Language = keyof typeof ALL;
export const LANGUAGES = Object.keys(ALL) as readonly Language[];
export const PACKS: Readonly<Record<Language, LanguagePack>> = ALL;

/** The longest word that stays readable on a phone. */
export const MAX_WORD_LENGTH = 8;
export const lettersOf = (language: Language): readonly string[] => Object.keys(PACKS[language].alphabet);
export const firstLettersOf = (language: Language): readonly string[] => [...PACKS[language].firstLetters];

/** The kinds of recordings. Each has its folder. */
export type Kind = 'letter' | 'syllable' | 'word' | 'number';
/** The name of a recording: `pl/letter/ą`, `en/word/cat`, `pl/number/7`. */
export const voiceId = (language: Language, kind: Kind, name: string | number) => `${language}/${kind}/${String(name).toLowerCase()}`;
/** Its file in this folder, without `.mp3`. Names keep to plain letters: `pl/letter/ą` is `pl/voice/letter/261`. */
export const voiceFile = (id: string) => id.replace('/', '/voice/').replace(/[^\x21-\x7e]/gu, (ch) => String(ch.codePointAt(0)));
