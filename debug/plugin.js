// What makes a build a debug build: vite.config.js asks for this with `--mode debug` and never otherwise. Nothing in src/ knows of it.
import { existsSync } from 'node:fs';
const WORKER = "'../engine/worker.js'", OURS = "'../../debug/worker.js'";
export const debug = () => ({
  name: 'clayhack-debug', enforce: 'pre',
  config: () => ({ build: { outDir: 'dist-debug' }, define: {} }),      // never where npm start and the hosting look
  configResolved() { if (!existsSync(new URL('./wasm/nethack.wasm', import.meta.url))) throw new Error('The debug engine has not been built yet. Run debug/engine/build.sh, or start with npm run debug.'); },
  transform(code, id) { if (!/\/src\/game\/session\.js(\?|$)/.test(id)) return null; if (code.split(WORKER).length !== 2) throw new Error(`debug: src/game/session.js no longer begins its worker with ${WORKER}`); return { code: code.replace(WORKER, OURS), map: null }; },
  transformIndexHtml: { order: 'pre', handler: (html, { path }) => (/^\/(index\.html)?$/.test(path) ? html.replace('</body>', '  <script type="module" src="./debug/index.js"></script>\n</body>') : html) },
});
