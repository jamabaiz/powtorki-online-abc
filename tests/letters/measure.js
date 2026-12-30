// Time between frames in every theme at 1920 x 1080. 60 frames per second are 16.7 ms apart. Needs a real graphics card:
//   npm run build && npm run measure -w @abc/letters-tests
import { chromium } from '@playwright/test';
import { preview } from 'vite';

const root = new URL('../../site', import.meta.url).pathname;
const server = await preview({ root, preview: { port: 4180, strictPort: true }, logLevel: 'error' });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || undefined,
  args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=gl-egl'],
});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
await page.goto('http://localhost:4180/?review');
console.log(await page.evaluate(() => { const gl = document.createElement('canvas').getContext('webgl2'); return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER); }));
await page.locator('#tickets [data-mode=words]').click();
await page.waitForFunction(() => game.wanted());

const sample = (seconds) => page.evaluate((time) => new Promise((done) => {
  const times = [], began = performance.now();
  let last = began;
  requestAnimationFrame(function next(now) {
    times.push(now - last); last = now;
    if (now - began < time * 1000) return requestAnimationFrame(next);
    times.sort((a, b) => a - b);
    done({ typical: times[times.length >> 1], slow: times[Math.floor(times.length * 0.95)] });
  });
}), seconds);
const show = ({ typical, slow }) => `${typical.toFixed(1)} ms (95 % under ${slow.toFixed(1)} ms)`;
for (const theme of ['Słoneczny dzień', 'Bal', 'Kosmos', 'Pod wodą', 'Szkoła', 'Słodkości', 'Las', 'Zima', 'Plac zabaw', 'Farma', 'Jesienny sad']) {
  await page.evaluate((name) => game.demos[name](), theme);
  await page.waitForTimeout(2000);
  const play = await sample(3);
  await page.evaluate(() => game.demos['Feta']());
  console.log(`${theme}: play ${show(play)}, celebration ${show(await sample(2.5))}`);
}
console.log('quality', await page.evaluate(() => game.stage().quality));
await browser.close();
await server.close();
