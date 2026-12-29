// The hidden picture in the corner and the album. The rules live in core/album.ts.
import { PICTURE_SIZES, createAlbum, readAlbums, writeAlbums, type Album, type SavedAlbums } from '../core/album.ts';
import type { Mode } from '../core/languages.ts';
import { FIRST_THEME, THEMES, unlockedThemes, type Theme } from '../core/themes.ts';
import { NEON, SCENES, sceneOf, skyline } from './paper';
import { ui } from './ui';

type Item = [emoji: string, x: number, y: number, size: number];
/** Stand-ins for the drawn pictures: stickers on a paper scene, 8 by 6 units, y pointing down.
 * The first picture of each album shows the disco theme and unlocks it. The others have no theme yet. */
const PICTURES: Partial<Record<Mode, { scene: Mode; items: Item[]; theme?: Theme }[]>> = {
  letters: [
    { scene: 'letters', theme: 'disco', items: [['🐻', -0.4, 0.7, 3.4], ['🎵', 2.5, 0.3, 1.2]] },
    { scene: 'syllables', items: [['🐳', -0.1, 0.9, 3.6]] },
    { scene: 'letters', items: [['🐥', -1.7, 1.1, 2.4], ['🌻', 1.8, 0.7, 2.9]] },
    { scene: 'pictures', items: [['🦉', -1.2, 0.8, 3], ['🌟', 2.3, -1.6, 1.3], ['🍄', 2, 1.8, 1.7]] },
  ],
  syllables: [
    { scene: 'syllables', theme: 'disco', items: [['🐙', -0.6, 0.8, 3], ['🎸', 2.3, 1, 2], ['🎵', -2.9, 0.2, 1]] },
    { scene: 'syllables', items: [['🐙', -1.6, 1, 2.5], ['🦀', 1.6, 1.9, 1.6], ['🐠', 2.2, -0.2, 1.4]] },
    { scene: 'letters', items: [['🐢', -1.9, 1.5, 2], ['🦒', 1.4, 0.4, 3.2], ['🦋', -1.4, -1.4, 1.2]] },
    { scene: 'balloons', items: [['🦜', -2, 0.3, 2.2], ['🎈', 0.2, -1, 2], ['🐘', 1.9, 1.4, 2.5]] },
  ],
  words: [
    { scene: 'words', theme: 'disco', items: [['🐱', -1.6, 1, 2.5], ['🐶', 1.5, 1.1, 2.4], ['🎤', 0, 1.9, 1.3]] },
    { scene: 'words', items: [['🐱', -2, 1.4, 2], ['🌳', 0.4, 0.3, 3], ['🐶', 2.4, 1.6, 1.9]] },
    { scene: 'letters', items: [['🚜', -1.8, 1.4, 2.4], ['🐮', 1.2, 1.5, 1.9], ['🐔', 2.9, 2, 1.2], ['🌳', 2.1, -0.4, 2]] },
    { scene: 'words', items: [['🎪', 0, 0.2, 3.3], ['🤡', -2.6, 1.7, 1.6], ['🐘', 2.6, 1.5, 1.8], ['🎈', -2.4, -1.4, 1.3], ['🎈', 1.9, -1.7, 1.1]] },
  ],
  pictures: [
    { scene: 'pictures', theme: 'disco', items: [['🤖', -1, 0.9, 3], ['🎹', 1.9, 1.5, 2], ['🎵', 2.4, -0.2, 1.1]] },
    { scene: 'pictures', items: [['🚀', -1.4, -0.1, 2.8], ['🪐', 1.9, -0.9, 2], ['👽', 2, 1.8, 1.5]] },
    { scene: 'pictures', items: [['🐉', -1.1, 0.3, 3.2], ['🏰', 2.2, 0.9, 2.1], ['🌟', 2.4, -1.8, 0.9]] },
    { scene: 'pictures', items: [['🦄', -1.6, 1, 2.6], ['🌈', 1.4, -0.7, 2.8], ['🧚', 2.4, 1.3, 1.8], ['🍄', 0.4, 2.1, 1.1], ['🌟', -2.8, -1.8, 1]] },
  ],
};
const GRIDS: Record<number, [columns: number, step: number]> = { 4: [2, 3], 6: [3, 5], 8: [4, 3], 12: [4, 5] };

function pictureSvg(mode: Mode, picture: number) {
  const { scene, items, theme } = PICTURES[mode]![picture]!;
  return sceneSvg(scene, theme ?? FIRST_THEME, items);
}
function sceneSvg(scene: Mode, theme: Theme, items: Item[]) {
  const s = sceneOf(scene, theme);
  const layers = s.layers.map((l, i) => `<path fill="${l.color}"${s.neon ? ` stroke="${NEON[i]}" stroke-width=".09"` : ''} d="M${skyline(l, 6).map(([x, y]) => `${x.toFixed(2)} ${(0.4 - y).toFixed(2)}`).join('L')}L7 5L-7 5Z"/>`).join('');
  const stickers = items.map(([e, x, y, size]) => `<text x="${x}" y="${y}" font-size="${size}" text-anchor="middle" dominant-baseline="central" filter="url(#cut)">${e}</text>`).join('');
  return `<svg viewBox="-4 -3 8 6" aria-hidden="true"><rect x="-5" y="-4" width="10" height="8" fill="${s.sky}"/><circle cx="${Math.sign(s.sunX) * 2.9}" cy="-1.9" r=".62" fill="${s.sun}"/>${s.neon ? mirrorBall(Math.sign(s.sunX) * 2.9) : ''}${layers}${stickers}</svg>`;
}
const mirrorBall = (x: number) => `<g stroke="#6a5bb0" stroke-width=".05" fill="none"><path d="M${x}-3v.5M${x - 0.62}-1.9h1.24M${x - 0.52}-2.23h1.04M${x - 0.52}-1.57h1.04"/><ellipse cx="${x}" cy="-1.9" rx=".22" ry=".62"/><ellipse cx="${x}" cy="-1.9" rx=".45" ry=".62"/></g>${NEON.map((c, i) => `<circle cx="${x > 0 ? -3 + i * 1.5 : 3 - i * 1.5}" cy="${i % 2 ? -2.2 : -1.3}" r=".3" fill="${c}" opacity=".55"/>`).join('')}`;
/** A picture under its tiles. Tiles go in a scattered order, so the subject stays a surprise. */
function card(mode: Mode, picture: number, tiles = 0, uncovered = 0) {
  const [columns, step] = GRIDS[tiles] ?? [1, 1], { layers } = SCENES[mode];
  const covers = Array.from({ length: tiles }, (_, place) => {
    const order = Array.from({ length: tiles }, (_, i) => (i * step) % tiles).indexOf(place);
    return `<i data-tile="${order}"${order < uncovered ? ' class="off"' : ''} style="background:${layers[((place % columns) + Math.floor(place / columns)) % 2]!.color}"></i>`;
  }).join('');
  return `<div class="picture">${pictureSvg(mode, picture)}<div class="tiles" style="--columns:${columns}">${covers}</div></div>`;
}

const goal = document.querySelector<HTMLElement>('#goal')!;
const dialog = document.querySelector<HTMLDialogElement>('#album')!;
const KEY = 'letters.albums';
let saved: SavedAlbums = {};
// Storage can be blocked, for example inside a shared preview. Then progress lasts until the page closes.
try { saved = readAlbums(localStorage.getItem(KEY)); } catch { /* blocked */ }

const THEME_KEY = 'letters.themes';
let chosen: Partial<Record<Mode, Theme>> = {};
try { chosen = JSON.parse(localStorage.getItem(THEME_KEY) ?? '{}') ?? {}; } catch { /* blocked or damaged */ }
export const themeOf = (mode: Mode): Theme => THEMES.find((t) => t === chosen[mode]) ?? FIRST_THEME;
export function chooseTheme(mode: Mode, theme: Theme) {
  chosen[mode] = theme;
  try { localStorage.setItem(THEME_KEY, JSON.stringify(chosen)); } catch { /* blocked */ }
}
/** The theme that a picture brings, if it has one. */
export const themeFrom = (mode: Mode, picture: number) => PICTURES[mode]?.[picture]?.theme;

export const openAlbum = (mode: Mode): Album => createAlbum(PICTURES[mode]?.length ?? 0, saved[mode]);
export function save(mode: Mode, album: Album) {
  if (PICTURES[mode]) saved[mode] = album.progress;
  try { localStorage.setItem(KEY, writeAlbums(saved)); } catch { /* blocked */ }
}
export function forget() { saved = {}; chosen = {}; try { localStorage.removeItem(KEY); localStorage.removeItem(THEME_KEY); } catch { /* blocked */ } }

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
