// The first screen: a paper ticket for every mode, and the language to learn.
import { PACKS, type Language, type Mode } from '../core/languages.ts';
import { SCENES, play, sceneSvg } from '../theatre/index.ts';
import { pictureUrl } from '../pictures/index.ts';
import { showTitle, startMode } from './play.ts';
import { saveSettings, settings } from './storage.ts';
import { ui } from './text.ts';

const tickets = document.querySelector<HTMLElement>('#tickets')!, langs = document.querySelector<HTMLElement>('#langs')!;
const picture = (emoji: string, big = false) => `<img src="${pictureUrl(emoji)}" alt=""${big ? ' class="big"' : ''}>`;
const ART: Record<Mode, (l: Language) => string> = {
  letters: () => '<b class="big">A</b>',
  syllables: () => '<b class="pair">MA</b>',
  words: (l) => `${picture('🐱')}<b>${l === 'pl' ? 'KOT' : 'CAT'}</b>`,
  pictures: () => `${picture('🐱', true)}<span class="pegs"><u></u><u></u><u></u></span>`,
  balloons: () => picture('🎈', true),
};
export function showMenu() {
  const { language } = settings, { modes } = PACKS[language];
  document.body.classList.add('in-menu');
  tickets.style.setProperty('--n', String(modes.length));
  tickets.innerHTML = modes.map((m) => `<button data-mode="${m}">${sceneSvg(SCENES[m])}<span class="art">${ART[m](language)}</span><span class="label">${ui.modes[m]}</span></button>`).join('');
  langs.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === language)));
  showTitle();
}
export function startGame(mode: Mode) {
  document.body.classList.remove('in-menu');
  startMode(mode);
}
tickets.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest('button');
  if (b) { play.unlock(); b.blur(); startGame(b.dataset.mode as Mode); }
});
langs.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest('button');
  if (b) { settings.language = b.dataset.lang as Language; saveSettings(); showMenu(); }
});
