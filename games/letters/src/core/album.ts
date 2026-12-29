import type { Mode } from './languages.ts';

/**
 * The bigger goal of a mode. Finished tasks uncover the tiles of a hidden picture, and finished
 * pictures stay in the album. The last size repeats for all further pictures.
 */
export const PICTURE_SIZES = [
  { tiles: 4, tasksPerTile: 5 },
  { tiles: 6, tasksPerTile: 5 },
  { tiles: 8, tasksPerTile: 8 },
  { tiles: 12, tasksPerTile: 10 },
] as const;
/** Without a picture to uncover there is still a celebration from time to time. */
export const TASKS_PER_CELEBRATION = 10;

/** What is saved. Nothing in the game ever makes it smaller. */
export interface Progress {
  /** Finished pictures. */
  pictures: number;
  /** Tasks finished in the current picture. */
  tasks: number;
}
export interface Step {
  /** The tile this task uncovered. */
  tile?: number;
  /** The picture this task finished. */
  picture?: number;
  celebration: boolean;
}
export interface Album {
  readonly progress: Progress;
  /** The picture being uncovered, or null when the album is full or the mode has none. */
  readonly current: { picture: number; tiles: number; uncovered: number; tasksToNextTile: number } | null;
  /** Counts one finished task. */
  advance(): Step;
}

const sizeOf = (picture: number) => PICTURE_SIZES[Math.min(picture, PICTURE_SIZES.length - 1)]!;

/** `pictures` is how many the mode has. With 0, as in balloons, the mode is free play. */
export function createAlbum(pictures: number, saved: Progress = { pictures: 0, tasks: 0 }): Album {
  let done = Math.min(saved.pictures, pictures);
  const size = () => sizeOf(done);
  // The sizes may have changed since the last visit. At least one task is always left to do.
  let count = done < pictures ? Math.min(saved.tasks, size().tiles * size().tasksPerTile - 1) : 0;
  let free = 0;
  return {
    get progress() { return { pictures: done, tasks: count }; },
    get current() {
      if (done >= pictures) return null;
      const { tiles, tasksPerTile } = size();
      return { picture: done, tiles, uncovered: Math.floor(count / tasksPerTile), tasksToNextTile: tasksPerTile - (count % tasksPerTile) };
    },
    advance() {
      if (done >= pictures) return { celebration: ++free % TASKS_PER_CELEBRATION === 0 };
      const { tiles, tasksPerTile } = size();
      count++;
      if (count % tasksPerTile) return { celebration: false };
      const tile = count / tasksPerTile - 1;
      if (tile < tiles - 1) return { tile, celebration: false };
      count = 0;
      return { tile, picture: done++, celebration: true };
    },
  };
}

export type SavedAlbums = Partial<Record<Mode, Progress>>;
const VERSION = 1;
export const writeAlbums = (albums: SavedAlbums) => JSON.stringify({ version: VERSION, albums });

/** Reads what `writeAlbums` wrote. Anything missing or damaged counts as no progress. */
export function readAlbums(text: string | null): SavedAlbums {
  const albums: SavedAlbums = {};
  try {
    const saved = JSON.parse(text ?? 'null');
    if (saved?.version !== VERSION) return albums;
    for (const mode of ['letters', 'syllables', 'words', 'pictures'] as const) {
      const { pictures, tasks } = saved.albums?.[mode] ?? {};
      if ([pictures, tasks].every((n) => Number.isSafeInteger(n) && n >= 0)) albums[mode] = { pictures, tasks };
    }
  } catch { /* damaged text */ }
  return albums;
}
