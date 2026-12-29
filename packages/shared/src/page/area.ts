// The part of the stage that the hidden picture and the buttons leave free.
import { GROUND, view } from '../theatre/index.ts';

const { max, min } = Math;
/** A part of the stage between two heights. */
export interface Area { left: number; right: number; top: number; bottom: number }
const goal = document.querySelector<HTMLElement>('#goal')!, garland = document.querySelector<HTMLElement>('#progress')!, tools = document.querySelector<HTMLElement>('#tools')!;
const lower = (e: HTMLElement) => (e.offsetParent === null && e.offsetHeight === 0 ? 0 : e.offsetTop + e.offsetHeight);
/** What the hidden picture and the buttons leave free. On a wide screen it is the middle, on a narrow one everything below them. Its middle is the middle of the stage. Without `centred` it is all that lies between them, for a task with something at its side. */
export function freeArea(centred = true): Area {
  const unit = view.h / innerHeight, wide = innerWidth > innerHeight * 1.2;
  const left = wide ? goal.offsetLeft + max(goal.offsetWidth, 116) + 18 : 12, right = wide ? tools.offsetLeft - 18 : innerWidth - 12;
  const top = wide ? 14 : max(lower(goal), lower(tools), lower(garland)) + 12;
  const side = wide && centred ? max(left, innerWidth - right) : 0;
  return { left: (max(left, side) - innerWidth / 2) * unit, right: (min(right, innerWidth - side) - innerWidth / 2) * unit, top: view.h / 2 - view.raised - top * unit, bottom: GROUND };
}
export const widthOf = (a: Area) => a.right - a.left, heightOf = (a: Area) => a.top - a.bottom, middle = (a: Area) => (a.left + a.right) / 2;
/** The height halfway up. */
export const halfway = (a: Area) => (a.top + a.bottom) / 2;
