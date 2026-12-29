import type { Theme } from '../core/themes.ts';

let ctx: AudioContext | undefined;
export const sound = { on: true, theme: 'pastoral' as Theme };
/** Disco: a soft beat under a brighter synthesiser. The tune stays the same. */
const disco = () => sound.theme === 'disco';
/** Space: long, soft notes with an echo. Underwater: bubbles that slide up. */
const soft = (f: number) => {
  if (sound.theme === 'space') { [0, 0.2, 0.4].forEach((w, i) => note(f, f, 0.7, 'sine', 0.16 / (i * 2 + 1), w)); return true; }
  if (sound.theme === 'underwater') { note(f * 0.5, f, 0.14, 'sine', 0.24); note(f * 0.75, f * 1.5, 0.1, 'sine', 0.1, 0.1); return true; }
  return false;
};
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
let speaking: { source: AudioBufferSourceNode; gain: GainNode } | undefined;
/** Plays a recording after `wait` seconds. One voice speaks at a time, so a quick child hears the newest one. */
export function speak(voice: AudioBuffer, wait = 0) {
  if (!sound.on || !ctx) return;
  const t = ctx.currentTime;
  if (speaking) { speaking.gain.gain.setTargetAtTime(0, t, 0.02); speaking.source.stop(t + 0.1); }
  const source = ctx.createBufferSource(), gain = ctx.createGain();
  source.buffer = voice;
  source.connect(gain).connect(ctx.destination);
  source.start(t + wait);
  speaking = { source, gain };
}
let hiss: AudioBuffer | undefined;
/** One puff of a steam engine: a short breath of noise. */
function puff(wait: number, volume: number) {
  if (!sound.on || !ctx) return;
  if (!hiss) { hiss = ctx.createBuffer(1, ctx.sampleRate * 0.2, ctx.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const t = ctx.currentTime + wait, source = ctx.createBufferSource(), band = ctx.createBiquadFilter(), g = ctx.createGain();
  source.buffer = hiss;
  band.type = 'bandpass'; band.frequency.value = 700; band.Q.value = 0.8;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(volume, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
  source.connect(band).connect(g).connect(ctx.destination);
  source.start(t); source.stop(t + 0.16);
}
const SCALE = [523, 587, 659, 784, 880, 1047, 1175];
export const play = {
  /** Browsers allow audio only after a key or a click. */
  unlock() { try { ctx ??= new AudioContext(); void ctx.resume(); } catch { /* no audio: play silently */ } },
  rise() { note(220, 440, 0.16, 'sine', 0.08); },
  hit(step: number) { const f = SCALE[step % SCALE.length]!; if (soft(f)) return; if (disco()) { beat(); note(f, f, 0.16, 'sawtooth', 0.05); note(f * 1.5, f * 1.5, 0.2, 'square', 0.025, 0.09); return; } note(f, f, 0.35, 'triangle', 0.2); note(f * 2, f * 2, 0.2, 'sine', 0.06); },
  miss() { note(190, 150, 0.12, 'sine', 0.14); },
  done() { [0, 2, 4].forEach((s, i) => note(SCALE[s]!, SCALE[s]!, 0.4, 'triangle', 0.13, i * 0.07)); },
  /** Counting: every thing is one step higher. */
  count(n: number) { const f = 440 * 2 ** ([0, 2, 4, 5, 7, 9, 11][(n - 1) % 7]! / 12 + Math.floor((n - 1) / 7)); note(f, f, 0.3, 'triangle', 0.18); },
  whistle() { [[0, 0.16], [0.24, 0.5]].forEach(([wait, time]) => { note(740, 760, time!, 'triangle', 0.1, wait); note(932, 950, time!, 'sine', 0.08, wait); }); },
  /** The puffs of an engine at the given seconds, each quieter than the last. */
  steam(at: readonly number[]) { at.forEach((wait, i) => puff(wait, 0.17 - i * 0.013)); },
  tile() { [1, 3, 6].forEach((s, i) => note(SCALE[s]!, SCALE[s]!, 0.3, 'triangle', 0.12, i * 0.09)); },
  party() { if (disco()) [0, 1, 2, 3].forEach((i) => beat(i * 0.24)); [0, 2, 4, 5, 4, 5].forEach((s, i) => note(SCALE[s]!, SCALE[s]!, 0.4, 'triangle', 0.16, i * 0.12)); },
};
