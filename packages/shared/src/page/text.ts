import type { Language } from '../core/languages.ts';
import type { KeyOrder } from '../core/input.ts';
import type { Theme } from '../core/themes.ts';

/** The texts that all games share. A new interface language is one more entry here and in the text.ts of each game. */
const TEXTS = {
  pl: {
    title: 'Literki i cyferki',
    chooseMode: 'Wybierz zabawę', games: 'Litery albo cyfry', learn: 'Czego się uczymy', learnPl: 'Polskie słowa', learnEn: 'Angielskie słowa',
    home: 'Wróć do menu', sound: 'Dźwięk', keyboard: 'Klawiatura', progress: 'Do fety',
    album: 'Album z obrazkami', close: 'Zamknij', tiles: (n: number, all: number) => `Odkryte kafelki: ${n} z ${all}`,
    parent: 'Ustawienia dla rodzica. Przytrzymaj przez 2 sekundy.', parentHint: 'Dla rodzica: przytrzymaj 2 sekundy', parentTitle: 'Dla rodzica',
    onDevice: 'Ustawienia zostają tylko na tym urządzeniu.', languages: { pl: 'Polski', en: 'Angielski' } satisfies Record<Language, string>,
    keys: 'Klawiatura na ekranie dotykowym', keyOrders: { auto: 'Zależnie od zabawy', abc: 'Alfabetyczna', qwerty: 'QWERTY' } satisfies Record<KeyOrder, string>,
    themes: { pastoral: 'Sielanka', disco: 'Disco', space: 'Kosmos', underwater: 'Podwodny świat' } satisfies Record<Theme, string>, chooseTheme: (name: string) => `Włącz motyw: ${name}`,
    review: 'Pokaż ruch',
  },
};
export const common = TEXTS.pl;
