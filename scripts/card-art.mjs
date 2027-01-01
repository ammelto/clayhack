// Makes the pictures in server/art, which the cards for shared runs are put together from (server/card.js). Only needed when the
// clay they show has changed: node scripts/card-art.mjs, then open the address it prints. It stops when all of them are made.
// The second address makes public/title.jpg, the picture that chats show for the game itself (title-art.js). The third makes src/first.webp, the picture of the title that is there while the title itself is still being made (first-art.js):
// that one has to be made again whenever anything on the title looks different, or one sees it change.
import { mkdir, writeFile } from 'node:fs/promises';
import { createServer } from 'vite';
const to = new URL('../server/art/', import.meta.url), port = +process.argv[2] || 5210; await mkdir(to, { recursive: true });
const take = { name: 'card-art', configureServer(s) { s.middlewares.use('/card-art/', async (q, a) => { const name = q.url.slice(1), parts = []; for await (const p of q) parts.push(p); if (name === 'done') { a.end(); console.log('Done.'); setTimeout(() => s.close().then(() => process.exit()), 300); return; } if (q.method !== 'POST' || !/^[a-z0-9-]+\.(png|jpg|json|webp)$/.test(name)) { a.statusCode = 400; a.end(); return; } await writeFile(new URL(name, name === 'title.jpg' ? new URL('../public/', import.meta.url) : name === 'first.webp' ? new URL('../src/', import.meta.url) : to), Buffer.concat(parts)); a.end(); }); } };
const s = await createServer({ configFile: false, plugins: [take], server: { port, strictPort: true, hmr: false, watch: null } }); await s.listen(); console.log(`Open http://localhost:${port}/scripts/card-art.html, /scripts/title-art.html or /scripts/first-art.html`);
