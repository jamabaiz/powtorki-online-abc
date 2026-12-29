// The recordings of the game. `tools/audio/speak.py` fills this folder.
import { voiceFile } from '../core/voice.ts';

const FILES = import.meta.glob<string>('./*/*/*.mp3', { eager: true, query: '?url', import: 'default' });
const recordings = new Map<string, Promise<AudioBuffer>>();
const ready = new Map<string, AudioBuffer>();

/** Loads the recording of a task once. Without one, or without a connection, the game goes on silently. */
export function loadVoice(id: string) {
  const url = FILES[`./${voiceFile(id)}.mp3`];
  if (!url || recordings.has(id)) return;
  // An offline context decodes before the first key, when the browser does not allow sound yet.
  const recording = fetch(url).then((r) => { if (!r.ok) throw new Error(`${r.status} ${url}`); return r.arrayBuffer(); }).then((data) => new OfflineAudioContext(1, 1, 44100).decodeAudioData(data));
  recordings.set(id, recording);
  // The next task that needs it tries again.
  recording.then((voice) => ready.set(id, voice), () => recordings.delete(id));
}
/** The recording, if it is already here. The game never waits for one. */
export const voiceOf = (id: string) => ready.get(id);
