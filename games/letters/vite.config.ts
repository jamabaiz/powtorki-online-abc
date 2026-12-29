import { defineConfig } from 'vite';

export default defineConfig({
  // Relative addresses, so the built game works in any folder of a website.
  base: './',
  build: { rolldownOptions: { input: ['index.html', 'gallery.html'] }, chunkSizeWarningLimit: 900 },
});
