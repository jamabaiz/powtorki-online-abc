import { test, expect } from '@playwright/test';

test.use({ viewport: { width: 640, height: 400 } });

const open = async (page, pictures) => {
  await page.addInitScript((n) => localStorage['letters.albums'] ??= JSON.stringify({ version: 1, albums: { words: { pictures: n, tasks: 0 } } }), pictures);
  await page.goto('/');
  await page.locator('#tickets [data-mode=balloons]').click();
};
/** Pops balloons and returns how each letter left. */
const pop = async (page, count) => {
  const exits = [];
  while (exits.length < count) {
    const before = await page.evaluate(() => prototype.solved());
    await expect(async () => {
      const key = await page.evaluate(() => prototype.wanted());
      if (key) await page.keyboard.press(key);
      expect(await page.evaluate(() => prototype.solved())).toBe(before + 1);
    }).toPass({ timeout: 40_000, intervals: [100] });
    exits.push(await page.evaluate(() => prototype.lastExit()));
  }
  return exits;
};
const theme = (page) => page.evaluate(() => JSON.parse(localStorage['letters.themes'] ?? '{}').balloons);

test('popped letters leave in every way but with another balloon', async ({ page }) => {
  await open(page, 0);
  expect(new Set(await pop(page, 8))).toEqual(new Set(['leap', 'puzzle', 'confetti', 'flip']));
  // Two lights, the sky, the scraps, the scenery and five balloons: nothing stays behind.
  await expect.poll(() => page.evaluate(() => prototype.stage().objects)).toBe(10);
});
test('a celebration brings the next unlocked theme', async ({ page }) => {
  await open(page, 1);
  await pop(page, 10);
  await expect.poll(() => theme(page)).toBe('disco');
});
test('without a finished picture balloons stay pastoral', async ({ page }) => {
  await open(page, 0);
  await pop(page, 10);
  await page.waitForTimeout(3000);
  expect(await theme(page)).toBeUndefined();
});
test('balloons bring different fonts and materials', async ({ page }) => {
  await open(page, 0);
  const seen = new Set();
  await expect.poll(async () => { await pop(page, 1); for (const d of await page.evaluate(() => prototype.dresses())) seen.add(d); return new Set([...seen].map((d) => d.split(' ')[0])).size; }).toBe(4);
  expect(new Set([...seen].map((d) => d.split(' ')[1])).size).toBeGreaterThan(3);
});
test('balloons work without the extra fonts', async ({ page }) => {
  await page.route(/(block|plump|slab)-.*\.js/, (route) => route.abort());
  await open(page, 0);
  await pop(page, 3);
  expect(new Set((await page.evaluate(() => prototype.dresses())).map((d) => d.split(' ')[0]))).toEqual(new Set(['fredoka']));
});
test('the extra fonts load only for balloons', async ({ page }) => {
  const files = [];
  page.on('request', (r) => files.push(r.url()));
  await page.goto('/');
  await page.locator('#tickets [data-mode=words]').click();
  await page.waitForFunction(() => prototype.wanted());
  expect(files.filter((f) => /(block|plump|slab)-/.test(f))).toEqual([]);
});
