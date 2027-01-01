import { defineConfig } from 'vite';
import { ahead, models, within } from './server/ahead.js';
import { shared } from './server/dev.js';
// Debug mode (debug/README.md) is only ever in what is built with `--mode debug`. It is not imported by name, as the live site is built without that folder.
const DEBUG = new URL('./debug/plugin.js', import.meta.url).href;
export default defineConfig(async ({ mode }) => ({
  base: './',                       // works from any folder of any static host
  plugins: [shared(), within(), models(), ahead(), mode === 'debug' && (await import(DEBUG)).debug()],
  worker: { format: 'es' },
  build: { target: 'es2022', chunkSizeWarningLimit: 1200, rollupOptions: { input: { main: 'index.html', about: 'about.html', trophies: 'trophies.html', gallery: 'gallery.html' } } },
  test: { testTimeout: 15000, exclude: ['**/node_modules/**', '**/dist/**', '.claude/**'] },
}));
