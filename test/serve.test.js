import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { brotliCompressSync, brotliDecompressSync } from 'node:zlib';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Atlas } from '../src/game/atlas.js';
import { pack } from '../src/game/run.js';
import { HIGH, WIDE } from '../server/card.js';
import { blank, jpeg, readJpeg } from '../server/picture.js';
import { shelfIn } from '../server/shelf.js';

const WASM = Buffer.from('the whole game '.repeat(500)), was = { ...process.env }; let dir, server;
// fetch() would unpack what comes, and does not let a request say it is for another host.
const get = (path, headers = {}, method = 'GET', body = undefined) => new Promise((ok, no) => { request({ port: server.address().port, path, headers, method }, (r) => { const parts = []; r.on('data', (d) => parts.push(d)); r.on('end', () => ok({ status: r.statusCode, headers: r.headers, body: Buffer.concat(parts) })); }).on('error', no).end(body); });
beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'clayhack-serve-')); await mkdir(join(dir, 'assets'));
  await writeFile(join(dir, 'index.html'), 'the title'); await writeFile(join(dir, 'trophies.html'), '<head><!--card--><title>Old</title><!--/card--></head>');
  await writeFile(join(dir, 'assets', 'main.js'), 'play()'); await writeFile(join(dir, 'assets', 'first.webp'), 'the rack'); await writeFile(join(dir, 'assets', 'game.wasm'), WASM); await writeFile(join(dir, 'assets', 'game.wasm.br'), brotliCompressSync(WASM));
  Object.assign(process.env, { DIST: dir, PORT: '0', SITE: 'https://clay.test', SHARED: join(dir, 'shared') }); ({ server } = await import('../server/serve.js')); if (!server.listening) await new Promise((r) => server.once('listening', r));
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
    const first = await get('/assets/first.webp'); expect(first.headers['content-type']).toBe('image/webp'); expect(first.headers['cache-control']).toContain('immutable');
    const title = await get('/'); expect(title.body.toString()).toBe('the title'); expect(title.headers['cache-control']).toBe('no-cache');
    expect((await get('/nothing')).status).toBe(404); expect((await get('/..%2f..%2fetc%2fpasswd')).status).toBe(404); expect((await get('/', {}, 'POST')).status).toBe(405);
  });
  it('gives a card its own address, whatever a request says that is', async () => {
    const run = { m: { text: [], pages: [], events: [] }, who: null, atlas: new Atlas({ seed: 7, levels: [] }) }, r = await get(`/trophies?run=${pack(run).code}`, { host: 'evil.test', 'x-forwarded-host': 'evil.test' }), html = r.body.toString();
    expect(html).toMatch(/"og:image" content="https:\/\/clay\.test\/trophies\.jpg\?card=/); expect(html).not.toContain('evil.test'); expect(r.headers['cache-control']).toBe('no-cache');
  });
});

// A picture of one colour, as big as they all are.
const plain = (v) => { const p = blank(WIDE, HIGH); p.data.fill(v); return Buffer.from(jpeg(p)); };
describe('the picture that whoever shares a dungeon sends along', () => {
  const linkOf = (seed) => pack({ m: { text: [], pages: [], events: [] }, who: null, atlas: new Atlas({ seed, levels: [] }) }).code, send = (code, body, from = '1.1.1.1') => get(`/trophies.jpg?run=${code}`, { 'x-real-ip': from }, 'POST', body), shown = async (code) => /"og:image" content="https:\/\/clay\.test([^"]*)"/.exec((await get(`/trophies?run=${code}`)).body)[1];
  it('is what a chat shows from then on, and the first one stays', async () => {
    const code = linkOf(8), mine = plain(90), before = await shown(code); expect(before).toMatch(/=[\w-]+$/); expect((await send(code, mine)).status).toBe(204); const at = await shown(code); expect(at.startsWith(`${before}.`)).toBe(true); expect(at).not.toMatch(/[&#;]/);
    const r = await get(at); expect(r.headers).toMatchObject({ 'content-type': 'image/jpeg', 'x-content-type-options': 'nosniff', 'cache-control': 'public, max-age=604800' }); expect(r.body.equals(mine)).toBe(true); expect((await send(code, plain(200))).status).toBe(204); expect((await get(at)).body.equals(mine)).toBe(true); expect(await shown(linkOf(9))).not.toMatch(/\.[\w-]{22}$/);
  });
  it('has to be one, of the right size, for a link that can be read', async () => {
    const code = linkOf(10), good = plain(50), twice = Buffer.from(good); twice[twice.indexOf(Buffer.from([0xff, 0xc0])) + 11] = 0;
    for (const [c, body, is] of [['2abc', good, 400], ['', good, 400], [code, Buffer.from('<script>'), 415], [code, good.subarray(0, 200), 415], [code, Buffer.from(jpeg(blank(64, 64))), 415], [code, twice, 415], [code, Buffer.alloc(0), 415], [code, Buffer.alloc(600000), 413]]) expect((await send(c, body, '2.2.2.2')).status).toBe(is);
    expect(await shown(code)).not.toMatch(/\.[\w-]{22}$/); expect((await get('/trophies', {}, 'POST')).status).toBe(405);
  });
  it('leaves the card that is made here when it is gone, and that is asked for again soon', async () => { const r = await get(`${await shown(linkOf(11))}.${'A'.repeat(22)}`); expect(r.status).toBe(200); expect(r.headers['cache-control']).toBe('public, max-age=300'); expect(readJpeg(r.body).w).toBe(WIDE); expect((await get(`${await shown(linkOf(11))}.../../x`)).status).toBe(200); });
  it('can only be sent so often, and the oldest make room for new ones', async () => {
    let now = 1e6; const s = shelfIn(join(dir, 'few'), { room: 2.5 * plain(0).length, each: 2, all: 3, now: () => now }); expect(['a', 'a', 'a', 'b', 'c'].map((f) => s.may(f))).toEqual([true, true, false, true, false]); now += 3600_001; expect(s.may('a')).toBe(true);
    const names = ['1', '2', '3'].map((c) => c.repeat(22)); for (const n of names) { expect(await s.put(n, plain(0))).toBe(true); await new Promise((r) => setTimeout(r, 15)); } expect(await Promise.all(names.map((n) => s.has(n)))).toEqual([false, true, true]); expect(await s.put('../../../../etc/passwords', plain(0))).toBe(false);
  });
});

describe('the picture of the game itself', () => {
  it('is where the home page says, as big as it says, and small enough for any chat', async () => {
    const html = await readFile(new URL('../index.html', import.meta.url), 'utf8'), tag = (n) => new RegExp(`"${n}" content="([^"]*)"`).exec(html)?.[1], at = new URL(tag('og:image')); expect(at.origin).toBe(new URL(tag('og:url')).origin);
    const file = await readFile(new URL(`../public${at.pathname}`, import.meta.url)), { w, h } = readJpeg(file); expect([w, h].map(String)).toEqual([tag('og:image:width'), tag('og:image:height')]); expect(file.length).toBeLessThan(300000);
  });
});
