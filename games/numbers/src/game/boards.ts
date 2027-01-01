// How each mode looks: what stands on the stage, how it helps to count, and what happens after the answer.
import * as THREE from 'three';
import { freeArea, heightOf, middle, widthOf, type Area } from '@abc/shared/page/area.ts';
import { EXIT_NAMES, LoadedTrain, Row, cells, cut, lying, play, polygon, sheet, silence, view, type Cell, type Exit } from '@abc/shared/theatre/index.ts';
import { deck } from '@abc/shared/core/deck.ts';
import { numbers } from '../core/numbers.ts';
import { LARGEST, places, rowsFor } from '../core/places.ts';
import { WAGONS, type Task, type TaskOf } from '../core/tasks.ts';
import { Paper, Thing, inRows } from './parts.ts';

const { min, max } = Math;
const exits = deck(EXIT_NAMES);
export interface Stage {
  /** Happens only if the child is still in the same mode. */
  later: (wait: number, f: () => void) => void;
  hue: number;
  /** The first picture is not finished yet, so the game counts one by one. Later it says only how many there are. */
  beginner: boolean;
  /** Says a number after some seconds, and returns the seconds until its end: 0 when it cannot be heard. */
  say: (n: number, wait?: number) => number;
  /** The seconds that a number takes. */
  length: (n: number) => number;
}
/** More things than these are counted by notes only, because so many words would take too long. */
const SPOKEN = 10;
/** Things that come only with the answer stay for so many seconds after the last one, so there is time to look at them. */
const LOOK = 1.8;
/** The room between the task and the keys, and between its parts. */
const CLEAR = 0.2;

/** A task on the stage. */
export abstract class Board {
  rows: Row[] = [];
  /** Where the answer goes. */
  answer: Row | null = null;
  things: Thing[] = [];
  papers: Paper[] = [];
  /** The answer is there, so help stops. */
  protected over = false;
  constructor(protected stage: Stage) {}
  /** Counts aloud from 1, or says only the last number when the child is no beginner. Each number waits for the last one to end. It returns the seconds until the end. */
  protected tell(count: number, show: (i: number) => void, wait = 0.3, sound = play.done) {
    const { later, say, length, beginner } = this.stage;
    // Two rows of numbers at once would teach nobody to count.
    silence();
    if (!beginner) {
      later(wait, () => { for (let i = 0; i < count; i++) show(i); sound(); });
      return this.name(count, wait + 0.1);
    }
    for (let i = 0; i < count; i++) {
      later(wait, () => { show(i); play.count(i + 1); if (count <= SPOKEN) say(i + 1); });
      wait += count > SPOKEN ? 0.26 : max(0.42, length(i + 1) + 0.04);
    }
    return wait;
  }
  /** Says the number of the task once everything has been counted without words. */
  protected name(n: number, wait: number) { return max(wait, this.stage.say(n, wait)); }
  /** Fits everything to the screen, at first and after every change of its size. */
  abstract place(area: Area): void;
  /** Something stands at the side of the task, so together they fill the width. */
  protected get beside() { return false; }
  fit() { const area = freeArea(!this.beside); this.place({ ...area, bottom: area.bottom + CLEAR }); }
  enter() {
    this.papers.forEach((p, i) => p.show(i * 0.08));
    this.things.forEach((t, i) => t.show(0.1 + i * 0.035));
    this.rows.forEach((r) => r.enter(0.1));
    play.rise();
  }
  /** The first step of help: shows a way to count. */
  help() {}
  /** What a touched thing does. */
  touched(_index: number, _number: number | null) {}
  /** What follows the answer. It returns the seconds until the task may leave. */
  reward(): number { this.over = true; this.stage.later(0.35, play.done); return max(1.1, this.name(this.number, 0.45) + 0.2); }
  protected number = 0;
  /** Marks the place that comes next, and shows what a key did there. */
  await(position: number) { this.answer?.await(position); }
  hit(position: number) { this.answer?.hit(position); }
  miss(position: number) { this.answer?.miss(position); }
  /** Pieces that can be taken back by a touch. */
  get given(): Thing[] { return []; }
  /** Everything goes its way. It returns the seconds until the next task may come. */
  leave(): number {
    this.things.forEach((t, i) => t.hide(i * 0.012));
    this.papers.forEach((p) => p.hide());
    const exit: Exit = exits();
    return max(0.3, ...this.rows.map((r) => r.leave(exit)));
  }
  /** Numbers a thing for a beginner. For others it only jumps. */
  protected mark(thing: Thing, number: number) { if (this.stage.beginner) thing.count(number); else thing.jump(); }
  /** Numbers things one by one, silently, as help. Without numbers they all jump at once. */
  protected count(things: Thing[], wait = 0.3) { things.forEach((t, i) => this.stage.later(wait + (this.stage.beginner ? i * 0.24 : 0), () => { if (!this.over) this.mark(t, i + 1); })); }
  /** Numbers them aloud after an answer, or says how many there are. */
  protected countAloud(things: Thing[]) {
    this.over = true;
    this.things.forEach((t) => t.uncount());
    const end = this.tell(things.length, (i) => this.mark(things[i]!, i + 1));
    return (this.stage.beginner && (things.length > SPOKEN || !things.length) ? this.name(things.length, end + 0.1) : end) + 0.9;
  }
  update(dt: number) { for (const part of [...this.rows, ...this.things, ...this.papers]) part.update(dt); }
  /** Takes everything away at once. */
  remove() { for (const part of [...this.rows, ...this.things, ...this.papers]) part.remove(); }
}
const many = (count: number, picture: string) => Array.from({ length: count }, () => new Thing(picture));
/** What is free above a row. */
const above = (row: Row, area: Area): Area => ({ ...area, bottom: row.bounds.top + CLEAR });
/** From the upper left corner to the lower right one, as in a book. */
const inReadingOrder = (things: Thing[]) => [...things].sort((a, b) => { const [p, q] = [a.mesh.position, b.mesh.position]; return Math.abs(p.y - q.y) > a.mesh.scale.y * 0.5 ? q.y - p.y : p.x - q.x; });

class Digits extends Board {
  constructor(task: TaskOf<'digits'>, stage: Stage) {
    super(stage);
    this.rows = [this.answer = new Row(cells(task.answer, 'ready'), stage.hue)];
    this.things = many(task.n, task.thing);
  }
  place(area: Area) {
    const h = heightOf(area), tall = min(4.1, h * (lying.matches ? 0.56 : 0.5));
    this.rows[0]!.fill(area, tall);
    inRows(this.things, above(this.rows[0]!, area), 1.5);
  }
  override enter() { this.rows[0]!.enter(); play.rise(); }
  /** As many things as the digit says. */
  override reward() {
    this.over = true;
    return (this.things.length ? this.tell(this.things.length, (i) => this.things[i]!.show()) : this.name(0, 0.3)) + LOOK;
  }
}
class Words extends Board {
  constructor(task: TaskOf<'words'>, stage: Stage) {
    super(stage);
    this.number = task.n;
    this.answer = new Row(cells(task.answer, 'blank'), stage.hue + 2);
    this.rows = [new Row(cells(String(task.n)), stage.hue), this.answer];
  }
  place(area: Area) {
    const h = heightOf(area), word = min(2.3, h * 0.36), number = min(3, h * 0.43);
    this.answer!.fill(area, word);
    const free = above(this.answer!, area), row = this.rows[0]!;
    row.fill(free, min(number, heightOf(free) / 1.16));
    // Halfway between the word and the top.
    row.fill({ ...free, bottom: free.bottom + (area.top - row.bounds.top) / 2 }, row.size);
  }
}
class Numerals extends Board {
  constructor(task: TaskOf<'numerals'>, stage: Stage) {
    super(stage);
    this.number = task.n;
    this.answer = new Row(cells(task.answer, 'box'), stage.hue + 3);
    this.rows = [new Row(cells(task.word), stage.hue), this.answer];
    this.things = many(task.n, task.thing);
  }
  place(area: Area) {
    const h = heightOf(area), box = min(2.6, h * 0.36), word = min(1.7, h * 0.24);
    this.answer!.fill(area, box);
    this.rows[0]!.fill(above(this.answer!, area), word);
    inRows(this.things, above(this.rows[0]!, area), 1.1);
  }
  override enter() { this.rows.forEach((r) => r.enter()); play.rise(); }
  override help() { this.things.forEach((t, i) => this.stage.later(this.stage.beginner ? i * 0.2 : 0, () => { if (!this.over) t.show(); })); }
}
/** Shared by `count` and `find`: things to count and a box for their number. */
class Scattered extends Board {
  private seed = Math.random() * 1e9;
  constructor(protected task: TaskOf<'count'> | TaskOf<'find'>, stage: Stage, before: Cell[] = []) {
    super(stage);
    this.answer = new Row([...before, ...cells(task.answer, 'box')], stage.hue);
    this.rows = [this.answer];
    this.things = task.things.map((picture) => new Thing(picture));
  }
  /** Low screens have no height to spare, so there the box stands beside the things. */
  protected override get beside() { return lying.matches; }
  /** It returns what is left for the things. */
  protected box(area: Area): Area {
    const { beside } = this;
    this.answer!.fill(beside ? { ...area, left: area.right, right: view.w / 2 - CLEAR } : area, beside ? 2.2 : min(2.1, heightOf(area) * 0.26));
    return beside ? area : above(this.answer!, area);
  }
  place(area: Area) {
    const field = this.box(area), [w, h] = [widthOf(field), heightOf(field)];
    const { columns, rows, at } = places(this.things.length, w / h, this.seed), cell = min(w / columns, h / rows, 1.9), [x, y] = [cell * (w / columns / cell > 1.35 ? 1.35 : w / columns / cell), cell * (h / rows / cell > 1.2 ? 1.2 : h / rows / cell)];
    // Not far above the box, even where the screen is high. Beside it a single row stands at its height.
    const top = field.bottom + rows * y + (this.beside ? max(0, this.answer!.middles[0]![1] - field.bottom - (rows * y) / 2) : min(0.6, (h - rows * y) / 2));
    at.forEach(([c, r], i) => this.things[i]!.place(middle(field) + (c - columns / 2) * x, top - r * y, cell * LARGEST * 1.06));
  }
  protected right() { return inReadingOrder(this.things.filter((t) => t.picture === this.task.wanted)); }
  protected dimOthers() { this.things.forEach((t) => { if (t.picture !== this.task.wanted) t.dim(); }); }
  override touched(index: number, number: number | null) {
    const thing = this.things[index]!;
    if (number === 0) thing.wrong();
    if (number) { thing.count(number); play.count(number); }
  }
  override help() {
    this.dimOthers();
    // The child's own numbers stay, unless help brings others.
    if (this.stage.beginner) this.things.forEach((t) => t.uncount());
    this.count(this.right());
  }
  override reward() { this.dimOthers(); return this.countAloud(this.right()); }
}
class Find extends Scattered {
  private sample: Thing;
  constructor(task: TaskOf<'find'>, stage: Stage) {
    // What to count stands beside its number, in the same frame.
    super(task, stage, [{ ch: '0', as: 'frame' }]);
    this.sample = new Thing(task.wanted);
  }
  protected override box(area: Area) {
    const field = super.box(area), row = this.answer!;
    this.sample.place(...row.middles[0]!, row.size * 0.76);
    return field;
  }
  override enter() { super.enter(); this.sample.show(0.05); }
  override leave() { this.sample.hide(); return super.leave(); }
  override update(dt: number) { super.update(dt); this.sample.update(dt); }
  override remove() { super.remove(); this.sample.remove(); }
}
/** The room between a pane and what stands on it, the same on all sides, and between the pictures and the sum. */
const PAD = 0.22;
/** A sum with pictures above it, on a pane in the middle of the stage. */
abstract class OnPane extends Board {
  protected pane = new Paper();
  protected abstract share: number;
  /** Places the pictures above the sum, in the middle of the area, and returns how wide and how high they are. */
  protected abstract above(area: Area): { wide: number; high: number };
  private layOut(area: Area): Area {
    const inner = { left: area.left + PAD, right: area.right - PAD, top: area.top - PAD, bottom: area.bottom + PAD }, row = this.answer!;
    row.fill(inner, min(this.things.length ? 2.1 : 3, heightOf(inner) * this.share));
    const { wide, high } = this.things.length ? this.above({ ...inner, bottom: row.bounds.top + PAD }) : { wide: 0, high: -PAD }, half = max(widthOf(row.bounds), wide) / 2 + PAD;
    return { left: middle(area) - half, right: middle(area) + half, top: row.bounds.top + PAD + high + PAD, bottom: area.bottom };
  }
  place(area: Area) {
    const first = this.layOut(area), up = (area.top - first.top) / 2;
    this.pane.glaze(this.layOut({ ...area, top: area.top + up, bottom: area.bottom + up }));
  }
}
class Sums extends OnPane {
  private groups: Thing[][] = [];
  protected share;
  constructor(private task: TaskOf<'sums'>, stage: Stage, pictures: boolean) {
    super(stage);
    this.number = task.n;
    const { a, sign, b, answer, thing } = task;
    this.answer = new Row([...cells(String(a)), ...cells(sign), ...cells(String(b)), ...cells('='), ...cells(answer, 'box')], stage.hue);
    this.rows = [this.answer];
    this.papers = [this.pane];
    this.share = pictures ? 0.32 : 0.6;
    if (!pictures) return;
    this.groups = sign === '+' ? [many(a, thing), many(b, thing)] : [many(a, thing)];
    this.things = this.groups.flat();
    if (sign === '−') for (const t of this.gone()) {
      t.dim();
      const stroke = cut(polygon([[-0.48, -0.045], [0.48, -0.045], [0.48, 0.045], [-0.48, 0.045]]), '#e8114a', 0.02);
      stroke.rotation.z = 0.8; stroke.position.z = 0.03;
      t.mesh.add(stroke);
    }
  }
  /** The ones that are taken away stand at the end. */
  private gone() { return this.task.sign === '−' ? this.things.slice(this.task.a - this.task.b) : []; }
  private left() { return this.task.sign === '−' ? this.things.slice(0, this.task.a - this.task.b) : this.things; }
  protected above(area: Area) {
    // Pictures have an empty edge, which is not seen.
    const edge = 0.08, gap = 0.6, n = this.groups.length, across = (rows: number[][]) => rows.reduce((sum, r) => sum + r[0]!, 0) + gap * (n - 1), down = (rows: number[][]) => max(...rows.map((r) => r.length));
    const stepOf = (rows: number[][]) => min(widthOf(area) / (across(rows) - 2 * edge), heightOf(area) / (down(rows) - 2 * edge), 1.35);
    let rows = this.groups.map((g) => rowsFor(g.length, widthOf(area) / n / heightOf(area)));
    // Two groups side by side leave little room on a phone, so there four things may stand two by two.
    const square = rows.map((r) => (r[0] === 4 && r.length === 1 ? [2, 2] : r));
    if (n > 1 && stepOf(square) > stepOf(rows) * 1.2) rows = square;
    const step = stepOf(rows), centre = area.bottom + (down(rows) / 2 - edge) * step;
    let left = middle(area) - (across(rows) * step) / 2;
    this.groups.forEach((g, i) => { const r = rows[i]!, half = (r.length * step) / 2, right = left + r[0]! * step; inRows(g, { left, right, top: centre + half, bottom: centre - half }, step, r); left = right + gap * step; });
    return { wide: (across(rows) - 2 * edge) * step, high: (down(rows) - 2 * edge) * step };
  }
  override help() { this.count(this.left()); }
  override reward() { return this.things.length ? this.countAloud(this.left()) : super.reward(); }
}
export class Feed extends Board {
  private animal: Thing;
  private food: Thing[] = [];
  private sign: Row;
  private wish: Thing;
  private bubble = new Paper();
  private tray = new Paper();
  private seats: [number, number, number][] = [];
  constructor(private task: TaskOf<'feed'>, stage: Stage) {
    super(stage);
    this.animal = new Thing(task.animal);
    this.wish = new Thing(task.food);
    this.sign = new Row(cells(String(task.n)), stage.hue);
    this.rows = [this.sign];
    this.papers = [this.bubble, this.tray];
  }
  place(area: Area) {
    const w = widthOf(area), h = heightOf(area), wide = w > h * 1.15;
    // Upright: the animal and its wish above, the tray below. Wide: the animal on the left.
    const body = wide ? min(h * 0.86, w * 0.4, 4.4) : min(h * 0.5, w * 0.5), trayWidth = wide ? min(w - body - 0.2, 6.4) : w, seat = min(trayWidth / 5.5, h * (wide ? 0.2 : 0.19)), left = wide ? middle(area) - (body + 0.2 + seat * 5.5) / 2 : area.left;
    const tray = { x: wide ? left + body + 0.2 + seat * 2.75 : middle(area), y: area.bottom + seat * 1.25, w: seat * 5.5, h: seat * 2.5 };
    this.tray.cut(tray.x, tray.y, [[sheet(tray.w, tray.h, seat * 0.3), '#ffffff', -0.35], [sheet(tray.w * 0.96, tray.h * 0.9, seat * 0.22), '#e9defb', -0.29]]);
    this.seats = numbers(0, 9).map((i) => [tray.x + (i % 5 - 2) * seat * 1.04, tray.y + (i < 5 ? 0.54 : -0.54) * seat, seat * 1.02]);
    this.food.forEach((f, i) => f.place(...this.seats[i]!));
    const floor = wide ? area.bottom : tray.y + tray.h / 2 + 0.1;
    this.animal.place(left + body / 2, floor + body / 2 - body * 0.06, body);
    const tall = min(wide ? h * 0.36 : body * 0.66, 2.1), x0 = left + body + 0.32, wideBubble = min(tall * 1.95, area.right - x0), x = wide ? tray.x : x0 + wideBubble / 2, y = wide ? min(area.top - tall / 2 - 0.1, tray.y + tray.h / 2 + 0.35 + tall / 2) : floor + body * 0.62, [hw, hh] = [wideBubble / 2, tall / 2];
    this.bubble.cut(x, y, [[sheet(wideBubble, tall, tall * 0.2), '#ffffff', -0.35], [polygon([[-hw + 0.02, hh * 0.3], [-hw - 0.36, -hh * 0.35], [-hw + 0.02, -hh * 0.3]]), '#ffffff', -0.35]]);
    this.sign.fill({ left: x - wideBubble * 0.45, right: x - wideBubble * 0.01, top: y, bottom: y - tall * 0.35 }, tall * 0.6);
    this.wish.place(x + wideBubble * 0.22, y, min(tall * 0.72, wideBubble * 0.46), -0.1);
  }
  override enter() { super.enter(); this.animal.show(); this.wish.show(0.15); }
  /** The child gave one more piece, or took one back. */
  give(count: number) {
    while (this.food.length < count) { const f = new Thing(this.task.food); f.place(...this.seats[this.food.length]!); f.show(); this.food.push(f); }
    while (this.food.length > count) this.food.pop()!.remove();
    this.food.forEach((f) => f.uncount());
    this.tray.jump();
  }
  /** What a tap on the tray can hit. */
  override get given() { return this.food; }
  override help() { this.count(this.food, 0); this.wish.jump(); }
  /** Tells how much is there, then shakes its head. */
  refuse() { const time = this.eat() + 0.1; this.stage.later(time, () => { this.animal.wrong(); play.miss(); }); return time + 0.4; }
  private eat() { return this.tell(this.food.length, (i) => this.mark(this.food[i]!, i + 1), 0, () => play.count(this.food.length)); }
  override reward() {
    this.over = true;
    const time = this.eat() + 0.3;
    this.food.forEach((f, i) => f.hide(time + i * 0.05));
    [0, 0.4].forEach((wait) => this.stage.later(time + wait, () => this.animal.jump()));
    this.stage.later(time, play.done);
    return time + 1.1;
  }
  private get own() { return [this.animal, this.wish, ...this.food]; }
  override leave() { [this.animal, this.wish].forEach((t) => t.hide()); return super.leave(); }
  override update(dt: number) { super.update(dt); this.own.forEach((t) => t.update(dt)); }
  override remove() { super.remove(); this.own.forEach((t) => t.remove()); }
}
class Trains extends Board {
  private train: LoadedTrain;
  constructor(private task: TaskOf<'train'>, stage: Stage) {
    super(stage);
    this.train = new LoadedTrain(numbers(task.first, task.first + WAGONS - 1).map(String), task.gaps, stage.hue);
    this.rows = this.train.rows;
  }
  place(area: Area) { this.train.place(heightOf(area) * 0.42); }
  override enter() { this.train.arrive(); }
  override await(position: number) { this.train.await(position); }
  override hit(position: number) { this.train.hit(position); }
  override miss(position: number) { this.train.miss(position); }
  /** The wagons call one after another, so the order can be heard. */
  override help() { this.rows.forEach((_, i) => this.stage.later(i * 0.4, () => { if (this.over) return; this.train.hop(i); play.count(i + 1); })); }
  override reward() {
    this.over = true;
    this.stage.later(0.3, play.done);
    let end = 0.4;
    for (const gap of this.task.gaps) { const n = this.task.first + gap, from = end; this.stage.later(from, () => { this.train.hop(gap); this.stage.say(n); }); end = from + max(0.3, this.stage.length(n) + 0.1); }
    return max(1, end + 0.1);
  }
  override leave() { return this.train.depart(); }
  override update(dt: number) { this.train.update(dt); }
  override remove() { this.train.remove(); }
}
class Ten extends OnPane {
  private frame = new Paper();
  protected share = 0.3;
  constructor(private task: TaskOf<'ten'>, stage: Stage) {
    super(stage);
    this.answer = new Row([...cells(String(task.filled)), ...cells('+'), ...cells(task.answer, 'box'), ...cells('=10')], stage.hue);
    this.rows = [this.answer];
    this.papers = [this.pane, this.frame];
    this.things = many(10, task.thing);
  }
  protected above(area: Area) {
    const cell = min(widthOf(area) / 5.3, heightOf(area) / 2.3, 1.7), x = middle(area), y = area.bottom + cell * 1.15;
    const at = numbers(0, 9).map((i): [number, number] => [((i % 5) - 2) * cell, (i < 5 ? 0.5 : -0.5) * cell]);
    this.frame.cut(x, y, [[sheet(cell * 5.3, cell * 2.3, cell * 0.2), '#ffffff', -0.35], ...at.map(([cx, cy]): [THREE.Shape, string, number] => { const s = sheet(cell * 0.9, cell * 0.9, cell * 0.16); return [moved(s, cx, cy), '#ded3f5', -0.29]; })]);
    this.things.forEach((t, i) => t.place(x + at[i]![0], y + at[i]![1], cell * 0.9, -0.1));
    return { wide: cell * 5.3, high: cell * 2.3 };
  }
  private missing() { return this.things.slice(this.task.filled); }
  override enter() { this.papers.forEach((p) => p.show()); this.things.slice(0, this.task.filled).forEach((t, i) => t.show(0.2 + i * 0.04)); this.rows.forEach((r) => r.enter(0.1)); play.rise(); }
  /** Pale things stand in the empty places, for a beginner with their numbers. */
  override help() { this.missing().forEach((t) => { t.dim(); t.show(); }); this.count(this.missing()); }
  override reward() {
    this.over = true;
    const missing = this.missing();
    missing.forEach((t) => t.uncount());
    return this.tell(missing.length, (i) => { const t = missing[i]!; t.bright(); t.show(); this.mark(t, i + 1); }) + (this.stage.beginner ? 0.9 : LOOK);
  }
}
const moved = (shape: THREE.Shape, x: number, y: number) => polygon(shape.getPoints(8).map((p) => [p.x + x, p.y + y]));

/** Brings a task on the stage. */
export function boardOf(task: Task, stage: Stage, pictures: boolean): Board {
  switch (task.mode) {
    case 'digits': return new Digits(task, stage);
    case 'words': return new Words(task, stage);
    case 'numerals': return new Numerals(task, stage);
    case 'count': return new Scattered(task, stage);
    case 'find': return new Find(task, stage);
    case 'sums': return new Sums(task, stage, pictures);
    case 'feed': return new Feed(task, stage);
    case 'train': return new Trains(task, stage);
    case 'ten': return new Ten(task, stage);
  }
}
