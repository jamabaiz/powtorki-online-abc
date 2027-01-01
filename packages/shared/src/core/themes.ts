/** How a mode looks, moves and sounds. A theme changes no rules and closes no modes. */
export type Theme = 'pastoral' | 'disco' | 'space' | 'underwater' | 'school' | 'sweets' | 'forest' | 'winter' | 'playground' | 'farm' | 'orchard';
export const THEMES: readonly Theme[] = ['pastoral', 'disco', 'space', 'underwater', 'school', 'sweets', 'forest', 'winter', 'playground', 'farm', 'orchard'];
export const FIRST_THEME: Theme = 'pastoral';

/** Balloons go through all themes in turn. */
export const nextTheme = (theme: Theme): Theme => THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length]!;
