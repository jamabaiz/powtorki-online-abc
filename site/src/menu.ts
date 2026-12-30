// The first screen: a paper ticket for every mode, and the language to learn.
import { flagOf } from '@abc/languages/files.ts';
import { LANGUAGES, PACKS, type Language } from '@abc/languages/index.ts';
import { saveSettings, settings } from '@abc/shared/page/storage.ts';
import { play, sceneSvg } from '@abc/shared/theatre/index.ts';
import { GAMES, choose, game } from './games.ts';
import { hideTitle, showTitle } from './title.ts';
import { update } from './update.ts';

const tabs = document.querySelector<HTMLElement>('#tabs')!;
tabs.innerHTML = GAMES.map(({ name, title, label }) => `<button data-game="${name}" aria-label="${label}">${title}</button>`).join('');
const tickets = document.querySelector<HTMLElement>('#tickets')!, langs = document.querySelector<HTMLElement>('#langs')!;
langs.innerHTML = LANGUAGES.map((language) => `<button data-lang="${language}" aria-label="${PACKS[language].learn}">${flagOf(language)}</button>`).join('');
export function showMenu() {
  const all = game.tickets();
  game.stop();
  document.body.classList.add('in-menu');
  tickets.style.setProperty('--n', String(all.length));
  tickets.classList.toggle('many', all.length > 6);
  tickets.innerHTML = all.map(({ mode, scene, art, label }) => `<button data-mode="${mode}">${sceneSvg(scene)}<span class="art">${art}</span><span class="label">${label}</span></button>`).join('');
  tabs.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.game === game.name)));
  langs.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === settings.language)));
  showTitle(game);
  update();
}
function enter(mode: string) {
  document.body.classList.remove('in-menu');
  hideTitle();
  game.start(mode);
}
// A mode is one step in the history of the browser, so its back button, or the back gesture of a phone, returns to the menu.
export function startGame(mode: string) {
  if (game.mode) history.replaceState({ game: game.name, mode }, ''); else history.pushState({ game: game.name, mode }, '');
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
  // Forward from the menu goes to a mode of either game.
  if (history.state?.game) { game.stop(); choose(history.state.game); }
  const mode = game.tickets().find((t) => t.mode === history.state?.mode)?.mode;
  if (mode) enter(mode); else showMenu();
});
/** After a reload the page shows the menu, while the history is still in a mode. */
if (history.state?.mode) leaveGame();
tickets.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest('button');
  if (b) { play.unlock(); b.blur(); startGame(b.dataset.mode!); }
});
tabs.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest('button');
  if (b && b.dataset.game !== game.name) { choose(b.dataset.game!); showMenu(); }
});
langs.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest('button');
  if (b) { settings.language = b.dataset.lang as Language; saveSettings(); showMenu(); }
});
