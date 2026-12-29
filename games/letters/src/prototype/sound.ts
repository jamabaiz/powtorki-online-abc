import type { Theme } from '../core/themes.ts';

let ctx: AudioContext | undefined;
export const sound = { on: true, theme: 'pastoral' as Theme };
/** Disco: a soft beat under a brighter synthesiser. The tune stays the same. */
const disco = () => sound.theme === 'disco';
const beat = (wait = 0) => note(130, 45, 0.18, 'sine', 0.28, wait);
function note(freq: number, to: number, time: number, type: OscillatorType, volume: number, wait = 0) {
  if (!sound.on || !ctx) return;
  const t = ctx.currentTime + wait, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(to, t + time);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(volume, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + time);
  o.connect(g).connect(ctx.destination);
  o.start(t); o.stop(t + time);
}
const SCALE = [523, 587, 659, 784, 880, 1047, 1175];
export const play = {
  /** Browsers allow audio only after a key or a click. */
  unlock() { try { ctx ??= new AudioContext(); void ctx.resume(); } catch { /* no audio: play silently */ } },
  rise() { note(220, 440, 0.16, 'sine', 0.08); },
  hit(step: number) { const f = SCALE[step % SCALE.length]!; if (disco()) { beat(); note(f, f, 0.16, 'sawtooth', 0.05); note(f * 1.5, f * 1.5, 0.2, 'square', 0.025, 0.09); return; } note(f, f, 0.35, 'triangle', 0.2); note(f * 2, f * 2, 0.2, 'sine', 0.06); },
  miss() { note(190, 150, 0.12, 'sine', 0.14); },
  done() { [0, 2, 4].forEach((s, i) => note(SCALE[s]!, SCALE[s]!, 0.4, 'triangle', 0.13, i * 0.07)); },
  tile() { [1, 3, 6].forEach((s, i) => note(SCALE[s]!, SCALE[s]!, 0.3, 'triangle', 0.12, i * 0.09)); },
  party() { if (disco()) [0, 1, 2, 3].forEach((i) => beat(i * 0.24)); [0, 2, 4, 5, 4, 5].forEach((s, i) => note(SCALE[s]!, SCALE[s]!, 0.4, 'triangle', 0.16, i * 0.12)); },
};
