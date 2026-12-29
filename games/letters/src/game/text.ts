import type { KeyOrder } from '../core/input.ts';
import type { Language, Mode } from '../core/languages.ts';
import type { Theme } from '../core/themes.ts';

/** Every text of the interface. A new interface language is one more entry. */
const TEXTS = {
  pl: {
    title: 'Literki',
    modes: { letters: 'Litery', syllables: 'Sylaby', words: 'Słowa', pictures: 'Obrazki', balloons: 'Balony' } satisfies Record<Mode, string>,
    chooseMode: 'Wybierz zabawę', learn: 'Czego się uczymy', learnPl: 'Polskie słowa', learnEn: 'Angielskie słowa',
    home: 'Wróć do menu', sound: 'Dźwięk', keyboard: 'Klawiatura', progress: 'Do fety',
    album: 'Album z obrazkami', close: 'Zamknij', tiles: (n: number, all: number) => `Odkryte kafelki: ${n} z ${all}`,
    parent: 'Ustawienia dla rodzica. Przytrzymaj przez 2 sekundy.', parentHint: 'Dla rodzica: przytrzymaj 2 sekundy', parentTitle: 'Dla rodzica',
    letters: 'Litery w zabawie', letterSets: { start: 'Podstawowe', all: 'Wszystkie', none: 'Odznacz wszystkie' },
    lettersNone: 'Nic nie zaznaczono, więc w zabawie są podstawowe litery.',
    lettersInfo: 'Dotyczy zabaw Litery i Balony.', syllablesFrom: (n: number) => `Sylaby też układają się z tych liter: ${n}.`, syllablesAll: 'Z tych liter wychodzi za mało sylab, więc w Sylabach są wszystkie.',
    marksInfo: 'Ą można wpisać też zwykłym A. Na telefonie wystarczy dłużej przytrzymać A.',
    ownWords: 'Własne słowa', ownWord: 'Nowe słowo', ownWordsInfo: 'Na przykład imię dziecka. W zabawie Słowa co trzecie słowo będzie z tej listy.', add: 'Dodaj', remove: (word: string) => `Usuń słowo ${word}`,
    wordError: (max: number) => `Wpisz jedno słowo z samych liter, od 2 do ${max}.`, wordTwice: 'To słowo już jest na liście.',
    keys: 'Klawiatura na ekranie dotykowym', keyOrders: { auto: 'Zależnie od zabawy', abc: 'Alfabetyczna', qwerty: 'QWERTY' } satisfies Record<KeyOrder, string>,
    keysInfo: { auto: 'W Słowach i Obrazkach układ QWERTY, w pozostałych zabawach alfabetyczny.', abc: 'Alfabetyczna we wszystkich zabawach.', qwerty: 'QWERTY we wszystkich zabawach.' } satisfies Record<KeyOrder, string>,
    voices: (source: string, licence: string) => `Litery i słowa czyta głos z komputera, nie żywa osoba. Nagrania powstały w programie ${source}, na licencji ${licence}.`,
    onDevice: 'Ustawienia zostają tylko na tym urządzeniu.', languages: { pl: 'Polski', en: 'Angielski' } satisfies Record<Language, string>,
    review: 'Pokaż ruch', miss: 'Pomyłka', celebration: 'Feta', tile: 'Kafelek', picture: 'Cały obrazek', forget: 'Wyczyść album',
    themes: { pastoral: 'Sielanka', disco: 'Disco', space: 'Kosmos', underwater: 'Podwodny świat' } satisfies Record<Theme, string>, chooseTheme: (name: string) => `Włącz motyw: ${name}`,
    exits: { leap: 'Skok', puzzle: 'Puzzle', confetti: 'Konfetti', balloon: 'Balonik', flip: 'Fikołek' },
  },
};
export const ui = TEXTS.pl;
