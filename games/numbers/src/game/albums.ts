import { createAlbums } from '@abc/shared/page/albums.ts';
import type { AlbumPicture } from '@abc/shared/page/pictures.ts';
import { ui } from './text.ts';

/** One album for the whole game, so a child can change modes and still uncover the same picture. The first three bring themes. */
export const ALBUM = 'numbers';
const PICTURES: AlbumPicture[] = [
  { scene: 'orchard', theme: 'disco', items: [['🐸', -0.7, 0.7, 3.2], ['🎵', 2.4, -0.4, 1.3], ['🎈', -3, -0.5, 1.4]] },
  { scene: 'reef', theme: 'space', items: [['🛸', -1.2, -0.5, 2.6], ['🐵', 1.7, 1.3, 2.4], ['⭐', -3, 1.2, 1]] },
  { scene: 'letters', theme: 'underwater', items: [['🐙', -0.9, 0.5, 2.9], ['🦀', 2.2, 1.6, 1.8], ['🐠', 2.2, -1.2, 1.4]] },
  { scene: 'dunes', items: [['🐘', -1.3, 0.7, 3], ['🐭', 1.9, 1.5, 1.8], ['🧀', 2.9, 2.1, 1]] },
  { scene: 'candy', items: [['🎂', -0.5, 0.8, 2.8], ['🍪', 2.4, 1.6, 1.5], ['🍓', -3, 1.7, 1.3]] },
  { scene: 'orchard', items: [['🐝', 1.6, -0.9, 1.8], ['🌸', -2.2, 1.3, 2], ['🐻', 0.2, 1, 2.6]] },
  { scene: 'words', items: [['🚗', -1.2, 1.4, 2.6], ['🐶', 1.9, 1, 2.4], ['🦴', 0.5, 2.2, 1]] },
  { scene: 'pictures', items: [['🚀', -1.2, 0, 3], ['🐱', 2, 1.4, 2.1], ['🌟', 2.6, -1.7, 1.1]] },
];
export const albums = createAlbums('numbers', { [ALBUM]: { title: ui.album, cover: 'orchard', pictures: PICTURES } });
