/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));
const VERSION = `${pkg.version}-${new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '')}`;

/** Emits sw.js with a precache list of every built file, so the app works offline after the first visit. */
const STATICS = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-512.png', './icons/apple-touch-icon.png'];

function serviceWorker(): Plugin {
  let list: string[] = [];
  return {
    name: 'mar-russian-sw',
    apply: 'build',
    // 'post': Vite's CSS plugin deletes CSS-only JS stub chunks (e.g. from import('katex/dist/katex.min.css'))
    // during its own generateBundle; listing files before that put a 404 into PRECACHE and made
    // cache.addAll() — and therefore the whole service-worker install — fail.
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const files = Object.keys(bundle).filter((f) => !f.endsWith('.map'));
        list = [...new Set([...STATICS, ...files.map((f) => './' + f)])];
        const tpl = readFileSync(new URL('./sw.template.js', import.meta.url), 'utf8');
        this.emitFile({ type: 'asset', fileName: 'sw.js', source: tpl.replace('__VERSION__', VERSION).replace('"__PRECACHE__"', JSON.stringify(list)) });
      },
    },
    /** Fails the build if any precached URL is not in the output: one 404 breaks offline mode for everyone. */
    writeBundle(opts) {
      const dir = opts.dir ?? 'dist';
      const missing = list.filter((u) => u !== './' && !existsSync(join(dir, u.slice(2))));
      if (missing.length) throw new Error('sw.js precaches files missing from the build: ' + missing.join(', '));
    },
  };
}

// Relative base so the build works on the GitHub Pages sub-path.
export default defineConfig({
  base: './',
  plugins: [react(), serviceWorker()],
  build: {
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      output: {
        // Content changes more often than code: separate chunks keep the code cache valid between content updates.
        manualChunks(id) {
          if (id.includes('node_modules')) return 'vendor';
          if (id.includes('/src/content/') && !id.includes('/library/texts/')) return 'content';
        },
      },
    },
  },
  define: { __APP_VERSION__: JSON.stringify(VERSION) },
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
});
