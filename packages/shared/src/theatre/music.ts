// The music in the background: a slow lullaby that is made up while it plays, so it never repeats and needs no files.
// Its chords stay in C major, like the sounds of the games, so nothing clashes.
import type { Theme } from '../core/themes.ts';

interface Style {
  /** Seconds of one beat, and beats in a bar. */
  beat: number; beats: number;
  wave: OscillatorType;
  /** Seconds until a note is there, and until it is gone. */
  attack: number; ring: number;
  /** The tune is this many octaves higher or lower. */
  octave: number;
  /** How often a beat has a note of the tune. */
  busy: number;
  /** Seconds between a note and its echo, or 0. */
  echo: number;
  /** A soft drum on every beat. */
  drum?: boolean;
}
const STYLES: Record<Theme, Style> = {
  pastoral: { beat: 0.72, beats: 3, wave: 'sine', attack: 0.012, ring: 1.5, octave: 0, busy: 0.6, echo: 0 },
  disco: { beat: 0.56, beats: 4, wave: 'triangle', attack: 0.012, ring: 0.7, octave: 0, busy: 0.55, echo: 0, drum: true },
  space: { beat: 1.05, beats: 3, wave: 'sine', attack: 0.25, ring: 2.8, octave: 0, busy: 0.4, echo: 0.55 },
  sweets: { beat: 0.66, beats: 3, wave: 'sine', attack: 0.006, ring: 1.1, octave: 1, busy: 0.6, echo: 0 },
  school: { beat: 0.62, beats: 4, wave: 'triangle', attack: 0.008, ring: 0.9, octave: 0, busy: 0.6, echo: 0 },
  forest: { beat: 0.8, beats: 3, wave: 'sine', attack: 0.02, ring: 1.3, octave: 0, busy: 0.5, echo: 0.4 },
  winter: { beat: 0.76, beats: 4, wave: 'sine', attack: 0.006, ring: 2, octave: 1, busy: 0.5, echo: 0.38 },
  playground: { beat: 0.5, beats: 4, wave: 'triangle', attack: 0.008, ring: 0.6, octave: 0, busy: 0.65, echo: 0 },
  farm: { beat: 0.6, beats: 3, wave: 'triangle', attack: 0.01, ring: 0.8, octave: -1, busy: 0.65, echo: 0 },
  orchard: { beat: 0.84, beats: 3, wave: 'triangle', attack: 0.03, ring: 1.6, octave: 0, busy: 0.5, echo: 0 },
  underwater: { beat: 0.9, beats: 3, wave: 'sine', attack: 0.07, ring: 1.8, octave: -1, busy: 0.6, echo: 0.3 },
};
/** Semitones above C: C, A minor, F, G, C, F, G, C. */
const C = [0, 4, 7], F = [5, 9, 12], G = [7, 11, 14], A = [9, 12, 16];
const CHORDS = [C, A, F, G, C, F, G, C];
/** The tune uses only the five notes that fit every chord. */
const TUNE = [0, 2, 4, 7, 9, 12, 14, 16];
/** Measured: with the first settings the music is about 13 dB below the voice. */
const LOUD = 1.5;
const pitch = (semitones: number, octave: number) => 261.63 * 2 ** (octave + semitones / 12);

/** Remembers where the music is. */
export function createMusic() {
  let bar = 0, step = 3;
  /** Writes the next bar from the second `at` on, and returns the second at which it ends. */
  return (ctx: BaseAudioContext, out: AudioNode, at: number, theme: Theme) => {
    const { beat, beats, wave, attack, ring, octave, busy, echo, drum } = STYLES[theme], chord = CHORDS[bar % CHORDS.length]!;
    const note = (freq: number, t: number, volume: number, length: number, to = freq) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = wave;
      o.frequency.setValueAtTime(freq, t);
      if (to !== freq) o.frequency.exponentialRampToValueAtTime(to, t + length);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(volume * LOUD, t + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t + attack + length);
      o.connect(g).connect(out);
      o.start(t); o.stop(t + attack + length);
    };
    note(pitch(chord[0]!, -1), at, 0.3, ring * 1.5);
    for (let i = 0; i < beats; i++) {
      const t = at + i * beat;
      if (i) note(pitch(chord[i % 3]!, 0), t, 0.1, ring);
      if (drum) note(90, t, 0.16, 0.12, 50);
      // The first beat of a bar has a note more often, and the end of the eight bars rests.
      if (bar % 8 === 7 ? i > 0 : Math.random() > (i ? busy : 0.9)) continue;
      step = Math.min(TUNE.length - 1, Math.max(0, step + Math.round(Math.random() * 4 - 2)));
      const f = pitch(bar % 8 === 7 ? 12 : TUNE[step]!, octave + 1);
      note(f, t, 0.15, ring);
      if (echo) { note(f, t + echo, 0.06, ring); note(f, t + echo * 2, 0.025, ring); }
    }
    bar++;
    return at + beats * beat;
  };
}
