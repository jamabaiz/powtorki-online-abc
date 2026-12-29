// Time: easing curves and moves that run on the stage clock.
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const rand = (a: number, b: number) => a + Math.random() * (b - a);
export const ease = {
  in: (k: number) => k * k * k,
  out: (k: number) => 1 - Math.pow(1 - k, 3),
  /** Overshoots once and settles. */
  back: (k: number) => 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2),
};

interface Tween { wait: number; age: number; time: number; step: (k: number, dt: number) => void; done?: () => void }
let tweens: Tween[] = [];
export function tween(time: number, step: Tween['step'], done?: () => void, wait = 0) { tweens.push({ wait, age: 0, time, step, done }); }
export const after = (wait: number, f: () => void) => tween(0.001, () => {}, f, wait);
export function runTweens(dt: number) {
  const active = tweens;
  tweens = [];
  for (const t of active) {
    if (t.wait > 0) { t.wait -= dt; tweens.push(t); continue; }
    t.age += dt;
    const k = Math.min(1, t.age / t.time);
    t.step(k, dt);
    if (k < 1) tweens.push(t); else t.done?.();
  }
}
