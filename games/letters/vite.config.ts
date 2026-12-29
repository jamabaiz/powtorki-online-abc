import { defineConfig } from 'vite';

export default defineConfig({
  build: { rolldownOptions: { input: ['index.html', 'prototype.html'] }, chunkSizeWarningLimit: 900 },
});
