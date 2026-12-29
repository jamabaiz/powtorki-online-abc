/** How a mode looks, moves and sounds. A theme changes no rules and closes no modes. */
export type Theme = 'pastoral' | 'disco' | 'space' | 'underwater';
export const THEMES: readonly Theme[] = ['pastoral', 'disco', 'space', 'underwater'];
export const FIRST_THEME: Theme = 'pastoral';

/** Themes a child may choose from: the first one, and those of the finished pictures. */
export const unlockedThemes = (pictures: readonly { theme?: Theme }[], finished: number): Theme[] =>
  [...new Set([FIRST_THEME, ...pictures.slice(0, finished).flatMap((p) => p.theme ?? [])])];

/** The unlocked theme after `current`, going round in the order of THEMES. */
export function nextTheme(unlocked: readonly Theme[], current: Theme): Theme {
  const from = THEMES.indexOf(current);
  return [...THEMES.slice(from + 1), ...THEMES.slice(0, from)].find((t) => unlocked.includes(t)) ?? current;
}
