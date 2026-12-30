// The screen for the parent, and the letters with marks that it adds to the game.
import { test, expect } from '@playwright/test';

test.use({ viewport: { width: 640, height: 400 } });

const CHOICES = 'letters.choices';
/** Starts with a choice that was saved earlier. */
const choose = (page, choice) => page.addInitScript(([key, pl]) => localStorage.setItem(key, JSON.stringify({ version: 1, choices: { pl: { letters: [], words: [], ...pl } } })), [CHOICES, choice]);
async function openParent(page) {
  await page.locator('#open-parent').hover();
  await page.mouse.down();
  await expect(page.locator('#parent')).toBeVisible();
  await page.mouse.up();
}

test('a chosen set of letters and an added word appear in the game and survive a reload', async ({ page }) => {
  await page.goto('/?review');
  await openParent(page);
  const letters = page.locator('#parent [data-letter]'), chosen = page.locator('#parent [data-letter][aria-pressed=true]');
  await expect(letters).toHaveCount(32);
  await expect(chosen).toHaveCount(23);
  await page.locator('[data-set=none]').click();
  await expect(chosen).toHaveCount(0);
  await page.locator('[data-letter=Ż]').click();
  await expect(chosen).toHaveCount(1);
  const input = page.locator('#parent input[name=word]');
  await input.fill('dwa słowa');
  await input.press('Enter');
  await expect(page.locator('#word-error')).not.toBeEmpty();
  await input.fill('Zośka');
  await input.press('Enter');
  await expect(page.locator('#word-error')).toBeEmpty();
  await expect(page.locator('#parent li')).toHaveText(['ZOŚKA×']);
  await page.screenshot({ path: 'screenshots/parent.png' });
  await page.keyboard.press('Escape');
  await expect(page.locator('#parent')).toBeHidden();
  await page.reload();
  await page.locator('#tickets [data-mode=letters]').click();
  await page.waitForFunction(() => game.wanted() === 'Ż');
  await page.locator('#home').click();
  await page.locator('#tickets [data-mode=words]').click();
  await page.waitForFunction(() => game.wanted() === 'Z');
  // The plain letter counts for Ś, so any keyboard will do.
  for (const key of 'zoska') await page.keyboard.press(key);
  expect(await page.evaluate(() => game.solved())).toBe(1);
});
test('a short press only tells the parent what to do', async ({ page }) => {
  await page.goto('/');
  await page.locator('#open-parent').click();
  await expect(page.locator('#open-parent span')).toBeVisible();
  await expect(page.locator('#parent')).toBeHidden();
  await page.locator('#tickets [data-mode=letters]').click();
  await expect(page.locator('#open-parent')).toBeHidden();
});
test('each language has its own choice', async ({ page }) => {
  await choose(page, { letters: ['A', 'Ą'], words: ['ALA'] });
  await page.goto('/');
  await openParent(page);
  await expect(page.locator('#parent [aria-pressed=true][data-letter]')).toHaveCount(2);
  await page.locator('[data-language=en]').click();
  await expect(page.locator('#parent [aria-pressed=true][data-letter]')).toHaveCount(26);
  await expect(page.locator('#parent li')).toHaveCount(0);
});
test('every letter with a mark can be played in letters and balloons', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await choose(page, { letters: [...'ĄĆĘŁŃÓŚŹŻ'] });
  await page.goto('/?review');
  for (const mode of ['letters', 'balloons']) {
    await page.locator(`#tickets [data-mode=${mode}]`).click();
    await page.waitForFunction(() => game.wanted());
    await expect(async () => {
      const key = await page.evaluate(() => game.wanted());
      if (key) await page.evaluate((k) => dispatchEvent(new KeyboardEvent('keydown', { key: k })), key);
      expect(await page.evaluate(() => game.solved())).toBeGreaterThan(1);
    }).toPass({ timeout: 40_000, intervals: [100] });
    await page.locator('#home').click();
  }
  expect(errors).toEqual([]);
});
test.describe('on a phone', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
  const key = (page, ch) => page.locator(`#keys div [data-ch=${ch}]`);
  /** A finger on the key, for as long as asked. */
  const finger = (page, type, target) => target.evaluate((el, t) => {
    const { left, top, width, height } = el.getBoundingClientRect();
    el.dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: 5, pointerType: 'touch', clientX: left + width / 2, clientY: top + height / 2 }));
  }, type);
  const solved = (page) => page.evaluate(() => game.solved());

  test('the chosen order of the keys holds in every mode', async ({ page }) => {
    await page.goto('/?review');
    await openParent(page);
    await page.locator('[data-keys=qwerty]').click();
    await expect(page.locator('[data-keys=qwerty]')).toHaveAttribute('aria-pressed', 'true');
    await page.screenshot({ path: 'screenshots/parent-keys.png' });
    await page.reload();
    await page.locator('#tickets [data-mode=letters]').click();
    await expect(page.locator('#keys')).toHaveAttribute('data-order', 'qwerty');
    // Two fingers that move apart do not zoom the page.
    const touch = await page.context().newCDPSession(page);
    for (const gap of [20, 50, 80, 110, 140]) await touch.send('Input.dispatchTouchEvent', { type: gap === 20 ? 'touchStart' : 'touchMove', touchPoints: [{ x: 195 - gap, y: 300, id: 0 }, { x: 195 + gap, y: 300, id: 1 }] });
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => visualViewport.scale)).toBe(1);
  });
  test('a long press on A types Ą', async ({ page }) => {
    await choose(page, { letters: ['Ą'] });
    await page.goto('/?review');
    await page.locator('#tickets [data-mode=letters]').click();
    await page.waitForFunction(() => game.wanted());
    await expect(key(page, 'A').locator('small svg')).toHaveCount(1);
    await finger(page, 'pointerdown', key(page, 'A'));
    expect(await solved(page)).toBe(0);
    await expect(page.locator('#keys .marks button')).toHaveCount(1);
    await expect.poll(() => solved(page)).toBe(1);
    await finger(page, 'pointerup', key(page, 'A'));
    await expect(page.locator('#keys .marks')).toHaveCount(0);
    // A child who cannot hold the key yet is not stuck.
    await page.waitForFunction(() => game.wanted());
    await finger(page, 'pointerdown', key(page, 'A'));
    await finger(page, 'pointerup', key(page, 'A'));
    expect(await solved(page)).toBe(2);
  });
  test('a long press on Z lets the child choose between Ź and Ż', async ({ page }) => {
    await choose(page, { letters: ['Ź', 'Ż'] });
    await page.goto('/?review');
    await page.locator('#tickets [data-mode=letters]').click();
    await page.waitForFunction(() => game.wanted());
    const wanted = await page.evaluate(() => game.wanted()), mark = (ch) => page.locator(`#keys .marks [data-ch=${ch}]`);
    await finger(page, 'pointerdown', key(page, 'Z'));
    await expect(mark(wanted)).toBeVisible();
    await page.screenshot({ path: 'screenshots/phone-marks.png' });
    await finger(page, 'pointerup', key(page, 'Z'));
    expect(await solved(page)).toBe(0);
    await finger(page, 'pointerdown', mark(wanted));
    expect(await solved(page)).toBe(1);
    await expect(page.locator('#keys .marks')).toHaveCount(0);
  });
});
