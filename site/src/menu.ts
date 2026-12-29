// The first screen: a paper ticket for every mode, and the language to learn.
import type { Language } from '@abc/shared/core/languages.ts';
import { saveSettings, settings } from '@abc/shared/page/storage.ts';
import { SCENES, play, sceneSvg } from '@abc/shared/theatre/index.ts';
import { game } from './games.ts';
import { hideTitle, showTitle } from './title.ts';

const tickets = document.querySelector<HTMLElement>('#tickets')!, langs = document.querySelector<HTMLElement>('#langs')!;
export function showMenu() {
  const all = game.tickets();
  game.stop();
  document.body.classList.add('in-menu');
  tickets.style.setProperty('--n', String(all.length));
  tickets.innerHTML = all.map(({ mode, scene, art, label }) => `<button data-mode="${mode}">${sceneSvg(SCENES[scene])}<span class="art">${art}</span><span class="label">${label}</span></button>`).join('');
  langs.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === settings.language)));
  showTitle(game);
}
function enter(mode: string) {
  document.body.classList.remove('in-menu');
  hideTitle();
  game.start(mode);
}
// A mode is one step in the history of the browser, so its back button, or the back gesture of a phone, returns to the menu.
export function startGame(mode: string) {
  if (game.mode) history.replaceState({ mode }, ''); else history.pushState({ mode }, '');
  enter(mode);
}
let leaving = false;
/** Goes back in the history, so the way out of a mode does not grow with every visit to the menu. */
export function leaveGame() {
  if (!history.state?.mode) return showMenu();
  if (!leaving) history.back();
  leaving = true;
}
addEventListener('popstate', () => {
  leaving = false;
  document.querySelectorAll<HTMLDialogElement>('dialog[open]').forEach((d) => d.close());
  const mode = game.tickets().find((t) => t.mode === history.state?.mode)?.mode;
  if (mode) enter(mode); else showMenu();
});
/** After a reload the page shows the menu, while the history is still in a mode. */
if (history.state?.mode) leaveGame();
tickets.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest('button');
  if (b) { play.unlock(); b.blur(); startGame(b.dataset.mode!); }
});
langs.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest('button');
  if (b) { settings.language = b.dataset.lang as Language; saveSettings(); showMenu(); }
});
