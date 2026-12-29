import { test, expect } from '@playwright/test';

let errors;
test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto('/gallery.html');
  await page.waitForFunction(() => window.abcLetters);
});
test.afterEach(() => expect(errors).toEqual([]));

test('every layer of every letter is a watertight solid', async ({ page }) => {
  const open = await page.evaluate(() => abcLetters.letters.flatMap((ch) => abcLetters.layers.map((l) => [ch, l, abcLetters.openEdges(ch, l)])).filter((r) => r[2]));
  expect(open).toEqual([]);
});

test('gallery screenshots at three angles', async ({ page }) => {
  for (const angle of [-0.55, 0, 0.55]) {
    await page.evaluate((a) => abcLetters.angle(a), angle);
    await page.waitForTimeout(250);
    await page.screenshot({ path: `screenshots/gallery${angle}.png` });
  }
});

test('close-ups of difficult letters', async ({ page }) => {
  await page.evaluate(() => abcLetters.angle(0.45));
  for (const ch of 'ASRKBGQOPD') {
    await page.keyboard.press(ch);
    await page.waitForTimeout(200);
    await page.screenshot({ path: `screenshots/${ch}.png`, clip: { x: 340, y: 0, width: 600, height: 720 } });
  }
});
