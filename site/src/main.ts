// Starts the website and connects the page with the game in play.
import { drawing } from '@abc/assets/drawings.ts';
import type { Theme } from '@abc/shared/core/themes.ts';
import { createKeys } from '@abc/shared/page/keys.ts';
import { saveSettings, settings } from '@abc/shared/page/storage.ts';
import { common } from '@abc/shared/page/text.ts';
import { mix, play, sound, start } from '@abc/shared/theatre/index.ts';
import { game } from './games.ts';
import { leaveGame, showMenu, startGame } from './menu.ts';
import './parent.ts';
import { updateTitle } from './title.ts';

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
for (const e of document.querySelectorAll<HTMLElement>('[data-ui], [data-ui-label]')) {
  const { ui: text, uiLabel } = e.dataset;
  if (text) e.textContent = String(common[text as keyof typeof common]);
  if (uiLabel) e.setAttribute('aria-label', String(common[uiLabel as keyof typeof common]));
}
for (const e of document.querySelectorAll<SVGElement>('[data-icon]')) e.outerHTML = drawing(`icons/${e.dataset.icon}`);

addEventListener('keydown', (e) => {
  // Polish letters are typed with AltGr, which some systems report as Ctrl and Alt together.
  const shortcut = (e.ctrlKey || e.altKey || e.metaKey) && !e.getModifierState('AltGraph');
  if (shortcut || e.repeat || document.querySelector('dialog[open]')) return;
  if (e.key === 'Escape') { if (game.mode) leaveGame(); } else game.press(e.key);
});
// Browsers allow sound only after a key or a touch. The first one starts the music.
for (const type of ['keydown', 'click']) addEventListener(type, () => play.unlock());
createKeys((ch) => game.press(ch), () => game.targets());
$('#stage').addEventListener('pointerdown', (e) => { if (game.mode) game.tap?.(e.clientX, e.clientY); });
// A button that was clicked would otherwise take the space bar and Enter from the game.
$('#tools').addEventListener('click', (e) => { if (e.detail) (e.target as HTMLElement).closest('button')?.blur(); });
$('#home').addEventListener('click', leaveGame);

const album = $<HTMLDialogElement>('#album'), zoom = $<HTMLDialogElement>('#zoom');
$('#open-album').addEventListener('click', () => { album.querySelector('div')!.innerHTML = game.albums.draw(game.mode); album.showModal(); });
album.addEventListener('click', (e) => {
  const t = e.target as HTMLElement, { album: name, theme, picture } = t.closest<HTMLElement>('[data-album]')?.dataset ?? {};
  if (picture) { zoom.querySelector('button')!.innerHTML = game.albums.finished(name!, Number(picture)); zoom.showModal(); return; }
  if (theme) { if (name === game.mode) game.useTheme(theme as Theme); else game.albums.chooseTheme(name!, theme as Theme); }
  if (t === album || t.closest('button')) album.close();
});
// The whole enlarged picture is a button, so any touch puts it back.
zoom.addEventListener('click', () => zoom.close());
function showSound() { sound.on = settings.sound; sound.volumes = settings.volumes; mix(); $('#sound').setAttribute('aria-pressed', String(sound.on)); }
$('#sound').addEventListener('click', () => { settings.sound = !settings.sound; saveSettings(); showSound(); });
showSound();

if (new URLSearchParams(location.search).has('review')) {
  const [{ openReview }] = await Promise.all([import('@abc/letters/game/review.ts'), import('@abc/numbers/game/review.ts')]);
  openReview(startGame, leaveGame);
}
showMenu();
start((dt) => { game.update(dt); updateTitle(dt); });
