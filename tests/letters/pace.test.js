import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPace } from '@abc/shared/theatre/pace.ts';

/** The refreshes of the screen that got a picture. `cost` is how many refreshes pass after a picture until the next call. */
const pictures = (hz, { round = (t) => t, cost = () => 1 } = {}) => {
  const due = createPace(), drawn = [];
  for (let n = 0; n < 600;) if (due(round((n * 1000) / hz))) { drawn.push(n); n += cost(n); } else n++;
  return drawn;
};
const steps = (drawn) => [...new Set(drawn.slice(1).map((n, i) => n - drawn[i]))];

for (const [hz, step] of [[30, 1], [60, 1], [75, 1], [90, 1], [120, 2], [144, 2], [165, 3], [240, 4]]) {
  test(`a screen of ${hz} Hz gets equal steps`, () => {
    assert.deepEqual(steps(pictures(hz)), [step]);
    // Firefox rounds times to whole milliseconds.
    assert.deepEqual(steps(pictures(hz, { round: Math.round })), [step]);
  });
}
test('a computer that misses refreshes while it draws keeps the pace of the screen', () => {
  assert.deepEqual(steps(pictures(165, { cost: () => 2 })), [3]);
});
test('after a hitch the pace goes on at once', () => {
  const drawn = pictures(165, { cost: (n) => (n > 300 && n < 304 ? 20 : 1) });
  assert.deepEqual(steps(drawn), [3, 20]);
});
