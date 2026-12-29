// The letters that stand on the stage behind the menu.
import { FIRST_THEME } from '@abc/shared/core/themes.ts';
import { Actor, lineUp, showScene, sound, view, whenResized } from '@abc/shared/theatre/index.ts';
import type { Game } from '@abc/shared/page/game.ts';

const [tabs, menu, tickets] = ['#tabs', '#menu', '#tickets'].map((s) => document.querySelector<HTMLElement>(s)!) as [HTMLElement, HTMLElement, HTMLElement];
let titles: Actor[] = [];
function place() {
  // Between the tabs and the tickets.
  const height = (px: number) => view.h / 2 - (px / innerHeight) * view.h, upper = height(tabs.offsetTop + tabs.offsetHeight) - 0.15, feet = Math.max(0.55, height(menu.offsetTop + tickets.offsetTop) + 0.2);
  const { size, xs } = lineUp(titles.map((a) => a.ch).join(''), Math.min(2.7, upper - feet), view.w * 0.88);
  titles.forEach((a, i) => a.place(xs[i]!, feet, size));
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
