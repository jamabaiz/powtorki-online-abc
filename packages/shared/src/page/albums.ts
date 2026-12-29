// The albums of a game: what is saved of them and how they look. The rules live in core/album.ts.
import { createAlbum, readAlbums, writeAlbums, type Album, type SavedAlbums } from '../core/album.ts';
import { FIRST_THEME, THEMES, unlockedThemes, type Theme } from '../core/themes.ts';
import type { SceneName } from '../theatre/index.ts';
import { card, pictureSvg, type AlbumPicture } from './pictures.ts';
import { erase, load, store } from './storage.ts';
import { common } from './text.ts';

/** `cover` is the scene that gives the tiles their colours. */
export interface Shelf { title: string; cover: SceneName; pictures: readonly AlbumPicture[] }
export type Albums = ReturnType<typeof createAlbums>;

/** A name without a shelf is free play: tasks are counted, but there is no picture. */
export function createAlbums(game: string, shelves: Readonly<Record<string, Shelf>>) {
  const KEY = `${game}.albums`, THEME_KEY = `${game}.themes`;
  let saved: SavedAlbums = readAlbums(load(KEY), Object.keys(shelves));
  let chosen: Record<string, Theme> = {};
  try { chosen = JSON.parse(load(THEME_KEY) ?? '{}') ?? {}; } catch { /* damaged */ }

  const open = (name: string): Album => createAlbum(shelves[name]?.pictures.length ?? 0, saved[name]);
  const themeOf = (name: string): Theme => THEMES.find((t) => t === chosen[name]) ?? FIRST_THEME;
  return {
    open, themeOf,
    chooseTheme(name: string, theme: Theme) { chosen[name] = theme; store(THEME_KEY, JSON.stringify(chosen)); },
    /** The theme that a picture brings, if it has one. */
    themeFrom: (name: string, picture: number) => shelves[name]?.pictures[picture]?.theme,
    save(name: string, album: Album) {
      if (shelves[name]) saved[name] = album.progress;
      store(KEY, writeAlbums(saved));
    },
    forget() { saved = {}; chosen = {}; erase(KEY); erase(THEME_KEY); },
    /** The picture that is being uncovered. */
    current(name: string, album: Album) {
      const { cover, pictures } = shelves[name]!, { picture, tiles, uncovered } = album.current!;
      return card(pictures[picture]!, cover, tiles, uncovered);
    },
    /** A finished picture on its own. */
    finished: (name: string, picture: number) => card(shelves[name]!.pictures[picture]!, shelves[name]!.cover),
    /** One album, or all when the name has none. */
    draw(name: string | null) {
      const shown = Object.entries(shelves).filter(([other]) => !name || !shelves[name] || other === name);
      return shown.map(([name, { title, cover, pictures }]) => {
        const album = open(name), finished = album.progress.pictures, c = album.current;
        const themes = unlockedThemes(pictures, finished).map((theme) => `<button data-album="${name}" data-theme="${theme}" aria-pressed="${theme === themeOf(name)}" aria-label="${common.chooseTheme(common.themes[theme])}">${pictureSvg({ scene: cover, theme, items: [] })}<span>${common.themes[theme]}</span></button>`).join('');
        return `<section><h2>${title}</h2><div class="themes">${themes}</div><div class="shelf">${pictures.map((picture, i) => (i < finished ? `<button data-picture="${i}" data-album="${name}" aria-label="${common.enlarge(i + 1)}">${card(picture, cover)}</button>` : i === c?.picture ? card(picture, cover, c.tiles, c.uncovered) : '<div class="picture empty"></div>')).join('')}</div></section>`;
      }).join('');
    },
  };
}
