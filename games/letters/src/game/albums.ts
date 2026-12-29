import { createAlbums } from '@abc/shared/page/albums.ts';
import type { AlbumPicture } from '@abc/shared/page/pictures.ts';
import type { SceneName } from '@abc/shared/theatre/index.ts';
import type { Mode } from '../core/languages.ts';
import { ui } from './text.ts';

/** The landscape of a mode. */
export const sceneFor = (mode: Mode): SceneName => (mode === 'train' ? 'orchard' : mode);

/** The first three pictures of each album bring disco, space and the underwater world. The fourth has no theme yet. */
const PICTURES: Record<Exclude<Mode, 'balloons'>, AlbumPicture[]> = {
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
  train: [
    { scene: 'orchard', theme: 'disco', items: [['🐘', -1.2, 0.8, 3], ['🎹', 1.9, 1.5, 1.9], ['🎵', 2.5, -0.6, 1.2]] },
    { scene: 'orchard', theme: 'space', items: [['🚀', -1.4, 0.2, 2.9], ['🐭', 1.5, 1.4, 2], ['🌍', 2.6, -1, 1.5]] },
    { scene: 'orchard', theme: 'underwater', items: [['🐢', -1.2, 0.9, 2.7], ['🐡', 1.9, -0.2, 1.9], ['🦀', 1.6, 2, 1.4]] },
    { scene: 'dunes', items: [['🦁', -1.7, 0.9, 2.6], ['🦓', 1.3, 0.9, 2.6], ['🌵', 3.2, 1.6, 1.5]] },
  ],
};
const shelf = (mode: keyof typeof PICTURES) => ({ title: ui.modes[mode], cover: sceneFor(mode), pictures: PICTURES[mode] });
/** One album for each mode. Balloons are free play without pictures. */
export const albums = createAlbums('letters', { letters: shelf('letters'), syllables: shelf('syllables'), words: shelf('words'), pictures: shelf('pictures'), train: shelf('train') });
