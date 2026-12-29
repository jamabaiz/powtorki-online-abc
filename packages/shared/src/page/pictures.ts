// Album pictures: stickers on a paper scene. They stand in for drawn pictures.
import { pictureUrl } from '../pictures/index.ts';
import { FIRST_THEME, type Theme } from '../core/themes.ts';
import { NEON, SCENES, sceneOf, skyline, type SceneName } from '../theatre/index.ts';

/** 8 by 6 units, y pointing down. */
type Item = [emoji: string, x: number, y: number, size: number];
/** A picture may bring a theme, and is painted in its colours. */
export interface AlbumPicture { scene: SceneName; items: Item[]; theme?: Theme }
const GRIDS: Record<number, [columns: number, step: number]> = { 4: [2, 3], 6: [3, 5], 8: [4, 3], 12: [4, 5] };

export function pictureSvg({ scene, theme = FIRST_THEME, items }: AlbumPicture) {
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
/** A picture under its tiles, which have the colours of the scene `cover`. Tiles go in a scattered order, so the subject stays a surprise. */
export function card(picture: AlbumPicture, cover: SceneName, tiles = 0, uncovered = 0) {
  const [columns, step] = GRIDS[tiles] ?? [1, 1], { layers } = SCENES[cover];
  const covers = Array.from({ length: tiles }, (_, place) => {
    const order = Array.from({ length: tiles }, (_, i) => (i * step) % tiles).indexOf(place);
    return `<i data-tile="${order}"${order < uncovered ? ' class="off"' : ''} style="background:${layers[((place % columns) + Math.floor(place / columns)) % 2]!.color}"></i>`;
  }).join('');
  return `<div class="picture">${pictureSvg(picture)}<div class="tiles" style="--columns:${columns}">${covers}</div></div>`;
}
