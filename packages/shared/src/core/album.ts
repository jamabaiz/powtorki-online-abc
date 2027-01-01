import type { Theme } from './themes.ts';

/**
 * The bigger goal of a game. Finished tasks uncover the tiles of a hidden picture, and finished
 * pictures stay in the album. The last size repeats for all further pictures.
 */
export const PICTURE_SIZES = [
  { tiles: 4, tasksPerTile: 5 },
  { tiles: 6, tasksPerTile: 5 },
  { tiles: 8, tasksPerTile: 7 },
  { tiles: 12, tasksPerTile: 5 },
] as const;
/** Without a picture to uncover there is still a celebration from time to time. */
export const TASKS_PER_CELEBRATION = 10;

/** What is saved. Pictures are places in the list of the game. */
export interface Progress {
  /** In the order in which the child finished them. */
  finished: readonly number[];
  /** The picture being uncovered, and the tasks finished in it. */
  current: number;
  tasks: number;
}
export interface Step {
  /** The tile this task uncovered. */
  tile?: number;
  /** The picture this task finished, and the theme it brought, if the child did not have that one yet. */
  picture?: number;
  theme?: Theme;
  celebration: boolean;
}
/** The picture being uncovered. */
export interface Current { picture: number; tiles: number; tasksPerTile: number; uncovered: number; tasksToNextTile: number }
export interface Album {
  readonly progress: Progress;
  /** Null when the album is full or in free play. */
  readonly current: Current | null;
  /** Counts one finished task. */
  advance(): Step;
}
type Pictures = readonly { theme?: Theme }[];
/** Themes of the other games: those the child has, and those of pictures that are partly uncovered. */
export interface Elsewhere { earned: readonly Theme[]; begun: readonly Theme[] }

const NOTHING: Progress = { finished: [], current: 0, tasks: 0 }, NOWHERE: Elsewhere = { earned: [], begun: [] };
const sizeOf = (finished: number) => PICTURE_SIZES[Math.min(finished, PICTURE_SIZES.length - 1)]!;
const tasksOf = (finished: number) => sizeOf(finished).tiles * sizeOf(finished).tasksPerTile;
export const themesOf = (pictures: Pictures, which: readonly number[]): Theme[] => [...new Set(which.flatMap((i) => pictures[i]?.theme ?? []))];

/** The next picture brings a theme that is new in all games, for as long as there is one. Undefined when the album is full. */
function nextPicture(pictures: Pictures, finished: readonly number[], { earned, begun } = NOWHERE): number | undefined {
  const left = [...pictures.keys()].filter((i) => !finished.includes(i)), had = [...earned, ...themesOf(pictures, finished)];
  const without = (themes: readonly Theme[]) => left.find((i) => { const { theme } = pictures[i]!; return theme && !themes.includes(theme); });
  return without([...had, ...begun]) ?? without(had) ?? left[0];
}

/** Without pictures, as in balloons, it is free play. */
export function createAlbum(pictures: Pictures, saved = NOTHING, elsewhere = NOWHERE): Album {
  const finished = [...saved.finished];
  const choose = () => nextPicture(pictures, finished, elsewhere);
  // A picture stays the same once the child has begun it.
  let picture = saved.tasks && saved.current in pictures && !finished.includes(saved.current) ? saved.current : choose();
  // The sizes may have changed since the last visit. At least one task is always left to do.
  let count = picture === undefined ? 0 : Math.min(saved.tasks, tasksOf(finished.length) - 1);
  let free = 0;
  return {
    get progress() { return { finished: [...finished], current: picture ?? 0, tasks: count }; },
    get current() {
      if (picture === undefined) return null;
      const { tiles, tasksPerTile } = sizeOf(finished.length);
      return { picture, tiles, tasksPerTile, uncovered: Math.floor(count / tasksPerTile), tasksToNextTile: tasksPerTile - (count % tasksPerTile) };
    },
    advance() {
      if (picture === undefined) return { celebration: ++free % TASKS_PER_CELEBRATION === 0 };
      const { tiles, tasksPerTile } = sizeOf(finished.length);
      count++;
      if (count % tasksPerTile) return { celebration: false };
      const tile = count / tasksPerTile - 1;
      if (tile < tiles - 1) return { tile, celebration: false };
      const done = picture, { theme } = pictures[done]!, had = [...elsewhere.earned, ...themesOf(pictures, finished)];
      finished.push(done);
      count = 0;
      picture = choose();
      return { tile, picture: done, ...(theme && !had.includes(theme) ? { theme } : {}), celebration: true };
    },
  };
}

const VERSION = 2;
const isCount = (n: unknown): n is number => Number.isSafeInteger(n) && (n as number) >= 0;
export const writeProgress = (progress: Progress) => JSON.stringify({ version: VERSION, ...progress });
/** Reads what `writeProgress` wrote, or returns null when it is missing or damaged. */
export function readProgress(text: string | null, pictures: Pictures): Progress | null {
  try {
    const { version, finished, current, tasks } = JSON.parse(text ?? '{}') ?? {};
    if (version !== VERSION || !Array.isArray(finished) || !isCount(current) || !isCount(tasks)) return null;
    return { finished: [...new Set(finished)].filter((i) => isCount(i) && i < pictures.length), current, tasks };
  } catch { return null; }
}

/** For each old album the pictures that a child had after finishing so many of them. */
export type OldAlbums = Readonly<Record<string, (finished: number) => number[]>>;
/** The tasks that each picture took then. The last number repeats. */
const OLD_TASKS = [20, 30, 64, 120];
/**
 * Until January 2027 a save held several albums, and each only counted its pictures. Every finished picture stays.
 * The tasks of all albums are added up and pay for themes at the prices of today, so more may be finished than before.
 */
export function readOldAlbums(text: string | null, pictures: Pictures, old: OldAlbums): Progress {
  const finished: number[] = [], oldTasks = (i: number) => OLD_TASKS[Math.min(i, OLD_TASKS.length - 1)]!;
  let tasks = 0, paid = 0;
  try {
    const saved = JSON.parse(text ?? '{}');
    if (saved?.version !== 1) return NOTHING;
    for (const [name, picturesAfter] of Object.entries(old)) {
      const album = saved.albums?.[name];
      if (!isCount(album?.pictures) || !isCount(album.tasks)) continue;
      const had = picturesAfter(album.pictures);
      finished.push(...had);
      had.forEach((_, i) => { tasks += oldTasks(i); });
      tasks += Math.min(album.tasks, oldTasks(had.length) - 1);
    }
  } catch { return NOTHING; }
  for (; tasks >= tasksOf(paid); paid++) tasks -= tasksOf(paid);
  for (;;) {
    const next = nextPicture(pictures, finished), themes = themesOf(pictures, finished);
    if (next === undefined) return { finished, current: 0, tasks: 0 };
    const { theme } = pictures[next]!, brings = theme && !themes.includes(theme);
    if (finished.length >= paid && !(brings && themes.length < paid)) return { finished, current: next, tasks };
    finished.push(next);
  }
}
