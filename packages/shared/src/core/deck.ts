export type Random = () => number;

/** Draws items in random order. Nothing repeats until everything has appeared, nor twice in a row. */
export function deck<T>(items: readonly T[], random: Random = Math.random): () => T {
  if (!items.length) throw new Error('A deck needs at least one item');
  let left: T[] = [];
  let last: T | undefined;
  return () => {
    if (!left.length) {
      left = [...items];
      for (let i = left.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [left[i], left[j]] = [left[j]!, left[i]!];
      }
      if (left.length > 1 && left.at(-1) === last) left.reverse();
    }
    last = left.pop()!;
    return last;
  };
}
