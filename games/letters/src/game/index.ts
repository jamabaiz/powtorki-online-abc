// The letters game as the website sees it.
import { PACKS, voiceId } from '@abc/languages/index.ts';
import type { Game } from '@abc/shared/page/game.ts';
import { settings } from '@abc/shared/page/storage.ts';
import { voices } from '@abc/shared/page/voices.ts';
import { modesOf, type Mode } from '../core/modes.ts';
import { LOOKS, albums } from './modes.ts';
import { parent } from './parent.ts';
import { currentMode, press, startMode, stopMode, targets, update, useTheme } from './play.ts';
import { ui } from './text.ts';

export const letters = {
  name: 'letters', title: 'ABC', label: ui.game, scene: 'meadow', albums, parent, press, targets, update, useTheme,
  tickets: () => modesOf(settings.language).map((mode) => ({ mode, scene: LOOKS[mode].scene, art: LOOKS[mode].ticket(PACKS[settings.language]), label: ui.modes[mode] })),
  get mode() { return currentMode(); },
  get album() { const mode = currentMode(); return mode && LOOKS[mode].pictures ? mode : null; },
  say: () => voices.sample(voiceId(settings.language, 'word', 'cat')),
  start: (mode) => startMode(mode as Mode),
  stop: stopMode,
} satisfies Game as Game;
