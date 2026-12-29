// The way to the page for the parent. It opens from the menu only after a long press, so a child
// does not get there by accident.
import { saveSettings, settings } from '@abc/shared/page/storage.ts';
import { common, smallPrint } from '@abc/shared/page/text.ts';
import { CHANNELS, mix, play, type Channel } from '@abc/shared/theatre/index.ts';
import { game } from './games.ts';

const HOLD = 2000;
const button = document.querySelector<HTMLElement>('#open-parent')!, dialog = document.querySelector<HTMLDialogElement>('#parent')!;
/** The volumes hold for all games, so they are the same on every page, as are the last lines. */
const volumes = document.createElement('div');
volumes.innerHTML = `<section><h3>${common.volume}</h3>${CHANNELS.map((channel) => `<label>${common.volumes[channel]}<input type="range" name="${channel}" min="0" max="1" step="0.05"><output></output></label>`).join('')}<p>${common.volumeInfo}</p></section>${smallPrint()}`;
const sliders = volumes.querySelectorAll('input');
function showVolumes() { for (const s of sliders) { const volume = settings.volumes[s.name as Channel]; s.value = String(volume); s.nextElementSibling!.textContent = `${Math.round(volume * 100)}%`; } }
volumes.addEventListener('input', (e) => { const s = e.target as HTMLInputElement; settings.volumes[s.name as Channel] = Number(s.value); mix(); showVolumes(); });
// The music plays all the time. The others are heard once the slider is let go.
volumes.addEventListener('change', (e) => { saveSettings(); play.unlock(); const { name } = e.target as HTMLInputElement; if (name === 'effects') play.hit(2); if (name === 'voice') game.say(); });
let timer = 0, telling = 0;
function hold() { if (timer) return; button.classList.remove('hint'); button.classList.add('holding'); timer = window.setTimeout(() => { release(); open(); }, HOLD); }
function open() {
  game.parent.open();
  dialog.querySelector('div')!.replaceWith(game.parent.element);
  dialog.append(volumes);
  showVolumes();
  dialog.showModal();
}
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
