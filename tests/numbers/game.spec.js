import { test, expect } from '@playwright/test';

const MODES = ['digits', 'words', 'numerals', 'count', 'find', 'sums', 'feed', 'train', 'ten'];
const PHONES = { upright: { width: 360, height: 600 }, sideways: { width: 740, height: 360 } };
let errors;
test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.addInitScript(() => { if (!localStorage.getItem('site.game')) localStorage.setItem('site.game', 'numbers'); });
});
test.afterEach(() => expect(errors).toEqual([]));

/** Lets seconds of the game pass at once, so the tests do not depend on the speed of the machine. */
const skip = (page, seconds) => page.evaluate((s) => numbers.skip(s), seconds);
async function open(page, mode) {
  await page.goto('/?review');
  // The review panel of the letters lies over the stage. It may open after the numbers are there, and only then it can be hidden for good.
  await page.waitForFunction(() => window.numbers && !document.querySelector('#review').hidden);
  await page.evaluate(() => { document.querySelector('#review').hidden = true; });
  await page.locator(`#tickets [data-mode=${mode}]`).click();
  await task(page);
}
/** Waits for the next task and returns it. */
async function task(page) {
  for (let i = 0; i < 40; i++) { const now = await page.evaluate(() => numbers.task()); if (now) return now; await skip(page, 0.5); }
  throw new Error('No task came');
}
const wanted = (page) => page.evaluate(() => numbers.wanted());
const solved = (page) => page.evaluate(() => numbers.solved());
async function type(page) {
  for (let key = await wanted(page), i = 0; key !== null && i < 30; key = await wanted(page), i++) await page.keyboard.press(key === ' ' ? 'Space' : key);
}

for (const mode of MODES) test(`${mode}: a child can play with the keyboard`, async ({ page }) => {
  await open(page, mode);
  for (let i = 1; i <= 3; i++) { await task(page); await type(page); expect(await solved(page)).toBe(i); }
  await expect(page.locator('#goal .dots .on')).toHaveCount(3);
  // A wrong key costs nothing.
  await task(page);
  const key = await wanted(page);
  if (mode !== 'feed') { await page.keyboard.press(mode === 'words' ? (key === 'X' ? 'Q' : 'X') : String((Number(key) + 1) % 10)); expect(await wanted(page)).toBe(key); }
  // Help comes in time and ends at the key.
  await skip(page, 13);
  await expect(page.locator('#keys')).toHaveClass(/on/);
  await expect(page.locator('#keys .next')).toHaveCount(1);
  await page.locator('#home').click();
  await expect(page.locator('#tickets button').first()).toBeVisible();
});

test('the menu shows both games and opens with the last one', async ({ page }) => {
  await page.goto('/?review');
  await expect(page.locator('#tickets button')).toHaveCount(9);
  await page.locator('#tabs [data-game=letters]').click();
  await expect(page.locator('#tickets button')).toHaveCount(6);
  await page.locator('#tickets [data-mode=words]').click();
  await page.goBack();
  await page.locator('#tabs [data-game=numbers]').click();
  await page.locator('#tickets [data-mode=words]').click();
  await expect(page.locator('#tabs')).toBeHidden();
  await task(page);
  expect((await page.evaluate(() => numbers.task())).mode).toBe('words');
  await page.goBack();
  await expect(page.locator('#tickets button')).toHaveCount(9);
  await page.goForward();
  await task(page);
  await page.reload();
  await expect(page.locator('#tabs [data-game=numbers]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#tickets button')).toHaveCount(9);
});
/** Puts finished pictures and tasks in the album before the page opens. */
const progress = (page, pictures, tasks) => page.addInitScript((numbers) => localStorage.setItem('numbers.albums', JSON.stringify({ version: 1, albums: { numbers } })), { pictures, tasks });
/** Keeps what is said, and waits until the recordings are there. */
async function listen(page, mode) {
  // Keeps the length of everything that is played for longer than a note.
  await page.addInitScript(() => {
    window.said = [];
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...when) { if (this.buffer.duration > 0.3) said.push(this.buffer.duration); return start.apply(this, when); };
    // Counts the recordings that were asked for and are not decoded yet.
    window.asked = 0; window.decoded = 0;
    const get = window.fetch, decode = OfflineAudioContext.prototype.decodeAudioData;
    window.fetch = (url, ...more) => { if (/\.mp3$/.test(url)) asked++; return get(url, ...more); };
    OfflineAudioContext.prototype.decodeAudioData = async function (...data) { const voice = await decode.apply(this, data); setTimeout(() => decoded++); return voice; };
  });
  await open(page, mode);
  await page.waitForFunction(() => asked > 0 && decoded === asked);
}
const said = (page) => page.evaluate(() => window.said.length);
test('the game counts and says numbers in the language that is learned', async ({ page }) => {
  await listen(page, 'count');
  const { n } = await task(page);
  await type(page);
  await skip(page, 12);
  expect(await said(page)).toBe(n);
});
for (const mode of ['digits', 'count', 'sums', 'feed', 'ten']) test(`${mode}: after the first picture only the result is said`, async ({ page }) => {
  await progress(page, 1, 0);
  await listen(page, mode);
  // With one thing both ways would sound alike.
  while (((now) => now.n < 2)(await task(page))) { await type(page); await skip(page, 12); }
  await task(page);
  const before = await said(page);
  await type(page);
  await skip(page, 12);
  expect(await said(page)).toBe(before + 1);
});
test('after the first picture help shows what to count, but neither numbers nor the key', async ({ page }) => {
  // The picture is finished during play, so the change comes with the next task.
  await progress(page, 0, 19);
  await open(page, 'count');
  await skip(page, 13);
  await expect(page.locator('#keys .next')).toHaveCount(1);
  await type(page);
  await task(page);
  await skip(page, 30);
  expect(await page.evaluate(() => numbers.hint())).toBe(1);
  expect(await page.evaluate(() => numbers.things().filter((t) => t.number).length)).toBe(0);
  await expect(page.locator('#keys .next')).toHaveCount(0);
  await expect(page.locator('#keys')).not.toHaveClass(/on/);
});
test('all modes uncover the same picture, and it is still there after a reload', async ({ page }) => {
  await open(page, 'digits');
  for (let i = 0; i < 3; i++) { await task(page); await type(page); }
  await page.keyboard.press('Escape');
  await page.locator('#tickets [data-mode=ten]').click();
  for (let i = 0; i < 2; i++) { await task(page); await type(page); }
  await skip(page, 12);
  await expect(page.locator('#goal .tiles .off')).toHaveCount(1);
  await page.reload();
  await page.locator('#open-album').click();
  await expect(page.locator('#album section')).toHaveCount(1);
  await expect(page.locator('#album .tiles .off')).toHaveCount(1);
});
test('a finished picture brings its theme, also when the child leaves at once', async ({ page }) => {
  await open(page, 'digits');
  // One task before the end of the second picture.
  await page.evaluate(() => localStorage.setItem('numbers.albums', JSON.stringify({ version: 1, albums: { numbers: { pictures: 1, tasks: 29 } } })));
  await page.reload();
  await open(page, 'digits');
  await type(page);
  await page.keyboard.press('Escape');
  await page.locator('#open-album').click();
  await expect(page.locator('#album .shelf .title')).toHaveText(['Bal', 'Kosmos']);
  await page.locator('#album > button').click();
  await page.locator('#tickets [data-mode=ten]').click();
  expect(await page.evaluate(() => numbers.theme())).toBe('space');
  await page.locator('#open-album').click();
  await page.locator('#album .themes button').nth(1).click();
  await expect(page.locator('#album')).toBeHidden();
  expect(await page.evaluate(() => numbers.theme())).toBe('disco');
});
test('the parent chooses the range and the sums', async ({ page }) => {
  await page.goto('/?review');
  const box = await page.locator('#open-parent').boundingBox();
  await page.mouse.move(box.x + 20, box.y + 20);
  await page.mouse.down();
  await expect(page.locator('#parent')).toBeVisible({ timeout: 20_000 });
  await page.mouse.up();
  const slider = (name) => page.locator(`#parent input[name=${name}]`);
  await expect(slider('music')).toHaveValue('0.5');
  await slider('music').fill('0');
  await slider('voice').fill('0.25');
  await page.locator('#parent [data-range="5"]').click();
  await page.locator('#parent [data-operations=minus]').click();
  await page.locator('#parent [data-pictures=false]').click();
  await page.reload();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('letters.settings')).volumes)).toEqual({ effects: 1, voice: 0.25, music: 0 });
  await open(page, 'sums');
  for (let i = 0; i < 5; i++) {
    const { a, sign, n } = await task(page);
    expect(sign).toBe('−'); expect(a).toBeLessThanOrEqual(5); expect(n).toBeGreaterThanOrEqual(0);
    expect(await page.evaluate(() => numbers.things().length)).toBe(0);
    await type(page);
  }
});
test('soft music starts with the first touch and stops with the sound', async ({ page }) => {
  await page.addInitScript(() => {
    window.notes = 0;
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (...time) { window.notes++; return start.apply(this, time); };
  });
  await page.goto('/?review');
  const notes = () => page.evaluate(() => window.notes);
  await page.waitForFunction(() => window.numbers);
  expect(await notes()).toBe(0);
  await page.locator('#langs [data-lang=en]').click();
  await expect.poll(notes).toBeGreaterThan(5);
  await page.locator('#sound').click();
  const now = await notes();
  await page.waitForTimeout(3000);
  expect(await notes()).toBe(now);
});
test('a long game leaves nothing behind in memory', async ({ page }) => {
  await open(page, 'find');
  // The labels 1, 2, 3... on counted things are made once and kept, so the largest number so far says how many there are.
  let labels = 0;
  const play = async (times) => {
    for (let i = 0; i < times; i++) { labels = Math.max(labels, (await task(page)).n); await type(page); }
    await task(page); await skip(page, 3); await page.waitForTimeout(400);
    return { ...await page.evaluate(() => numbers.stage()), labels };
  };
  const before = await play(2), after = await play(5);
  expect(after.objects - before.objects).toBeLessThan(12);
  expect(after.textures - after.labels - (before.textures - before.labels)).toBeLessThan(8);
  expect(after.geometries - before.geometries).toBeLessThan(60);
});

for (const [name, viewport] of Object.entries(PHONES)) test.describe(`on a phone held ${name}`, () => {
  test.use({ viewport, hasTouch: true, isMobile: true });
  test('things can be touched, never overlap and stay clear of buttons and keys', async ({ page }) => {
    // The menu leaves slowly, as on a slow phone. Touches must not reach its tickets any more.
    await page.addInitScript(() => addEventListener('DOMContentLoaded', () => document.head.insertAdjacentHTML('beforeend', '<style>#menu { transition-duration: 40s !important; transition-delay: 0s, 40s !important; }</style>')));
    await open(page, 'find');
    // Help comes after six quiet seconds and then touches count no more. A slow machine needs longer to measure all things.
    await page.evaluate(() => { numbers.clock.stopped = true; });
    for (let round = 0; round < 3; round++) {
      const { wanted: right, n } = await task(page);
      await skip(page, 2);
      const things = await page.evaluate(() => numbers.things()), keys = await page.locator('#keys').boundingBox(), goal = await page.locator('#goal').boundingBox(), tools = await page.locator('#tools').boundingBox();
      const unit = Math.hypot(things[0].at[0] - things[1].at[0], things[0].at[1] - things[1].at[1]) / Math.hypot(things[0].x - things[1].x, things[0].y - things[1].y);
      for (const [i, { at: [x, y], size }] of things.entries()) {
        const half = (size * unit) / 2;
        expect(half * 2).toBeGreaterThan(40);
        expect(x - half).toBeGreaterThan(-4); expect(x + half).toBeLessThan(viewport.width + 4); expect(y + half).toBeLessThan(keys.y);
        // The edge of a picture is empty, so only its middle counts.
        for (const b of [goal, tools]) expect(x > b.x - half * 0.6 && x < b.x + b.width + half * 0.6 && y > b.y - half * 0.6 && y < b.y + b.height + half * 0.6).toBe(false);
        for (const other of things.slice(0, i)) expect(Math.max(Math.abs(x - other.at[0]), Math.abs(y - other.at[1]))).toBeGreaterThan(half * 1.8);
      }
      const wrong = things.find((t) => t.picture !== right);
      await page.touchscreen.tap(...wrong.at);
      for (const t of things.filter((t) => t.picture === right)) await page.touchscreen.tap(...t.at);
      const numbered = await page.evaluate(() => numbers.things().map((t) => t.number).filter(Boolean));
      expect(numbered.toSorted((a, b) => a - b)).toEqual(Array.from({ length: n }, (_, i) => i + 1));
      await page.locator(`#keys .digits [data-ch="${n}"]`).tap();
      expect(await solved(page)).toBe(round + 1);
    }
  });
  test('help leaves the counting to a child who has begun', async ({ page }) => {
    await open(page, 'count');
    while ((await task(page)).n < 3) await type(page);
    await skip(page, 2);
    const numbered = () => page.evaluate(() => numbers.things().map((t) => t.number).filter(Boolean).sort());
    const things = await page.evaluate(() => numbers.things());
    await page.touchscreen.tap(...things[0].at);
    await skip(page, 20);
    expect(await numbered()).toEqual([1]);
    await expect(page.locator('#keys .next')).toHaveCount(0);
    await page.touchscreen.tap(...things[1].at);
    expect(await numbered()).toEqual([1, 2]);
  });
  test('an animal is fed by touch', async ({ page }) => {
    await open(page, 'feed');
    await skip(page, 2);
    const { n } = await task(page), more = page.locator('#keys .pad [data-ch=" "]:not(.spent)').first(), given = () => page.evaluate(() => numbers.given());
    for (let i = 0; i < n + 1; i++) await more.tap();
    expect(await given()).toBe(n + 1);
    await page.locator('#keys [data-ch=Enter]').tap();
    expect(await solved(page)).toBe(0);
    await task(page);
    // A touch in the tray takes a piece back.
    await page.touchscreen.tap(...(await page.evaluate(() => numbers.food()[0])));
    expect(await given()).toBe(n);
    await page.locator('#keys [data-ch=Enter]').tap();
    expect(await solved(page)).toBe(1);
  });
  // Each mode is a test of its own, because loading the page nine times takes minutes on a slow machine.
  for (const mode of MODES) test(`${mode} fits, with its picture for a review`, async ({ page }) => {
    await page.goto('/?review');
    await page.waitForFunction(() => window.numbers);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.locator(`#tickets [data-mode=${mode}]`).tap();
    await task(page); await skip(page, 2.5);
    const { left, right } = await page.evaluate(() => numbers.edges());
    expect(left).toBeGreaterThanOrEqual(-1); expect(right).toBeLessThanOrEqual(1);
    // Every row is clear of the keys and stands in the middle, unless something stands beside it. Wagons are measured from their own middle.
    if (mode !== 'train') for (const [left, , right, bottom] of await page.evaluate(() => numbers.rows())) {
      expect(bottom).toBeLessThan((await page.locator('#keys button:visible').first().boundingBox()).y - 8);
      if (mode !== 'feed' && !(viewport.width > viewport.height && ['count', 'find'].includes(mode))) expect(Math.abs(left + right - viewport.width)).toBeLessThan(4);
    }
    await page.screenshot({ path: `screenshots/${name}-${mode}.png` });
  });
});
test('with reduced motion trains change without driving', async ({ browser }) => {
  const page = await (await browser.newContext({ reducedMotion: 'reduce' })).newPage();
  await page.addInitScript(() => localStorage.setItem('site.game', 'numbers'));
  await open(page, 'train');
  for (let i = 0; i < 2; i++) { await task(page); await type(page); }
  await task(page);
  expect(await solved(page)).toBe(2);
  await page.context().close();
});
