// What each mode asks. A task knows no graphics: the stage decides how it looks.
import { deck, type Random } from '@abc/shared/core/deck.ts';
import type { Language } from '@abc/languages/index.ts';
import type { Choice } from './choices.ts';
import { numberWords, numbers } from './numbers.ts';
import { MEALS, THINGS } from './things.ts';

export const MODES = ['digits', 'words', 'numerals', 'count', 'find', 'sums', 'feed', 'train', 'ten'] as const;
export type Mode = (typeof MODES)[number];
/** The modes of a language. Two of them are about the words for numbers, the others need nothing from it. */
export const modesOf = (language: Language) => MODES.filter((mode) => (mode !== 'words' && mode !== 'numerals') || numberWords(language).length > 0);

/** `n` is the number the task is about, and `answer` what has to be typed. */
interface Any { n: number; answer: string }
export type Task = Any & (
  /** A digit to find on the keyboard. */
  | { mode: 'digits'; thing: string }
  /** The number is there, its word has to be written. */
  | { mode: 'words' }
  /** The word is there, the number has to be typed. */
  | { mode: 'numerals'; word: string; thing: string }
  | { mode: 'count'; things: readonly string[]; wanted: string }
  /** Things of a few kinds, of which only one counts. */
  | { mode: 'find'; things: readonly string[]; wanted: string }
  | { mode: 'sums'; a: number; sign: '+' | '−'; b: number; thing: string }
  /** `n` pieces of food for the animal. Nothing is typed: the child gives them one by one. */
  | { mode: 'feed'; animal: string; food: string }
  /** Four wagons from `first` on. Those at `gaps` lack their numbers. */
  | { mode: 'train'; first: number; gaps: readonly number[] }
  /** How many are missing to ten. */
  | { mode: 'ten'; filled: number; thing: string });
export type TaskOf<M extends Mode> = Extract<Task, { mode: M }>;

export const WAGONS = 4;
/** So few things fit on a phone and stay large enough for a finger. */
export const MOST_THINGS = 16;

/** Everything in order first, then shuffled for ever. */
export function inOrder<T>(first: readonly T[], random?: Random, rest = first) {
  const shuffled = deck(rest, random);
  let i = 0;
  return () => (i < first.length ? first[i++]! : shuffled());
}
/** Every sum of a range. The result stays between 0 and the range, and zero is only ever a result. */
export function sums({ range, operations }: Choice) {
  const all: { a: number; sign: '+' | '−'; b: number; n: number }[] = [];
  for (const a of numbers(1, range)) for (const b of numbers(1, range)) {
    if (operations !== 'minus' && a + b <= range) all.push({ a, sign: '+', b, n: a + b });
    if (operations !== 'plus' && b <= a) all.push({ a, sign: '−', b, n: a - b });
  }
  return all;
}
/** Every train of a range with the given number of gaps. */
export function trains(range: number, gaps: 1 | 2) {
  const places = numbers(0, WAGONS - 1), chosen = gaps === 1 ? places.map((i) => [i]) : places.flatMap((i) => places.slice(i + 1).map((j) => [i, j]));
  return numbers(0, range - WAGONS + 1).flatMap((first) => chosen.map((gaps) => ({ first, gaps })));
}

/** Makes the tasks of a mode, one after another. `hard` is for the train: two gaps. */
export function createTasks(mode: Mode, language: Language, choice: Choice, random: Random = Math.random): (hard: boolean) => Task {
  const names = numberWords(language), thing = deck(THINGS, random), whole = (n: number) => ({ n, answer: String(n) });
  switch (mode) {
    case 'digits': { const next = inOrder(numbers(0, 9), random); return () => ({ mode, ...whole(next()), thing: thing() }); }
    case 'words': { const next = inOrder(numbers(1, 10), random, numbers(0, 10)); return () => { const n = next(); return { mode, n, answer: names[n]! }; }; }
    case 'numerals': { const next = inOrder(numbers(0, 10), random); return () => { const n = next(); return { mode, ...whole(n), word: names[n]!, thing: thing() }; }; }
    case 'count': { const next = deck(numbers(1, 9), random); return () => { const n = next(), wanted = thing(); return { mode, ...whole(n), wanted, things: Array(n).fill(wanted) }; }; }
    case 'find': {
      const next = deck(numbers(1, 9), random);
      return () => {
        const n = next(), wanted = thing(), other = deck(THINGS.filter((t) => t !== wanted), random), kinds = Array.from({ length: 2 + Math.floor(random() * 2) }, other);
        const others = Math.min(MOST_THINGS - n, 3 + Math.floor(random() * 5));
        return { mode, ...whole(n), wanted, things: [...Array(n).fill(wanted), ...Array.from({ length: others }, (_, i) => kinds[i % kinds.length]!)] };
      };
    }
    case 'sums': { const next = deck(sums(choice), random); return () => { const { n, ...sum } = next(); return { mode, ...whole(n), ...sum, thing: thing() }; }; }
    case 'feed': { const next = deck(numbers(1, 9), random), meal = inOrder(MEALS, random); return () => { const [animal, food] = meal(); return { mode, n: next(), answer: '', animal, food }; }; }
    case 'train': {
      const easy = deck(trains(choice.range, 1), random), harder = deck(trains(choice.range, 2), random);
      return (hard) => { const train = (hard ? harder : easy)(); return { mode, n: train.first + train.gaps[0]!, answer: train.gaps.map((i) => train.first + i).join(''), ...train }; };
    }
    case 'ten': { const next = deck(numbers(1, 9), random); return () => { const n = next(); return { mode, ...whole(n), filled: 10 - n, thing: thing() }; }; }
  }
}
