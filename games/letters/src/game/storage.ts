// What this browser remembers. Storage can be blocked, for example in a private window or inside
// another page. Then progress lasts until the page closes.
import { NO_CHOICE, readChoices, writeChoices, type Choice } from '../core/choices.ts';
import { KEY_ORDERS, type KeyOrder } from '../core/input.ts';
import { LANGUAGES, type Language } from '../core/languages.ts';

export function load(key: string) { try { return localStorage.getItem(key); } catch { return null; } }
export function store(key: string, text: string) { try { localStorage.setItem(key, text); } catch { /* blocked */ } }
export function erase(key: string) { try { localStorage.removeItem(key); } catch { /* blocked */ } }

const KEY = 'letters.settings';
export const settings: { language: Language; sound: boolean; keys: KeyOrder } = { language: 'pl', sound: true, keys: 'auto' };
try {
  const saved = JSON.parse(load(KEY) ?? '{}');
  settings.language = LANGUAGES.find((l) => l === saved.language) ?? 'pl';
  settings.sound = saved.sound !== false;
  settings.keys = KEY_ORDERS.find((order) => order === saved.keys) ?? 'auto';
} catch { /* damaged */ }
export const saveSettings = () => store(KEY, JSON.stringify(settings));

const CHOICES_KEY = 'letters.choices', choices = readChoices(load(CHOICES_KEY));
export const choiceFor = (language: Language): Choice => choices[language] ?? NO_CHOICE;
export function saveChoice(language: Language, choice: Choice) { choices[language] = choice; store(CHOICES_KEY, writeChoices(choices)); }
