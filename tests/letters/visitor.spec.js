// What a visitor of the website gets.
import { test, expect } from '@playwright/test';

test('the review panel opens only at its own address', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('Literki: nauka liter, sylab i słów');
  await expect(page.locator('#tickets button').first()).toBeVisible();
  await expect(page.locator('#review')).toBeHidden();
  await page.goto('/?review');
  await expect(page.locator('#review')).toBeVisible();
});
test.describe('a phone held sideways', () => {
  test.use({ hasTouch: true, isMobile: true });
  for (const [width, height] of [[915, 412], [667, 375], [568, 320]]) test(`keys stay below the letters at ${width} x ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await page.locator('#tickets [data-mode=words]').click();
    await page.waitForFunction(() => prototype.wanted());
    await expect(page.locator('#keys')).toHaveClass('on');
    await page.locator('#keys').evaluate((keys) => Promise.all(keys.getAnimations().map((a) => a.finished)));
    const boxes = await page.locator('#keys button').evaluateAll((keys) => keys.map((k) => k.getBoundingClientRect().toJSON()));
    expect(boxes).toHaveLength(26);
    expect(Math.min(...boxes.map((b) => b.width))).toBeGreaterThan(36);
    // Letters stand on a line a quarter of the screen above its lower edge.
    expect(Math.min(...boxes.map((b) => b.top))).toBeGreaterThan(height * 0.75);
    expect(Math.max(...boxes.map((b) => b.bottom))).toBeLessThanOrEqual(height);
    expect(Math.min(...boxes.map((b) => b.left))).toBeGreaterThanOrEqual(0);
    expect(Math.max(...boxes.map((b) => b.right))).toBeLessThanOrEqual(width);
    await page.screenshot({ path: `screenshots/phone-sideways-${width}.png` });
  });
});
