// A train on its rail whose wagons carry letters or numbers. Some wagons are empty, and the child fills them.
import { letterReach } from '../letters/letter.ts';
import { addToStage, removeFromStage, view } from './engine.ts';
import { cut, polygon } from './paper.ts';
import { Row, cells } from './row.ts';
import { GROUND } from './scenes.ts';
import { createTrain } from './train.ts';

/** How far the marks of a text reach over and under its letters. */
const reachOf = (text: string) => { const all = [...text].map((ch) => letterReach(ch)); return { above: Math.max(...all.map((r) => r.above)), below: Math.max(...all.map((r) => r.below)) }; };

export class LoadedTrain {
  rows: Row[];
  private train;
  private rail = cut(polygon([[-21, 0], [21, 0], [21, 0.09], [-21, 0.09]]), '#5b4a7d', 0.03);
  /** For each letter that the child types: its row and its place there. */
  private route: [Row, number][] = [];
  /** `gaps` are the places of the empty wagons. */
  constructor(private texts: readonly string[], gaps: readonly number[], hue: number) {
    this.train = createTrain(texts.length, hue);
    this.rows = texts.map((text, i) => {
      const gap = gaps.includes(i), row = new Row(cells(text, gap ? 'box' : 'given'), hue + i + 3, (o) => this.train.board(i, o));
      if (gap) [...text].forEach((_, at) => this.route.push([row, at]));
      return row;
    });
    addToStage(this.rail);
  }
  /** Fits it into the width of the stage, with the same margin as the keys, and the given height. */
  place(height: number) {
    this.rail.position.set(0, GROUND + 0.04, -0.1);
    this.train.place(0, GROUND + 0.12, Math.min((view.w - 0.4) / this.train.length, height, 2.1));
    const { y, width, height: tall } = this.train.seat;
    this.rows.forEach((r, i) => {
      // C and Ć are equally large and stand on one line. A mark may look out of its wagon.
      const { above, below } = reachOf(this.texts[i]!), height = tall * (1 + above + below);
      // Letters stand in front of the wall of their wagon, so away from the middle of the stage they would seem to lean out.
      const x = -this.train.stop(i) * 0.25 / 14;
      r.place(x, y, width, height, 0.24);
      if (below) r.place(x, y - below * r.size, width, height, 0.24);
    });
  }
  arrive() { this.rows.forEach((r) => r.enter()); this.train.arrive(); }
  /** Whistles and leaves. It returns the seconds until the next one may come. */
  depart() { this.train.depart(); return this.train.clears; }
  /** The seconds that its way out takes. */
  get clears() { return this.train.clears; }
  hop(i: number) { this.train.hop(i); }
  /** Marks the place that comes next. */
  await(position: number) { const next = this.route[position]; this.rows.forEach((r) => r.await(next?.[0] === r ? next[1] : -1)); }
  hit(position: number) { const [row, at] = this.route[position]!; row.hit(at); }
  miss(position: number) { const [row, at] = this.route[position]!; row.miss(at); }
  update(dt: number) { this.rows.forEach((r) => r.update(dt)); this.train.update(dt); }
  remove() { this.rows.forEach((r) => r.remove()); this.train.remove(); removeFromStage(this.rail); }
}
