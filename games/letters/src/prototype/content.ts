export type Lang = 'pl' | 'en';
export type Mode = 'letters' | 'syllables' | 'words' | 'pictures' | 'balloons';

/** One meaning, one picture, a word per learning language. */
export interface Concept { picture: string; pl: string; en: string }
const CONCEPTS: Concept[] = ([
  ['🐱', 'KOT', 'CAT'], ['🐶', 'PIES', 'DOG'], ['🏠', 'DOM', 'HOUSE'], ['🐟', 'RYBA', 'FISH'], ['🦊', 'LIS', 'FOX'], ['🦁', 'LEW', 'LION'],
  ['🐮', 'KROWA', 'COW'], ['🐔', 'KURA', 'HEN'], ['🦆', 'KACZKA', 'DUCK'], ['🦉', 'SOWA', 'OWL'], ['🐼', 'PANDA', 'PANDA'], ['🦓', 'ZEBRA', 'ZEBRA'],
  ['🦀', 'KRAB', 'CRAB'], ['🚗', 'AUTO', 'CAR'], ['🚌', 'BUS', 'BUS'], ['🚲', 'ROWER', 'BIKE'], ['🤖', 'ROBOT', 'ROBOT'], ['🚀', 'RAKIETA', 'ROCKET'],
  ['🍌', 'BANAN', 'BANANA'], ['🧀', 'SER', 'CHEESE'], ['🎂', 'TORT', 'CAKE'], ['👟', 'BUT', 'SHOE'], ['👑', 'KORONA', 'CROWN'], ['⭐', 'GWIAZDA', 'STAR'],
] as const).map(([picture, pl, en]) => ({ picture, pl, en }));

const SKIP = new Set(['JI', 'JY', 'KY', 'GY', 'LY']);
export const PACKS: Record<Lang, { alphabet: string[]; modes: Mode[]; syllables: string[] }> = {
  pl: {
    alphabet: [...'ABCDEFGHIJKLMNOPRSTUWYZ'],
    modes: ['letters', 'syllables', 'words', 'pictures', 'balloons'],
    syllables: [...'BCDFGHJKLMNPRSTWZ'].flatMap((c) => [...'AEIOUY'].map((v) => c + v)).filter((s) => !SKIP.has(s)),
  },
  en: { alphabet: [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'], modes: ['letters', 'words', 'pictures', 'balloons'], syllables: [] },
};

export interface Task { text: string; picture?: string }
export function tasks(mode: Mode, lang: Lang): Task[] {
  if (mode === 'syllables') return PACKS[lang].syllables.map((text) => ({ text }));
  if (mode === 'words' || mode === 'pictures') return CONCEPTS.map((c) => ({ text: c[lang], picture: c.picture }));
  return PACKS[lang].alphabet.map((text) => ({ text }));
}

/** Draws without repeats until everything has appeared. */
export function deck<T>(items: T[]): () => T {
  let left: T[] = [], last: T | undefined;
  return () => {
    if (!left.length) {
      left = [...items];
      for (let i = left.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [left[i], left[j]] = [left[j]!, left[i]!]; }
      if (left.at(-1) === last) left.reverse();
    }
    return (last = left.pop()!);
  };
}
