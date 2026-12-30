// The play: brings the tasks of a mode on the stage and turns every key into motion and sound.
// What a key means is decided in core/session.ts.
import * as THREE from 'three';
import { loadPicture, partsOf } from '@abc/assets/pictures.ts';
import { voiceId } from '@abc/languages/index.ts';
import { TASKS_PER_CELEBRATION } from '@abc/shared/core/album.ts';
import { deck } from '@abc/shared/core/deck.ts';
import { baseLetter, keyOrder, letterOf, matches } from '@abc/shared/core/input.ts';
import { FIRST_THEME, nextTheme, type Theme } from '@abc/shared/core/themes.ts';
import { fetchFonts, fontNamed } from '@abc/shared/letters/fonts.ts';
import { letterWidth } from '@abc/shared/letters/letter.ts';
import { freeArea, halfway, heightOf } from '@abc/shared/page/area.ts';
import { createGoal, party } from '@abc/shared/page/goal.ts';
import { offerMarks, showKeys } from '@abc/shared/page/keys.ts';
import { settings } from '@abc/shared/page/storage.ts';
import { createVisits } from '@abc/shared/page/visit.ts';
import { voices } from '@abc/shared/page/voices.ts';
import { Actor, CLEARS, EXITS, EXIT_NAMES, FEET, GROUND, LoadedTrain, addToStage, after, burst, colorsOf, cut, ease, evenWidths, frame, lineUp, look, lying, onPhone, paperBalloon, paperBubble, play, polygon, removeFromStage, showScene, slateBalloon, sound, standing, sticker, tween, view, whenResized, type Exit } from '@abc/shared/theatre/index.ts';
import type { Mode } from '../core/modes.ts';
import { createSession, type Session } from '../core/session.ts';
import { tasks } from '../core/tasks.ts';
import { LOOKS, albums } from './modes.ts';
import { choiceFor } from './storage.ts';

let mode: Mode | null = null;
let session: Session;
/** The task on the stage, or null while one leaves and the next one is on its way. */
let round: { id: string; actors: Actor[]; picture?: THREE.Mesh; tall: number; pegs: THREE.Mesh[] } | null = null;
/** The train at the stop, or null while one leaves, and those on their way out. */
let train: LoadedTrain | null = null, leaving: LoadedTrain[] = [];
let floating: { id: string; actor: Actor; balloon: THREE.Group; slot: number; phase: number; age: number }[] = [];
/** Letters of a finished word that still bounce before they leave. */
let finishing: Actor[] = [];
let hue = 0;
let lastExit: Exit | undefined;
const exits = deck(EXIT_NAMES);
const { later, leave: leaveVisit } = createVisits();
const goal = createGoal({ albums, later, useTheme: (theme) => useTheme(theme), next: () => next() });

export const currentMode = () => mode;
/** The letters that a key may type now. */
export const targets = () => (mode === 'balloons' ? floating.map((f) => f.actor.ch) : (round || train) && session.wanted ? [session.wanted] : []);
const wanted = () => (mode === 'balloons' ? floating[0]?.actor.ch : round || train ? session.wanted : null) ?? null;

// ---------- layout ----------
/** The width of the line under a hidden letter, for a letter of size 1. */
const PEG = 0.7;
function layout(text: string, picture: boolean, hidden: boolean) {
  const small = onPhone(), single = text.length === 1;
  // On a phone, letters without a picture stand halfway between the buttons and the keys.
  const floats = small && !picture;
  const height = single ? (standing.matches ? 2.4 : small ? 3.2 : 4.1) : picture ? (lying.matches ? 1.7 : 2.3) : small ? 2.9 : 3.6;
  const line = lineUp(text, height, view.w * (small && text.length < 3 ? 0.74 : 0.88), hidden ? evenWidths(text, PEG) : undefined), up = floats ? Math.max(0, halfway(freeArea()) - (line.head + GROUND) / 2 - FEET * line.size) : 0;
  return { ...line, feet: line.feet + up, head: line.head + up };
}
function place() {
  train?.place(heightOf(freeArea()) * 0.42);
  if (!round) return;
  const { size, feet, head, xs } = layout(round.actors.map((a) => a.ch).join(''), !!round.picture, mode === 'pictures');
  round.actors.forEach((a, i) => a.place(xs[i]!, feet, size));
  round.pegs.forEach((p, i) => { p.position.set(xs[i]!, feet + 0.12, 0); p.scale.set(size * PEG, size * PEG, 1); });
  round.picture?.position.set(0, head + 0.4 + round.tall / 2, 0);
}
whenResized(place);

// ---------- modes ----------
function clear() {
  leaveVisit();
  frame();
  if (round) dismiss(round);
  floating.forEach((f) => f.actor.remove()); floating = [];
  [train, ...leaving].forEach((t) => t?.remove()); train = null; leaving = [];
  round = null;
}
function dismiss({ actors, pegs, picture }: NonNullable<typeof round>) {
  actors.forEach((a) => a.remove()); pegs.forEach(removeFromStage);
  if (picture) removeFromStage(picture);
}

export function stopMode() {
  clear();
  mode = null;
  goal.close(); keyboard();
}
export function startMode(m: Mode) {
  clear();
  mode = m;
  const choice = choiceFor(settings.language), all = tasks(m, settings.language, choice);
  session = createSession(m, settings.language, undefined, choice);
  offerMarks(new Set(all.flatMap((t) => [...t.text]).filter((ch) => ch !== baseLetter(ch))));
  goal.open(m); keyboard();
  balloonTheme = FIRST_THEME;
  const theme = m === 'balloons' ? balloonTheme : albums.themeOf(m);
  sound.theme = theme;
  showScene(LOOKS[m].scene, theme);
  if (m === 'balloons') { fetchFonts(); sendUp(0.7); } else later(0.75, next);
  // A mode has about 200 KB of recordings. A quick child would be ahead of one that loads with its task.
  all.forEach((t) => (t.wagons?.map((ch) => voiceId(settings.language, 'letter', ch)) ?? [t.id]).forEach(voices.load));
  // The other pictures load while the child is busy with the first.
  if (m === 'words' || m === 'pictures') later(2, () => all.forEach((t) => t.picture && partsOf(t.picture).forEach((part) => void loadPicture(part).catch(() => {}))));
}
function next() {
  if (mode === 'train') return nextTrain();
  const task = session.wanted ? session.tasks[0]! : session.next(), hidden = mode === 'pictures', single = task.text.length === 1;
  hue++;
  voices.load(task.id);
  const tall = lying.matches ? 2.1 : 3.1;
  const actors = [...task.text].map((ch, i) => new Actor(ch, hue + i, single || hidden));
  round = { id: task.id, actors, tall, pegs: [], picture: task.picture ? sticker(task.picture, tall) : undefined };
  if (hidden) round.pegs = actors.map(() => { const p = cut(polygon([[-0.5, -0.07], [0.5, -0.07], [0.5, 0.07], [-0.5, 0.07]]), '#ffffff', 0.04); addToStage(p); return p; });
  place();
  if (round.picture) { const p = round.picture; p.scale.setScalar(0.001); tween(0.45, (k) => p.scale.setScalar(Math.max(0.001, ease.back(k))), undefined, 0.1); }
  if (!hidden) actors.forEach((a, i) => a.enter(i * 0.07, i ? 'resting' : 'waiting', a.home.y - GROUND));
  play.rise();
  frame(task.text.length);
  keyboard();
}
function finish() {
  const r = round!;
  round = null;
  const step = goal.count(), word = r.actors.length > 1;
  finishing.push(...r.actors);
  if (word) play.done();
  // The voice beat: the letters stay until the recording has said them.
  const beat = Math.max(r.picture ? 1.25 : word ? 0.7 : 0.12, voices.say(r.id, word ? 0.35 : 0.1));
  if (word) r.actors.forEach((a, i) => { const y = a.home.y; tween(0.42, (k) => { a.home.y = y + Math.sin(k * Math.PI) * 0.35; }, () => { a.home.y = y; }, 0.3 + i * 0.06); });
  if (r.picture) { const p = r.picture; tween(0.5, (k) => { p.scale.setScalar(1 + Math.sin(k * Math.PI) * 0.16); p.rotation.z = Math.sin(k * Math.PI * 2) * 0.07; }, undefined, 0.3); }
  const exit = exits();
  r.actors.forEach((a, i) => after(beat + i * 0.07, () => leave(a, exit)));
  after(beat, () => {
    r.pegs.forEach(removeFromStage);
    if (r.picture) { const p = r.picture; tween(0.25, (k) => p.scale.setScalar(Math.max(0.001, 1 - ease.in(k))), () => removeFromStage(p)); }
  });
  goal.goOn(step, beat, beat + CLEARS[exit] + (r.actors.length - 1) * 0.07);
}
function leave(a: Actor, exit: Exit) { lastExit = exit; a.mood = 'away'; finishing = finishing.filter((b) => b !== a); EXITS[exit](a); }

/** Changes the scenery under the letters. A chosen theme is remembered, except in balloons. */
export function useTheme(theme: Theme) {
  if (mode === 'balloons') return changeBalloons(theme);
  if (!mode || theme === albums.themeOf(mode)) return;
  albums.chooseTheme(mode, theme);
  sound.theme = theme;
  showScene(LOOKS[mode].scene, theme);
}

// ---------- the train ----------
function nextTrain() {
  const { wagons, gaps } = session.wanted ? session.tasks[0]! : session.next();
  hue++;
  train = new LoadedTrain(wagons!, gaps!, hue);
  place();
  train.arrive();
  train.await(session.position);
  keyboard();
}
function pressTrain(t: LoadedTrain, key: string) {
  const result = session.press(key);
  if (result.type === 'miss') { play.miss(); t.miss(session.position); }
  if (result.type !== 'hit') return;
  play.hit(result.index);
  t.hit(result.index);
  if (result.finished) depart(t); else t.await(session.position);
}
/** The wagons say their letters one after another, so the child hears the order. Then the train leaves. */
function depart(t: LoadedTrain) {
  const step = goal.count();
  train = null;
  leaving.push(t);
  later(0.3, play.done);
  let end = 0.5;
  session.tasks[0]!.wagons!.forEach((ch, i) => {
    const id = voiceId(settings.language, 'letter', ch);
    later(end, () => { t.hop(i); voices.say(id, 0); });
    end += Math.max(0.3, voices.length(id) + 0.08);
  });
  const beat = end + 0.1;
  later(beat, () => t.depart());
  later(beat + t.clears + 0.5, () => { t.remove(); leaving = leaving.filter((other) => other !== t); });
  goal.goOn(step, beat, beat + t.clears);
}

// ---------- balloons ----------
/** Balloons have no pictures. They go through all themes, one after each celebration, and start from the first. */
let balloonTheme: Theme = FIRST_THEME;
/** Balloons of one theme. Those that were still to come stay away when the theme changes. */
let wave = 0;
/** Balloons that were sent up and are not on the stage yet. */
let coming = 0;
/** How many hits are missing to the next theme. No more balloons go up than that, so none is left when it comes. */
const left = () => TASKS_PER_CELEBRATION - (goal.solved % TASKS_PER_CELEBRATION);
function sendUp(wait: number) { wave++; coming = 0; for (let i = 0; i < Math.min(session.tasks.length, left()); i++) floatUp(i, wait + i * 0.18); }
/** Balloons that are still in the air, after a theme was chosen by hand, fly away before new ones come. */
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
  showScene(LOOKS.balloons.scene, theme);
  sendUp(1);
  keyboard();
}
function floatUp(slot: number, wait: number, again = false) {
  const mine = wave;
  coming++;
  later(wait, () => {
    if (mine !== wave) return;
    coming--;
    const { id, text: ch } = again ? session.next(slot) : session.tasks[slot]!;
    voices.load(id);
    const size = Math.min(1.35, view.w / 5 / 1.9), { balloons } = look(), dress = { font: fontNamed(balloons.font), finish: balloons.finish }, actor = new Actor(ch, hue++, true, dress);
    // A wide letter is made smaller, so it stays inside its balloon.
    const letterSize = size * Math.min(1, 1.1 / letterWidth(ch, dress.font));
    const balloon = balloons.slate ? slateBalloon(colorsOf(hue + 2)[0], size * 0.96) : balloons.bubble ? paperBubble(size * 1.05) : paperBalloon(colorsOf(hue + 2)[0], size * 0.92);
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
  if (result.type === 'hit') { play.hit(goal.solved); pop(floating.find((f) => f.slot === result.index)!); }
}
function pop(f: (typeof floating)[number]) {
  floating.splice(floating.indexOf(f), 1);
  removeFromStage(f.balloon);
  burst(f.actor.center(), 20, [...colorsOf(hue), '#ffffff'], 8, 0.6, 1);
  voices.say(f.id, 0.1);
  const { exit } = look().balloons;
  leave(f.actor, exit);
  if (goal.count().celebration) { party(); later(2, () => changeBalloons(nextTheme(balloonTheme))); }
  else if (floating.length + coming < left()) floatUp(f.slot, Math.max(0.5, CLEARS[exit]), true);
}

// ---------- keys ----------
export function press(key: string) {
  if (!letterOf(key)) return;
  play.unlock();
  if (mode === 'balloons') pressBalloon(key); else if (train) pressTrain(train, key); else if (round) pressLetter(round, key);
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
  const before = helping;
  helping = !!want && session.hint;
  if (helping && mode === 'pictures') reveal();
  // The wagons jump one after another, so the child looks along the alphabet.
  if (helping && !before && train) { const t = train; t.rows.forEach((_, i) => later(i * 0.4, () => { if (t === train) t.hop(i); })); }
  // Whoever writes words gets to know a real keyboard.
  showKeys(mode && keyOrder(mode === 'words' || mode === 'pictures', settings.keys), want, helping);
}

export function update(dt: number) {
  if (wanted()) { session.wait(dt); if (session.hint !== helping) keyboard(); }
  updateBalloons(dt);
  for (const t of [train, ...leaving]) t?.update(dt);
  for (const a of [...floating.map((f) => f.actor), ...(round?.actors ?? []), ...finishing]) a.update(dt);
}

/** What the review panel and the tests need: a look at the stage and ways to skip ahead. */
export const backstage = {
  wanted, later, leave, next, goal,
  get mode() { return mode; }, get round() { return round; }, get train() { return train; }, get floating() { return floating; },
  get lastExit() { return lastExit; }, get balloonTheme() { return balloonTheme; },
  /** Takes the task off the stage without finishing it. */
  drop(remove = true) { if (round && remove) dismiss(round); round = null; keyboard(); },
};
