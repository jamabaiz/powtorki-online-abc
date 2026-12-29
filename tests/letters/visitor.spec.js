// What a visitor of the website gets.
import { test, expect } from '@playwright/test';

test('the review panel opens only at its own address', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('Literki: nauka liter, sylab i słów');
  await expect(page.locator('#tickets button').first()).toBeVisible();
  await expect(page.locator('#review')).toBeHidden();
  expect(await page.evaluate(() => typeof game)).toBe('undefined');
  await page.goto('/?review');
  await expect(page.locator('#review')).toBeVisible();
});
test('the chosen language and silence are remembered', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#tickets button')).toHaveCount(5);
  await page.locator('#langs [data-lang=en]').click();
  await page.locator('#sound').click();
  await page.reload();
  await expect(page.locator('#tickets button')).toHaveCount(4);
  await expect(page.locator('#langs [data-lang=en]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#sound')).toHaveAttribute('aria-pressed', 'false');
});
test('Escape leaves a mode', async ({ page }) => {
  await page.goto('/');
  await page.locator('#tickets [data-mode=letters]').click();
  await expect(page.locator('#goal')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#tickets button').first()).toBeVisible();
  await expect(page.locator('#goal')).toBeHidden();
});
test.describe('a phone', () => {
  test.use({ hasTouch: true, isMobile: true });
  test('back leaves a mode for the menu, and only then the website', async ({ page }) => {
    const inMenu = () => expect(page.locator('body')).toHaveClass('in-menu'), inGame = () => expect(page.locator('body')).not.toHaveClass('in-menu');
    const play = async (mode) => { await page.locator(`#tickets [data-mode=${mode}]`).click(); await inGame(); };
    await page.goto('/gallery.html');
    await page.goto('/');
    await play('letters');
    await page.goBack();
    await inMenu();
    await page.goForward();
    await inGame();
    await expect(page.locator('#goal')).toBeVisible();
    // The button on the screen, also pressed twice, takes the same step back.
    await page.locator('#home').evaluate((home) => { home.click(); home.click(); });
    await inMenu();
    await play('words');
    await page.locator('#open-album').click();
    await page.evaluate(() => history.back());
    await inMenu();
    await expect(page.locator('#album')).toBeHidden();
    await play('syllables');
    await page.reload();
    await inMenu();
    await page.waitForFunction(() => !history.state);
    await page.goBack();
    await expect(page).toHaveURL(/gallery/);
  });
  for (const [width, height] of [[915, 412], [667, 375], [568, 320], [390, 844], [360, 640]]) test(`keys fit a finger and stay below the letters at ${width} x ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/?review');
    await page.locator('#tickets [data-mode=words]').click();
    await page.waitForFunction(() => game.wanted());
    await expect(page.locator('#keys')).toHaveClass('on');
    await page.locator('#keys').evaluate((keys) => Promise.all(keys.getAnimations().map((a) => a.finished)));
    const boxes = await page.locator('#keys button').evaluateAll((keys) => keys.map((k) => ({ ch: k.dataset.ch, ...k.getBoundingClientRect().toJSON() })));
    expect(boxes).toHaveLength(26);
    expect(Math.min(...boxes.map((b) => b.width))).toBeGreaterThan(36);
    expect(Math.min(...boxes.map((b) => b.height))).toBeGreaterThanOrEqual(44);
    expect(Math.max(...boxes.map((b) => b.bottom))).toBeLessThanOrEqual(height);
    expect(Math.min(...boxes.map((b) => b.left))).toBeGreaterThanOrEqual(0);
    expect(Math.max(...boxes.map((b) => b.right))).toBeLessThanOrEqual(width);
    // A child who learns the alphabet finds the letters in its order.
    expect(boxes.sort((a, b) => a.top - b.top || a.left - b.left).map((b) => b.ch).join('')).toBe('ABCDEFGHIJKLMNOPQRSTUVWXYZ');
    const top = boxes[0].top / height;
    await expect.poll(() => page.evaluate(() => game.ground())).toBeLessThan(top);
    await page.screenshot({ path: `screenshots/phone-${width}.png` });
  });
});
