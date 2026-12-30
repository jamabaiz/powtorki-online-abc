import type { Choice } from '../core/choices.ts';
import type { Mode } from '../core/tasks.ts';

/** The texts of this game. Those of all games are in the text.ts of the shared package. */
const TEXTS = {
  pl: {
    game: 'Cyfry', album: 'Cyferki',
    modes: { digits: 'Cyfry', words: 'Słowa', numerals: 'Jaka cyfra?', count: 'Policz', find: 'Znajdź', sums: 'Działania', feed: 'Karmienie', train: 'Pociąg', ten: 'Do dziesięciu' } satisfies Record<Mode, string>,
    titles: { sweets: 'Słodkości', orchard: 'Sad', town: 'Miasto', night: 'Noc' },
    ready: 'Gotowe', give: 'Podaj',
    range: 'Zakres liczb', rangeTo: (n: number) => `Do ${n}`, rangeInfo: 'Dotyczy zabaw Działania i Pociąg. Wynik nigdy nie jest mniejszy od zera ani większy od zakresu.',
    operations: 'Działania', operationNames: { both: 'Dodawanie i odejmowanie', plus: 'Tylko dodawanie', minus: 'Tylko odejmowanie' } satisfies Record<Choice['operations'], string>,
    pictures: 'Obrazki nad działaniem', picturesOn: 'Pokazuj', picturesOff: 'Ukryj', picturesInfo: 'Z obrazkami dziecko może policzyć wynik, bez nich liczy w pamięci.',
    keysInfo: 'W tej grze dotyczy tylko zabawy Słowa. Zwykłe E liczy się też za Ę, a C za Ć.',
  },
};
export const ui = TEXTS.pl;
