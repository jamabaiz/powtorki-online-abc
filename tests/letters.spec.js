import { test, expect } from '@playwright/test';

let errors;
test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto('/');
  await page.waitForFunction(() => window.literki);
});
test.afterEach(() => expect(errors).toEqual([]));

test('każda warstwa każdej litery jest szczelną bryłą', async ({ page }) => {
  const open = await page.evaluate(() => literki.letters.flatMap((ch) => literki.layers.map((l) => [ch, l, literki.openEdges(ch, l)])).filter((r) => r[2]));
  expect(open).toEqual([]);
});

test('zrzuty galerii pod trzema kątami', async ({ page }) => {
  for (const angle of [-0.55, 0, 0.55]) {
    await page.evaluate((a) => literki.angle(a), angle);
    await page.waitForTimeout(250);
    await page.screenshot({ path: `screenshots/galeria${angle}.png` });
  }
});

test('zbliżenia trudnych liter', async ({ page }) => {
  await page.evaluate(() => literki.angle(0.45));
  for (const ch of 'SRKBGQ') {
    await page.keyboard.press(ch);
    await page.waitForTimeout(200);
    await page.screenshot({ path: `screenshots/${ch}.png`, clip: { x: 340, y: 0, width: 600, height: 720 } });
  }
});
