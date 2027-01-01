import { test, expect } from '@playwright/test';
import { listen, spoken } from './listen.js';

const MODES = { pl: ['letters', 'syllables', 'words', 'pictures', 'balloons', 'train'], en: ['letters', 'words', 'pictures', 'balloons', 'train'] };

// These tests check the rules, not pixels. A small window keeps software rendering on CI quick.
test.use({ viewport: { width: 640, height: 400 } });

for (const [lang, modes] of Object.entries(MODES)) for (const mode of modes) {
  test(`${lang}: ${mode} can be played with the keyboard, and a voice reads it`, async ({ page }) => {
    await listen(page);
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto('/?review');
    await page.locator(`#langs [data-lang=${lang}]`).click();
    await expect(page.locator('#tickets button')).toHaveCount(modes.length);
    await page.locator(`#tickets [data-mode=${mode}]`).click();
    const solved = () => page.evaluate(() => game.solved());
    expect(await solved()).toBe(0);
    if (mode === 'pictures') {
      await page.waitForFunction(() => game.pegs().length > 2);
      // The lines tell how many letters there are, and nothing about how wide they are.
      const gaps = await page.evaluate(() => game.pegs().slice(1).map((x, i) => x - game.pegs()[i]));
      for (const gap of gaps) expect(gap).toBeCloseTo(gaps[0], 5);
    }
    // Types whatever the game waits for until a task is done and read. The very first one may be quicker than its recording.
    await expect(async () => {
      const key = await page.evaluate(() => game.wanted());
      if (key) await page.keyboard.press(key);
      expect(await solved()).toBeGreaterThan(0);
      expect((await spoken(page)).length).toBeGreaterThan(0);
    }).toPass({ timeout: 40_000, intervals: [100] });
    const [length] = await spoken(page);
    expect(length).toBeGreaterThan(0.15);
    expect(length).toBeLessThan(2.5);
    await page.screenshot({ path: `screenshots/game-${lang}-${mode}.png` });
    expect(errors).toEqual([]);
  });
}

test('two mistakes bring up the keyboard with the right key marked', async ({ page }) => {
  await page.goto('/?review');
  await page.locator('#tickets [data-mode=letters]').click();
  await page.waitForFunction(() => game.wanted());
  const key = await page.evaluate(() => game.wanted());
  const wrong = key === 'A' ? 'B' : 'A';
  await page.keyboard.press(wrong);
  await page.keyboard.press(wrong);
  await expect(page.locator('#keys')).toHaveClass('on');
  await expect(page.locator('#keys button.next')).toHaveText(key);
});

test('every new word stands in the middle of the screen', async ({ page }) => {
  await page.goto('/?review');
  await page.locator('#tickets [data-mode=words]').click();
  for (let word = 0; word < 2; word++) {
    await page.waitForFunction(() => game.wanted());
    const { left, right } = await page.evaluate(() => game.edges());
    expect(Math.abs(left + right)).toBeLessThan(0.02);
    const solved = await page.evaluate(() => game.solved());
    await expect(async () => {
      const key = await page.evaluate(() => game.wanted());
      if (key) await page.keyboard.press(key);
      expect(await page.evaluate(() => game.solved())).toBe(solved + 1);
    }).toPass({ timeout: 40_000, intervals: [100] });
  }
});

test('every task fills a dot and every fifth one drops a tile', async ({ page }) => {
  await page.goto('/?review');
  await page.locator('#tickets [data-mode=letters]').click();
  await expect(page.locator('#goal .tiles i')).toHaveCount(4);
  await page.waitForFunction(() => game.wanted());
  await page.evaluate(() => game.demos['Kafelek']());
  await expect(page.locator('#goal .tiles .off')).toHaveCount(1);
  await page.keyboard.press(await page.evaluate(() => game.wanted()));
  await expect(page.locator('#goal .dots .on')).toHaveCount(1);
});

test('a finished picture moves to the album, brings its theme and survives a reload', async ({ page }) => {
  await page.goto('/?review');
  await page.locator('#tickets [data-mode=letters]').click();
  await page.waitForFunction(() => game.wanted());
  await page.evaluate(() => game.demos['Cały obrazek']());
  await expect(page.locator('#goal')).toHaveClass(/present/);
  await expect(page.locator('#goal .tiles i')).toHaveCount(6);
  await page.reload();
  await page.locator('#open-album').click();
  await expect(page.locator('#album section')).toHaveCount(1);
  await expect(page.locator('#album .picture')).toHaveCount(50);
  await expect(page.locator('#album .tiles').first().locator('i')).toHaveCount(0);
  // Only a finished picture can be enlarged, and any touch puts it back.
  const small = page.locator('#album button[data-picture]');
  await expect(small).toHaveCount(1);
  const before = await small.boundingBox();
  await small.click();
  await expect(page.locator('#zoom')).toBeVisible();
  await expect.poll(async () => (await page.locator('#zoom .picture').boundingBox()).width).toBeGreaterThan(before.width * 1.5);
  await page.screenshot({ path: 'screenshots/enlarged.png' });
  await page.locator('#zoom button').click();
  await expect(page.locator('#zoom')).toBeHidden();
  await expect(page.locator('#album')).toBeVisible();
  // From the menu the album is only for looking: pictures with their titles and no choice of a theme.
  await expect(page.locator('#album .shelf .title')).toHaveText(['Bal']);
  await expect(page.locator('#album .themes')).toHaveCount(0);
  await page.locator('#album > button').click();
  // The first picture switched on its theme, and every mode starts in it. During play the first theme can be chosen again.
  await page.locator('#tickets [data-mode=words]').click();
  expect(await page.evaluate(() => game.theme())).toBe('disco');
  await page.locator('#open-album').click();
  const themes = page.locator('#album .themes button');
  await expect(themes).toHaveText(['Słoneczny dzień', 'Bal']);
  await expect(themes.nth(1)).toHaveAttribute('aria-pressed', 'true');
  await themes.nth(0).click();
  await expect(page.locator('#album')).not.toBeVisible();
  expect(await page.evaluate(() => game.theme())).toBe('pastoral');
  await page.locator('#open-album').click();
  await expect(themes.nth(0)).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  await expect(page.locator('#album')).not.toBeVisible();
});
test('albums of single modes become one, and its themes work in every mode of both games', async ({ page }) => {
  // What a page from before January 2027 left: a finished picture in two modes, and 15 tasks in the next ones.
  await page.addInitScript(() => {
    localStorage.setItem('letters.albums', JSON.stringify({ version: 1, albums: { letters: { pictures: 1, tasks: 3 }, words: { pictures: 1, tasks: 12 } } }));
    localStorage.setItem('letters.themes', JSON.stringify({ words: 'disco' }));
  });
  await page.goto('/?review');
  await page.locator('#open-album').click();
  await expect(page.locator('#album .shelf .title')).toHaveText(['Bal', 'Bal', 'Kosmos']);
  await expect(page.locator('#album .tiles .off')).toHaveCount(1);
  await page.locator('#album > button').click();
  for (const mode of ['train', 'syllables']) {
    await page.locator(`#tickets [data-mode=${mode}]`).click();
    await expect(page.locator('#goal .tiles i')).toHaveCount(12);
    await expect(page.locator('#goal .tiles .off')).toHaveCount(1);
    expect(await page.evaluate(() => game.theme())).toBe('disco');
    if (mode === 'train') await page.locator('#home').click();
  }
  await page.locator('#open-album').click();
  await page.locator('#album [data-theme=space]').click();
  await page.locator('#home').click();
  await page.locator('#tabs [data-game=numbers]').click();
  await page.locator('#tickets [data-mode=digits]').click();
  expect(await page.evaluate(() => game.theme())).toBe('space');
  await expect(page.locator('#goal .tiles i')).toHaveCount(4);
  await page.locator('#open-album').click();
  await expect(page.locator('#album .themes button')).toHaveText(['Słoneczny dzień', 'Bal', 'Kosmos']);
  await expect(page.locator('#album button[data-picture]')).toHaveCount(0);
});
test('balloons are free play without a picture', async ({ page }) => {
  await page.goto('/?review');
  await page.locator('#tickets [data-mode=balloons]').click();
  await expect(page.locator('#progress')).toBeVisible();
  await expect(page.locator('#goal')).toBeHidden();
});

test('every theme can be played', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/?review');
  await page.locator('#tickets [data-mode=letters]').click();
  for (const theme of ['Bal', 'Kosmos', 'Pod wodą', 'Szkoła', 'Słodkości', 'Las', 'Zima', 'Plac zabaw', 'Farma', 'Jesienny sad', 'Słoneczny dzień']) {
    await page.waitForFunction(() => game.wanted());
    await page.evaluate((name) => game.demos[name](), theme);
    const solved = await page.evaluate(() => game.solved());
    await page.keyboard.press(await page.evaluate(() => game.wanted()));
    expect(await page.evaluate(() => game.solved())).toBe(solved + 1);
  }
  expect(errors).toEqual([]);
});

/** Two lights, the sky, the scraps, the scenery and one letter. */
const AT_REST = 11;
test('every exit clears the stage and frees its memory', async ({ page }) => {
  await page.goto('/?review');
  await page.locator('#tickets [data-mode=letters]').click();
  await page.waitForFunction(() => game.wanted());
  const objects = () => page.evaluate(() => game.stage().objects);
  for (const exit of ['Skok', 'Puzzle', 'Konfetti', 'Balonik', 'Fikołek']) {
    await page.evaluate((name) => game.demos[name](), exit);
    await page.waitForFunction(() => !game.wanted());
    await page.waitForFunction(() => game.wanted());
    // One letter left and one came.
    await expect.poll(objects, exit).toBe(AT_REST);
  }
});
test('changing themes does not pile up memory', async ({ page }) => {
  await page.goto('/?review');
  await page.locator('#tickets [data-mode=letters]').click();
  await page.waitForFunction(() => game.wanted());
  const visit = async (theme) => {
    await page.evaluate((name) => game.demos[name](), theme);
    await expect.poll(() => page.evaluate(() => game.stage().objects)).toBe(AT_REST);
    return page.evaluate(() => game.stage().geometries);
  };
  const round = async () => { for (const theme of ['Szkoła', 'Las', 'Zima', 'Plac zabaw', 'Farma', 'Jesienny sad']) await visit(theme); };
  await round();
  const first = await visit('Bal');
  await round();
  expect(await visit('Bal')).toBeLessThanOrEqual(first + 3);
});
test('solids in a cut piece do not share space, so the cut does not flicker', async ({ page }) => {
  await page.goto('/?review');
  await page.waitForFunction(() => window.game);
  for (const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') {
    const cuts = await page.evaluate((c) => game.cuts(c), ch);
    expect(cuts).toHaveLength(6);
    for (const solids of cuts) solids.slice(1).forEach(([back], i) => expect(back, ch).toBeGreaterThanOrEqual(solids[i][1] - 1e-6));
  }
});
