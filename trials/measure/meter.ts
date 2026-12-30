// The readout of speed for the trial app of the web game. Not a part of the game: see README.md.
// The same numbers, counted the same way, are in ../godot-balloons/meter.gd.
import type * as THREE from 'three';

/** Milliseconds that the numbers on the screen look back. */
const PERIOD = 10_000;
const ENOUGH = 60;

const pl = (n: number, digits = 1) => n.toFixed(digits).replace('.', ',');

export function createMeter(renderer: THREE.WebGLRenderer, draw: () => void, usual: () => number) {
  let frames: { at: number; took: number; work: number }[] = [];
  let last: number | undefined, seen: number | undefined, shown = 0;
  let gaps: number[] = [], refresh = Infinity;
  let limited = true, full = false, testing = false;
  const results: string[] = [];

  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;z-index:99999;left:calc(env(safe-area-inset-left) + 6px);top:calc(env(safe-area-inset-top) + 6px);padding:5px 7px;border-radius:6px;background:#000b;color:#fff;font:11px/1.35 sans-serif;white-space:pre;user-select:none';
  const text = document.createElement('div'), row = document.createElement('div'), result = document.createElement('div');
  row.style.cssText = 'display:flex;gap:5px;margin:4px 0 2px';
  box.append(text, row, result);
  // The game listens to touches of the whole page.
  for (const type of ['pointerdown', 'pointerup', 'click', 'touchstart']) box.addEventListener(type, (e) => e.stopPropagation());
  const button = (does: (b: HTMLButtonElement) => void) => {
    const b = document.createElement('button');
    b.style.cssText = 'all:unset;padding:6px 8px;border-radius:5px;background:#fff3;font:inherit';
    b.onclick = () => { if (!testing) { does(b); clear(); label(); } };
    row.append(b);
    return b;
  };
  const limit = button(() => { limited = !limited; });
  const sharp = button(() => { full = !full; renderer.setPixelRatio(ratio()); });
  const test = button(() => { void run(); });
  const label = () => {
    limit.textContent = limited ? 'Limit: 60' : 'Limit: brak';
    sharp.textContent = full ? 'Ostrość: pełna' : 'Ostrość: 1,5';
    test.textContent = testing ? 'Mierzę…' : 'Test';
  };
  const ratio = () => (full ? devicePixelRatio : usual());
  const clear = () => { frames = []; last = undefined; };
  label();
  document.body.append(box);

  /** The time of one picture, from the first command until the graphics chip has finished it. */
  async function run() {
    testing = true;
    label();
    results.length = 0;
    const gl = renderer.getContext(), pixel = new Uint8Array(4);
    for (const r of [Math.min(devicePixelRatio, 1.5), devicePixelRatio]) {
      renderer.setPixelRatio(r);
      const times: number[] = [];
      let count = 2;
      // The first second lets the phone speed up its clocks.
      for (const start = performance.now(); performance.now() - start < 3500;) {
        await new Promise(requestAnimationFrame);
        const from = performance.now();
        for (let i = 0; i < count; i++) draw();
        // Reading a pixel waits for everything drawn before. finish() does not wait in browsers.
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
        const each = (performance.now() - from) / count;
        if (from - start > 1000) times.push(each);
        count = Math.max(2, Math.min(200, Math.round(100 / each)));
      }
      const typical = times.sort((a, b) => a - b)[times.length >> 1] ?? NaN;
      results.push(`${renderer.domElement.width}×${renderer.domElement.height}: ${pl(typical, 2)} ms`);
      result.textContent = `Jeden obraz 3D:\n${results.join('\n')}`;
    }
    renderer.setPixelRatio(ratio());
    testing = false;
    label();
    clear();
  }

  function show() {
    if (!frames.length) return;
    const middle = (f: (x: (typeof frames)[number]) => number) => frames.reduce((sum, x) => sum + f(x), 0) / frames.length;
    const most = (f: (x: (typeof frames)[number]) => number) => Math.max(...frames.map(f));
    const steps = limited ? Math.max(1, Math.floor(1000 / ENOUGH / refresh + 0.4)) : 1;
    const late = frames.filter((x) => x.took > steps * refresh * 1.5).length;
    const canvas = renderer.domElement;
    text.textContent = [
      `OBECNA GRA: ${Math.round(1000 / middle((x) => x.took))} klatek/s, ekran ${Math.round(1000 / refresh)} Hz`,
      `klatka: średnio ${pl(middle((x) => x.took))} ms, najdłuższa ${pl(most((x) => x.took))} ms`,
      `spóźnione: ${late} z ${frames.length}`,
      `procesor: średnio ${pl(middle((x) => x.work))} ms, najwięcej ${pl(most((x) => x.work))} ms`,
      `obraz 3D: ${canvas.width}×${canvas.height}`,
    ].join('\n');
  }

  return {
    /** The resolution of the picture, when the meter has a say in it. */
    get ratio() { return full || testing ? renderer.getPixelRatio() : undefined; },
    get testing() { return testing; },
    /** For every refresh of the screen. Says whether to draw although the game would leave it out. */
    refresh(now: number) {
      if (seen !== undefined) gaps.push(now - seen);
      seen = now;
      if (gaps.length === 12) {
        refresh = Math.min(refresh, Math.max(1, gaps.sort((a, b) => a - b)[3]!));
        gaps = [];
      }
      return !limited;
    },
    /** After every picture. `began` is when the work on it started. */
    frame(now: number, began: number) {
      if (testing) return;
      const end = performance.now();
      // A longer gap is a break: the app was in the background.
      if (last !== undefined && now - last < 1000) frames.push({ at: now, took: now - last, work: end - began });
      last = now;
      while (frames.length && now - frames[0]!.at > PERIOD) frames.shift();
      if (end - shown < 500) return;
      shown = end;
      show();
    },
  };
}
