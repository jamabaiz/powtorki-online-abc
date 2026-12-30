import { test, expect } from '@playwright/test';

test.use({ viewport: { width: 640, height: 400 } });

/** What each theme brings: its letters and the way they leave. */
const SETS = {
  pastoral: ['fredoka enamel', 'puzzle'], disco: ['block neon', 'confetti'],
  space: ['slab metal', 'flip'], underwater: ['plump jelly', 'leap'], school: ['fredoka chalk', 'confetti'],
  sweets: ['plump candy', 'confetti'], forest: ['slab wood', 'confetti'], winter: ['plump ice', 'puzzle'], playground: ['fredoka enamel', 'leap'],
  farm: ['block boards', 'flip'], orchard: ['fredoka polish', 'puzzle'],
};
const open = async (page) => {
  await page.goto('/?review');
  await page.locator('#tickets [data-mode=balloons]').click();
};
const pop = async (page, count) => {
  for (let i = 0; i < count; i++) {
    const before = await page.evaluate(() => game.solved());
    await expect(async () => {
      const key = await page.evaluate(() => game.wanted());
      if (key) await page.keyboard.press(key);
      expect(await page.evaluate(() => game.solved())).toBe(before + 1);
    }).toPass({ timeout: 40_000, intervals: [100] });
  }
};
const theme = (page) => page.evaluate(() => game.balloonTheme());
const dresses = (page) => page.evaluate(() => game.dresses());

// In two halves: a machine without a graphics card needs minutes for all of them.
for (const half of [Object.entries(SETS).slice(0, 6), Object.entries(SETS).slice(6)]) test(`letters of their own and a way of leaving: ${half.map(([name]) => name).join(', ')}`, async ({ page }) => {
  await open(page);
  // Only as many go up as the series of ten still needs.
  let hits = 0;
  const inAir = () => Math.min(5, 10 - hits);
  for (const [name, [dress, exit]] of half) {
    if (name !== 'pastoral') await page.evaluate((label) => game.demos[label](), { disco: 'Balony: Bal', space: 'Balony: Kosmos', underwater: 'Balony: Pod wodą', school: 'Balony: Szkoła', sweets: 'Balony: Słodkości', forest: 'Balony: Las', winter: 'Balony: Zima', playground: 'Balony: Plac zabaw', farm: 'Balony: Farma', orchard: 'Balony: Jesienny sad' }[name]);
    await expect.poll(() => dresses(page), name).toEqual(Array(inAir()).fill(dress));
    await pop(page, 1);
    hits++;
    expect(await page.evaluate(() => game.lastExit()), name).toBe(exit);
  }
  // Two lights, the sky, five kinds of scraps, the powder, the scenery and the balloons: nothing stays behind.
  await expect.poll(() => page.evaluate(() => game.stage().objects)).toBe(10 + inAir());
});
test('ten hits bring the next theme, and no balloon is left over', async ({ page }) => {
  await open(page);
  await pop(page, 7);
  // Only the balloons that the series still needs go up.
  await expect.poll(async () => (await dresses(page)).length).toBe(3);
  await pop(page, 2);
  expect(await dresses(page)).toHaveLength(1);
  expect(await theme(page)).toBe('pastoral');
  await pop(page, 1);
  expect(await dresses(page)).toHaveLength(0);
  await expect.poll(() => theme(page)).toBe('disco');
  await expect.poll(() => dresses(page)).toEqual(Array(5).fill('block neon'));
});
test('balloons work without the extra fonts', async ({ page }) => {
  await page.route(/(block|plump|slab)-.*\.js/, (route) => route.abort());
  await open(page);
  await page.evaluate(() => game.demos['Balony: Bal']());
  await expect.poll(() => dresses(page)).toEqual(Array(5).fill('fredoka neon'));
  await pop(page, 1);
});
test('the extra fonts load only for balloons', async ({ page }) => {
  const files = [];
  page.on('request', (r) => files.push(r.url()));
  await page.goto('/?review');
  await page.locator('#tickets [data-mode=words]').click();
  await page.waitForFunction(() => game.wanted());
  expect(files.filter((f) => /(block|plump|slab)-/.test(f))).toEqual([]);
});
