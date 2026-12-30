// Album pictures: stickers on a paper scene. They stand in for drawn pictures.
import { hasDrawing, insideOf } from '@abc/assets/drawings.ts';
import { pictureUrl, type PictureName } from '@abc/assets/pictures.ts';
import { FIRST_THEME, type Theme } from '../core/themes.ts';
import { sceneOf, type SceneName } from '../theatre/index.ts';

/** 8 by 6 units, y pointing down. */
type Item = [picture: PictureName, x: number, y: number, size: number];
/** A picture may bring a theme: it is painted in its colours and has its name, unless it has a title of its own. */
export interface AlbumPicture { scene: SceneName; items: Item[]; theme?: Theme; title?: string }
const GRIDS: Record<number, [columns: number, step: number]> = { 4: [2, 3], 6: [3, 5], 8: [4, 3], 12: [4, 5] };

export function pictureSvg({ scene, theme = FIRST_THEME, items }: AlbumPicture) {
  const s = sceneOf(scene, theme);
  const layers = s.layers.map((l, i) => `<path fill="${l.color}"${s.lines ? ` stroke="${s.lines[i]}" stroke-width="9"${s.drawn ? ' stroke-opacity=".55"' : ''}` : ''} d="${l.path}"/>`).join('');
  // What a theme adds is drawn for a sun on the right.
  const side = Math.sign(s.sunX), more = `themes/${theme}/album`, extra = hasDrawing(more) ? `<g transform="scale(${side * 0.01} .01)">${insideOf(more)}</g>` : '';
  const stickers = items.map(([name, x, y, size]) => `<image href="${pictureUrl(name)}" x="${x - size * 0.58}" y="${y - size * 0.58}" width="${size * 1.16}" height="${size * 1.16}" filter="url(#cut)"/>`).join('');
  return `<svg viewBox="-4 -3 8 6" aria-hidden="true"><rect x="-5" y="-4" width="10" height="8" fill="${s.sky}"/>${s.drawn || theme === 'forest' ? '' : `<circle cx="${side * 2.9}" cy="-1.9" r=".62" fill="${s.sun}"/>`}${extra}<g transform="translate(0 .4) scale(.01)">${layers}</g>${stickers}</svg>`;
}
/** A picture under its tiles, which have the colours of the scene `cover`. Tiles go in a scattered order, so the subject stays a surprise. */
export function card(picture: AlbumPicture, cover: SceneName, tiles = 0, uncovered = 0) {
  const [columns, step] = GRIDS[tiles] ?? [1, 1], { layers } = sceneOf(cover);
  const covers = Array.from({ length: tiles }, (_, place) => {
    const order = Array.from({ length: tiles }, (_, i) => (i * step) % tiles).indexOf(place);
    return `<i data-tile="${order}"${order < uncovered ? ' class="off"' : ''} style="background:${layers[((place % columns) + Math.floor(place / columns)) % 2]!.color}"></i>`;
  }).join('');
  return `<div class="picture">${pictureSvg(picture)}<div class="tiles" style="--columns:${columns}">${covers}</div></div>`;
}
