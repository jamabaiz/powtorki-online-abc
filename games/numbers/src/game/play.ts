// The play: brings the tasks of a mode on the stage and turns every key and touch into motion and sound.
// What they mean is decided in core/session.ts, and how a task looks in boards.ts.
import { loadPicture, pictureUrl } from '@abc/assets/pictures.ts';
import { baseLetter, keyOrder } from '@abc/shared/core/input.ts';
import type { Theme } from '@abc/shared/core/themes.ts';
import { chooseTheme, themeNow } from '@abc/shared/page/albums.ts';
import { createGoal } from '@abc/shared/page/goal.ts';
import { fillPad, offerMarks, showKeys } from '@abc/shared/page/keys.ts';
import { settings } from '@abc/shared/page/storage.ts';
import { createVisits } from '@abc/shared/page/visit.ts';
import { voices } from '@abc/shared/page/voices.ts';
import { frame, play, showScene, sound, under, whenResized } from '@abc/shared/theatre/index.ts';
import { numberWords, numbers, voiceOf } from '../core/numbers.ts';
import { MOST_FOOD, createSession, type Session } from '../core/session.ts';
import type { Mode } from '../core/tasks.ts';
import { Feed, boardOf, type Board } from './boards.ts';
import { LOOKS, shelf } from './modes.ts';
import { choice } from './storage.ts';
import { ui } from './text.ts';

let mode: Mode | null = null;
let session: Session;
/** The task on the stage, and those that are on their way out. */
let board: Board | null = null, leaving: Board[] = [];
/** The child can act. It is false while a task comes, is counted or leaves. */
let open = false;
let hue = 0;
/** The first picture is still hidden. Until then the game counts one by one and shows the digit keys. */
let beginner = true;
const { later, leave: leaveVisit } = createVisits();
const goal = createGoal({ shelf, later, useTheme: (theme) => useTheme(theme), next: () => next() });

export const currentMode = () => mode;
export const wanted = () => (mode && open ? session.wanted : null);
/** The letters that a key may type now. */
export const targets = () => { const now = wanted(); return now ? [now] : []; };
whenResized(() => board?.fit());

export function stopMode() {
  leaveVisit();
  frame();
  [board, ...leaving].forEach((b) => b?.remove());
  board = null; leaving = []; mode = null; open = false;
  goal.close(); keys();
}
export function startMode(m: Mode) {
  stopMode();
  mode = m;
  session = createSession(m, settings.language, choice, () => beginner);
  offerMarks(new Set(m === 'words' ? numberWords(settings.language).flatMap((word) => [...word]).filter((ch) => ch !== baseLetter(ch)) : []));
  goal.open();
  if (m === 'feed') fillPad(pad(''));
  keys();
  sound.theme = themeNow();
  showScene(LOOKS[m].scene, sound.theme);
  later(0.75, () => bring());
  // Every mode may say any number, and all of them together are small.
  numbers(0, choice.range === 20 ? 20 : 10).forEach((n) => voices.load(voiceOf(settings.language, n)));
}
function next() { session.next(); bring(); }
function bring() {
  const { task } = session;
  hue += 2;
  beginner = !goal.album!.progress.finished.length;
  if (task.mode === 'feed') { fillPad(pad(task.food)); void loadPicture(task.food); }
  board = boardOf(task, { later, hue, beginner, say: (n, wait = 0) => voices.say(voiceOf(settings.language, n), wait), length: (n) => voices.length(voiceOf(settings.language, n)) }, choice.pictures);
  board.fit();
  board.enter();
  open = true;
  shown = 0;
  keys();
}
/** The answer is complete: the board shows that it is right, and the next task comes. */
function finish() {
  const done = board!, step = goal.count(), beat = done.reward();
  open = false;
  keys();
  later(beat, () => {
    board = null;
    leaving.push(done);
    const gone = done.leave();
    // The last letters may still fly when the next task comes.
    later(gone + 1.5, () => { done.remove(); leaving = leaving.filter((b) => b !== done); });
    goal.goOn(step, 0, gone);
  });
}
export function useTheme(theme: Theme) {
  if (!mode || theme === sound.theme) return;
  chooseTheme(theme);
  sound.theme = theme;
  showScene(LOOKS[mode].scene, theme);
}

// ---------- keys and touches ----------
export function press(key: string) {
  play.unlock();
  if (!open || !board) return;
  const result = session.press(key);
  if (result.type === 'hit') {
    if (mode === 'feed') return finish();
    play.hit(result.index);
    board.hit(result.index);
    if (result.finished) finish();
  }
  if (result.type === 'miss') {
    if (board instanceof Feed) { open = false; const time = board.refuse(); later(time, () => { open = true; keys(); }); }
    else { play.miss(); board.miss(session.position); }
  }
  if ((result.type === 'given' || result.type === 'taken') && board instanceof Feed) {
    if (result.type === 'given') play.count(result.given); else play.miss();
    board.give(result.given);
  }
  keys();
}
export function tap(x: number, y: number) {
  play.unlock();
  if (!open || !board) return;
  if (board.given.length) { if (under(x, y, board.given.map((t) => t.mesh)) >= 0) press('Backspace'); return; }
  // While help numbers the things, touches would mix two ways of counting.
  if (beginner && session.hint) return;
  const index = under(x, y, board.things.map((t) => t.mesh));
  if (index >= 0) board.touched(index, session.touch(index));
}

const pad = (food: string) => Array.from({ length: MOST_FOOD }, () => `<button data-ch=" " tabindex="-1" aria-label="${ui.give}">${food && `<img src="${pictureUrl(food)}" alt="" draggable="false">`}</button>`).join('') + `<button data-ch="Enter" tabindex="-1">${ui.ready}</button>`;
/** The step of help that is on the stage. */
let shown = 0;
function keys() {
  const now = wanted(), hint = now ? session.hint : 0;
  if (hint > shown && shown === 0) { if (hint === 1) board!.help(); }
  if (now) shown = hint;
  if (now) board!.await(session.position);
  showKeys(mode && (mode === 'words' ? keyOrder(true, settings.keys) : mode === 'feed' ? 'pad' : 'digits'), now, hint === 2);
  if (mode === 'feed' && session) document.querySelectorAll('#keys .pad [data-ch=" "]').forEach((b, i) => { b.classList.toggle('spent', i < session.given); if (i !== session.given) b.classList.remove('next'); });
}

export function update(dt: number) {
  if (wanted()) { const before = session.hint; session.wait(dt); if (session.hint !== before) keys(); }
  for (const b of [board, ...leaving]) b?.update(dt);
}
/** What the tests need. */
export const backstage = { goal, get session() { return session; }, get board() { return board; }, get open() { return open; } };
