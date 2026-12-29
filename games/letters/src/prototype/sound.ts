let ctx: AudioContext | undefined;
export const sound = { on: true };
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
  hit(step: number) { const f = SCALE[step % SCALE.length]!; note(f, f, 0.35, 'triangle', 0.2); note(f * 2, f * 2, 0.2, 'sine', 0.06); },
  miss() { note(190, 150, 0.12, 'sine', 0.14); },
  done() { [0, 2, 4].forEach((s, i) => note(SCALE[s]!, SCALE[s]!, 0.4, 'triangle', 0.13, i * 0.07)); },
  tile() { [1, 3, 6].forEach((s, i) => note(SCALE[s]!, SCALE[s]!, 0.3, 'triangle', 0.12, i * 0.09)); },
  party() { [0, 2, 4, 5, 4, 5].forEach((s, i) => note(SCALE[s]!, SCALE[s]!, 0.4, 'triangle', 0.16, i * 0.12)); },
};
