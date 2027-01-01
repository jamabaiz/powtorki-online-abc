import type { Theme } from '../core/themes.ts';
import type { SceneName } from '../theatre/index.ts';
import type { Shelf } from './albums.ts';

/** The way into a mode, drawn as a paper ticket. `art` is HTML. */
export interface Ticket { mode: string; scene: SceneName; art: string; label: string }

/** What the website needs from a game. The page, the stage and the sounds are the same for all games, and one game uses them at a time. */
export interface Game {
  /** Its name in the history of the browser. */
  name: string;
  /** What stands on the stage behind the menu, and where. */
  title: string;
  /** What a screen reader calls its tab. */
  label: string;
  scene: SceneName;
  tickets(): Ticket[];
  /** The mode in play, or null. */
  readonly mode: string | null;
  start(mode: string): void;
  /** Clears the stage. */
  stop(): void;
  /** A key of the real keyboard, by its name in the browser. */
  press(key: string): void;
  /** A touch or a click on the stage. */
  tap?(x: number, y: number): void;
  /** The letters that a key on the screen may type now. */
  targets(): string[];
  update(dt: number): void;
  /** Its album. */
  shelf: Shelf;
  /** A mode is in play where the child may choose a theme. In free play the themes change by themselves. */
  readonly themed: boolean;
  useTheme(theme: Theme): void;
  /** Says something, so that a parent hears how loud the voice is. */
  say(): void;
  /** The page for the parent. */
  parent: { element: HTMLElement; open(): void };
}
