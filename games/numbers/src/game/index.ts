// The numbers game as the website sees it.
import type { Game } from '@abc/shared/page/game.ts';
import { settings } from '@abc/shared/page/storage.ts';
import { voices } from '@abc/shared/page/voices.ts';
import { numberWords, voiceOf } from '../core/numbers.ts';
import { modesOf, type Mode } from '../core/tasks.ts';
import { ALBUM, LOOKS, albums } from './modes.ts';
import { parent } from './parent.ts';
import { currentMode, press, startMode, stopMode, tap, targets, update, useTheme } from './play.ts';
import { ui } from './text.ts';

export const numbers = {
  name: 'numbers', title: '123', label: ui.game, scene: 'sea', albums, parent, press, tap, targets, update, useTheme,
  tickets: () => modesOf(settings.language).map((mode) => ({ mode, scene: LOOKS[mode].scene, art: LOOKS[mode].ticket(numberWords(settings.language)), label: ui.modes[mode] })),
  get mode() { return currentMode(); },
  get album() { return currentMode() && ALBUM; },
  say: () => voices.sample(voiceOf(settings.language, 3)),
  start: (mode) => startMode(mode as Mode),
  stop: stopMode,
} satisfies Game as Game;
