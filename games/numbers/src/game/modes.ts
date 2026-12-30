// How each mode looks: its landscape and its ticket in the menu, and the pictures that all of them uncover. What a mode asks
// is in core/tasks.ts, what stands on the stage in boards.ts, and its name in text.ts.
import { createAlbums } from '@abc/shared/page/albums.ts';
import { picture, text, together, train } from '@abc/shared/page/art.ts';
import type { AlbumPicture } from '@abc/shared/page/pictures.ts';
import type { SceneName } from '@abc/shared/theatre/index.ts';
import type { Mode } from '../core/tasks.ts';
import { ui } from './text.ts';

/** A ticket may show a word for a number, so it gets those from 0 to 10. */
interface Look { scene: SceneName; ticket: (words: readonly string[]) => string }
export const LOOKS: Readonly<Record<Mode, Look>> = {
  digits: { scene: 'meadow', ticket: () => text('5', 'big') },
  words: { scene: 'town', ticket: (words) => text('2') + text(words[2]!) },
  numerals: { scene: 'sea', ticket: (words) => text(words[3]!) + text('3', 'pair') },
  count: { scene: 'orchard', ticket: () => together('apple', 'apple') + picture('apple') },
  find: { scene: 'reef', ticket: () => together('fish', 'crab') + together('ladybird', 'fish') },
  sums: { scene: 'night', ticket: () => text('2+1', 'pair') },
  feed: { scene: 'candy', ticket: () => together('frog', 'fly') },
  train: { scene: 'dunes', ticket: () => train('3') },
  ten: { scene: 'sky', ticket: () => text('7+?', 'pair') },
};

/** One album for the whole game, so a child can change modes and still uncover the same picture. The first four and the last five bring themes. New ones go to the end, because what is saved counts finished pictures. */
export const ALBUM = 'numbers';
const PICTURES: AlbumPicture[] = [
  { scene: 'orchard', theme: 'disco', items: [['frog', -0.7, 0.7, 3.2], ['note', 2.4, -0.4, 1.3], ['balloon', -3, -0.5, 1.4]] },
  { scene: 'reef', theme: 'space', items: [['ufo', -1.2, -0.5, 2.6], ['monkey', 1.7, 1.3, 2.4], ['star', -3, 1.2, 1]] },
  { scene: 'meadow', theme: 'underwater', items: [['octopus', -0.9, 0.5, 2.9], ['crab', 2.2, 1.6, 1.8], ['tropical-fish', 2.2, -1.2, 1.4]] },
  { scene: 'dunes', theme: 'school', items: [['elephant', -1.3, 0.7, 3], ['mouse', 1.6, 1.6, 1.7], ['pencil', 2.9, 1.1, 1.5]] },
  { scene: 'candy', title: ui.titles.sweets, items: [['cake', -0.5, 0.8, 2.8], ['biscuit', 2.4, 1.6, 1.5], ['strawberry', -3, 1.7, 1.3]] },
  { scene: 'orchard', title: ui.titles.orchard, items: [['bee', 1.6, -0.9, 1.8], ['flower', -2.2, 1.3, 2], ['bear', 0.2, 1, 2.6]] },
  { scene: 'town', title: ui.titles.town, items: [['car', -1.2, 1.4, 2.6], ['dog', 1.9, 1, 2.4], ['bone', 0.5, 2.2, 1]] },
  { scene: 'night', title: ui.titles.night, items: [['rocket', -1.2, 0, 3], ['cat', 2, 1.4, 2.1], ['shining-star', 2.6, -1.7, 1.1]] },
  { scene: 'reef', theme: 'forest', items: [['squirrel', -1.1, 0.7, 2.8], ['mushroom', 1.6, 1.6, 1.7], ['snail', 2.9, 2, 1.1]] },
  { scene: 'sky', theme: 'winter', items: [['snowman', -1.1, 0.5, 3], ['christmas-tree', 1.8, 1, 2.4]] },
  { scene: 'meadow', theme: 'playground', items: [['slide', -0.9, 0.6, 3], ['teddy', 2, 1.4, 2]] },
  { scene: 'dunes', theme: 'farm', items: [['tractor', -0.9, 0.8, 3], ['sheep', 2.1, 1.4, 1.9]] },
  { scene: 'orchard', theme: 'orchard', items: [['hedgehog', -1.1, 0.9, 2.8], ['basket', 1.7, 1.2, 2.2]] },
];
export const albums = createAlbums('numbers', { [ALBUM]: { title: ui.album, cover: 'orchard', pictures: PICTURES } });
