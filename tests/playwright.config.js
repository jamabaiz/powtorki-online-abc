import { defineConfig } from '@playwright/test';

export default defineConfig({
  timeout: 60_000,
  fullyParallel: true,
  workers: 2,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:4179',
    viewport: { width: 1280, height: 720 },
    launchOptions: {
      executablePath: process.env.CHROMIUM || undefined,
      args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=gl-egl'],
    },
  },
  webServer: { command: 'npm --prefix ../app exec -- vite preview ../app --port 4179 --strictPort', port: 4179 },
});
