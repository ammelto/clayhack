import { defineConfig } from 'vite';
import { shared } from './server/dev.js';
export default defineConfig({
  base: './',                       // works from any folder of any static host
  plugins: [shared()],
  worker: { format: 'es' },
  build: { target: 'es2022', chunkSizeWarningLimit: 1200, rollupOptions: { input: { main: 'index.html', about: 'about.html', trophies: 'trophies.html', gallery: 'gallery.html' } } },
  test: { testTimeout: 15000, exclude: ['**/node_modules/**', '**/dist/**', '.claude/**'] },
});
