// What the parent chose, kept in this browser.
import { load, store } from '@abc/shared/page/storage.ts';
import type { Language } from '@abc/shared/core/languages.ts';
import { NO_CHOICE, readChoices, writeChoices, type Choice } from '../core/choices.ts';

const CHOICES_KEY = 'letters.choices', choices = readChoices(load(CHOICES_KEY));
export const choiceFor = (language: Language): Choice => choices[language] ?? NO_CHOICE;
export function saveChoice(language: Language, choice: Choice) { choices[language] = choice; store(CHOICES_KEY, writeChoices(choices)); }
