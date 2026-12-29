// Starts the game and connects the page with it.
import type { Mode } from '../core/languages.ts';
import type { Theme } from '../core/themes.ts';
import { letterOf } from '../core/input.ts';
import { sound } from '../theatre/index.ts';
import { chooseTheme, openDialog } from './album.ts';
import { createKeys } from './keys.ts';
import { leaveGame, showMenu } from './menu.ts';
import './parent.ts';
import { currentMode, press, startStage, targets, useTheme } from './play.ts';
import { saveSettings, settings } from './storage.ts';
import { ui } from './text.ts';

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
for (const e of document.querySelectorAll<HTMLElement>('[data-ui], [data-ui-label]')) {
  const { ui: text, uiLabel } = e.dataset;
  if (text) e.textContent = String(ui[text as keyof typeof ui]);
  if (uiLabel) e.setAttribute('aria-label', String(ui[uiLabel as keyof typeof ui]));
}

const album = $<HTMLDialogElement>('#album');
addEventListener('keydown', (e) => {
  // Polish letters are typed with AltGr, which some systems report as Ctrl and Alt together.
  const shortcut = (e.ctrlKey || e.altKey || e.metaKey) && !e.getModifierState('AltGraph');
  if (shortcut || e.repeat || document.querySelector('dialog[open]')) return;
  if (e.key === 'Escape') { if (currentMode()) leaveGame(); } else if (letterOf(e.key)) press(e.key);
});
createKeys(press, targets);
$('#home').addEventListener('click', leaveGame);
$('#open-album').addEventListener('click', () => openDialog(currentMode()));
album.addEventListener('click', (e) => {
  const t = e.target as HTMLElement, { mode, theme } = t.closest<HTMLElement>('[data-theme]')?.dataset ?? {};
  if (theme) { if (mode === currentMode()) useTheme(theme as Theme); else chooseTheme(mode as Mode, theme as Theme); }
  if (t === album || t.closest('button')) album.close();
});
function showSound() { sound.on = settings.sound; $('#sound').setAttribute('aria-pressed', String(sound.on)); }
$('#sound').addEventListener('click', () => { settings.sound = !settings.sound; saveSettings(); showSound(); });
showSound();

if (new URLSearchParams(location.search).has('review')) await import('./review.ts');
showMenu();
startStage();
