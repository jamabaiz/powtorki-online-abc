/** What a parent set for this game. */
export const RANGES = [5, 10, 20] as const, OPERATIONS = ['both', 'plus', 'minus'] as const;
export interface Choice {
  /** The largest number in sums and on the train. */
  range: (typeof RANGES)[number];
  operations: (typeof OPERATIONS)[number];
  /** Pictures over a sum, so it can be counted. */
  pictures: boolean;
}
export const USUAL: Choice = { range: 10, operations: 'both', pictures: true };

const VERSION = 1;
export const writeChoice = (choice: Choice) => JSON.stringify({ version: VERSION, ...choice });
/** Reads what `writeChoice` wrote. Anything missing or damaged is as usual. */
export function readChoice(text: string | null): Choice {
  let saved: Partial<Choice> & { version?: number } = {};
  try { saved = JSON.parse(text ?? 'null') ?? {}; } catch { /* damaged */ }
  if (saved.version !== VERSION) return { ...USUAL };
  return {
    range: RANGES.find((range) => range === saved.range) ?? USUAL.range,
    operations: OPERATIONS.find((operations) => operations === saved.operations) ?? USUAL.operations,
    pictures: saved.pictures !== false,
  };
}
