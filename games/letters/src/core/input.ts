/** A letter without its diacritic: Ą is A, Ł is L. */
export const baseLetter = (letter: string) => letter.toUpperCase().normalize('NFD').replace(/\p{M}/gu, '').replace('Ł', 'L');

/** The letter a key stands for, or null for keys such as Shift, 7 or F5. */
export function letterOf(key: string): string | null {
  const letter = key.normalize('NFC');
  return /^\p{L}$/u.test(letter) ? letter.toLocaleUpperCase('en') : null;
}

/** Diacritics are forgiven both ways, because not every keyboard can type them. */
export const matches = (expected: string, typed: string) => baseLetter(expected) === baseLetter(typed);
