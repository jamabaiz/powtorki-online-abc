// How each mode looks: its landscape, its ticket in the menu and its pictures to uncover. What it asks is in core/tasks.ts,
// its name in text.ts, and which languages have it in core/modes.ts.
import type { LanguagePack } from '@abc/languages/index.ts';
import { createAlbums } from '@abc/shared/page/albums.ts';
import { picture, text, train } from '@abc/shared/page/art.ts';
import type { AlbumPicture } from '@abc/shared/page/pictures.ts';
import type { SceneName } from '@abc/shared/theatre/index.ts';
import { MODES, type Mode } from '../core/modes.ts';
import { ui } from './text.ts';

/** Without pictures a mode is free play. The five of each bring disco, space, the underwater world, school and sweets. */
interface Look { scene: SceneName; ticket: (language: LanguagePack) => string; pictures?: readonly AlbumPicture[] }
export const LOOKS: Readonly<Record<Mode, Look>> = {
  letters: {
    scene: 'meadow', ticket: () => text('A', 'big'),
    pictures: [
      { scene: 'meadow', theme: 'disco', items: [['bear', -0.4, 0.7, 3.4], ['note', 2.5, 0.3, 1.2]] },
      { scene: 'meadow', theme: 'space', items: [['rocket', -0.6, 0.3, 3.4], ['star', -3, 0.4, 1.1]] },
      { scene: 'meadow', theme: 'underwater', items: [['whale', -0.8, 0.7, 3.2], ['tropical-fish', 2.5, 0.8, 1.5]] },
      { scene: 'meadow', theme: 'school', items: [['owl', -1.1, 0.7, 3], ['books', 1.8, 1.4, 2.2]] },
      { scene: 'meadow', theme: 'sweets', items: [['panda', -1.1, 0.7, 3], ['ice-cream-cone', 1.9, 1.1, 2.3]] },
    ],
  },
  syllables: {
    scene: 'sea', ticket: () => text('MA', 'pair'),
    pictures: [
      { scene: 'sea', theme: 'disco', items: [['octopus', -0.6, 0.8, 3], ['guitar', 2.3, 1, 2], ['note', -2.9, 0.2, 1]] },
      { scene: 'sea', theme: 'space', items: [['ufo', -0.7, -0.3, 2.6], ['alien', 1.7, 1.5, 2], ['star', -3, 1, 1]] },
      { scene: 'sea', theme: 'underwater', items: [['dolphin', -1.3, 0, 2.7], ['turtle', 1.8, 1, 2], ['crab', -2, 2.2, 1.3]] },
      { scene: 'sea', theme: 'school', items: [['parrot', -1.2, 0.6, 2.8], ['backpack', 1.8, 1.2, 2.3]] },
      { scene: 'sea', theme: 'sweets', items: [['duck', -1.2, 0.8, 2.8], ['ice-cream-bowl', 1.8, 1.4, 2.1]] },
    ],
  },
  words: {
    scene: 'town', ticket: ({ words }) => picture('cat') + text(words!.cat!),
    pictures: [
      { scene: 'town', theme: 'disco', items: [['cat', -1.6, 1, 2.5], ['dog', 1.5, 1.1, 2.4], ['microphone', 0, 1.9, 1.3]] },
      { scene: 'town', theme: 'space', items: [['earth', -2.2, 0, 2.2], ['rocket', 0.6, 0.9, 2.6], ['dog', 2.8, 1.9, 1.5]] },
      { scene: 'town', theme: 'underwater', items: [['octopus', -1.7, 0.9, 2.5], ['fish', 1.2, -0.5, 1.7], ['turtle', 1.3, 1.6, 1.7], ['crab', 3, 2.2, 1.2]] },
      { scene: 'town', theme: 'school', items: [['school', -0.5, 0.4, 3.3], ['dog', 2.3, 1.6, 1.9], ['backpack', -2.8, 1.8, 1.5]] },
      { scene: 'town', theme: 'sweets', items: [['rabbit', -1.3, 0.8, 2.8], ['cake', 1.6, 1.4, 2.2]] },
    ],
  },
  pictures: {
    scene: 'night', ticket: () => `${picture('cat', true)}<span class="pegs"><u></u><u></u><u></u></span>`,
    pictures: [
      { scene: 'night', theme: 'disco', items: [['robot', -1, 0.9, 3], ['piano', 1.9, 1.5, 2], ['note', 2.4, -0.2, 1.1]] },
      { scene: 'night', theme: 'space', items: [['robot', -1.9, 1, 2.3], ['ufo', 0.9, -0.3, 2], ['alien', 1.6, 1.8, 1.5], ['star', -3.1, -0.9, 0.9]] },
      { scene: 'night', theme: 'underwater', items: [['shark', -1.3, -0.1, 2.7], ['blowfish', 1.9, 0.6, 1.8], ['tropical-fish', 0.3, 1.8, 1.3], ['crab', -2.6, 2.1, 1.3]] },
      { scene: 'night', theme: 'school', items: [['unicorn', -1.3, 0.8, 2.8], ['books', 1.7, 1.5, 2], ['pencil', 2.7, -0.2, 1.4]] },
      { scene: 'night', theme: 'sweets', items: [['monkey', -1.3, 0.8, 2.8], ['cake', 1.3, 1.3, 2.1], ['biscuit', 3, 1.9, 1.3]] },
    ],
  },
  balloons: {
    scene: 'sky', ticket: () => picture('balloon', true),
  },
  train: {
    scene: 'orchard', ticket: () => train('A'),
    pictures: [
      { scene: 'orchard', theme: 'disco', items: [['elephant', -1.2, 0.8, 3], ['piano', 1.9, 1.5, 1.9], ['note', 2.5, -0.6, 1.2]] },
      { scene: 'orchard', theme: 'space', items: [['rocket', -1.4, 0.2, 2.9], ['mouse', 1.5, 1.4, 2], ['earth', 2.6, -1, 1.5]] },
      { scene: 'orchard', theme: 'underwater', items: [['turtle', -1.2, 0.9, 2.7], ['blowfish', 1.9, -0.2, 1.9], ['crab', 1.6, 2, 1.4]] },
      { scene: 'orchard', theme: 'school', items: [['lion', -1.3, 0.7, 2.8], ['backpack', 1.4, 1.3, 2], ['pencil', 2.9, 1.3, 1.4]] },
      { scene: 'orchard', theme: 'sweets', items: [['koala', -1.3, 0.7, 2.8], ['cake', 1.5, 1.4, 2.1], ['strawberry', 3, 1.8, 1.2]] },
    ],
  },
};
export const albums = createAlbums('letters', Object.fromEntries(MODES.flatMap((mode) => { const { scene, pictures } = LOOKS[mode]; return pictures ? [[mode, { title: ui.modes[mode], cover: scene, pictures }]] : []; })));
