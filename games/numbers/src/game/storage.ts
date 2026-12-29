import { load, store } from '@abc/shared/page/storage.ts';
import { readChoice, writeChoice, type Choice } from '../core/choices.ts';

const KEY = 'numbers.choice';
/** What the parent set. */
export const choice: Choice = readChoice(load(KEY));
export function saveChoice(part: Partial<Choice>) { Object.assign(choice, part); store(KEY, writeChoice(choice)); }
