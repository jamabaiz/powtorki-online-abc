// The bigger goal during play: the hidden picture in the corner, or the garland in a mode without one.
import { PICTURE_SIZES, TASKS_PER_CELEBRATION, type Album, type Step } from '../core/album.ts';
import type { Theme } from '../core/themes.ts';
import { celebrate, colorsOf, play, sound } from '../theatre/index.ts';
import type { Albums } from './albums.ts';
import { common } from './text.ts';

const goal = document.querySelector<HTMLElement>('#goal')!, garland = document.querySelector<HTMLElement>('#progress')!;

/** Fills the last dot and drops a tile. */
export function dropTile(tile: number) {
  goal.querySelectorAll('.dots i').forEach((d) => d.classList.add('on'));
  goal.classList.add('look');
  goal.querySelector(`[data-tile="${tile}"]`)?.classList.add('fall');
}
/** Brings the finished picture to the middle of the screen. */
function present() {
  const w = goal.offsetWidth, h = goal.offsetHeight;
  goal.style.setProperty('--s', String(Math.min((innerWidth * 0.8) / w, (innerHeight * 0.7) / h)));
  goal.classList.add('present');
}
/** Sends it to the album button. */
const stow = () => goal.classList.replace('present', 'stow');
export function party() { celebrate(); play.party(); }

interface Parts {
  albums: Albums;
  later: (wait: number, f: () => void) => void;
  /** Turns the scenery under the letters. */
  useTheme: (theme: Theme) => void;
  /** Brings the next task after a finished picture. */
  next: () => void;
}
export function createGoal({ albums, later, useTheme, next }: Parts) {
  let name: string | null = null, album: Album | null = null, solved = 0;
  function show() {
    const c = album?.current;
    goal.className = '';
    goal.hidden = !c;
    if (!name || !album || !c) return;
    const { tasksPerTile } = PICTURE_SIZES[Math.min(c.picture, PICTURE_SIZES.length - 1)]!;
    goal.setAttribute('aria-label', common.tiles(c.uncovered, c.tiles));
    goal.innerHTML = albums.current(name, album) + `<div class="dots">${Array.from({ length: tasksPerTile }, (_, i) => `<i${i < tasksPerTile - c.tasksToNextTile ? ' class="on"' : ''}></i>`).join('')}</div>`;
  }
  function showGarland() {
    const on = solved && solved % TASKS_PER_CELEBRATION === 0 ? TASKS_PER_CELEBRATION : solved % TASKS_PER_CELEBRATION;
    garland.hidden = !!album?.current;
    garland.innerHTML ||= Array.from({ length: TASKS_PER_CELEBRATION }, (_, i) => `<li style="--c:${colorsOf(i)[1]}"></li>`).join('');
    [...garland.children].forEach((li, i) => li.classList.toggle('on', i < on));
  }
  return {
    get album() { return album; },
    /** Tasks finished since the mode began. */
    get solved() { return solved; },
    open(of: string) { name = of; album = albums.open(of); solved = 0; show(); showGarland(); },
    close() { name = null; album = null; show(); },
    /** Counts a finished task and saves it. The tile itself falls a moment later. */
    count(): Step {
      const step = album!.advance();
      solved++;
      albums.save(name!, album!);
      // Remembered now, so the next visit starts in the new theme also when the child leaves during the party.
      const theme = step.picture === undefined ? undefined : albums.themeFrom(name!, step.picture);
      if (theme) albums.chooseTheme(name!, theme);
      if (step.tile === undefined) show();
      showGarland();
      return step;
    },
    /** Goes on after a finished task: its letters stay until `beat` and have left at `gone`. */
    goOn(step: Step, beat: number, gone: number) {
      if (step.picture !== undefined) later(gone, () => this.finishPicture(step.tile!, step.picture!));
      else if (step.tile !== undefined) { later(beat, () => this.uncover(step.tile!)); later(Math.max(gone, beat + 1.3), next); }
      else {
        if (step.celebration) later(beat + 0.2, party);
        later(step.celebration ? beat + 1.8 : gone, next);
      }
    },
    save() { albums.save(name!, album!); },
    uncover(tile: number) { dropTile(tile); play.tile(); later(1.1, show); },
    finishPicture(tile: number, picture: number) {
      const theme = albums.themeFrom(name!, picture), turns = !!theme && theme !== sound.theme;
      present();
      later(0.7, () => { dropTile(tile); play.tile(); });
      later(1.3, party);
      later(5, stow);
      // The scenery changes while the stage is empty, then the game goes on in the new theme.
      if (turns) later(5.2, () => useTheme(theme));
      later(turns ? 6.6 : 5.6, () => { show(); showGarland(); next(); });
    },
  };
}
