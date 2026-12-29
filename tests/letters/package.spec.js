import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { test, expect } from '@playwright/test';

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
const FOLDER = '/games/abc/';

/** Serves the built game from a folder. `change` can alter a file or its headers on the way. */
async function host(change = (file, body) => ({ body })) {
  const missing = [];
  const server = createServer(async (request, response) => {
    const path = new URL(request.url, 'http://localhost').pathname;
    try {
      if (!path.startsWith(FOLDER)) throw new Error('outside the folder');
      const file = path.slice(FOLDER.length) || 'index.html';
      const { body, headers } = change(file, await readFile(new URL(`../../site/dist/${file}`, import.meta.url)));
      response.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', ...headers }).end(body);
    } catch { missing.push(path); response.writeHead(404).end(); }
  });
  await new Promise((ready) => server.listen(0, ready));
  return { missing, address: `http://localhost:${server.address().port}${FOLDER}`, stop() { server.closeAllConnections(); server.close(); } };
}

test('the built game works in a subfolder of an ordinary website', async ({ page }) => {
  const { missing, address, stop } = await host();
  try {
    await page.goto(`${address}?review`);
    await page.locator('#tickets [data-mode=words]').click();
    await page.waitForFunction(() => game.wanted());
    // All pictures of words load in the background, each from its own file.
    await expect.poll(() => page.evaluate(() => performance.getEntriesByType('resource').filter((r) => r.name.endsWith('.svg')).length)).toBeGreaterThan(50);
    await expect.poll(() => page.evaluate(() => performance.getEntriesByType('resource').filter((r) => r.name.endsWith('.mp3')).length)).toBeGreaterThan(0);
    await page.evaluate(() => document.fonts.ready);
    // Browsers fetch icons on their own, so the test asks for each of them.
    const icons = await page.evaluate(async () => {
      const links = [...document.querySelectorAll('link[rel~=icon], link[rel=apple-touch-icon], link[rel=manifest]')].map((l) => l.href);
      const manifest = document.querySelector('link[rel=manifest]').href, { icons } = await (await fetch(manifest)).json();
      const all = [...links, ...icons.map((i) => new URL(i.src, manifest).href)];
      return Promise.all(all.map(async (url) => (await fetch(url)).status));
    });
    expect(icons).toEqual(Array(icons.length).fill(200));
    expect(icons.length).toBeGreaterThan(5);
    expect(missing).toEqual([]);
  } finally { stop(); }
});

test('a new version replaces the page that a browser keeps, but never during a game', async ({ page, context }) => {
  let uploaded = 'one', announced = 'one', asked = 0, pages = 0;
  const { address, stop } = await host((file, body) => {
    if (file === 'version.json') { asked++; return { body: JSON.stringify({ version: announced }) }; }
    if (file !== 'index.html') return { body };
    pages++;
    // The worst host: it tells the browser to keep the page for a day.
    return { body: String(body).replace(/(name="version" content=")[^"]+/, `$1${uploaded}`), headers: { 'cache-control': 'max-age=86400' } };
  });
  const shown = (p = page) => p.evaluate(() => document.querySelector('meta[name=version]')?.content).catch(() => 'loading');
  const comeBack = async () => { const before = asked; await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await expect.poll(() => asked).toBeGreaterThan(before); await page.waitForTimeout(500); };
  try {
    await page.goto(address);
    await page.locator('#langs [data-lang=en]').click();
    await page.locator('#tickets [data-mode=letters]').click();
    uploaded = announced = 'two';
    await comeBack();
    expect(await shown()).toBe('one');
    await expect(page.locator('body')).not.toHaveClass('in-menu');
    await page.keyboard.press('Escape');
    await expect.poll(() => shown()).toBe('two');
    await expect(page).toHaveURL(address);
    await expect(page.locator('#langs [data-lang=en]')).toHaveAttribute('aria-pressed', 'true');
    // The next visit starts with the new page at once.
    const before = pages, next = await context.newPage();
    await next.goto(address);
    expect(await shown(next)).toBe('two');
    expect(pages).toBe(before);
    await next.close();
    // A host that announces a version and still sends the old page: one attempt, then peace.
    announced = 'three';
    const kept = pages;
    await comeBack();
    await expect.poll(() => pages).toBe(kept + 2);
    await expect(page).toHaveURL(address);
    await comeBack();
    await comeBack();
    expect(pages).toBe(kept + 2);
    expect(await shown()).toBe('two');
    await page.locator('#tickets [data-mode=letters]').click();
    await expect(page.locator('body')).not.toHaveClass('in-menu');
  } finally { stop(); }
});
