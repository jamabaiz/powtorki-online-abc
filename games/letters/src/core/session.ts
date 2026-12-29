import { deck, type Random } from '@abc/shared/core/deck.ts';
import { baseLetter, letterOf, matches } from '@abc/shared/core/input.ts';
import { createLevel } from '@abc/shared/core/level.ts';
import type { Language } from '@abc/shared/core/languages.ts';
import { NO_CHOICE, type Choice } from './choices.ts';
import type { Mode } from './languages.ts';
import { tasks, type Task } from './tasks.ts';

export const BALLOONS = 5;
/** One word in this many is one that the parent added. */
export const OWN_WORD_EVERY = 3;
export const HINT = { afterSeconds: 6, afterMisses: 2 } as const;

/** What a key did. The scene turns this into motion and sound. */
export type Result =
  | { type: 'ignored' }
  | { type: 'miss' }
  /** `index` is the letter in the task, or the balloon. `finished` is the task that this key completed. */
  | { type: 'hit'; index: number; finished?: Task };

/** The rules of a game in one mode. It knows nothing about graphics, sound or the browser. */
export interface Session {
  /** One task, or one per balloon. */
  readonly tasks: readonly Task[];
  /** The letter the hint should point at, or null while a finished task leaves the stage. */
  readonly wanted: string | null;
  /** The letter of the task that comes next. Balloons have no order. */
  readonly position: number;
  readonly solved: number;
  /** Whether help should be on the screen now. */
  readonly hint: boolean;
  press(key: string): Result;
  /** Time spent waiting for the child. */
  wait(seconds: number): void;
  /** Brings the next task: after a finished one, or in place of a popped balloon. */
  next(index?: number): Task;
}

export function createSession(mode: Mode, language: Language, random?: Random, choice: Choice = NO_CHOICE): Session {
  const all = tasks(mode, language, choice), own = all.filter((task) => task.own);
  const drawAny = deck(own.length ? all.filter((task) => !task.own) : all, random), drawOwn = own.length ? deck(own, random) : drawAny;
  let drawn = 0;
  // Trains start with one empty wagon. A child who manages gets two.
  const level = createLevel(), easy = all.filter((task) => task.gaps?.length === 1), harder = all.filter((task) => task.gaps?.length === 2);
  const drawEasy = easy.length ? deck(easy, random) : drawAny, drawHarder = harder.length ? deck(harder, random) : drawEasy;
  const draw = () => (mode === 'train' ? (level.hard ? drawHarder : drawEasy) : drawn++ % OWN_WORD_EVERY ? drawAny : drawOwn)();
  const balloons = mode === 'balloons';
  const current: Task[] = [];
  /** Balloons that were popped and not replaced yet. */
  const popped = new Set<number>();
  let position = 0, solved = 0, misses = 0, quiet = 0;
  /** The current task has had help. */
  let helped = false;

  const active = () => (balloons ? !!current.length && popped.size < current.length : position < current[0]!.text.length);
  const helping = () => active() && (quiet >= HINT.afterSeconds || misses >= HINT.afterMisses);
  /** A alone also counts for Ą. In a train the child would then put a second A after A, so there it counts only once help shows that key. */
  const fits = (expected: string, typed: string) => expected === typed || (matches(expected, typed) && (mode !== 'train' || expected === baseLetter(expected) || helping()));
  const calmDown = () => { misses = 0; quiet = 0; };
  const drawBalloon = () => {
    let task = draw();
    while (current.some((other, i) => !popped.has(i) && other.text === task.text)) task = draw();
    return task;
  };
  const hit = (index: number, finished?: Task): Result => {
    calmDown();
    if (finished) { solved++; if (mode === 'train') level.finish(helped); }
    return { type: 'hit', index, finished };
  };

  if (balloons) for (let i = 0; i < Math.min(BALLOONS, all.length); i++) current.push(drawBalloon());
  else current.push(draw());

  return {
    get tasks() { return current; },
    get position() { return position; },
    get solved() { return solved; },
    get wanted() {
      if (!active()) return null;
      return balloons ? current.find((_, i) => !popped.has(i))!.text : current[0]!.text[position]!;
    },
    get hint() { return helping(); },
    press(key) {
      const typed = letterOf(key);
      if (!typed || !active()) return { type: 'ignored' };
      if (balloons) {
        // With both A and Ą in the air, A pops A.
        const find = (good: (text: string) => boolean) => current.findIndex((task, i) => !popped.has(i) && good(task.text));
        const exact = find((text) => text === typed), index = exact >= 0 ? exact : find((text) => matches(text, typed));
        if (index >= 0) { popped.add(index); return hit(index, current[index]); }
      } else if (fits(current[0]!.text[position]!, typed)) {
        helped ||= helping();
        position++;
        return hit(position - 1, active() ? undefined : current[0]);
      }
      misses++;
      quiet = 0;
      return { type: 'miss' };
    },
    wait(seconds) { if (active()) quiet += seconds; },
    next(index = 0) {
      if (balloons ? !popped.has(index) : active()) throw new Error('The current task is not finished');
      const task = balloons ? drawBalloon() : draw();
      current[index] = task;
      popped.delete(index);
      if (!balloons) position = 0;
      helped = false;
      calmDown();
      return task;
    },
  };
}
