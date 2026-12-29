// The letters that stand on the stage behind the menu.
import { FIRST_THEME } from '@abc/shared/core/themes.ts';
import { Actor, lineUp, showScene, sound, view, whenResized } from '@abc/shared/theatre/index.ts';
import type { Game } from '@abc/shared/page/game.ts';

let titles: Actor[] = [];
function place() {
  const { size, xs } = lineUp(titles.map((a) => a.ch).join(''), 2.7, view.w * 0.88);
  titles.forEach((a, i) => a.place(xs[i]!, 0.55, size));
}
whenResized(place);
export function showTitle({ title, scene }: Game) {
  hideTitle();
  sound.theme = FIRST_THEME;
  showScene(scene);
  titles = [...title].map((ch, i) => new Actor(ch, [0, 1, 3][i]!));
  place();
  titles.forEach((a, i) => a.enter(0.5 + i * 0.12, 'resting'));
}
export function hideTitle() { titles.forEach((a) => a.remove()); titles = []; }
export const updateTitle = (dt: number) => titles.forEach((a) => a.update(dt));
