import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { test, expect } from '@playwright/test';

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json' };
const FOLDER = '/games/abc/';

test('the built game works in a subfolder of an ordinary website', async ({ page }) => {
  const missing = [];
  const server = createServer(async (request, response) => {
    const path = new URL(request.url, 'http://localhost').pathname;
    try {
      if (!path.startsWith(FOLDER)) throw new Error('outside the folder');
      const file = path.slice(FOLDER.length) || 'index.html';
      const body = await readFile(new URL(`../../games/letters/dist/${file}`, import.meta.url));
      response.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(body);
    } catch { missing.push(path); response.writeHead(404).end(); }
  });
  await new Promise((ready) => server.listen(0, ready));
  try {
    await page.goto(`http://localhost:${server.address().port}${FOLDER}?review`);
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
  } finally { server.closeAllConnections(); server.close(); }
});
