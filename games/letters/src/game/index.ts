// The letters game as the website sees it.
import { trainArt } from '@abc/shared/page/art.ts';
import type { Game } from '@abc/shared/page/game.ts';
import { settings } from '@abc/shared/page/storage.ts';
import type { Language } from '@abc/shared/core/languages.ts';
import { pictureUrl } from '@abc/shared/pictures/index.ts';
import { PACKS, type Mode } from '../core/languages.ts';
import { albums, sceneFor } from './albums.ts';
import { parent } from './parent.ts';
import { currentMode, press, startMode, stopMode, targets, update, useTheme } from './play.ts';
import { voices } from '../voice/index.ts';
import { ui } from './text.ts';

const picture = (emoji: string, big = false) => `<img src="${pictureUrl(emoji)}" alt=""${big ? ' class="big"' : ''}>`;
const ART: Record<Mode, (l: Language) => string> = {
  letters: () => '<b class="big">A</b>',
  syllables: () => '<b class="pair">MA</b>',
  words: (l) => `${picture('🐱')}<b>${l === 'pl' ? 'KOT' : 'CAT'}</b>`,
  pictures: () => `${picture('🐱', true)}<span class="pegs"><u></u><u></u><u></u></span>`,
  balloons: () => picture('🎈', true),
  train: () => trainArt('A'),
};
export const letters = {
  name: 'letters', title: 'ABC', label: ui.game, scene: 'letters', albums, parent, press, targets, update, useTheme,
  tickets: () => PACKS[settings.language].modes.map((mode) => ({ mode, scene: sceneFor(mode), art: ART[mode](settings.language), label: ui.modes[mode] })),
  get mode() { return currentMode(); },
  say: () => voices.sample(`${settings.language}/word/cat`),
  start: (mode) => startMode(mode as Mode),
  stop: stopMode,
} satisfies Game as Game;
