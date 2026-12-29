/** A letter without its diacritic: Ą is A, Ł is L. */
export const baseLetter = (letter: string) => letter.toUpperCase().normalize('NFD').replace(/\p{M}/gu, '').replace('Ł', 'L');

/** The letter a key stands for, or null for keys such as Shift, 7 or F5. */
export function letterOf(key: string): string | null {
  const letter = key.normalize('NFC');
  return /^\p{L}$/u.test(letter) ? letter.toLocaleUpperCase('en') : null;
}

/** The plain letter also counts for Ą, and Ą for A, because not every child can type a diacritic. Ź for Ż is still a miss. */
export function matches(expected: string, typed: string) {
  const [a, b] = [expected.toUpperCase(), typed.toUpperCase()], plain = baseLetter(a);
  return a === b || (plain === baseLetter(b) && (a === plain || b === plain));
}
