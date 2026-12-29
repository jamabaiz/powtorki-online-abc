import { voiceFile } from '../core/voice.ts';
import { audible, silence, speak } from '../theatre/index.ts';

/** The recordings of a game. `files` has the address of each by its path, as import.meta.glob gives it. */
export function createVoices(files: Record<string, string>) {
  const recordings = new Map<string, Promise<AudioBuffer>>();
  const ready = new Map<string, AudioBuffer>();
  const voices = {
    /** Loads the recording of a task once. Without one, or without a connection, the game goes on silently. */
    load(id: string) {
      const url = files[`./${voiceFile(id)}.mp3`];
      if (!url || recordings.has(id)) return;
      // An offline context decodes before the first key, when the browser does not allow sound yet.
      const recording = fetch(url).then((r) => { if (!r.ok) throw new Error(`${r.status} ${url}`); return r.arrayBuffer(); }).then((data) => new OfflineAudioContext(1, 1, 44100).decodeAudioData(data));
      recordings.set(id, recording);
      // The next task that needs it tries again.
      recording.then((voice) => ready.set(id, voice), () => recordings.delete(id));
    },
    /** The seconds a recording takes, or 0 while it cannot be heard. */
    length: (id: string) => (audible('voice') ? ready.get(id)?.duration ?? 0 : 0),
    /** Says a task and returns the seconds until its end. Without a sound, or a recording that is already here, there is nothing to wait for. */
    say(id: string, wait: number) {
      const voice = ready.get(id);
      if (!voice || !audible('voice')) return 0;
      speak(voice, wait);
      return wait + voice.duration;
    },
    /** Says one recording as soon as it is here, so that a parent hears how loud the voice is. */
    sample(id: string) { voices.load(id); recordings.get(id)?.then(() => { silence(); voices.say(id, 0); }, () => { /* no recording */ }); },
  };
  return voices;
}
