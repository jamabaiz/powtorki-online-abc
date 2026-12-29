// The game without its recordings. That it plays them is checked in game.spec.js, in every mode.
import { test, expect } from '@playwright/test';
import { listen, spoken } from './listen.js';

test.use({ viewport: { width: 640, height: 400 } });

async function solve(page, tasks) {
  await expect(async () => {
    const key = await page.evaluate(() => game.wanted());
    if (key) await page.keyboard.press(key);
    expect(await page.evaluate(() => game.solved())).toBeGreaterThanOrEqual(tasks);
  }).toPass({ timeout: 40_000, intervals: [100] });
}

test('without sound the game is silent', async ({ page }) => {
  await listen(page);
  await page.goto('/?review');
  await page.locator('#sound').click();
  await page.locator('#tickets [data-mode=letters]').click();
  await solve(page, 1);
  expect(await spoken(page)).toEqual([]);
});
test('without the recordings the game goes on', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.route('**/*.mp3', (route) => route.abort());
  await listen(page);
  await page.goto('/?review');
  await page.locator('#tickets [data-mode=letters]').click();
  await solve(page, 2);
  expect(await spoken(page)).toEqual([]);
  expect(errors).toEqual([]);
});
