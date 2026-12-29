import type { KeyOrder } from '@abc/shared/core/input.ts';
import type { Mode } from '../core/languages.ts';

/** The texts of this game. Those of all games are in the text.ts of the shared package. */
const TEXTS = {
  pl: {
    game: 'Litery',
    modes: { letters: 'Litery', syllables: 'Sylaby', words: 'Słowa', pictures: 'Obrazki', balloons: 'Balony' } satisfies Record<Mode, string>,
    letters: 'Litery w zabawie', letterSets: { start: 'Podstawowe', all: 'Wszystkie', none: 'Odznacz wszystkie' },
    lettersNone: 'Nic nie zaznaczono, więc w zabawie są podstawowe litery.',
    lettersInfo: 'Dotyczy zabaw Litery i Balony.', syllablesFrom: (n: number) => `Sylaby też układają się z tych liter: ${n}.`, syllablesAll: 'Z tych liter wychodzi za mało sylab, więc w Sylabach są wszystkie.',
    marksInfo: 'Ą można wpisać też zwykłym A. Na telefonie wystarczy dłużej przytrzymać A.',
    ownWords: 'Własne słowa', ownWord: 'Nowe słowo', ownWordsInfo: 'Na przykład imię dziecka. W zabawie Słowa co trzecie słowo będzie z tej listy.', add: 'Dodaj', remove: (word: string) => `Usuń słowo ${word}`,
    wordError: (max: number) => `Wpisz jedno słowo z samych liter, od 2 do ${max}.`, wordTwice: 'To słowo już jest na liście.',
    keysInfo: { auto: 'W Słowach i Obrazkach układ QWERTY, w pozostałych zabawach alfabetyczny.', abc: 'Alfabetyczna we wszystkich zabawach.', qwerty: 'QWERTY we wszystkich zabawach.' } satisfies Record<KeyOrder, string>,
    voices: (source: string, licence: string) => `Litery i słowa czyta głos z komputera, nie żywa osoba. Nagrania powstały w programie ${source}, na licencji ${licence}.`,
    miss: 'Pomyłka', celebration: 'Feta', tile: 'Kafelek', picture: 'Cały obrazek', forget: 'Wyczyść album',
    exits: { leap: 'Skok', puzzle: 'Puzzle', confetti: 'Konfetti', balloon: 'Balonik', flip: 'Fikołek' },
  },
};
export const ui = TEXTS.pl;
