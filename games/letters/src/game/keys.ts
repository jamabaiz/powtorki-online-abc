// The keyboard on the screen. On a touch screen it is always there, elsewhere it comes as a hint.
import { lift } from '../theatre/index.ts';

const keys = document.querySelector<HTMLElement>('#keys')!;
const touch = matchMedia('(pointer: coarse)').matches;

export function createKeys(press: (ch: string) => void) {
  // Laid out like a real keyboard. On a phone, where the rows are cut differently, --abc puts them in alphabetical order.
  keys.innerHTML = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'].map((row) => `<div>${[...row].map((c) => `<button data-ch="${c}" style="--abc:${c.charCodeAt(0)}" tabindex="-1">${c}</button>`).join('')}</div>`).join('');
  keys.addEventListener('pointerdown', (e) => { const { ch } = (e.target as HTMLElement).dataset; if (ch) press(ch); });
  if (touch) new ResizeObserver(makeRoom).observe(keys);
}
/** Lifts the stage when keys that stay on the screen would cover the feet of the letters. */
export function makeRoom() { lift(touch && playing ? keys.offsetHeight / innerHeight : 0); }

let playing = false;
/** `help` marks the wanted key. */
export function showKeys(inPlay: boolean, wanted: string | null, help: boolean) {
  if (playing !== inPlay) { playing = inPlay; makeRoom(); }
  keys.classList.toggle('on', inPlay && (touch || help));
  keys.querySelectorAll('button').forEach((b) => b.classList.toggle('next', help && b.dataset.ch === wanted));
}
