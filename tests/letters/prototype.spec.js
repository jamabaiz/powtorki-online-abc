import { test, expect } from '@playwright/test';

const MODES = { pl: ['letters', 'syllables', 'words', 'pictures', 'balloons'], en: ['letters', 'words', 'pictures', 'balloons'] };

// These tests check the rules, not pixels. A small window keeps software rendering on CI quick.
test.use({ viewport: { width: 640, height: 400 } });

for (const [lang, modes] of Object.entries(MODES)) for (const mode of modes) {
  test(`${lang}: ${mode} can be played with the keyboard`, async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto('/');
    await page.locator(`#langs [data-lang=${lang}]`).click();
    await expect(page.locator('#tickets button')).toHaveCount(modes.length);
    await page.locator(`#tickets [data-mode=${mode}]`).click();
    const solved = () => page.evaluate(() => prototype.solved());
    expect(await solved()).toBe(0);
    // Types whatever the game waits for until the first task is done.
    await expect(async () => {
      const key = await page.evaluate(() => prototype.wanted());
      if (key) await page.keyboard.press(key);
      expect(await solved()).toBeGreaterThan(0);
    }).toPass({ timeout: 40_000, intervals: [100] });
    await page.screenshot({ path: `screenshots/prototype-${lang}-${mode}.png` });
    expect(errors).toEqual([]);
  });
}

test('two mistakes bring up the keyboard with the right key marked', async ({ page }) => {
  await page.goto('/');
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
  await page.goto('/');
  await page.locator('#tickets [data-mode=words]').click();
  for (let word = 0; word < 2; word++) {
    await page.waitForFunction(() => prototype.wanted());
    const { left, right } = await page.evaluate(() => prototype.edges());
    expect(Math.abs(left + right)).toBeLessThan(0.02);
    const solved = await page.evaluate(() => prototype.solved());
    await expect(async () => {
      const key = await page.evaluate(() => prototype.wanted());
      if (key) await page.keyboard.press(key);
      expect(await page.evaluate(() => prototype.solved())).toBe(solved + 1);
    }).toPass({ timeout: 40_000, intervals: [100] });
  }
});

test('every task fills a dot and every fifth one drops a tile', async ({ page }) => {
  await page.goto('/');
  await page.locator('#tickets [data-mode=letters]').click();
  await expect(page.locator('#goal .tiles i')).toHaveCount(4);
  await page.waitForFunction(() => prototype.wanted());
  await page.evaluate(() => prototype.demos['Kafelek']());
  await expect(page.locator('#goal .tiles .off')).toHaveCount(1);
  await page.keyboard.press(await page.evaluate(() => prototype.wanted()));
  await expect(page.locator('#goal .dots .on')).toHaveCount(1);
});

test('a finished picture moves to the album, brings its theme and survives a reload', async ({ page }) => {
  await page.goto('/');
  await page.locator('#tickets [data-mode=letters]').click();
  await page.waitForFunction(() => prototype.wanted());
  await page.evaluate(() => prototype.demos['Cały obrazek']());
  await expect(page.locator('#goal')).toHaveClass(/present/);
  await expect(page.locator('#goal .tiles i')).toHaveCount(6);
  await page.reload();
  await page.locator('#open-album').click();
  await expect(page.locator('#album section').first().locator('.picture')).toHaveCount(4);
  await expect(page.locator('#album section').first().locator('.tiles').first().locator('i')).toHaveCount(0);
  // The first picture switched on its theme. The first theme can be chosen again.
  const themes = page.locator('#album section').first().locator('.themes button');
  await expect(themes).toHaveText(['Sielanka', 'Disco']);
  await expect(themes.nth(1)).toHaveAttribute('aria-pressed', 'true');
  await themes.nth(0).click();
  await expect(page.locator('#album')).not.toBeVisible();
  await page.locator('#open-album').click();
  await expect(themes.nth(0)).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  await expect(page.locator('#album')).not.toBeVisible();
});
test('balloons are free play without a picture', async ({ page }) => {
  await page.goto('/');
  await page.locator('#tickets [data-mode=balloons]').click();
  await expect(page.locator('#progress')).toBeVisible();
  await expect(page.locator('#goal')).toBeHidden();
});

test('every theme can be played', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/');
  await page.locator('#tickets [data-mode=letters]').click();
  for (const theme of ['Disco', 'Kosmos', 'Podwodny świat', 'Sielanka']) {
    await page.waitForFunction(() => prototype.wanted());
    await page.evaluate((name) => prototype.demos[name](), theme);
    const solved = await page.evaluate(() => prototype.solved());
    await page.keyboard.press(await page.evaluate(() => prototype.wanted()));
    expect(await page.evaluate(() => prototype.solved())).toBe(solved + 1);
  }
  expect(errors).toEqual([]);
});

/** Two lights, the sky, the scraps, the scenery and one letter. */
const AT_REST = 6;
test('every exit clears the stage and frees its memory', async ({ page }) => {
  await page.goto('/');
  await page.locator('#tickets [data-mode=letters]').click();
  await page.waitForFunction(() => prototype.wanted());
  const objects = () => page.evaluate(() => prototype.stage().objects);
  for (const exit of ['Skok', 'Puzzle', 'Konfetti', 'Balonik', 'Fikołek']) {
    await page.evaluate((name) => prototype.demos[name](), exit);
    await page.waitForFunction(() => !prototype.wanted());
    await page.waitForFunction(() => prototype.wanted());
    // One letter left and one came.
    await expect.poll(objects, exit).toBe(AT_REST);
  }
});
test('changing themes does not pile up memory', async ({ page }) => {
  await page.goto('/');
  await page.locator('#tickets [data-mode=letters]').click();
  await page.waitForFunction(() => prototype.wanted());
  const visit = async (theme) => {
    await page.evaluate((name) => prototype.demos[name](), theme);
    await expect.poll(() => page.evaluate(() => prototype.stage().objects)).toBe(AT_REST);
    return page.evaluate(() => prototype.stage().geometries);
  };
  await visit('Kosmos');
  const first = await visit('Disco');
  await visit('Kosmos');
  expect(await visit('Disco')).toBeLessThanOrEqual(first + 3);
});
test('solids in a cut piece do not share space, so the cut does not flicker', async ({ page }) => {
  await page.goto('/');
  for (const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') {
    const cuts = await page.evaluate((c) => prototype.cuts(c), ch);
    expect(cuts).toHaveLength(6);
    for (const solids of cuts) solids.slice(1).forEach(([back], i) => expect(back, ch).toBeGreaterThanOrEqual(solids[i][1] - 1e-6));
  }
});
