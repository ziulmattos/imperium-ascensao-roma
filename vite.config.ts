import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';
import fs from 'node:fs';
import { execSync } from 'node:child_process';

function readPackageVersion(): string {
  try {
    const raw = fs.readFileSync(path.resolve(__dirname, 'package.json'), 'utf8');
    const parsed = JSON.parse(raw) as { version?: string };
    return typeof parsed.version === 'string' && parsed.version.length > 0
      ? parsed.version
      : '0.11.0';
  } catch {
    return '0.11.0';
  }
}

function readGitInfo(): { revision: string; dirty: boolean } {
  try {
    const revision = execSync('git rev-parse --short HEAD', {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    let dirty = false;
    try {
      const status = execSync('git status --porcelain', {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      }).trim();
      dirty = status.length > 0;
    } catch {
      dirty = false;
    }
    return { revision: revision || 'desconhecida', dirty };
  } catch {
    return { revision: 'desconhecida', dirty: false };
  }
}

export default defineConfig(({ mode }) => {
  const git = readGitInfo();
  const appVersion = readPackageVersion();
  return {
    plugins: [react(), tailwindcss()],
    base: './',
    define: {
      __IMPERIUM_GIT_REVISION__: JSON.stringify(git.revision),
      __IMPERIUM_GIT_DIRTY__: JSON.stringify(git.dirty),
      __IMPERIUM_BUILD_MODE__: JSON.stringify(mode),
      __IMPERIUM_APP_VERSION__: JSON.stringify(appVersion),
      __IMPERIUM_LAB_VERSION__: JSON.stringify('0.9.6'),
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, 'src'),
      },
    },
  server: {
    port: 5173,
    strictPort: true,
    host: true,
    allowedHosts: true,
  },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1600,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/phaser')) return 'vendor-phaser';
          if (
            id.includes('node_modules/react') ||
            id.includes('node_modules/react-dom') ||
            id.includes('node_modules/zustand')
          ) {
            return 'vendor-react';
          }
          if (id.includes('src/data/territories.json')) return 'data-map';
        },
      },
    },
  },
  };
});
