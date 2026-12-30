// Puts a Brotli copy of the game beside it in dist/assets, about a quarter of the size, for server/serve.js to send. Hosts squeeze
// scripts by themselves, but seldom wasm, which is most of what a player has to wait for. `npm run release` does this after building.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { brotliCompressSync, constants } from 'node:zlib';
const dir = new URL('../dist/assets/', import.meta.url), games = (await readdir(dir)).filter((f) => f.endsWith('.wasm'));
if (!games.length) { console.error('There is no .wasm in dist/assets. Build the site first.'); process.exit(1); }
for (const f of games) { const from = await readFile(new URL(f, dir)), to = brotliCompressSync(from, { params: { [constants.BROTLI_PARAM_SIZE_HINT]: from.length } }); await writeFile(new URL(`${f}.br`, dir), to); console.log(`${f}: ${from.length} bytes, ${to.length} as Brotli`); }
