import type { Game } from '@abc/shared/page/game.ts';
import { letters } from '@abc/letters/game/index.ts';

export const GAMES: readonly Game[] = [letters];
/** The game whose modes are in the menu, or which is being played. */
export let game: Game = letters;
