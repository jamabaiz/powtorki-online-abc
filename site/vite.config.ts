import { defineConfig } from 'vite';

export default defineConfig({
  // Relative addresses, so the built game works in any folder of a website.
  base: './',
  // Pictures and recordings stay separate files, so a visitor downloads only those that are used.
  build: { assetsInlineLimit: (file) => (/\.(svg|mp3)$/.test(file) ? false : undefined), rolldownOptions: { input: ['index.html', 'gallery.html'] }, chunkSizeWarningLimit: 900 },
});
