import { defineConfig } from '@playwright/test';

// CI machines have no graphics card, so WebGL runs in software there.
const gpu = process.env.CI
  ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']
  : ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=gl-egl'];

export default defineConfig({
  testMatch: '*.spec.js',
  // The game runs in slow motion without a graphics card, so waiting takes several times longer there.
  timeout: process.env.CI ? 180_000 : 60_000,
  expect: { timeout: process.env.CI ? 100_000 : 10_000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // CI machines have four cores.
  workers: process.env.CI ? 4 : 2,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:4179',
    viewport: { width: 1280, height: 720 },
    launchOptions: { executablePath: process.env.CHROMIUM || undefined, args: gpu },
  },
  webServer: { command: 'npm run preview -w @abc/letters -- --port 4179 --strictPort', cwd: '../..', port: 4179 },
});
