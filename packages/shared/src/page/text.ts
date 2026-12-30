import type { KeyOrder } from '../core/input.ts';
import type { Theme } from '../core/themes.ts';
import type { Channel } from '../theatre/index.ts';

/** The texts that all games share. A new interface language is one more entry here and in the text.ts of each game. */
const TEXTS = {
  pl: {
    title: 'Literki i cyferki',
    chooseMode: 'Wybierz zabawę', games: 'Litery albo cyfry', learn: 'Czego się uczymy',
    home: 'Wróć do menu', sound: 'Dźwięk', keyboard: 'Klawiatura', progress: 'Do fety',
    album: 'Album z obrazkami', enlarge: (title: string) => `Powiększ obrazek: ${title}`, enlarged: 'Powiększony obrazek', close: 'Zamknij', tiles: (n: number, all: number) => `Odkryte kafelki: ${n} z ${all}`,
    parent: 'Ustawienia dla rodzica. Przytrzymaj przez 2 sekundy.', parentHint: 'Dla rodzica: przytrzymaj 2 sekundy', parentTitle: 'Dla rodzica',
    onDevice: 'Ustawienia zostają tylko na tym urządzeniu.',
    keys: 'Klawiatura na ekranie dotykowym', keyOrders: { auto: 'Zależnie od zabawy', abc: 'Alfabetyczna', qwerty: 'QWERTY' } satisfies Record<KeyOrder, string>,
    themes: { pastoral: 'Słoneczny dzień', disco: 'Bal', space: 'Kosmos', underwater: 'Pod wodą', school: 'Szkoła', sweets: 'Słodkości', forest: 'Las', winter: 'Zima', playground: 'Plac zabaw', farm: 'Farma', orchard: 'Jesienny sad' } satisfies Record<Theme, string>, chooseTheme: (name: string) => `Włącz motyw: ${name}`,
    volume: 'Głośność', volumes: { effects: 'Efekty', voice: 'Mowa', music: 'Muzyka' } satisfies Record<Channel, string>, volumeInfo: 'Głośnik w rogu gry wycisza wszystko naraz.',
    voices: (source: string, licence: string) => `Czyta głos z komputera, nie żywa osoba. Nagrania powstały w programie ${source}, na licencji ${licence}.`,
    review: 'Pokaż ruch',
  },
};
export const common = TEXTS.pl;
const link = (text: string, address: string) => `<a href="${address}" target="_blank" rel="noopener">${text}</a>`;
/** The last lines of every page for a parent, as HTML. */
export const smallPrint = () => `<p class="note">${common.onDevice} ${common.voices(link('Wilga 1.5 (lion-ai)', 'https://huggingface.co/lion-ai/wilga-1.5'), link('CC BY-NC 4.0', 'https://creativecommons.org/licenses/by-nc/4.0/deed.pl'))}</p>`;
