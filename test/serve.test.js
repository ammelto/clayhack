import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { brotliCompressSync, brotliDecompressSync } from 'node:zlib';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Atlas } from '../src/game/atlas.js';
import { pack } from '../src/game/run.js';
import { readJpeg } from '../server/picture.js';

const WASM = Buffer.from('the whole game '.repeat(500)), was = { ...process.env }; let dir, server;
// fetch() would unpack what comes, and does not let a request say it is for another host.
const get = (path, headers = {}, method = 'GET') => new Promise((ok, no) => { request({ port: server.address().port, path, headers, method }, (r) => { const parts = []; r.on('data', (d) => parts.push(d)); r.on('end', () => ok({ status: r.statusCode, headers: r.headers, body: Buffer.concat(parts) })); }).on('error', no).end(); });
beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'clayhack-serve-')); await mkdir(join(dir, 'assets'));
  await writeFile(join(dir, 'index.html'), 'the title'); await writeFile(join(dir, 'trophies.html'), '<head><!--card--><title>Old</title><!--/card--></head>');
  await writeFile(join(dir, 'assets', 'main.js'), 'play()'); await writeFile(join(dir, 'assets', 'game.wasm'), WASM); await writeFile(join(dir, 'assets', 'game.wasm.br'), brotliCompressSync(WASM));
  Object.assign(process.env, { DIST: dir, PORT: '0', SITE: 'https://clay.test' }); ({ server } = await import('../server/serve.js')); if (!server.listening) await new Promise((r) => server.once('listening', r));
});
afterAll(async () => { process.env = was; await new Promise((r) => server.close(r)); await rm(dir, { recursive: true }); });

describe('the server', () => {
  it('sends the game small to whoever can read that, and whole to everybody else', async () => {
    const small = await get('/assets/game.wasm', { 'accept-encoding': 'gzip, deflate, br, zstd' }); expect(small.headers).toMatchObject({ 'content-type': 'application/wasm', 'content-encoding': 'br', vary: 'Accept-Encoding', 'content-length': String(small.body.length) }); expect(small.headers['cache-control']).toContain('immutable'); expect(small.body.length).toBeLessThan(WASM.length); expect(brotliDecompressSync(small.body).equals(WASM)).toBe(true);
    for (const how of [undefined, 'gzip', 'gzip, br;q=0', 'br;q=0.0, gzip']) { const whole = await get('/assets/game.wasm', how ? { 'accept-encoding': how } : {}); expect(whole.headers['content-encoding'], how).toBeUndefined(); expect(whole.headers.vary).toBe('Accept-Encoding'); expect(whole.body.equals(WASM), how).toBe(true); }
    expect((await get('/assets/game.wasm', { 'accept-encoding': 'br;q=0.5' })).headers['content-encoding']).toBe('br');
    const head = await get('/assets/game.wasm', { 'accept-encoding': 'br' }, 'HEAD'); expect(head.body.length).toBe(0); expect(head.headers['content-length']).toBe(String(small.body.length));
  });
  it('leaves everything else as it is', async () => {
    const js = await get('/assets/main.js', { 'accept-encoding': 'br' }); expect(js.headers['content-encoding']).toBeUndefined(); expect(js.headers.vary).toBeUndefined(); expect(js.body.toString()).toBe('play()');
    const title = await get('/'); expect(title.body.toString()).toBe('the title'); expect(title.headers['cache-control']).toBe('no-cache');
    expect((await get('/nothing')).status).toBe(404); expect((await get('/..%2f..%2fetc%2fpasswd')).status).toBe(404); expect((await get('/', {}, 'POST')).status).toBe(405);
  });
  it('gives a card its own address, whatever a request says that is', async () => {
    const run = { m: { text: [], pages: [], events: [] }, who: null, atlas: new Atlas({ seed: 7, levels: [] }) }, r = await get(`/trophies?run=${pack(run).code}`, { host: 'evil.test', 'x-forwarded-host': 'evil.test' }), html = r.body.toString();
    expect(html).toMatch(/"og:image" content="https:\/\/clay\.test\/trophies\.jpg\?card=/); expect(html).not.toContain('evil.test'); expect(r.headers['cache-control']).toBe('no-cache');
  });
});

describe('the picture of the game itself', () => {
  it('is where the home page says, as big as it says, and small enough for any chat', async () => {
    const html = await readFile(new URL('../index.html', import.meta.url), 'utf8'), tag = (n) => new RegExp(`"${n}" content="([^"]*)"`).exec(html)?.[1], at = new URL(tag('og:image')); expect(at.origin).toBe(new URL(tag('og:url')).origin);
    const file = await readFile(new URL(`../public${at.pathname}`, import.meta.url)), { w, h } = readJpeg(file); expect([w, h].map(String)).toEqual([tag('og:image:width'), tag('og:image:height')]); expect(file.length).toBeLessThan(300000);
  });
});
