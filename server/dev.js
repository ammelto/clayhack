// Shared runs while working on the game: `npm run dev` and `npm run preview` answer their links as a real server does.
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
const on = (server, page) => server.middlewares.use(async (req, res, next) => { try { const { answer } = await import('./node.js'); if (!(await answer(req, res, { page: () => page(req) }))) next(); } catch (e) { next(e); } });
export const shared = () => ({
  name: 'shared-runs',
  configureServer(s) { on(s, async (req) => s.transformIndexHtml('/trophies.html', await readFile(resolve(s.config.root, 'trophies.html'), 'utf8'), req.url)); },
  configurePreviewServer(s) { on(s, () => readFile(resolve(s.config.root, s.config.build.outDir, 'trophies.html'), 'utf8')); },
});
