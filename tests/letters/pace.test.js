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

/** The steps in the last second of ten, on a screen whose refreshes come in a burst from time to time. `burst` says when, by the number of the refresh. */
const settled = (hz, burst, round = (t) => t) => {
  const due = createPace(), drawn = [];
  for (let i = 0, t = 0; i < hz * 10; i++) { t += burst(i) ? 2.6 : 1000 / hz; if (due(round(t)) && i > hz * 9) drawn.push(i); }
  return steps(drawn);
};
for (const [hz, step] of [[60, 1], [75, 1], [90, 1], [120, 2], [144, 2], [165, 3]]) {
  test(`a burst of refreshes does not change the pace of a screen of ${hz} Hz for good`, () => {
    for (const round of [(t) => t, Math.round]) {
      assert.deepEqual(settled(hz, (i) => i < 40, round), [step], 'at the start');
      assert.deepEqual(settled(hz, (i) => i > 300 && i < 330, round), [step], 'later');
    }
  });
}
test('a window moved to another screen gets the pace of that one', () => {
  for (const [from, to, step] of [[165, 60, 1], [165, 75, 1], [165, 144, 2], [60, 144, 2], [144, 165, 3]]) {
    const due = createPace(), drawn = [];
    for (let i = 0, t = 0; i < 2000; i++) { t += 1000 / (i < 1000 ? from : to); if (due(t) && i > 1800) drawn.push(i); }
    assert.deepEqual(steps(drawn), [step], `${from} to ${to} Hz`);
  }
});
