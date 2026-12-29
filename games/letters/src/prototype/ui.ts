import type { Mode } from '../core/languages.ts';
import type { Theme } from '../core/themes.ts';

/** Every text of the interface. A new interface language is one more entry. */
const TEXTS = {
  pl: {
    title: 'Literki',
    modes: { letters: 'Litery', syllables: 'Sylaby', words: 'Słowa', pictures: 'Obrazki', balloons: 'Balony' } satisfies Record<Mode, string>,
    chooseMode: 'Wybierz zabawę', learn: 'Czego się uczymy', learnPl: 'Polskie słowa', learnEn: 'Angielskie słowa',
    home: 'Wróć do menu', sound: 'Dźwięk', keyboard: 'Klawiatura', progress: 'Do fety',
    album: 'Album z obrazkami', close: 'Zamknij', tiles: (n: number, all: number) => `Odkryte kafelki: ${n} z ${all}`,
    review: 'Pokaż ruch', miss: 'Pomyłka', celebration: 'Feta', tile: 'Kafelek', picture: 'Cały obrazek', forget: 'Wyczyść album',
    themes: { pastoral: 'Sielanka', disco: 'Disco', space: 'Kosmos', underwater: 'Podwodny świat' } satisfies Record<Theme, string>, chooseTheme: (name: string) => `Włącz motyw: ${name}`,
    exits: { leap: 'Skok', puzzle: 'Puzzle', confetti: 'Konfetti', balloon: 'Balonik', flip: 'Fikołek' },
  },
};
export const ui = TEXTS.pl;
