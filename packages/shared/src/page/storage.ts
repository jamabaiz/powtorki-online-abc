// What this browser remembers. Storage can be blocked, for example in a private window or inside
// another page. Then progress lasts until the page closes.
import { KEY_ORDERS, type KeyOrder } from '../core/input.ts';
import { LANGUAGES, type Language } from '@abc/languages/index.ts';
import { CHANNELS, sound, type Channel } from '../theatre/index.ts';

export function load(key: string) { try { return localStorage.getItem(key); } catch { return null; } }
export function store(key: string, text: string) { try { localStorage.setItem(key, text); } catch { /* blocked */ } }
export function erase(key: string) { try { localStorage.removeItem(key); } catch { /* blocked */ } }

/** What holds for all games. The name is from the time when letters were the only one. */
const KEY = 'letters.settings';
export const settings: { language: Language; sound: boolean; volumes: Record<Channel, number>; keys: KeyOrder } = { language: 'pl', sound: true, volumes: { ...sound.volumes }, keys: 'auto' };
try {
  const saved = JSON.parse(load(KEY) ?? '{}');
  settings.language = LANGUAGES.find((l) => l === saved.language) ?? 'pl';
  settings.sound = saved.sound !== false;
  for (const channel of CHANNELS) { const volume = saved.volumes?.[channel]; if (volume >= 0 && volume <= 1) settings.volumes[channel] = volume; }
  settings.keys = KEY_ORDERS.find((order) => order === saved.keys) ?? 'auto';
} catch { /* damaged */ }
export const saveSettings = () => store(KEY, JSON.stringify(settings));
