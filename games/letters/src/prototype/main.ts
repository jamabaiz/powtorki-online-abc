import * as THREE from 'three';
import { deck } from '../core/deck.ts';
import { PACKS, type Language as Lang, type Mode } from '../core/languages.ts';
import { tasks, type Task } from '../core/tasks.ts';
import { letterWidth } from '../letters/letter';
import { fetchFonts, fontNamed } from '../letters/fonts.ts';
import { Actor, CLEARS, EXITS, EXIT_NAMES, GROUND, SCENES, addToStage, after, burst, celebrate, colorsOf, cut, ease, frame, look, paperBalloon, paperBubble, pieces, play, polygon, removeFromStage, sceneSvg, screenX, showScene, sound, stageInfo, start, sticker, tween, view, whenResized, type Exit } from '../theatre/index.ts';
import { chooseTheme, themeFrom, themeOf, dropTile, forget, openAlbum, openDialog, present, save, showGoal, stow } from './album';
import { TASKS_PER_CELEBRATION, type Album, type Step } from '../core/album.ts';
import { FIRST_THEME, THEMES, nextTheme, type Theme } from '../core/themes.ts';
import { ui } from './ui';

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
const EXAMPLES: Record<Mode, (l: Lang) => string> = {
  letters: () => '<b class="big">A</b>',
  syllables: () => '<b class="pair">MA</b>',
  words: (l) => `<i>🐱</i><b>${l === 'pl' ? 'KOT' : 'CAT'}</b>`,
  pictures: () => '<i class="big">🐱</i><span class="pegs"><u></u><u></u><u></u></span>',
  balloons: () => '<i class="big">🎈</i>',
};
for (const e of document.querySelectorAll<HTMLElement>('[data-ui], [data-ui-label]')) {
  const { ui: text, uiLabel } = e.dataset;
  if (text) e.textContent = String(ui[text as keyof typeof ui]);
  if (uiLabel) e.setAttribute('aria-label', String(ui[uiLabel as keyof typeof ui]));
}
const HINT_AFTER = 6;

let lang: Lang = 'pl';
let mode: Mode | null = null;
let draw: () => Task = () => ({ id: '', text: 'A' });
let round: { task: Task; at: number; actors: Actor[]; picture?: THREE.Mesh; pegs: THREE.Mesh[] } | null = null;
let album: Album | null = null;
let titles: Actor[] = [];
let floating: { actor: Actor; balloon: THREE.Group; slot: number; phase: number; age: number }[] = [];
/** Letters of a finished word that still bounce before they leave. */
let finishing: Actor[] = [];
let quiet = 0, misses = 0, solved = 0, hue = 0, session = 0;
let exits = deck(EXIT_NAMES);
const touch = matchMedia('(pointer: coarse)').matches;

// ---------- layout ----------
function layout(text: string, picture: boolean) {
  const widths = [...text].map((ch) => letterWidth(ch)), gap = 0.24;
  const total = widths.reduce((a, b) => a + b, 0) + gap * (text.length - 1);
  const size = Math.min(text.length === 1 ? 4.1 : picture ? 2.3 : 3.6, (view.w * 0.88) / (total + 0.1));
  let x = (-total * size) / 2;
  return { size, xs: widths.map((w) => { const c = x + (w * size) / 2; x += (w + gap) * size; return c; }) };
}
function place() {
  titles.forEach((a, i) => { const { size, xs } = layout('ABC', false); const s = Math.min(size, 2.7); a.place((xs[i]! / size) * s, 0.55, s); });
  if (!round) return;
  const { size, xs } = layout(round.task.text, !!round.task.picture);
  round.actors.forEach((a, i) => a.place(xs[i]!, GROUND, size));
  round.pegs.forEach((p, i) => { p.position.set(xs[i]!, GROUND + 0.12, 0); p.scale.set(size * 0.5, size * 0.5, 1); });
  round.picture?.position.set(0, GROUND + size + 1.95, 0);
}
whenResized(place);

// ---------- rounds ----------
function clear() {
  session++;
  frame();
  titles.forEach((a) => a.remove()); titles = [];
  round?.actors.forEach((a) => a.remove()); round?.pegs.forEach(removeFromStage);
  if (round?.picture) removeFromStage(round.picture);
  floating.forEach((f) => f.actor.remove()); floating = [];
  round = null;
}
/** Runs later only if the child has not left the mode meanwhile. */
const later = (wait: number, f: () => void) => { const s = session; after(wait, () => { if (s === session) f(); }); };

function menu() {
  clear();
  mode = null; album = null; showGoal(null, null);
  document.body.classList.add('in-menu');
  $('#tickets').style.setProperty('--n', String(PACKS[lang].modes.length));
  $('#tickets').innerHTML = PACKS[lang].modes.map((m) => `<button data-mode="${m}">${sceneSvg(SCENES[m])}<span class="art">${EXAMPLES[m](lang)}</span><span class="label">${ui.modes[m]}</span></button>`).join('');
  document.querySelectorAll<HTMLButtonElement>('#langs button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
  sound.theme = 'pastoral';
  showScene('letters');
  titles = [...'ABC'].map((ch, i) => new Actor(ch, [0, 1, 3][i]!));
  place();
  titles.forEach((a, i) => a.enter(0.5 + i * 0.12, 'resting'));
}
function play_(m: Mode) {
  clear();
  mode = m;
  document.body.classList.remove('in-menu');
  solved = 0; album = openAlbum(m); showGoal(m, album); progress();
  draw = deck(tasks(m, lang));
  balloonTheme = FIRST_THEME;
  const theme = m === 'balloons' ? balloonTheme : themeOf(m);
  sound.theme = theme;
  showScene(m, theme);
  if (m === 'balloons') { fetchFonts(); sendUp(0.7); keyboard(); } else later(0.75, next);
}
function next() {
  const task = draw(), hidden = mode === 'pictures', single = task.text.length === 1;
  quiet = misses = 0;
  hue++;
  const actors = [...task.text].map((ch, i) => new Actor(ch, hue + i, single || hidden));
  round = { task, at: 0, actors, pegs: [], picture: task.picture ? sticker(task.picture, 3.1) : undefined };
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
  const step = count();
  const word = r.actors.length > 1;
  finishing.push(...r.actors);
  if (word) play.done();
  // The spoken word will be played in this beat once recordings exist.
  const beat = r.picture ? 1.25 : word ? 0.7 : 0.12;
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
    if (step.celebration) later(beat + 0.2, () => { celebrate(); play.party(); });
    later(step.celebration ? beat + 1.8 : gone, next);
  }
}

// ---------- the goal ----------
/** Counts a finished task and saves it. The tile itself falls a moment later. */
function count(): Step {
  const step = album!.advance();
  save(mode!, album!);
  if (step.tile === undefined) showGoal(mode, album);
  progress();
  return step;
}
function uncover(tile: number) { dropTile(tile); play.tile(); later(1.1, () => showGoal(mode, album)); }
function useTheme(theme: Theme) {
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
  later(1.3, () => { celebrate(); play.party(); });
  later(5, stow);
  // The scenery changes while the stage is empty, then the game goes on in the new theme.
  if (turns) later(5.2, () => useTheme(theme));
  later(turns ? 6.6 : 5.6, () => { showGoal(mode, album); progress(); next(); });
}
let lastExit: Exit | undefined;
function leave(a: Actor, exit: Exit) { lastExit = exit; a.mood = 'away'; finishing = finishing.filter((b) => b !== a); EXITS[exit](a); }

// ---------- balloons ----------
/** Balloons have no pictures. They go through all themes, one after each celebration, and start from the first. */
let balloonTheme: Theme = FIRST_THEME;
/** Balloons of one theme. Those that were still to come stay away when the theme changes. */
let wave = 0;
function sendUp(wait: number) { wave++; for (let i = 0; i < 5; i++) floatUp(i, wait + i * 0.18); }
/** The old balloons fly away before new ones come, so one look is on stage at a time. */
function changeBalloons(theme: Theme) {
  balloonTheme = theme;
  for (const { actor } of floating) {
    const { x, y } = actor.home;
    actor.mood = 'away';
    tween(1, (k) => actor.root.position.set(x, y + 9 * ease.in(k), 0), () => actor.remove());
  }
  floating = [];
  sound.theme = theme;
  showScene('balloons', theme);
  sendUp(1);
  keyboard();
}
function floatUp(slot: number, wait: number) {
  const mine = wave;
  later(wait, () => {
    if (mine !== wave) return;
    let ch = draw().text;
    while (floating.some((f) => f.actor.ch === ch)) ch = draw().text;
    const size = Math.min(1.35, view.w / 5 / 1.9), { balloons } = look(), dress = { font: fontNamed(balloons.font), finish: balloons.finish }, actor = new Actor(ch, hue++, true, dress);
    // A wide letter is made smaller, so it stays inside its balloon.
    const letterSize = size * Math.min(1, 1.1 / letterWidth(ch, dress.font));
    const balloon = balloons.bubble ? paperBubble(size * 1.05) : paperBalloon(colorsOf(hue + 2)[0], size * 0.92);
    balloon.position.set(0, letterSize * 0.55, -0.3);
    actor.root.add(balloon);
    actor.place(0, -7, letterSize);
    actor.root.visible = true;
    actor.mood = 'resting';
    floating.push({ actor, balloon, slot, phase: Math.random() * 6, age: 0 });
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
    f.actor.home.set((f.slot - 2) * (view.w / 5.3) + Math.sin(f.phase * 0.5) * 0.15 * sway, -7 + (7 + target) * rise + Math.sin(f.phase * 0.8) * 0.18 * sway, 0);
    f.actor.root.rotation.z = Math.sin(f.phase * 0.7) * 0.05 * sway;
  }
}
function pop(f: (typeof floating)[number]) {
  floating.splice(floating.indexOf(f), 1);
  removeFromStage(f.balloon);
  burst(f.actor.center(), 20, [...colorsOf(hue), '#ffffff'], 8, 0.6, 1);
  const { exit } = look().balloons;
  leave(f.actor, exit);
  solved++;
  if (count().celebration) { celebrate(); play.party(); later(2, () => changeBalloons(nextTheme(balloonTheme))); }
  floatUp(f.slot, Math.max(0.5, CLEARS[exit]));
}

// ---------- input ----------
function type(ch: string) {
  play.unlock();
  if (!mode) return;
  quiet = 0;
  if (mode === 'balloons') {
    if (!floating.length) return;
    const f = floating.find((b) => b.actor.ch === ch && b.age > 0.3);
    if (f) { play.hit(solved); misses = 0; pop(f); } else { play.miss(); misses++; floating.forEach((b) => b.actor.miss()); }
    return keyboard();
  }
  if (!round) return;
  const a = round.actors[round.at]!;
  if (ch !== a.ch) {
    play.miss(); misses++; a.miss();
    if (mode === 'pictures' && misses >= 2) reveal();
    return keyboard();
  }
  play.hit(round.at); misses = 0;
  if (mode === 'pictures') { removeFromStage(round.pegs[round.at]!); if (a.root.visible) a.fill(); else { a.enter(0, 'resting'); burst(a.center(), 8, colorsOf(a.color), 5, 0.5); } } else if (round.actors.length > 1) a.fill();
  round.at++;
  const following = round.actors[round.at];
  if (!following) finish(); else if (mode !== 'pictures') following.mood = 'waiting';
  keyboard();
}
/** Pictures mode: help shows the next letter unpainted. */
function reveal() {
  const a = round?.actors[round.at];
  if (!a || a.root.visible) return;
  a.blank(); a.enter(0, 'waiting');
}
function keyboard() {
  const want = mode === 'balloons' ? floating[0]?.actor.ch : round?.actors[round.at]?.ch;
  const help = !!want && (quiet > HINT_AFTER || misses >= 2);
  $('#keys').classList.toggle('on', !!mode && (touch || help));
  document.querySelectorAll<HTMLElement>('#keys button').forEach((b) => b.classList.toggle('next', help && b.dataset.ch === want));
}
function progress() {
  const on = solved && solved % TASKS_PER_CELEBRATION === 0 ? TASKS_PER_CELEBRATION : solved % TASKS_PER_CELEBRATION, list = $('#progress');
  list.hidden = !!album?.current;
  list.innerHTML ||= Array.from({ length: TASKS_PER_CELEBRATION }, (_, i) => `<li style="--c:${colorsOf(i)[1]}"></li>`).join('');
  [...list.children].forEach((li, i) => li.classList.toggle('on', i < on));
}

addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey || e.repeat || $<HTMLDialogElement>('#album').open) return;
  if (e.key === 'Escape') return menu();
  const ch = e.key.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/i, 'l').toUpperCase();
  if (/^[A-Z]$/.test(ch)) type(ch);
});
$('#keys').innerHTML = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'].map((row) => `<div>${[...row].map((c) => `<button data-ch="${c}" tabindex="-1">${c}</button>`).join('')}</div>`).join('');
$('#keys').addEventListener('pointerdown', (e) => { const ch = (e.target as HTMLElement).dataset.ch; if (ch) type(ch); });
$('#tickets').addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest('button'); if (b) { play.unlock(); b.blur(); play_(b.dataset.mode as Mode); } });
$('#langs').addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest('button'); if (b) { lang = b.dataset.lang as Lang; menu(); } });
$('#open-album').addEventListener('click', () => openDialog(mode));
$('#album').addEventListener('click', (e) => { const t = e.target as HTMLElement, b = t.closest<HTMLElement>('[data-theme]'); if (b) { chooseTheme(b.dataset.mode as Mode, b.dataset.theme as Theme); if (mode === b.dataset.mode) { sound.theme = themeOf(mode); showScene(mode, sound.theme); } } if (t.id === 'album' || t.closest('button')) $<HTMLDialogElement>('#album').close(); });
$('#home').addEventListener('click', menu);
$('#sound').addEventListener('click', () => { sound.on = !sound.on; $('#sound').setAttribute('aria-pressed', String(sound.on)); });

// ---------- review panel (prototype only) ----------
// Visitors do not see it. It opens at the address with ?review at the end.
$('#review').hidden = !new URLSearchParams(location.search).has('review');
const demos: Record<string, () => void> = {
  ...Object.fromEntries(THEMES.map((t) => [`${ui.modes.balloons}: ${ui.themes[t]}`, () => { if (mode !== 'balloons') play_('balloons'); changeBalloons(t); }])),
  [ui.miss]: () => demo((a) => a.miss()),
  ...Object.fromEntries(EXIT_NAMES.map((n) => [ui.exits[n], () => demo((a) => leave(a, n), CLEARS[n])])),
  [ui.celebration]: () => { celebrate(); play.party(); },
  ...Object.fromEntries(THEMES.map((t) => [ui.themes[t], () => { if (!mode) play_('letters'); useTheme(t); }])),
  [ui.tile]: () => skip(false),
  [ui.picture]: () => skip(true),
  [ui.forget]: () => { forget(); menu(); },
};
/** Finishes tasks at once, up to the next tile or to the end of the picture. */
function skip(whole: boolean) {
  if (!round || !album?.current) { if (!album?.current) play_('letters'); return album!.current && later(1.6, () => skip(whole)); }
  let step: Step;
  do { step = album.advance(); if (whole && step.tile !== undefined && step.picture === undefined) dropTile(step.tile); } while (whole ? step.picture === undefined : step.tile === undefined);
  save(mode!, album);
  if (step.picture === undefined) return uncover(step.tile!);
  const { actors, pegs, picture } = round;
  round = null;
  actors.forEach((a) => a.remove()); pegs.forEach(removeFromStage); if (picture) removeFromStage(picture);
  finishPicture(step.tile!, step.picture);
}
function demo(act: (a: Actor) => void, gone = 0) {
  if (mode !== 'letters' || !round || !round.actors[0]?.root.visible) { if (mode !== 'letters') play_('letters'); return later(1.6, () => demo(act, gone)); }
  const a = round.actors[0]!;
  act(a);
  if (gone) { round = null; later(gone, next); }
}
$('#review div').innerHTML = Object.keys(demos).map((n) => `<button>${n}</button>`).join('');
$('#review div').addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest('button'); if (b) { play.unlock(); demos[b.textContent!]!(); b.blur(); } });

let wasHelping = false;
menu();
start((dt) => {
  quiet += dt;
  const helping = quiet > HINT_AFTER;
  if (helping !== wasHelping) { wasHelping = helping; if (helping && mode === 'pictures') reveal(); keyboard(); }
  titles.forEach((a) => a.update(dt));
  updateBalloons(dt);
  floating.forEach((f) => f.actor.update(dt));
  round?.actors.forEach((a) => a.update(dt));
  finishing.forEach((a) => a.update(dt));
});
/** Hooks for tests and screenshots. */
declare global { interface Window { prototype: unknown } }
const edge = (a: Actor, side: number) => screenX(a.home.x + (side * letterWidth(a.ch) * a.size) / 2);
window.prototype = { stage: stageInfo, dresses: () => floating.map(({ actor: { dress } }) => `${dress.font?.name} ${dress.finish}`), balloonTheme: () => balloonTheme, lastExit: () => lastExit,
  /** From where to where each solid of each piece reaches, back to front. */
  cuts: (ch: string) => pieces(ch).map((p) => p.parts.filter((s) => s.geometry.attributes.position!.count).map(({ geometry }) => { geometry.computeBoundingBox(); return [geometry.boundingBox!.min.z, geometry.boundingBox!.max.z]; })),
  solved: () => solved,  edges: () => round && { left: edge(round.actors[0]!, -1), right: edge(round.actors.at(-1)!, 1) }, type, demos, play: play_, menu, setLang: (l: Lang) => { lang = l; menu(); }, wanted: () => round?.actors[round.at]?.ch ?? floating[0]?.actor.ch };
