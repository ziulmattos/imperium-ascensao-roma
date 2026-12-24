import { defineConfig } from '@playwright/test';
import fs from 'node:fs';

const systemChrome = '/usr/bin/google-chrome';
const useSystemChrome = fs.existsSync(systemChrome);

export default defineConfig({
  testDir: './e2e',
  timeout: 180_000,
  expect: { timeout: 15_000 },
  retries: 0,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:5173',
    viewport: { width: 1920, height: 1080 },
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    launchOptions: useSystemChrome
      ? {
          executablePath: systemChrome,
          args: [
            '--use-gl=angle',
            '--use-angle=swiftshader',
            '--enable-webgl',
            '--ignore-gpu-blocklist',
            '--no-sandbox',
          ],
        }
      : {
          args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl'],
        },
  },
  webServer: {
    command: 'npm run dev -- --port 5173 --strictPort',
    url: 'http://localhost:5173',
    reuseExistingServer: true,
    timeout: 60_000,
  },
});
