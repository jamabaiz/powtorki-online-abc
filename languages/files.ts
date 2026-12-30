// The addresses of what the browser fetches from the folders of the languages.
import { voiceFile, type Language } from './index.ts';

const VOICES = import.meta.glob<string>('./*/voice/*/*.mp3', { eager: true, query: '?url', import: 'default' });
const FLAGS = import.meta.glob<string>('./*/flag.svg', { eager: true, query: '?raw', import: 'default' });

/** The address of a recording, if there is one. `tools/speak.py` makes them. */
export const voiceUrl = (id: string): string | undefined => VOICES[`./${voiceFile(id)}.mp3`];
/** The flag, as SVG. */
export const flagOf = (language: Language) => FLAGS[`./${language}/flag.svg`]!;
