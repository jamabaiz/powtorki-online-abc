// The numbers game as the website sees it.
import { trainArt } from '@abc/shared/page/art.ts';
import type { Game } from '@abc/shared/page/game.ts';
import { settings } from '@abc/shared/page/storage.ts';
import { pictureUrl } from '@abc/shared/pictures/index.ts';
import { voiceOf } from '../core/numbers.ts';
import { MODES, type Mode } from '../core/tasks.ts';
import { albums } from './albums.ts';
import { parent } from './parent.ts';
import { SCENE, currentMode, press, startMode, stopMode, tap, targets, update, useTheme } from './play.ts';
import { voices } from '../voice/index.ts';
import { ui } from './text.ts';

const picture = (emoji: string) => `<img src="${pictureUrl(emoji)}" alt="">`, text = (s: string, size = '') => `<b${size && ` class="${size}"`}>${s}</b>`;
const ART: Record<Mode, string> = {
  digits: text('5', 'big'), words: text('2') + text('DWA'), numerals: text('TRZY') + text('3', 'pair'),
  count: `<span>${picture('🍎')}${picture('🍎')}</span>${picture('🍎')}`, find: `<span>${picture('🐟')}${picture('🦀')}</span><span>${picture('🐞')}${picture('🐟')}</span>`,
  sums: text('2+1', 'pair'), feed: `<span>${picture('🐸')}${picture('🪰')}</span>`, train: trainArt('3'), ten: text('7+?', 'pair'),
};
export const numbers = {
  name: 'numbers', title: '123', label: ui.game, scene: 'syllables', albums, parent, press, tap, targets, update, useTheme,
  tickets: () => MODES.map((mode) => ({ mode, scene: SCENE[mode], art: ART[mode], label: ui.modes[mode] })),
  get mode() { return currentMode(); },
  say: () => voices.sample(voiceOf(settings.language, 3)),
  start: (mode) => startMode(mode as Mode),
  stop: stopMode,
} satisfies Game as Game;
