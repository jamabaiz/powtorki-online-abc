// The hidden picture in the corner and the album. The rules live in core/album.ts.
import { PICTURE_SIZES, createAlbum, readAlbums, writeAlbums, type Album, type SavedAlbums } from '../core/album.ts';
import type { Mode } from '../core/languages.ts';
import { FIRST_THEME, THEMES, unlockedThemes, type Theme } from '../core/themes.ts';
import { PICTURES, card, sceneSvg } from './pictures.ts';
import { erase, load, store } from './storage.ts';
import { ui } from './text.ts';

const goal = document.querySelector<HTMLElement>('#goal')!;
const dialog = document.querySelector<HTMLDialogElement>('#album')!;
const KEY = 'letters.albums', THEME_KEY = 'letters.themes';
let saved: SavedAlbums = readAlbums(load(KEY));
let chosen: Partial<Record<Mode, Theme>> = {};
try { chosen = JSON.parse(load(THEME_KEY) ?? '{}') ?? {}; } catch { /* damaged */ }
export const themeOf = (mode: Mode): Theme => THEMES.find((t) => t === chosen[mode]) ?? FIRST_THEME;
export function chooseTheme(mode: Mode, theme: Theme) { chosen[mode] = theme; store(THEME_KEY, JSON.stringify(chosen)); }
/** The theme that a picture brings, if it has one. */
export const themeFrom = (mode: Mode, picture: number) => PICTURES[mode]?.[picture]?.theme;

export const openAlbum = (mode: Mode): Album => createAlbum(PICTURES[mode]?.length ?? 0, saved[mode]);
export function save(mode: Mode, album: Album) {
  if (PICTURES[mode]) saved[mode] = album.progress;
  store(KEY, writeAlbums(saved));
}
export function forget() { saved = {}; chosen = {}; erase(KEY); erase(THEME_KEY); }

export function showGoal(mode: Mode | null, album: Album | null) {
  const c = album?.current;
  goal.className = '';
  goal.hidden = !c;
  if (!mode || !c) return;
  const { tasksPerTile } = PICTURE_SIZES[Math.min(c.picture, PICTURE_SIZES.length - 1)]!;
  goal.setAttribute('aria-label', ui.tiles(c.uncovered, c.tiles));
  goal.innerHTML = card(mode, c.picture, c.tiles, c.uncovered) + `<div class="dots">${Array.from({ length: tasksPerTile }, (_, i) => `<i${i < tasksPerTile - c.tasksToNextTile ? ' class="on"' : ''}></i>`).join('')}</div>`;
}
/** Fills the last dot and drops a tile. */
export function dropTile(tile: number) {
  goal.querySelectorAll('.dots i').forEach((d) => d.classList.add('on'));
  goal.classList.add('look');
  goal.querySelector(`[data-tile="${tile}"]`)?.classList.add('fall');
}
/** Brings the finished picture to the middle of the screen. */
export function present() {
  const w = goal.offsetWidth, h = goal.offsetHeight;
  goal.style.setProperty('--s', String(Math.min((innerWidth * 0.8) / w, (innerHeight * 0.7) / h)));
  goal.classList.add('present');
}
/** Sends it to the album button. */
export const stow = () => goal.classList.replace('present', 'stow');

export function openDialog(mode: Mode | null) {
  const modes = (Object.keys(PICTURES) as Mode[]).filter((m) => !mode || !PICTURES[mode] || m === mode);
  dialog.querySelector('div')!.innerHTML = modes.map((m) => {
    const album = openAlbum(m), { pictures } = album.progress, c = album.current;
    const themes = unlockedThemes(PICTURES[m]!, pictures).map((t) => `<button data-mode="${m}" data-theme="${t}" aria-pressed="${t === themeOf(m)}" aria-label="${ui.chooseTheme(ui.themes[t])}">${sceneSvg(m, t, [])}<span>${ui.themes[t]}</span></button>`).join('');
    return `<section><h2>${ui.modes[m]}</h2><div class="themes">${themes}</div><div class="shelf">${PICTURES[m]!.map((_, i) => (i < pictures ? card(m, i) : i === c?.picture ? card(m, i, c.tiles, c.uncovered) : '<div class="picture empty"></div>')).join('')}</div></section>`;
  }).join('');
  dialog.showModal();
}
