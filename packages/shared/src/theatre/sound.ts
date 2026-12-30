import type { Theme } from '../core/themes.ts';
import { createMusic } from './music.ts';

export const CHANNELS = ['effects', 'voice', 'music'] as const;
export type Channel = (typeof CHANNELS)[number];
let ctx: AudioContext | undefined;
/** Everything that is heard goes through one of these. */
let out: Record<Channel, GainNode>;
export const sound = {
  on: true, theme: 'pastoral' as Theme,
  /** From 0 to 1. Without the effects, the voice or the music the others go on. */
  volumes: { effects: 1, voice: 1, music: 0.5 } as Record<Channel, number>,
};
/** Whether something can be heard there. */
export const audible = (channel: Channel) => sound.on && sound.volumes[channel] > 0;
/** Call it after a change of `sound`. */
export function mix() {
  if (!ctx) return;
  // The ear hears the square of a volume as an even step.
  for (const channel of CHANNELS) out[channel].gain.setTargetAtTime(audible(channel) ? sound.volumes[channel] ** 2 : 0, ctx.currentTime, 0.04);
}
/** Disco: a soft beat under a brighter synthesiser. The tune stays the same. */
const disco = () => sound.theme === 'disco';
/** A school bell from far away: the tones of a bell are no multiples of the lowest one. */
const bell = (wait = 0) => [[1, 1.1, 0.09], [2.76, 0.6, 0.035], [5.4, 0.25, 0.015]].forEach(([k, time, volume]) => note(784 * k!, 784 * k!, time!, 'sine', volume!, wait));
/** Sleigh bells: a few high, short tones at once. */
const sleigh = (wait = 0) => [2093, 2637, 3322].forEach((f, i) => note(f, f, 0.16, 'sine', 0.035, wait + i * 0.012));
/** A bird: two or three quick slides. */
const chirp = (wait = 0, f = 2100) => [0, 0.11, 0.2].forEach((w, i) => note(f * (1 + i * 0.12), f * (1.3 + i * 0.1), 0.08, 'sine', 0.05, wait + w));
/** A hen, small and friendly. */
const cluck = (wait = 0) => [0, 0.15].forEach((w, i) => note(520 + i * 90, 330 + i * 160, 0.1, 'triangle', 0.09, wait + w));
/** Space: long, soft notes with an echo. Underwater: bubbles that slide up. School: a tap of chalk and a wooden note.
 * Forest: a knock on wood and a bird. Winter: glass and sleigh bells. Playground: a rubber ball. Farm: a plucked string. Orchard: a ripe apple that drops. */
const soft = (f: number) => {
  if (sound.theme === 'space') { [0, 0.2, 0.4].forEach((w, i) => note(f, f, 0.7, 'sine', 0.16 / (i * 2 + 1), w)); return true; }
  if (sound.theme === 'underwater') { note(f * 0.5, f, 0.14, 'sine', 0.24); note(f * 0.75, f * 1.5, 0.1, 'sine', 0.1, 0.1); return true; }
  if (sound.theme === 'school') { puff(0, 0.12, 2600, 0.05); note(f, f, 0.22, 'triangle', 0.18); note(f * 4, f * 4, 0.05, 'sine', 0.05); return true; }
  if (sound.theme === 'sweets') { note(320, 720, 0.07, 'sine', 0.16); note(f * 2, f * 2, 0.45, 'sine', 0.1, 0.04); note(f * 3, f * 3, 0.2, 'sine', 0.03, 0.04); return true; }
  if (sound.theme === 'forest') { note(f, f, 0.12, 'triangle', 0.2); note(f * 2.7, f * 2.7, 0.04, 'sine', 0.06); chirp(0.12, f * 3); return true; }
  if (sound.theme === 'winter') { note(f * 2, f * 2, 0.6, 'sine', 0.13); note(f * 5.4, f * 5.4, 0.2, 'sine', 0.02); sleigh(0.08); return true; }
  if (sound.theme === 'playground') { note(f * 0.5, f * 1.1, 0.13, 'triangle', 0.2); note(f * 0.7, f * 1.3, 0.1, 'triangle', 0.09, 0.17); return true; }
  if (sound.theme === 'farm') { note(f, f, 0.18, 'sawtooth', 0.05); note(f * 0.5, f * 0.5, 0.3, 'triangle', 0.16); return true; }
  if (sound.theme === 'orchard') { note(f, f, 0.4, 'triangle', 0.16); note(f * 1.5, f * 1.5, 0.3, 'sine', 0.05, 0.05); note(210, 120, 0.09, 'sine', 0.16, 0.02); return true; }
  return false;
};
const beat = (wait = 0) => note(130, 45, 0.18, 'sine', 0.28, wait);
function note(freq: number, to: number, time: number, type: OscillatorType, volume: number, wait = 0) {
  if (!audible('effects') || !ctx) return;
  const t = ctx.currentTime + wait, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(to, t + time);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(volume, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + time);
  o.connect(g).connect(out.effects);
  o.start(t); o.stop(t + time);
}
interface Speaking { source: AudioBufferSourceNode; gain: GainNode; end: number }
let speaking: Speaking[] = [];
/** More voices at once would only be noise. */
const VOICES = 3;
const fade = ({ source, gain }: Speaking, t: number) => { gain.gain.setTargetAtTime(0, t, 0.02); source.stop(t + 0.1); };
/** Ends everything that is being said, or was about to be. */
export function silence() {
  if (!ctx) return;
  const t = ctx.currentTime;
  speaking.forEach((s) => fade(s, t)); speaking = [];
  hush.gain.cancelScheduledValues(t);
  hush.gain.setTargetAtTime(1, t, 0.3);
}
/** Plays a recording after `wait` seconds. A quick child hears each one to its end: the older ones go on, a little quieter, under the newest. */
export function speak(voice: AudioBuffer, wait = 0) {
  if (!audible('voice') || !ctx) return;
  const t = ctx.currentTime;
  speaking = speaking.filter((s) => s.end > t);
  while (speaking.length >= VOICES) fade(speaking.shift()!, t);
  speaking.forEach((s) => s.gain.gain.setTargetAtTime(0.6, t + wait, 0.05));
  const source = ctx.createBufferSource(), gain = ctx.createGain(), end = t + wait + voice.duration;
  source.buffer = voice;
  source.connect(gain).connect(out.voice);
  source.start(t + wait);
  // The music steps back while a voice speaks.
  hush.gain.cancelScheduledValues(t);
  hush.gain.setTargetAtTime(0.3, speaking.length ? t : t + wait, 0.08);
  speaking.push({ source, gain, end });
  hush.gain.setTargetAtTime(1, Math.max(...speaking.map((s) => s.end)), 0.5);
}
let hiss: AudioBuffer | undefined;
/** A short breath of noise around a pitch: a puff of a steam engine, or chalk that touches a board. */
function puff(wait: number, volume: number, pitch = 700, length = 0.14) {
  if (!audible('effects') || !ctx) return;
  if (!hiss) { hiss = ctx.createBuffer(1, ctx.sampleRate * 0.2, ctx.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const t = ctx.currentTime + wait, source = ctx.createBufferSource(), band = ctx.createBiquadFilter(), g = ctx.createGain();
  source.buffer = hiss;
  band.type = 'bandpass'; band.frequency.value = pitch; band.Q.value = 0.8;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(volume, t + Math.min(0.015, length / 4));
  g.gain.exponentialRampToValueAtTime(0.0001, t + length);
  source.connect(band).connect(g).connect(out.effects);
  source.start(t); source.stop(t + length + 0.02);
}
const music = createMusic();
/** Turns the music down while a voice speaks. */
let hush: GainNode;
/** The second at which the next bar begins. */
let next = 0;
/** Keeps the music a little ahead of the clock. */
function playOn() {
  if (!ctx || ctx.state !== 'running' || !audible('music')) return;
  if (next < ctx.currentTime) next = ctx.currentTime + 0.1;
  while (next < ctx.currentTime + 1.5) next = music(ctx, hush, next, sound.theme);
}
function open() {
  ctx = new AudioContext();
  out = Object.fromEntries(CHANNELS.map((channel) => { const gain = ctx!.createGain(); gain.gain.value = 0; gain.connect(ctx!.destination); return [channel, gain]; })) as typeof out;
  hush = ctx.createGain();
  hush.connect(out.music);
  mix();
  setInterval(playOn, 500);
  // Nobody wants to hear the game from another tab, or from a phone in a pocket.
  document.addEventListener('visibilitychange', () => void (document.hidden ? ctx!.suspend() : ctx!.resume()));
}
const SCALE = [523, 587, 659, 784, 880, 1047, 1175];
export const play = {
  /** Browsers allow audio only after a key or a click. */
  unlock() { try { if (!ctx) open(); void ctx!.resume(); } catch { /* no audio: play silently */ } },
  rise() { note(220, 440, 0.16, 'sine', 0.08); },
  hit(step: number) { const f = SCALE[step % SCALE.length]!; if (soft(f)) return; if (disco()) { beat(); note(f, f, 0.16, 'sawtooth', 0.05); note(f * 1.5, f * 1.5, 0.2, 'square', 0.025, 0.09); return; } note(f, f, 0.35, 'triangle', 0.2); note(f * 2, f * 2, 0.2, 'sine', 0.06); },
  miss() { note(190, 150, 0.12, 'sine', 0.14); },
  done() { [0, 2, 4].forEach((s, i) => note(SCALE[s]!, SCALE[s]!, 0.4, 'triangle', 0.13, i * 0.07)); },
  /** Counting: every thing is one step higher. */
  count(n: number) { const f = 523 * 2 ** ([0, 2, 4, 5, 7, 9, 11][(n - 1) % 7]! / 12 + Math.floor((n - 1) / 7)); note(f, f, 0.3, 'triangle', 0.18); },
  whistle() { [[0, 0.16], [0.24, 0.5]].forEach(([wait, time]) => { note(740, 760, time!, 'triangle', 0.1, wait); note(932, 950, time!, 'sine', 0.08, wait); }); },
  /** The puffs of an engine at the given seconds, each quieter than the last. */
  steam(at: readonly number[]) { at.forEach((wait, i) => puff(wait, 0.17 - i * 0.013)); },
  tile() { [1, 3, 6].forEach((s, i) => note(SCALE[s]!, SCALE[s]!, 0.3, 'triangle', 0.12, i * 0.09)); },
  party() {
    if (sound.theme === 'winter') [0, 0.24, 0.48, 0.72, 0.96, 1.2].forEach((wait) => sleigh(wait));
    if (sound.theme === 'forest') [0.2, 0.9, 1.5].forEach((wait, i) => chirp(wait, 1900 + i * 300));
    if (sound.theme === 'farm') [0.1, 0.7, 1.2].forEach((wait) => cluck(wait));
    if (sound.theme === 'school') [0, 0.29, 0.58, 0.87].forEach((wait) => bell(wait)); if (disco()) [0, 1, 2, 3].forEach((i) => beat(i * 0.24)); [0, 2, 4, 5, 4, 5].forEach((s, i) => note(SCALE[s]!, SCALE[s]!, 0.4, 'triangle', 0.16, i * 0.12));
  },
};
