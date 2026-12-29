import { test, expect } from '@playwright/test';

const MODES = { pl: ['letters', 'syllables', 'words', 'pictures', 'balloons'], en: ['letters', 'words', 'pictures', 'balloons'] };

// These tests check the rules, not pixels. A small window keeps software rendering on CI quick.
test.use({ viewport: { width: 640, height: 400 } });

for (const [lang, modes] of Object.entries(MODES)) for (const mode of modes) {
  test(`${lang}: ${mode} can be played with the keyboard`, async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto('/prototype.html');
    await page.locator(`#langs [data-lang=${lang}]`).click();
    await expect(page.locator('#tickets button')).toHaveCount(modes.length);
    await page.locator(`#tickets [data-mode=${mode}]`).click();
    const solved = page.locator('#progress li.on');
    await expect(solved).toHaveCount(0);
    // Types whatever the game waits for until the first task is done.
    await expect(async () => {
      const key = await page.evaluate(() => prototype.wanted());
      if (key) await page.keyboard.press(key);
      expect(await solved.count()).toBeGreaterThan(0);
    }).toPass({ timeout: 40_000, intervals: [100] });
    await page.screenshot({ path: `screenshots/prototype-${lang}-${mode}.png` });
    expect(errors).toEqual([]);
  });
}

test('two mistakes bring up the keyboard with the right key marked', async ({ page }) => {
  await page.goto('/prototype.html');
  await page.locator('#tickets [data-mode=letters]').click();
  await page.waitForFunction(() => prototype.wanted());
  const key = await page.evaluate(() => prototype.wanted());
  const wrong = key === 'A' ? 'B' : 'A';
  await page.keyboard.press(wrong);
  await page.keyboard.press(wrong);
  await expect(page.locator('#keys')).toHaveClass('on');
  await expect(page.locator('#keys button.next')).toHaveText(key);
});

test('every new word stands in the middle of the screen', async ({ page }) => {
  await page.goto('/prototype.html');
  await page.locator('#tickets [data-mode=words]').click();
  for (let word = 0; word < 2; word++) {
    await page.waitForFunction(() => prototype.wanted());
    const { left, right } = await page.evaluate(() => prototype.edges());
    expect(Math.abs(left + right)).toBeLessThan(0.02);
    const solved = await page.locator('#progress li.on').count();
    await expect(async () => {
      const key = await page.evaluate(() => prototype.wanted());
      if (key) await page.keyboard.press(key);
      expect(await page.locator('#progress li.on').count()).toBe(solved + 1);
    }).toPass({ timeout: 40_000, intervals: [100] });
  }
});
