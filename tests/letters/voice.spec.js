// The recordings that the game plays after a finished task.
import { test, expect } from '@playwright/test';

test.use({ viewport: { width: 640, height: 400 } });

/** Notes how long each recording is that starts to play. */
const listen = (page) => page.addInitScript(() => {
  window.spoken = [];
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...time) { window.spoken.push(this.buffer.duration); return start.apply(this, time); };
});
async function solve(page, tasks) {
  await expect(async () => {
    const key = await page.evaluate(() => game.wanted());
    if (key) await page.keyboard.press(key);
    expect(await page.evaluate(() => game.solved())).toBeGreaterThanOrEqual(tasks);
  }).toPass({ timeout: 40_000, intervals: [100] });
}
const spoken = (page) => page.evaluate(() => window.spoken);

for (const mode of ['letters', 'syllables', 'words', 'balloons']) test(`${mode}: the voice says what was typed`, async ({ page }) => {
  await listen(page);
  await page.goto('/?review');
  await page.locator(`#tickets [data-mode=${mode}]`).click();
  await solve(page, 3);
  const lengths = await spoken(page);
  expect(lengths.length).toBeGreaterThan(0);
  for (const length of lengths) { expect(length).toBeGreaterThan(0.15); expect(length).toBeLessThan(2.5); }
});
test('without sound the game is silent', async ({ page }) => {
  await listen(page);
  await page.goto('/?review');
  await page.locator('#sound').click();
  await page.locator('#tickets [data-mode=letters]').click();
  await solve(page, 2);
  expect(await spoken(page)).toEqual([]);
});
test('without the recordings the game goes on', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.route('**/*.mp3', (route) => route.abort());
  await listen(page);
  await page.goto('/?review');
  await page.locator('#tickets [data-mode=letters]').click();
  await solve(page, 3);
  expect(await spoken(page)).toEqual([]);
  expect(errors).toEqual([]);
});
