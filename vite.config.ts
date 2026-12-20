import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import pkg from './package.json';

const host = process.env.TAURI_DEV_HOST;

function pwaPrecachePlugin(): Plugin {
  return {
    name: 'mybitacora-pwa-precache',
    apply: 'build',
    closeBundle() {
      const outDir = path.resolve(process.cwd(), 'dist');
      const swPath = path.join(outDir, 'sw.js');
      if (!fs.existsSync(swPath)) return;
      const files: string[] = [];
      const walk = (dir: string, prefix: string) => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
          if (entry.isDirectory()) {
            walk(path.join(dir, entry.name), relative);
          } else if (relative !== 'sw.js') {
            files.push(`./${relative.split(path.sep).join('/')}`);
          }
        }
      };
      walk(outDir, '');
      files.sort();
      const sw = fs
        .readFileSync(swPath, 'utf8')
        .replace('__VERSION__', pkg.version)
        .replace('__PRECACHE_ASSETS__', JSON.stringify(files));
      fs.writeFileSync(swPath, sw, 'utf8');
    },
  };
}

// https://v2.tauri.app/start/frontend/vite/
export default defineConfig(({ command }) => ({
  // Relative asset URLs let the same production build work at the domain root
  // (Tauri, Vite preview) and under a GitHub Pages project subpath.
  base: command === 'build' ? './' : '/',
  plugins: [react(), pwaPrecachePlugin()],
  clearScreen: false,
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  server: {
    port: 1420,
    strictPort: true,
    host: host || false,
    hmr: host
      ? {
          protocol: 'ws',
          host,
          port: 1421,
        }
      : undefined,
    watch: {
      ignored: ['**/src-tauri/**'],
    },
  },
}));
