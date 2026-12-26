import { defineConfig } from 'vitest/config';
import fs from 'node:fs';
import path from 'node:path';

const pkg = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, 'package.json'), 'utf8'),
) as { version?: string };

export default defineConfig({
  define: {
    __IMPERIUM_APP_VERSION__: JSON.stringify(pkg.version ?? '0.11.0'),
    __IMPERIUM_LAB_VERSION__: JSON.stringify('0.9.6'),
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  test: {
    environment: 'jsdom',
    include: ['src/tests/**/*.test.ts'],
    globals: true,
  },
});
