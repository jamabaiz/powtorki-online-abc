import type { Game } from '@abc/shared/page/game.ts';
import { load, store } from '@abc/shared/page/storage.ts';
import { letters } from '@abc/letters/game/index.ts';
import { numbers } from '@abc/numbers/game/index.ts';

const KEY = 'site.game';
export const GAMES: readonly Game[] = [letters, numbers];
/** The game whose modes are in the menu, or which is being played. */
export let game: Game = GAMES.find(({ name }) => name === load(KEY)) ?? letters;
/** The menu opens with the same game the next time. */
export function choose(name: string) { game = GAMES.find((g) => g.name === name) ?? letters; store(KEY, game.name); }
