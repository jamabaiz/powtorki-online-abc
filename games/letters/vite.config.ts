import { defineConfig } from 'vite';

export default defineConfig({
  // Relative addresses, so the built game works in any folder of a website.
  base: './',
  // Pictures stay separate files, so a visitor downloads only those that are shown.
  build: { assetsInlineLimit: (file) => (file.endsWith('.svg') ? false : undefined), rolldownOptions: { input: ['index.html', 'gallery.html'] }, chunkSizeWarningLimit: 900 },
});
