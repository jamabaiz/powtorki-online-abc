// What stands on the tickets of the menu, as HTML.
import { drawing } from '@abc/assets/drawings.ts';
import { pictureUrl, type PictureName } from '@abc/assets/pictures.ts';

export const picture = (name: PictureName, big = false) => `<img src="${pictureUrl(name)}" alt=""${big ? ' class="big"' : ''}>`;
export const text = (text: string, size?: 'big' | 'pair') => `<b${size ? ` class="${size}"` : ''}>${text}</b>`;
/** Pictures that share the width of one. */
export const together = (...names: PictureName[]) => `<span>${names.map((name) => picture(name)).join('')}</span>`;
/** An engine and two wagons, the second one still empty. */
export const train = (letter: string) => drawing('modes/train/ticket').replace('<svg ', '<svg class="train" ').replace('>A<', `>${letter}<`);
