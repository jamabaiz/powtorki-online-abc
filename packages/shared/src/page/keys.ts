// The keyboard on the screen. On a touch screen it is always there, elsewhere it comes as a hint.
import { baseLetter } from '../core/input.ts';
import { flatLetter } from '../letters/flat.ts';
import { lift } from '../theatre/index.ts';

const keys = document.querySelector<HTMLElement>('#keys')!;
const touch = matchMedia('(pointer: coarse)').matches;
/** How long a finger rests on A until Ą opens above it. */
const HOLD = 350;

/** `targets` are the letters that count now. */
export function createKeys(press: (ch: string) => void, targets: () => string[]) {
  // Laid out like a real keyboard. --abc puts the keys in alphabetical order, where the style sheet cuts the rows differently.
  keys.innerHTML = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'].map((row) => `<div class="letters">${[...row].map((c) => `<button data-ch="${c}" style="--abc:${c.charCodeAt(0)}" tabindex="-1">${c}</button>`).join('')}</div>`).join('')
    + `<div class="digits">${[...'1234567890'].map((c) => `<button data-ch="${c}" tabindex="-1">${c}</button>`).join('')}</div><div class="pad"></div>`;
  let held: { pointer: number; ch: string; timer: number } | null = null, choice: HTMLElement | null = null;
  const close = () => { choice?.remove(); choice = null; };
  const letGo = () => { clearTimeout(held?.timer); held = null; };

  keys.addEventListener('pointerdown', (e) => {
    const key = (e.target as HTMLElement).closest<HTMLElement>('button'), ch = key?.dataset.ch;
    close();
    if (!key || !ch) return;
    letGo();
    const now = targets(), marks = [...offered].filter((mark) => baseLetter(mark) === ch);
    // A key answers at once, unless the finger may be on its way to Ą.
    if (ch !== baseLetter(ch) || now.includes(ch) || !now.some((t) => marks.includes(t))) return press(ch);
    held = { pointer: e.pointerId, ch, timer: window.setTimeout(() => {
      choice = open(key, marks);
      // With one letter to choose there is nothing left to do. Z has two, so it waits for a finger.
      if (marks.length === 1) { held = null; press(marks[0]!); setTimeout(close, 500); }
    }, HOLD) };
  });
  addEventListener('pointerup', (e) => {
    if (held?.pointer !== e.pointerId) return;
    const { ch } = held;
    letGo();
    if (!choice) return press(ch);
    const over = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('.marks button');
    if (over) { press(over.dataset.ch!); close(); }
  });
  addEventListener('pointercancel', (e) => { if (held?.pointer === e.pointerId) { letGo(); close(); } });
  keys.addEventListener('contextmenu', (e) => e.preventDefault());
  new ResizeObserver(makeRoom).observe(keys);
}
/** Opens the letters with marks above their key. */
function open(key: HTMLElement, marks: string[]) {
  const box = document.createElement('span'), at = key.getBoundingClientRect(), all = keys.getBoundingClientRect();
  box.className = 'marks';
  box.innerHTML = marks.map((ch) => `<button data-ch="${ch}" tabindex="-1" aria-label="${ch}">${flatLetter(ch)}</button>`).join('');
  keys.append(box);
  const half = box.offsetWidth / 2;
  box.style.left = `${Math.min(all.width - half - 4, Math.max(half + 4, at.left + at.width / 2 - all.left))}px`;
  box.style.top = `${at.top - all.top}px`;
  return box;
}

let offered: ReadonlySet<string> = new Set();
/** The letters with marks that occur in this mode. Their keys show them in the corner. */
export function offerMarks(marks: ReadonlySet<string>) {
  offered = marks;
  keys.querySelectorAll<HTMLElement>('.letters button').forEach((b) => {
    const mine = [...marks].filter((mark) => baseLetter(mark) === b.dataset.ch);
    b.innerHTML = b.dataset.ch + (mine.length ? `<small>${mine.map(flatLetter).join('')}</small>` : '');
  });
}
/** Lifts the stage when keys that stay on the screen would cover the feet of the letters. */
/** Numbers stand close to their keys. Letters keep some room. */
export function makeRoom() { lift(playing && staying() ? keys.offsetHeight / innerHeight : 0, ['digits', 'pad'].includes(keys.dataset.order!)); }
const staying = () => touch || keys.dataset.order === 'pad';
/** Fills the pad, which a game has in place of a keyboard. A button with `data-ch` acts as that key. */
export function fillPad(html: string) { keys.querySelector('.pad')!.innerHTML = html; makeRoom(); }

let playing = false;
export type Keys = 'abc' | 'qwerty' | 'digits' | 'pad';
/** Shows these keys, or hides them all. `help` marks the wanted key. */
export function showKeys(order: Keys | null, wanted: string | null, help: boolean) {
  const inPlay = !!order;
  // Without a touch screen the keys only show where to look on the real keyboard.
  const now = order && (touch || order !== 'abc' ? order : 'qwerty'), changed = playing !== inPlay || (now && now !== keys.dataset.order);
  if (now) keys.dataset.order = now;
  playing = inPlay;
  if (changed) makeRoom();
  keys.classList.toggle('on', inPlay && (staying() || help));
  keys.querySelectorAll<HTMLElement>('div button').forEach((b) => b.classList.toggle('next', help && !!wanted && b.dataset.ch === baseLetter(wanted)));
}
