import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { test, expect } from '@playwright/test';

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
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
    await page.goto(`http://localhost:${server.address().port}${FOLDER}`);
    await page.locator('#tickets [data-mode=letters]').click();
    await page.waitForFunction(() => prototype.wanted());
    await page.evaluate(() => document.fonts.ready);
    expect(missing).toEqual([]);
  } finally { server.closeAllConnections(); server.close(); }
});
