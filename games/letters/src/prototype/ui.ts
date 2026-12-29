import type { Mode } from '../core/languages.ts';

/** Every text of the interface. A new interface language is one more entry. */
const TEXTS = {
  pl: {
    title: 'Literki',
    modes: { letters: 'Litery', syllables: 'Sylaby', words: 'Słowa', pictures: 'Obrazki', balloons: 'Balony' } satisfies Record<Mode, string>,
    chooseMode: 'Wybierz zabawę', learn: 'Czego się uczymy', learnPl: 'Polskie słowa', learnEn: 'Angielskie słowa',
    home: 'Wróć do menu', sound: 'Dźwięk', keyboard: 'Klawiatura', progress: 'Do fety',
    review: 'Pokaż ruch', miss: 'Pomyłka', celebration: 'Feta',
    exits: { leap: 'Skok', puzzle: 'Puzzle', confetti: 'Konfetti', balloon: 'Balonik', flip: 'Fikołek' },
  },
};
export const ui = TEXTS.pl;
