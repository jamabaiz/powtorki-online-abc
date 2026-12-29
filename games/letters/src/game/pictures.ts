// Album pictures: stickers on a paper scene. They stand in for drawn pictures.
import type { Mode } from '../core/languages.ts';
import { pictureUrl } from '../pictures/index.ts';
import { FIRST_THEME, type Theme } from '../core/themes.ts';
import { NEON, SCENES, sceneOf, skyline } from '../theatre/scenes.ts';

type Item = [emoji: string, x: number, y: number, size: number];
/** 8 by 6 units, y pointing down.
 * The first three pictures of each album bring disco, space and the underwater world. The fourth has no theme yet. */
export const PICTURES: Partial<Record<Mode, { scene: Mode; items: Item[]; theme?: Theme }[]>> = {
  letters: [
    { scene: 'letters', theme: 'disco', items: [['🐻', -0.4, 0.7, 3.4], ['🎵', 2.5, 0.3, 1.2]] },
    { scene: 'letters', theme: 'space', items: [['🚀', -0.6, 0.3, 3.4], ['⭐', -3, 0.4, 1.1]] },
    { scene: 'letters', theme: 'underwater', items: [['🐳', -0.8, 0.7, 3.2], ['🐠', 2.5, 0.8, 1.5]] },
    { scene: 'pictures', items: [['🦉', -1.2, 0.8, 3], ['🌟', 2.3, -1.6, 1.3], ['🍄', 2, 1.8, 1.7]] },
  ],
  syllables: [
    { scene: 'syllables', theme: 'disco', items: [['🐙', -0.6, 0.8, 3], ['🎸', 2.3, 1, 2], ['🎵', -2.9, 0.2, 1]] },
    { scene: 'syllables', theme: 'space', items: [['🛸', -0.7, -0.3, 2.6], ['👽', 1.7, 1.5, 2], ['⭐', -3, 1, 1]] },
    { scene: 'syllables', theme: 'underwater', items: [['🐬', -1.3, 0, 2.7], ['🐢', 1.8, 1, 2], ['🦀', -2, 2.2, 1.3]] },
    { scene: 'balloons', items: [['🦜', -2, 0.3, 2.2], ['🎈', 0.2, -1, 2], ['🐘', 1.9, 1.4, 2.5]] },
  ],
  words: [
    { scene: 'words', theme: 'disco', items: [['🐱', -1.6, 1, 2.5], ['🐶', 1.5, 1.1, 2.4], ['🎤', 0, 1.9, 1.3]] },
    { scene: 'words', theme: 'space', items: [['🌍', -2.2, 0, 2.2], ['🚀', 0.6, 0.9, 2.6], ['🐶', 2.8, 1.9, 1.5]] },
    { scene: 'words', theme: 'underwater', items: [['🐙', -1.7, 0.9, 2.5], ['🐟', 1.2, -0.5, 1.7], ['🐢', 1.3, 1.6, 1.7], ['🦀', 3, 2.2, 1.2]] },
    { scene: 'words', items: [['🎪', 0, 0.2, 3.3], ['🤡', -2.6, 1.7, 1.6], ['🐘', 2.6, 1.5, 1.8], ['🎈', -2.4, -1.4, 1.3], ['🎈', 1.9, -1.7, 1.1]] },
  ],
  pictures: [
    { scene: 'pictures', theme: 'disco', items: [['🤖', -1, 0.9, 3], ['🎹', 1.9, 1.5, 2], ['🎵', 2.4, -0.2, 1.1]] },
    { scene: 'pictures', theme: 'space', items: [['🤖', -1.9, 1, 2.3], ['🛸', 0.9, -0.3, 2], ['👽', 1.6, 1.8, 1.5], ['⭐', -3.1, -0.9, 0.9]] },
    { scene: 'pictures', theme: 'underwater', items: [['🦈', -1.3, -0.1, 2.7], ['🐡', 1.9, 0.6, 1.8], ['🐠', 0.3, 1.8, 1.3], ['🦀', -2.6, 2.1, 1.3]] },
    { scene: 'pictures', items: [['🦄', -1.6, 1, 2.6], ['🌈', 1.4, -0.7, 2.8], ['🧚', 2.4, 1.3, 1.8], ['🍄', 0.4, 2.1, 1.1], ['🌟', -2.8, -1.8, 1]] },
  ],
};
const GRIDS: Record<number, [columns: number, step: number]> = { 4: [2, 3], 6: [3, 5], 8: [4, 3], 12: [4, 5] };

function pictureSvg(mode: Mode, picture: number) {
  const { scene, items, theme } = PICTURES[mode]![picture]!;
  return sceneSvg(scene, theme ?? FIRST_THEME, items);
}
export function sceneSvg(scene: Mode, theme: Theme, items: Item[]) {
  const s = sceneOf(scene, theme);
  const layers = s.layers.map((l, i) => `<path fill="${l.color}"${theme === 'disco' ? ` stroke="${NEON[i]}" stroke-width=".09"` : ''} d="M${skyline(l, 6).map(([x, y]) => `${x.toFixed(2)} ${(0.4 - y).toFixed(2)}`).join('L')}L7 5L-7 5Z"/>`).join('');
  const stickers = items.map(([e, x, y, size]) => `<image href="${pictureUrl(e)}" x="${x - size * 0.58}" y="${y - size * 0.58}" width="${size * 1.16}" height="${size * 1.16}" filter="url(#cut)"/>`).join('');
  return `<svg viewBox="-4 -3 8 6" aria-hidden="true"><rect x="-5" y="-4" width="10" height="8" fill="${s.sky}"/><circle cx="${Math.sign(s.sunX) * 2.9}" cy="-1.9" r=".62" fill="${s.sun}"/>${EXTRAS[theme](Math.sign(s.sunX) * 2.9)}${layers}${stickers}</svg>`;
}
const mirrorBall = (x: number) => `<g stroke="#6a5bb0" stroke-width=".05" fill="none"><path d="M${x}-3v.5M${x - 0.62}-1.9h1.24M${x - 0.52}-2.23h1.04M${x - 0.52}-1.57h1.04"/><ellipse cx="${x}" cy="-1.9" rx=".22" ry=".62"/><ellipse cx="${x}" cy="-1.9" rx=".45" ry=".62"/></g>${NEON.map((c, i) => `<circle cx="${x > 0 ? -3 + i * 1.5 : 3 - i * 1.5}" cy="${i % 2 ? -2.2 : -1.3}" r=".3" fill="${c}" opacity=".55"/>`).join('')}`;
const dots = (points: [number, number, number][], style: string) => points.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" ${style}/>`).join('');
const EXTRAS: Record<Theme, (x: number) => string> = {
  pastoral: () => '',
  disco: mirrorBall,
  space: (x) => `<path d="M${x - 1}-1.6a1 .28-18 0 0 2-.6" fill="none" stroke="#ffe3b0" stroke-width=".16" stroke-linecap="round"/>${dots([[-3.4, -2.4, 0.07], [-2.1, -1.7, 0.05], [-0.7, -2.5, 0.08], [0.6, -1.6, 0.05], [1.5, -2.6, 0.06], [3.5, -0.7, 0.06], [-1.4, -0.6, 0.05]], 'fill="#ffe9a8"')}`,
  underwater: () => dots([[-3.2, -0.6, 0.18], [-2.9, -1.4, 0.12], [0.3, -2.1, 0.15], [3.4, 0.3, 0.17], [3.1, -0.6, 0.1], [0.6, -1.4, 0.09]], 'fill="none" stroke="#fff" stroke-width=".06"'),
};
/** A picture under its tiles. Tiles go in a scattered order, so the subject stays a surprise. */
export function card(mode: Mode, picture: number, tiles = 0, uncovered = 0) {
  const [columns, step] = GRIDS[tiles] ?? [1, 1], { layers } = SCENES[mode];
  const covers = Array.from({ length: tiles }, (_, place) => {
    const order = Array.from({ length: tiles }, (_, i) => (i * step) % tiles).indexOf(place);
    return `<i data-tile="${order}"${order < uncovered ? ' class="off"' : ''} style="background:${layers[((place % columns) + Math.floor(place / columns)) % 2]!.color}"></i>`;
  }).join('');
  return `<div class="picture">${pictureSvg(mode, picture)}<div class="tiles" style="--columns:${columns}">${covers}</div></div>`;
}
