import type { Random } from '@abc/shared/core/deck.ts';
import { letterOf, matches } from '@abc/shared/core/input.ts';
import { createLevel } from '@abc/shared/core/level.ts';
import type { Language } from '@abc/languages/index.ts';
import type { Choice } from './choices.ts';
import { createTasks, type Mode, type Task } from './tasks.ts';

export const HINT = { afterSeconds: 6, afterMisses: 2 } as const;
/** An animal can get this many pieces of food. */
export const MOST_FOOD = 10;

/** What the child did. The stage turns this into motion and sound. */
export type Result =
  | { type: 'ignored' }
  /** `given` is there when an animal got a wrong number of pieces. */
  | { type: 'miss'; given?: number }
  /** `index` is the place in the answer. */
  | { type: 'hit'; index: number; finished: boolean }
  | { type: 'given' | 'taken'; given: number };

/** The rules of one mode. It knows nothing about graphics, sound or the browser. */
export interface Session {
  readonly task: Task;
  /** The place in the answer that comes next. */
  readonly position: number;
  /** The key that is right now. For an animal: a space gives, Backspace takes and Enter ends. Null after the answer. */
  readonly wanted: string | null;
  /** Help comes in two steps: 1 shows what to count, 2 shows the key. Only a beginner is shown a digit key. */
  readonly hint: 0 | 1 | 2;
  /** How much food the animal has. */
  readonly given: number;
  press(key: string): Result;
  /** Touches a thing by its place in the task. It returns the number the thing gets, 0 for a wrong thing, or null. */
  touch(index: number): number | null;
  /** The numbers of the things, by their place. */
  readonly counted: ReadonlyMap<number, number>;
  /** Time spent waiting for the child. */
  wait(seconds: number): void;
  next(): Task;
}

/** Whether there is something to count before the key is shown. */
const countable = (task: Task, choice: Choice) => {
  switch (task.mode) {
    case 'digits': case 'words': return false;
    case 'numerals': return task.n > 0;
    case 'sums': return choice.pictures;
    default: return true;
  }
};

/** `beginner` tells whether the child has yet to finish the first picture. It may change between tasks. */
export function createSession(mode: Mode, language: Language, choice: Choice, beginner = () => true, random?: Random): Session {
  const make = createTasks(mode, language, choice, random);
  let task: Task, position: number, given: number, hint: 0 | 1 | 2, misses: number, quiet: number, done: boolean, helped: boolean, counted: Map<number, number>;
  /** Only trains get harder. */
  const level = createLevel();
  const bring = () => {
    task = make(level.hard);
    position = given = hint = misses = quiet = 0;
    done = helped = false;
    counted = new Map();
    return task;
  };
  const calmDown = () => { misses = quiet = 0; };
  /** Letters of a word and the pad of an animal are no digits, so their keys are shown to everyone. */
  const showsKey = () => beginner() || mode === 'words' || mode === 'feed';
  const help = () => {
    calmDown();
    // A child who has begun to count by touch finishes alone. After that only the key may be missing.
    if (counted.size && counted.size < task.n) return;
    if (hint === 0 && !counted.size && countable(task, choice)) hint = 1;
    else if (showsKey()) hint = 2;
    if (hint) helped = true;
  };
  const miss = (more: { given?: number } = {}): Result => { quiet = 0; if (++misses >= HINT.afterMisses) help(); return { type: 'miss', ...more }; };
  const hit = (index: number, finished: boolean): Result => {
    calmDown();
    if (hint === 2) hint = countable(task, choice) ? 1 : 0;
    if (finished) { done = true; hint = 0; }
    if (finished && mode === 'train') level.finish(helped);
    return { type: 'hit', index, finished };
  };
  const feed = (key: string): Result => {
    const change = (by: 1 | -1): Result => {
      if (given + by < 0 || given + by > MOST_FOOD) return { type: 'ignored' };
      given += by; quiet = 0;
      return { type: by > 0 ? 'given' : 'taken', given };
    };
    if (key === ' ') return change(1);
    if (key === 'Backspace') return change(-1);
    if (key !== 'Enter' || !given) return { type: 'ignored' };
    return given === task.n ? hit(0, true) : miss({ given });
  };
  bring();
  return {
    get task() { return task; },
    get position() { return position; },
    get hint() { return hint; },
    get given() { return given; },
    get counted() { return counted; },
    get wanted() {
      if (done) return null;
      if (mode === 'feed') return given < task.n ? ' ' : given > task.n ? 'Backspace' : 'Enter';
      return task.answer[position]!;
    },
    press(key) {
      if (done) return { type: 'ignored' };
      if (mode === 'feed') return feed(key);
      const typed = mode === 'words' ? letterOf(key) : /^\d$/.test(key) ? key : null;
      if (!typed) return { type: 'ignored' };
      if (!matches(task.answer[position]!, typed)) return miss();
      position++;
      return hit(position - 1, position === task.answer.length);
    },
    touch(index) {
      if (done || !('things' in task) || counted.has(index)) return null;
      quiet = 0;
      if (task.things[index] !== task.wanted) return 0;
      counted.set(index, counted.size + 1);
      return counted.size;
    },
    wait(seconds) { if (!done && hint < 2 && (quiet += seconds) >= HINT.afterSeconds) help(); },
    next() {
      if (!done) throw new Error('The current task is not finished');
      return bring();
    },
  };
}
