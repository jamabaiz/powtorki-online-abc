// The way to the page for the parent. It opens from the menu only after a long press, so a child
// does not get there by accident.
import { game } from './games.ts';

const HOLD = 2000;
const button = document.querySelector<HTMLElement>('#open-parent')!, dialog = document.querySelector<HTMLDialogElement>('#parent')!;
let timer = 0, telling = 0;
function hold() { if (timer) return; button.classList.remove('hint'); button.classList.add('holding'); timer = window.setTimeout(() => { release(); game.parent.open(); dialog.querySelector('div')!.replaceWith(game.parent.element); dialog.showModal(); }, HOLD); }
function release(tooSoon = false) {
  if (!timer) return;
  clearTimeout(timer); timer = 0;
  button.classList.remove('holding');
  button.classList.toggle('hint', tooSoon);
  clearTimeout(telling);
  if (tooSoon) telling = window.setTimeout(() => button.classList.remove('hint'), 3000);
}
button.addEventListener('pointerdown', hold);
for (const type of ['pointerup', 'pointercancel', 'pointerleave', 'blur']) button.addEventListener(type, () => release(true));
button.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) hold(); });
button.addEventListener('keyup', () => release(true));
button.addEventListener('contextmenu', (e) => e.preventDefault());
dialog.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('dialog > button')) dialog.close(); });
