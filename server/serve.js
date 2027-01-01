// The whole site, with cards for shared runs: npm run build, then npm start. PORT says where. SITE (https://example.com) is its
// address, for when what is in front of it does not pass that on. DIST is where the built site is, if not in dist/.
// SHARED is the folder for the pictures of shared dungeons (shelf.js). Without it they are only kept until the computer tidies up. It needs nothing but Node.
import { createReadStream } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { answer } from './node.js';
import { shelfIn } from './shelf.js';
const root = resolve(process.env.DIST ?? fileURLToPath(new URL('../dist', import.meta.url))), port = process.env.PORT ?? 8080, TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.txt': 'text/plain; charset=utf-8', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const shelf = shelfIn(process.env.SHARED || join(tmpdir(), 'clayhack-shared')), page = () => readFile(join(root, 'trophies.html'), 'utf8');
export const server = createServer(async (req, res) => {
  try {
    if (await answer(req, res, { page, site: process.env.SITE, shelf })) return; if (!/^(GET|HEAD)$/.test(req.method)) { res.writeHead(405).end(); return; }
    let path = normalize(join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname))), s = path.startsWith(root + sep) || path === root ? await stat(path).catch(() => null) : null; if (s?.isDirectory()) { path = join(path, 'index.html'); s = await stat(path).catch(() => null); }
    if (!s) { res.writeHead(404, { 'content-type': 'text/plain' }).end('There is nothing here.'); return; }
    // The game itself has a small copy beside it (scripts/compress.mjs), for browsers that can read it.
    const type = TYPES[extname(path)] || 'application/octet-stream', small = await stat(`${path}.br`).catch(() => null), how = small ? { vary: 'Accept-Encoding' } : {}; if (small && /\bbr\b(?!\s*;\s*q=0(\.0*)?\s*(,|$))/.test(req.headers['accept-encoding'] || '')) { path += '.br'; s = small; how['content-encoding'] = 'br'; }
    res.writeHead(200, { 'content-type': type, 'content-length': s.size, 'cache-control': path.includes(`${sep}assets${sep}`) ? 'public, max-age=31536000, immutable' : 'no-cache', ...how }); if (req.method === 'HEAD') res.end(); else createReadStream(path).pipe(res);
  } catch (e) { const bad = e instanceof URIError; if (!bad) console.error(e); if (!res.headersSent) res.writeHead(bad ? 400 : 500); res.end(); }
});
server.listen(port, () => console.log(`ClayHack is at http://localhost:${server.address().port}`));
