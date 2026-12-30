import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createQuality } from '@abc/shared/theatre/quality.ts';

/** Runs a pretend computer whose frame time depends on the settings. */
const run = (pixelRatio, cost, frames = 1200) => {
  const applied = [];
  const quality = createQuality(pixelRatio, (settings) => applied.push(settings));
  for (let i = 0; i < frames; i++) quality.frame(cost(quality.settings, i));
  return { applied, settings: quality.settings };
};

test('a fast computer keeps full quality', () => {
  assert.deepEqual(run(1.5, () => 16.7).applied, []);
});
test('single hitches change nothing', () => {
  assert.deepEqual(run(1.5, (_, i) => (i % 10 ? 16.7 : 400)).applied, []);
});
test('resolution goes down only as far as needed, and shadows stay', () => {
  const { settings } = run(1.5, ({ pixelRatio }) => 20 * pixelRatio ** 2);
  assert.deepEqual(settings, { pixelRatio: 1, shadows: true });
});
test('a phone with a sharper picture gives up the extra dots first', () => {
  const { settings } = run(2, ({ pixelRatio }) => 8 * pixelRatio ** 2);
  assert.deepEqual(settings, { pixelRatio: 1.5, shadows: true });
});
test('shadows go when a low resolution is not enough', () => {
  const { settings } = run(1.5, ({ pixelRatio, shadows }) => 25 * pixelRatio + (shadows ? 25 : 0));
  assert.deepEqual(settings, { pixelRatio: 0.75, shadows: false });
});
test('when resolution does not help it comes back, and shadows are tried', () => {
  const { settings } = run(1.5, ({ shadows }) => (shadows ? 40 : 20));
  assert.deepEqual(settings, { pixelRatio: 1.5, shadows: false });
});
test('a slow screen keeps full quality, because nothing helps', () => {
  const { settings, applied } = run(1.5, () => 33.3);
  assert.deepEqual(settings, { pixelRatio: 1.5, shadows: true });
  assert.ok(applied.length <= 4);
});
