import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

/** Names each build after its content, in the page and in version.json, so an old page can tell that a new one is out. */
const version: Plugin = {
  name: 'version', apply: 'build', enforce: 'post',
  generateBundle: {
    order: 'post',
    handler(_, bundle) {
      const page = bundle['index.html'];
      if (page?.type !== 'asset') throw new Error('The build has no index.html');
      // The page names its script and style, whose names change with anything inside them.
      const html = String(page.source), version = createHash('sha256').update(html).digest('hex').slice(0, 12);
      page.source = html.replace('</title>', `</title>\n    <meta name="version" content="${version}" />`);
      this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ version }) });
    },
  },
};

/** What the game does without: the gallery, the review panel, and the file that must always be fresh. */
const ONLINE_ONLY = /^(gallery\.html|version\.json|service-worker\.js|assets\/(gallery|review)-.*)$/;
/** Tells the service worker which files make up this build. */
const offline: Plugin = {
  name: 'offline', apply: 'build',
  writeBundle({ dir }) {
    const names = readdirSync(dir!, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name).slice(dir!.length + 1).split(sep).join('/'));
    const all = createHash('sha256'), files: Record<string, number> = {};
    for (const name of names.filter((n) => !ONLINE_ONLY.test(n)).sort()) { const body = readFileSync(join(dir!, name)); all.update(name).update(body); files[name] = body.length; }
    const { version } = JSON.parse(readFileSync(join(dir!, 'version.json'), 'utf8'));
    const constants = Object.entries({ BUILD: all.digest('hex').slice(0, 12), VERSION: version, FILES: files }).map(([name, value]) => `const ${name} = ${JSON.stringify(value)};\n`).join('');
    writeFileSync(join(dir!, 'service-worker.js'), constants + readFileSync(new URL('service-worker.js', import.meta.url), 'utf8'));
  },
};

export default defineConfig({
  // Relative addresses, so the built game works in any folder of a website.
  base: './',
  plugins: [version, offline],
  // Pictures and recordings stay separate files, so a visitor downloads only those that are used.
  build: { assetsInlineLimit: (file) => (/\.(svg|mp3)$/.test(file) ? false : undefined), rolldownOptions: { input: ['index.html', 'gallery.html'] }, chunkSizeWarningLimit: 900 },
});
