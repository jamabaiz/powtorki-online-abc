// The play: brings the tasks of a mode on the stage and turns every key into motion and sound.
// What a key means is decided in core/session.ts.
import * as THREE from 'three';
import { TASKS_PER_CELEBRATION, type Album, type Step } from '../core/album.ts';
import { deck } from '../core/deck.ts';
import { baseLetter, matches } from '../core/input.ts';
import { tasks } from '../core/tasks.ts';
import type { Mode } from '../core/languages.ts';
import { createSession, type Session } from '../core/session.ts';
import { FIRST_THEME, nextTheme, type Theme } from '../core/themes.ts';
import { fetchFonts, fontNamed } from '../letters/fonts.ts';
import { letterReach, letterWidth } from '../letters/letter';
import { loadPicture } from '../pictures/index.ts';
import { Actor, CLEARS, EXITS, EXIT_NAMES, GROUND, addToStage, after, burst, celebrate, colorsOf, cut, ease, frame, look, paperBalloon, paperBubble, play, polygon, removeFromStage, showScene, sound, speak, start, sticker, tween, view, whenResized, type Exit } from '../theatre/index.ts';
import { chooseTheme, dropTile, openAlbum, present, save, showGoal, stow, themeFrom, themeOf } from './album.ts';
import { offerMarks, showKeys } from './keys.ts';
import { choiceFor, settings } from './storage.ts';
import { loadVoice, voiceOf } from '../voice/index.ts';

let mode: Mode | null = null;
let session: Session;
let album: Album | null = null;
/** The task on the stage, or null while one leaves and the next one is on its way. */
let round: { id: string; actors: Actor[]; picture?: THREE.Mesh; tall: number; pegs: THREE.Mesh[] } | null = null;
let titles: Actor[] = [];
let floating: { id: string; actor: Actor; balloon: THREE.Group; slot: number; phase: number; age: number }[] = [];
/** Letters of a finished word that still bounce before they leave. */
let finishing: Actor[] = [];
let solved = 0, hue = 0, visit = 0;
let lastExit: Exit | undefined;
const exits = deck(EXIT_NAMES);

export const currentMode = () => mode;
/** The letters that a key may type now. */
export const targets = () => (mode === 'balloons' ? floating.map((f) => f.actor.ch) : round && session.wanted ? [session.wanted] : []);
const wanted = () => (mode === 'balloons' ? floating[0]?.actor.ch : round && session.wanted) ?? null;

// ---------- layout ----------
/** On a phone the letters are close to the eyes, so they need less of the screen. The same sizes as in style.css. */
const lying = matchMedia('(max-height: 480px) and (orientation: landscape)');
const standing = matchMedia('(max-width: 600px) and (orientation: portrait)');
function layout(text: string, picture: boolean) {
  const widths = [...text].map((ch) => letterWidth(ch)), gap = 0.24;
  const total = widths.reduce((a, b) => a + b, 0) + gap * (text.length - 1);
  const reach = [...text].map((ch) => letterReach(ch)), above = Math.max(...reach.map((r) => r.above)), below = Math.max(...reach.map((r) => r.below));
  // With its marks a letter is as tall as a plain one, so it stays clear of the buttons and of the picture.
  const small = lying.matches || standing.matches, single = text.length === 1;
  const height = single ? (standing.matches ? 2.4 : small ? 3.2 : 4.1) : picture ? (lying.matches ? 1.7 : 2.3) : small ? 2.9 : 3.6;
  const size = Math.min(height / (1 + above + below), (view.w * (small && text.length < 3 ? 0.74 : 0.88)) / (total + 0.1));
  let x = (-total * size) / 2;
  // The tail of Ą would hide behind the strip, so the whole word stands higher.
  return { size, feet: GROUND + below * size, head: GROUND + (1 + above + below) * size, xs: widths.map((w) => { const c = x + (w * size) / 2; x += (w + gap) * size; return c; }) };
}
function place() {
  titles.forEach((a, i) => { const { size, xs } = layout('ABC', false); const s = Math.min(size, 2.7); a.place((xs[i]! / size) * s, 0.55, s); });
  if (!round) return;
  const { size, feet, head, xs } = layout(round.actors.map((a) => a.ch).join(''), !!round.picture);
  round.actors.forEach((a, i) => a.place(xs[i]!, feet, size));
  round.pegs.forEach((p, i) => { p.position.set(xs[i]!, feet + 0.12, 0); p.scale.set(size * 0.5, size * 0.5, 1); });
  round.picture?.position.set(0, head + 0.4 + round.tall / 2, 0);
}
whenResized(place);

// ---------- modes ----------
function clear() {
  visit++;
  frame();
  titles.forEach((a) => a.remove()); titles = [];
  if (round) dismiss(round);
  floating.forEach((f) => f.actor.remove()); floating = [];
  round = null;
}
function dismiss({ actors, pegs, picture }: NonNullable<typeof round>) {
  actors.forEach((a) => a.remove()); pegs.forEach(removeFromStage);
  if (picture) removeFromStage(picture);
}
/** Runs later only if the child has not left the mode meanwhile. */
const later = (wait: number, f: () => void) => { const v = visit; after(wait, () => { if (v === visit) f(); }); };

export function showTitle() {
  clear();
  mode = null; album = null;
  showGoal(null, null); keyboard();
  sound.theme = FIRST_THEME;
  showScene('letters');
  titles = [...'ABC'].map((ch, i) => new Actor(ch, [0, 1, 3][i]!));
  place();
  titles.forEach((a, i) => a.enter(0.5 + i * 0.12, 'resting'));
}
export function startMode(m: Mode) {
  clear();
  mode = m; solved = 0;
  const choice = choiceFor(settings.language), all = tasks(m, settings.language, choice);
  session = createSession(m, settings.language, undefined, choice);
  offerMarks(new Set(all.flatMap((t) => [...t.text]).filter((ch) => ch !== baseLetter(ch))));
  album = openAlbum(m);
  showGoal(m, album); progress(); keyboard();
  balloonTheme = FIRST_THEME;
  const theme = m === 'balloons' ? balloonTheme : themeOf(m);
  sound.theme = theme;
  showScene(m, theme);
  if (m === 'balloons') { fetchFonts(); sendUp(0.7); } else later(0.75, next);
  // A mode has about 200 KB of recordings. A quick child would be ahead of one that loads with its task.
  all.forEach((t) => loadVoice(t.id));
  // The other pictures load while the child is busy with the first.
  if (m === 'words' || m === 'pictures') later(2, () => all.forEach((t) => t.picture && void loadPicture(t.picture).catch(() => {})));
}
function next() {
  const task = session.wanted ? session.tasks[0]! : session.next(), hidden = mode === 'pictures', single = task.text.length === 1;
  hue++;
  loadVoice(task.id);
  const tall = lying.matches ? 2.1 : 3.1;
  const actors = [...task.text].map((ch, i) => new Actor(ch, hue + i, single || hidden));
  round = { id: task.id, actors, tall, pegs: [], picture: task.picture ? sticker(task.picture, tall) : undefined };
  if (hidden) round.pegs = actors.map(() => { const p = cut(polygon([[-0.7, -0.1], [0.7, -0.1], [0.7, 0.1], [-0.7, 0.1]]), '#ffffff', 0.04); addToStage(p); return p; });
  place();
  if (round.picture) { const p = round.picture; p.scale.setScalar(0.001); tween(0.45, (k) => p.scale.setScalar(Math.max(0.001, ease.back(k))), undefined, 0.1); }
  if (!hidden) actors.forEach((a, i) => a.enter(i * 0.07, i ? 'resting' : 'waiting'));
  play.rise();
  frame(task.text.length);
  keyboard();
}
function finish() {
  const r = round!;
  round = null;
  solved++;
  const step = count(), word = r.actors.length > 1;
  finishing.push(...r.actors);
  if (word) play.done();
  // The voice beat: the letters stay until the recording has said them.
  const beat = Math.max(r.picture ? 1.25 : word ? 0.7 : 0.12, say(r.id, word ? 0.35 : 0.1));
  if (word) r.actors.forEach((a, i) => { const y = a.home.y; tween(0.42, (k) => { a.home.y = y + Math.sin(k * Math.PI) * 0.35; }, () => { a.home.y = y; }, 0.3 + i * 0.06); });
  if (r.picture) { const p = r.picture; tween(0.5, (k) => { p.scale.setScalar(1 + Math.sin(k * Math.PI) * 0.16); p.rotation.z = Math.sin(k * Math.PI * 2) * 0.07; }, undefined, 0.3); }
  const exit = exits();
  r.actors.forEach((a, i) => after(beat + i * 0.07, () => leave(a, exit)));
  after(beat, () => {
    r.pegs.forEach(removeFromStage);
    if (r.picture) { const p = r.picture; tween(0.25, (k) => p.scale.setScalar(Math.max(0.001, 1 - ease.in(k))), () => removeFromStage(p)); }
  });
  const gone = beat + CLEARS[exit] + (r.actors.length - 1) * 0.07;
  if (step.picture !== undefined) later(gone, () => finishPicture(step.tile!, step.picture!));
  else if (step.tile !== undefined) { later(beat, () => uncover(step.tile!)); later(Math.max(gone, beat + 1.3), next); }
  else {
    if (step.celebration) later(beat + 0.2, party);
    later(step.celebration ? beat + 1.8 : gone, next);
  }
}
/** Says a task and returns the seconds until its end. Without a sound there is nothing to wait for. */
function say(id: string, wait: number) {
  const voice = voiceOf(id);
  if (!voice || !sound.on) return 0;
  speak(voice, wait);
  return wait + voice.duration;
}
function leave(a: Actor, exit: Exit) { lastExit = exit; a.mood = 'away'; finishing = finishing.filter((b) => b !== a); EXITS[exit](a); }

// ---------- the goal ----------
export function party() { celebrate(); play.party(); }
/** Counts a finished task and saves it. The tile itself falls a moment later. */
function count(): Step {
  const step = album!.advance();
  save(mode!, album!);
  if (step.tile === undefined) showGoal(mode, album);
  progress();
  return step;
}
function uncover(tile: number) { dropTile(tile); play.tile(); later(1.1, () => showGoal(mode, album)); }
/** Changes the scenery under the letters. A chosen theme is remembered, except in balloons. */
export function useTheme(theme: Theme) {
  if (mode === 'balloons') return changeBalloons(theme);
  if (!mode || theme === themeOf(mode)) return;
  chooseTheme(mode, theme);
  sound.theme = theme;
  showScene(mode, theme);
}
function finishPicture(tile: number, picture: number) {
  const theme = themeFrom(mode!, picture), turns = !!theme && theme !== themeOf(mode!);
  present();
  later(0.7, () => { dropTile(tile); play.tile(); });
  later(1.3, party);
  later(5, stow);
  // The scenery changes while the stage is empty, then the game goes on in the new theme.
  if (turns) later(5.2, () => useTheme(theme));
  later(turns ? 6.6 : 5.6, () => { showGoal(mode, album); progress(); next(); });
}
/** The garland at the top, for modes without a picture. */
function progress() {
  const on = solved && solved % TASKS_PER_CELEBRATION === 0 ? TASKS_PER_CELEBRATION : solved % TASKS_PER_CELEBRATION, list = document.querySelector<HTMLElement>('#progress')!;
  list.hidden = !!album?.current;
  list.innerHTML ||= Array.from({ length: TASKS_PER_CELEBRATION }, (_, i) => `<li style="--c:${colorsOf(i)[1]}"></li>`).join('');
  [...list.children].forEach((li, i) => li.classList.toggle('on', i < on));
}

// ---------- balloons ----------
/** Balloons have no pictures. They go through all themes, one after each celebration, and start from the first. */
let balloonTheme: Theme = FIRST_THEME;
/** Balloons of one theme. Those that were still to come stay away when the theme changes. */
let wave = 0;
function sendUp(wait: number) { wave++; for (let i = 0; i < session.tasks.length; i++) floatUp(i, wait + i * 0.18); }
/** The old balloons fly away before new ones come, so one look is on stage at a time. */
function changeBalloons(theme: Theme) {
  balloonTheme = theme;
  for (const { actor } of floating) {
    const { x, y } = actor.home;
    actor.mood = 'away';
    tween(1, (k) => actor.root.position.set(x, y + 9 * ease.in(k), 0), () => actor.remove());
  }
  floating = [];
  session = createSession('balloons', settings.language, undefined, choiceFor(settings.language));
  sound.theme = theme;
  showScene('balloons', theme);
  sendUp(1);
  keyboard();
}
function floatUp(slot: number, wait: number, again = false) {
  const mine = wave;
  later(wait, () => {
    if (mine !== wave) return;
    const { id, text: ch } = again ? session.next(slot) : session.tasks[slot]!;
    loadVoice(id);
    const size = Math.min(1.35, view.w / 5 / 1.9), { balloons } = look(), dress = { font: fontNamed(balloons.font), finish: balloons.finish }, actor = new Actor(ch, hue++, true, dress);
    // A wide letter is made smaller, so it stays inside its balloon.
    const letterSize = size * Math.min(1, 1.1 / letterWidth(ch, dress.font));
    const balloon = balloons.bubble ? paperBubble(size * 1.05) : paperBalloon(colorsOf(hue + 2)[0], size * 0.92);
    balloon.position.set(0, letterSize * 0.55, -0.3);
    actor.root.add(balloon);
    actor.place(0, -7, letterSize);
    actor.root.visible = true;
    actor.mood = 'resting';
    floating.push({ id, actor, balloon, slot, phase: Math.random() * 6, age: 0 });
    keyboard();
  });
}
let sway = 1;
function updateBalloons(dt: number) {
  const { balloons: float } = look();
  // Changes gently, so letters in the air do not jump when the theme does.
  sway += (float.sway - sway) * (1 - Math.exp(-dt * 1.5));
  for (const f of floating) {
    f.age += dt; f.phase += dt * float.pace;
    const rise = ease.out(Math.min(1, f.age / 1.6)), target = [0.6, -0.7, 1.4, -0.4, 0.9][f.slot]!;
    f.actor.home.set((f.slot - (session.tasks.length - 1) / 2) * (view.w / 5.3) + Math.sin(f.phase * 0.5) * 0.15 * sway, -7 + (7 + target) * rise + Math.sin(f.phase * 0.8) * 0.18 * sway, 0);
    f.actor.root.rotation.z = Math.sin(f.phase * 0.7) * 0.05 * sway;
  }
}
function pressBalloon(ch: string) {
  const seen = (slot: number) => floating.some((f) => f.slot === slot && f.age > 0.3);
  // The letter of a balloon that has just burst or is still on its way is neither right nor wrong.
  const waiting = session.tasks.some((t, slot) => !seen(slot) && matches(t.text, ch)), here = session.tasks.some((t, slot) => seen(slot) && t.text === ch.toUpperCase());
  if (!floating.length || (waiting && !here)) return;
  const result = session.press(ch);
  if (result.type === 'miss') { play.miss(); floating.forEach((b) => b.actor.miss()); }
  if (result.type === 'hit') { play.hit(solved); pop(floating.find((f) => f.slot === result.index)!); }
}
function pop(f: (typeof floating)[number]) {
  floating.splice(floating.indexOf(f), 1);
  removeFromStage(f.balloon);
  burst(f.actor.center(), 20, [...colorsOf(hue), '#ffffff'], 8, 0.6, 1);
  say(f.id, 0.1);
  const { exit } = look().balloons;
  leave(f.actor, exit);
  solved++;
  if (count().celebration) { party(); later(2, () => changeBalloons(nextTheme(balloonTheme))); }
  floatUp(f.slot, Math.max(0.5, CLEARS[exit]), true);
}

// ---------- keys ----------
export function press(key: string) {
  play.unlock();
  if (mode === 'balloons') pressBalloon(key); else if (round) pressLetter(round, key);
  keyboard();
}
function pressLetter({ actors, pegs }: NonNullable<typeof round>, key: string) {
  const result = session.press(key);
  if (result.type === 'miss') { play.miss(); actors[session.position]!.miss(); }
  if (result.type !== 'hit') return;
  const a = actors[result.index]!, hidden = mode === 'pictures';
  play.hit(result.index);
  if (hidden) {
    removeFromStage(pegs[result.index]!);
    if (a.root.visible) a.fill(); else { a.enter(0, 'resting'); burst(a.center(), 8, colorsOf(a.color), 5, 0.5); }
  } else if (actors.length > 1) a.fill();
  if (result.finished) finish(); else if (!hidden) actors[session.position]!.mood = 'waiting';
}
/** Pictures mode: help shows the next letter unpainted. */
function reveal() {
  const a = round?.actors[session.position];
  if (!a || a.root.visible) return;
  a.blank(); a.enter(0, 'waiting');
}
let helping = false;
function keyboard() {
  const want = wanted();
  helping = !!want && session.hint;
  if (helping && mode === 'pictures') reveal();
  showKeys(mode, want, helping);
}

export function startStage() {
  start((dt) => {
    if (wanted()) { session.wait(dt); if (session.hint !== helping) keyboard(); }
    updateBalloons(dt);
    for (const a of [...titles, ...floating.map((f) => f.actor), ...(round?.actors ?? []), ...finishing]) a.update(dt);
  });
}

/** What the review panel and the tests need: a look at the stage and ways to skip ahead. */
export const backstage = {
  wanted, later, leave, next, uncover, finishPicture,
  get mode() { return mode; }, get album() { return album; }, get round() { return round; }, get floating() { return floating; },
  get solved() { return solved; }, get lastExit() { return lastExit; }, get balloonTheme() { return balloonTheme; },
  save: () => save(mode!, album!),
  /** Takes the task off the stage without finishing it. */
  drop(remove = true) { if (round && remove) dismiss(round); round = null; keyboard(); },
};
