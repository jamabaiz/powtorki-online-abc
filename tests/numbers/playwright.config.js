import { defineConfig } from '@playwright/test';

// CI machines have no graphics card, so WebGL runs in software there.
const gpu = process.env.CI
  ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']
  : ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=gl-egl'];

export default defineConfig({
  testMatch: '*.spec.js',
  // Without a graphics card there are few pictures a second, so waiting takes several times longer there.
  timeout: process.env.CI ? 180_000 : 60_000,
  expect: { timeout: process.env.CI ? 100_000 : 10_000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // CI machines have four cores.
  workers: process.env.CI ? 4 : 2,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:4180',
    viewport: { width: 1280, height: 720 },
    // Otherwise every test would download the whole game in the background. The tests of the package allow it.
    serviceWorkers: 'block',
    launchOptions: { executablePath: process.env.CHROMIUM || undefined, args: gpu },
  },
  webServer: { command: 'npm run preview -w @abc/site -- --port 4180 --strictPort', cwd: '../..', port: 4180 },
});
