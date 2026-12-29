// The numbers game as the website sees it.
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
/** An engine and two wagons, the second one still without its number. */
const TRAIN = `<svg viewBox="0 0 100 46" style="position:static;width:2.9em;height:1.4em"><g stroke="#fff" stroke-width="2"><path fill="#1560f0" d="M6 24h16v12H6z"/><path fill="#2b1a5a" d="M9 12h7l-2 12h-4z"/><path fill="#e8114a" d="M20 11h15v25H20z"/><path fill="#4cc9ff" d="M41 10h26v26H41z"/><path fill="#ffb347" d="M72 10h26v26H72z"/></g><text x="54" y="31" text-anchor="middle" font-size="22" fill="#fff" stroke="#2b1a5a" stroke-width="4" paint-order="stroke">3</text><rect x="78" y="14" width="14" height="18" rx="3" fill="#fff"/><g fill="#2b1a5a"><circle cx="11" cy="39" r="4"/><circle cx="28" cy="38" r="6"/><circle cx="48" cy="39" r="4"/><circle cx="61" cy="39" r="4"/><circle cx="79" cy="39" r="4"/><circle cx="92" cy="39" r="4"/></g></svg>`;
const ART: Record<Mode, string> = {
  digits: text('5', 'big'), words: text('2') + text('DWA'), numerals: text('TRZY') + text('3', 'pair'),
  count: `<span>${picture('🍎')}${picture('🍎')}</span>${picture('🍎')}`, find: `<span>${picture('🐟')}${picture('🦀')}</span><span>${picture('🐞')}${picture('🐟')}</span>`,
  sums: text('2+1', 'pair'), feed: `<span>${picture('🐸')}${picture('🪰')}</span>`, train: TRAIN, ten: text('7+?', 'pair'),
};
export const numbers = {
  name: 'numbers', title: '123', label: ui.game, scene: 'syllables', albums, parent, press, tap, targets, update, useTheme,
  tickets: () => MODES.map((mode) => ({ mode, scene: SCENE[mode], art: ART[mode], label: ui.modes[mode] })),
  get mode() { return currentMode(); },
  say: () => voices.sample(voiceOf(settings.language, 3)),
  start: (mode) => startMode(mode as Mode),
  stop: stopMode,
} satisfies Game as Game;
