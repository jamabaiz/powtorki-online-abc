import { createHash } from 'node:crypto';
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

export default defineConfig({
  // Relative addresses, so the built game works in any folder of a website.
  base: './',
  plugins: [version],
  // Pictures and recordings stay separate files, so a visitor downloads only those that are used.
  build: { assetsInlineLimit: (file) => (/\.(svg|mp3)$/.test(file) ? false : undefined), rolldownOptions: { input: ['index.html', 'gallery.html'] }, chunkSizeWarningLimit: 900 },
});
