// The album of each game: what is saved of it and how it looks. The rules live in core/album.ts.
// Pictures belong to a game. Themes, and the one that is switched on, belong to all games.
import { createAlbum, readOldAlbums, readProgress, themesOf, writeProgress, type Album, type Current, type OldAlbums } from '../core/album.ts';
import { FIRST_THEME, THEMES, type Theme } from '../core/themes.ts';
import type { SceneName } from '../theatre/index.ts';
import { card, pictureSvg, type AlbumPicture } from './pictures.ts';
import { erase, load, store } from './storage.ts';
import { common } from './text.ts';

/** `cover` is the scene that gives the tiles their colours. `old` tells what the albums held that the game had until January 2027. */
interface Parts { title: string; cover: SceneName; pictures: readonly AlbumPicture[]; old: OldAlbums }
export type Shelf = ReturnType<typeof createShelf>;

const THEME_KEY = 'site.theme';
/** Until January 2027 each mode of the letters and the numbers game kept a theme of its own. */
function oldTheme() {
  const read = (key: string) => { try { return JSON.parse(load(key) ?? '{}'); } catch { return {}; } };
  return Object.values({ ...read('numbers.themes'), ...read('letters.themes') }).at(-1);
}
let chosen: unknown = load(THEME_KEY) ?? oldTheme();
export const themeNow = (): Theme => THEMES.find((t) => t === chosen) ?? FIRST_THEME;
export function chooseTheme(theme: Theme) { chosen = theme; store(THEME_KEY, theme); }

/** What each game knows of its themes. */
const games: { earned(): Theme[]; begun(): Theme[] }[] = [];
const earnedIn = (some: typeof games) => some.flatMap((game) => game.earned());

export function createShelf(game: string, { title, cover, pictures, old }: Parts) {
  // The old save stays where it was, so an old page that is still open cannot damage the new one.
  const KEY = `${game}.album`, OLD_KEY = `${game}.albums`;
  const read = () => readProgress(load(KEY), pictures) ?? readOldAlbums(load(OLD_KEY), pictures, old);
  let saved = read();
  const mine = { earned: () => themesOf(pictures, saved.finished), begun: () => (saved.tasks ? themesOf(pictures, [saved.current]) : []) };
  games.push(mine);

  const open = (free = false): Album => {
    const others = games.filter((other) => other !== mine);
    return free ? createAlbum([]) : createAlbum(pictures, saved, { earned: earnedIn(others), begun: others.flatMap((other) => other.begun()) });
  };
  const titleOf = ({ title, theme }: AlbumPicture) => title ?? (theme ? common.themes[theme] : '');
  const titled = (picture: AlbumPicture) => `${card(picture, cover)}<span class="title">${titleOf(picture)}</span>`;
  const current = ({ picture, tiles, uncovered }: Current) => card(pictures[picture]!, cover, tiles, uncovered);
  return {
    open,
    /** The picture that is being uncovered. */
    current,
    save(album: Album) {
      if (!album.current && !album.progress.finished.length) return; // free play
      saved = album.progress;
      store(KEY, writeProgress(saved));
    },
    forget() { erase(KEY); erase(OLD_KEY); saved = read(); chooseTheme(FIRST_THEME); },
    /** A finished picture on its own. */
    finished: (picture: number) => titled(pictures[picture]!),
    /** The album during play, where a theme can be chosen, or only to look at. */
    draw(themed: boolean) {
      const { progress: { finished }, current: now } = open(), earned = earnedIn(games);
      const themes = themed ? THEMES.filter((theme) => theme === FIRST_THEME || earned.includes(theme)).map((theme) => `<button data-theme="${theme}" aria-pressed="${theme === themeNow()}" aria-label="${common.chooseTheme(common.themes[theme])}">${pictureSvg({ scene: cover, theme, items: [] })}<span>${common.themes[theme]}</span></button>`).join('') : '';
      const done = finished.map((i) => { const picture = pictures[i]!; return `<button data-picture="${i}" aria-label="${common.enlarge(titleOf(picture))}">${themed ? card(picture, cover) : titled(picture)}</button>`; });
      const shown = [...done, ...(now ? [current(now)] : [])], empty = '<div class="picture empty"></div>';
      return `<section><h2>${title}</h2>${themes ? `<div class="themes">${themes}</div>` : ''}<div class="shelf">${shown.join('')}${empty.repeat(pictures.length - shown.length)}</div></section>`;
    },
  };
}
