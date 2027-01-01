// The lump of clay that is made into one of a dozen creatures while the title is being made (src/ui/kneading.js).
import { readdirSync, readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { models, within } from '../server/ahead.js';
import { BEATS, DONE, HOLDS, ROWS } from '../src/ui/kneading.js';
import { classOf, RACK, TALL } from '../src/view/classroom.js';

const at = (path) => new URL(path, import.meta.url), page = readFileSync(at('../index.html'), 'utf8');
// How big a webp is, from its first bytes.
const sizeOf = (path) => { const b = readFileSync(at(path)); expect(b.toString('latin1', 8, 15)).toBe('WEBPVP8'); return b[15] === 0x20 ? [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff] : [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)]; };

describe('the pictures', () => {
  const sheets = readdirSync(at('../src/ui/kneading/'));
  it('are of a dozen models', () => { expect(sheets).toHaveLength(12); });
  it('have a row for every step, and in it all that the fingers do', () => { for (const f of sheets) { const [w, h] = sizeOf(`../src/ui/kneading/${f}`); expect(w / HOLDS.length, f).toBe(h / ROWS); } expect(page).toContain(`#turns { width: ${HOLDS.length * 100}%`); expect(page).toContain(`/ 100% ${ROWS * 100}%`); });
  it('are small enough to be there first', () => { expect(readFileSync(at('../src/ui/first.webp')).length).toBeLessThan(20000); for (const f of sheets) expect(readFileSync(at(`../src/ui/kneading/${f}`)).length, f).toBeLessThan(220000); });
  it('have the first of them in the page itself', () => { const html = within().transformIndexHtml.handler(page); expect(html).toContain('url(data:image/webp;base64,UklG'); expect(html).not.toContain('first.webp'); });
  it('end with somebody who is there on the title', () => { const there = new Set(classOf(RACK).things.map((t) => t.creature)); for (const f of sheets) expect([...there].some((n) => n?.split(' ').at(-1) === f.slice(0, -5)), f).toBe(true); });
});
describe('which one is made', () => {
  const html = models().transformIndexHtml.handler(page), code = html.match(/<script>([\s\S]*?)<\/script>/)[1], names = readdirSync(at('../src/ui/kneading/')).map((f) => f.slice(0, -5));
  const visit = (kept) => { const links = []; runInNewContext(code, { localStorage: kept, document: { createElement: () => ({}), head: { append: (l) => links.push(l) } } }); expect(links).toHaveLength(1); expect(links[0]).toMatchObject({ id: 'sheet', rel: 'preload', as: 'image' }); return links[0].href.match(/^\.\/src\/ui\/kneading\/(.*)\.webp$/)[1]; };
  const store = (had = {}) => ({ getItem: (k) => had[k] ?? null, setItem(k, v) { had[k] = v; } });
  it('is another one every time, and each of them comes before any comes again', () => { for (let n = 0; n < 20; n++) { const s = store(), seen = Array.from({ length: 40 }, () => visit(s)); expect(new Set(seen.slice(0, 12))).toEqual(new Set(names)); seen.slice(1).forEach((m, i) => expect(m).not.toBe(seen[i])); } });
  it('is any of them where nothing can be kept', () => { const shut = { getItem() { throw new Error('no'); }, setItem() { throw new Error('no'); } }; for (let n = 0; n < 20; n++) expect(names).toContain(visit(shut)); });
  it('does not mind what it kept being broken, or of models that are gone', () => { for (const was of ['{', 'null', '7', '["yeti"]', JSON.stringify([...names, 'yeti'])]) expect(names).toContain(visit(store({ 'clayhack.made': was }))); });
});
const OWN = 6;      // as far as it gets by itself
describe('on the page', () => {
  let all, body, k, come; const shown = () => body.kneading ?? null, row = () => +(all.turns.dataset.row ?? 0), wait = (ms) => vi.advanceTimersByTimeAsync(ms);
  const load = async () => { vi.resetModules(); k = await import('../src/ui/kneading.js'); };
  beforeEach(async () => {
    vi.useFakeTimers(); body = { kneading: 'on', screen: 'title' }; all = Object.fromEntries(['kneading', 'turns', 'sheet', 'kneadingNote'].map((id) => [id, { dataset: {}, style: {}, ran: [], animate(frames, how) { const t0 = Date.now(), a = { frames, how, pause: vi.fn(), cancel: vi.fn(), get currentTime() { return Date.now() - t0; } }; this.ran.push(a); return a; }, textContent: '', had: {}, setAttribute(n, v) { this.had[n] = v; } }]));
    all.sheet.href = './src/ui/kneading/newt.webp';
    vi.stubGlobal('document', { getElementById: (id) => all[id] ?? null, body: { dataset: body } }); vi.stubGlobal('Image', class { decode() { return new Promise((ok) => { come = ok; }); } }); await load();
  });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
  it('goes as far as the title has got, and never back', async () => { come(); k.to(0.5); await wait(5000); expect(all.kneading.had['aria-valuenow']).toBe(50); expect(row()).toBe(OWN); k.to(0.8); await wait(3000); expect(row()).toBe(Math.floor(0.8 * DONE)); k.to(0.2); await wait(1000); expect(all.kneading.had['aria-valuenow']).toBe(80); expect(row()).toBe(Math.floor(0.8 * DONE)); expect(shown()).toBe('on'); });
  it('gets on by itself for a while, but waits for the title with the best of it', async () => { come(); await wait(0); await wait(400); expect(row()).toBeLessThan(4); await wait(9000); expect(row()).toBe(OWN); });
  it('goes step by step, and the clay only changes while somebody has hold of it', async () => {
    come(); await wait(0); k.to(1); const round = BEATS.reduce((n, [, k]) => n + k, 0), held = (t) => { let i = Math.floor((t * 12) / 1000 + 0.5) % round; for (const [at, k] of BEATS) { if (i < k) return HOLDS[at][0] > 0; i -= k; } };
    for (let was = 0, t = 0; t < 4000; t += 1) { await wait(1); const is = row(); if (is !== was) { expect(is).toBe(was + 1); expect(held(all.turns.ran[0].currentTime), `${t}`).toBe(true); } was = is; } expect(row()).toBe(DONE);
  });
  it('has the clay worked by the browser, which goes on while the page is busy', async () => {
    come(); await wait(0); const [{ frames, how }] = all.turns.ran; expect(how.iterations).toBe(Infinity); expect([frames[0].offset, frames.at(-1).offset]).toEqual([0, 1]); frames.slice(1).forEach((f, i) => { if (f.transform === frames[i].transform) expect(f.offset).toBeGreaterThan(frames[i].offset); else expect(f.offset).toBe(frames[i].offset); });      // never on its way from one to the next expect(new Set(frames.map((f) => f.transform)).size).toBe(HOLDS.length);
  });
  it('leaves the lump of the page alone until all the other pictures are there', async () => { k.to(0.6); await wait(3000); expect(all.turns.dataset.there).toBe(undefined); expect(all.turns.ran).toHaveLength(0); expect(row()).toBe(0); come(); await wait(3000); expect(all.turns.dataset.there).toBe(true); expect(all.turns.style.backgroundImage).toContain('newt'); expect(row()).toBe(OWN); });
  it('can do without them', async () => { await wait(3000); const go = k.done(); await wait(1); expect(shown()).toBe('leaves'); await wait(400); await go; expect(shown()).toBe(null); });
  it('is finished, and seen, before the lights come up, and only then is the title free', async () => {
    come(); await wait(2000); let free = false; const seen = {}; k.done().then(() => { free = true; }); for (let t = 0; shown() === 'on' && t < 3000; t += 10) { seen[row()] = (seen[row()] || 0) + 10; await wait(10); }
    expect(row()).toBe(DONE); expect(seen[DONE]).toBeGreaterThan(380); expect(seen[DONE - 1]).toBeGreaterThan(200); expect(seen[DONE - 2]).toBeGreaterThan(130); expect([shown(), free]).toEqual(['leaves', false]); expect(all.turns.ran[0].pause).toHaveBeenCalled(); await wait(350); expect([shown(), free]).toEqual([null, true]);
  });
  it('takes no more than a second and a half for that, from wherever it is', async () => { for (const had of [0, 300, 2000, 9000]) { if (had) { vi.clearAllTimers(); body.kneading = 'on'; await load(); } come(); await wait(had); const go = k.done(); await wait(1500); await go; expect(shown(), `${had}`).toBe(null); } });
  it('is finished for whoever comes back, too, when all is there at once', async () => { come(); await wait(200); k.done(); await wait(900); expect([shown(), row()]).toEqual(['on', DONE]); });
  it('waits a moment for its pictures, but not for long', async () => {
    await wait(300); k.done(); await wait(300); expect(shown()).toBe('on'); come(); await wait(1000); expect([shown(), row()]).toEqual(['on', DONE]); await wait(700); expect(shown()).toBe(null);
    vi.clearAllTimers(); body.kneading = 'on'; await load(); k.done(); await wait(1150); expect(shown()).toBe('on'); await wait(100); expect(shown()).toBe('leaves');
  });
  it('comes back when something has to be made again', async () => { come(); k.to(1); await wait(4000); const go = k.done(); await wait(2000); await go; await k.done(); k.again(); expect(shown()).toBe('on'); expect(row()).toBe(0); k.to(1); await wait(3000); expect(row()).toBe(DONE); });
  it('stands still for whoever wants less motion, but still shows how far it is', async () => { vi.stubGlobal('matchMedia', () => ({ matches: true })); vi.clearAllTimers(); all.turns.ran = []; await load(); come(); await wait(0); k.to(0.5); expect(row()).toBe(Math.floor(DONE / 2)); await wait(3000); expect(all.turns.ran).toHaveLength(0); await k.done(); expect(shown()).toBe(null); });
  it('says so when the game cannot be fetched', () => { k.fail(); expect(all.kneadingNote.textContent).toMatch(/reload/); });
});
