// The lump of clay that is made into a dragon while the title is being made (src/ui/kneading.js).
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { within } from '../server/ahead.js';
import { BEATS, DONE, HOLDS, ROWS } from '../src/ui/kneading.js';
import { classOf, RACK, TALL } from '../src/view/classroom.js';

const at = (path) => new URL(path, import.meta.url), page = readFileSync(at('../index.html'), 'utf8');
// How big a webp is, from its first bytes.
const sizeOf = (path) => { const b = readFileSync(at(path)); expect(b.toString('latin1', 8, 15)).toBe('WEBPVP8'); return b[15] === 0x20 ? [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff] : [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)]; };

describe('the pictures', () => {
  it('have a row for every step, and in it all that the fingers do', () => { const [w, h] = sizeOf('../src/ui/kneading.webp'); expect(w / HOLDS.length).toBe(h / ROWS); expect(page).toContain(`#turns { width: ${HOLDS.length * 100}%`); expect(page).toContain(`/ 100% ${ROWS * 100}%`); });
  it('are small enough to be there first', () => { expect(readFileSync(at('../src/ui/first.webp')).length).toBeLessThan(20000); expect(readFileSync(at('../src/ui/kneading.webp')).length).toBeLessThan(260000); });
  it('have the first of them in the page itself', () => { const html = within().transformIndexHtml.handler(page); expect(html).toContain('url(data:image/webp;base64,UklG'); expect(html).not.toContain('first.webp'); expect(html).toContain('kneading.webp'); });
  it('end with a dragon that is there on the title, of the same raw clay', () => { for (const rack of [RACK, TALL]) { const t = classOf(rack).things.find((t) => t.creature === 'red dragon'); expect(t.raw).toBe(true); expect(t.y).toBe(rack.boards.at(-1)); } });
});
describe('on the page', () => {
  let all, body, k, come; const shown = () => body.kneading ?? null, row = () => +(all.turns.dataset.row ?? 0), wait = (ms) => vi.advanceTimersByTimeAsync(ms);
  const load = async () => { vi.resetModules(); k = await import('../src/ui/kneading.js'); };
  beforeEach(async () => {
    vi.useFakeTimers(); body = { kneading: 'on', screen: 'title' }; all = Object.fromEntries(['kneading', 'turns', 'sheet', 'kneadingNote'].map((id) => [id, { dataset: {}, style: {}, ran: [], animate(frames, how) { const t0 = Date.now(), a = { frames, how, pause: vi.fn(), cancel: vi.fn(), get currentTime() { return Date.now() - t0; } }; this.ran.push(a); return a; }, textContent: '', had: {}, setAttribute(n, v) { this.had[n] = v; } }]));
    vi.stubGlobal('document', { getElementById: (id) => all[id] ?? null, body: { dataset: body } }); vi.stubGlobal('Image', class { decode() { return new Promise((ok) => { come = ok; }); } }); await load();
  });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
  it('goes as far as the title has got, and never back', async () => { come(); k.to(0.5); await wait(5000); expect(all.kneading.had['aria-valuenow']).toBe(50); expect(row()).toBe(Math.floor(DONE / 2)); k.to(0.2); await wait(1000); expect(all.kneading.had['aria-valuenow']).toBe(50); expect(row()).toBe(Math.floor(DONE / 2)); expect(shown()).toBe('on'); });
  it('goes step by step, and the clay only changes while somebody has hold of it', async () => {
    come(); await wait(0); k.to(1); const round = BEATS.reduce((n, [, k]) => n + k, 0), held = (t) => { let i = Math.floor((t * 12) / 1000 + 0.5) % round; for (const [at, k] of BEATS) { if (i < k) return HOLDS[at][0] > 0; i -= k; } };
    for (let was = 0, t = 0; t < 4000; t += 1) { await wait(1); const is = row(); if (is !== was) { expect(is).toBe(was + 1); expect(held(all.turns.ran[0].currentTime), `${t}`).toBe(true); } was = is; } expect(row()).toBe(DONE);
  });
  it('has the clay worked by the browser, which goes on while the page is busy', async () => {
    come(); await wait(0); const [{ frames, how }] = all.turns.ran; expect(how.iterations).toBe(Infinity); expect([frames[0].offset, frames.at(-1).offset]).toEqual([0, 1]); frames.slice(1).forEach((f, i) => { if (f.transform === frames[i].transform) expect(f.offset).toBeGreaterThan(frames[i].offset); else expect(f.offset).toBe(frames[i].offset); });      // never on its way from one to the next expect(new Set(frames.map((f) => f.transform)).size).toBe(HOLDS.length);
  });
  it('leaves the lump of the page alone until all the other pictures are there', async () => { k.to(0.6); await wait(3000); expect(all.turns.dataset.there).toBe(undefined); expect(all.turns.ran).toHaveLength(0); expect(row()).toBe(0); come(); await wait(3000); expect(all.turns.dataset.there).toBe(true); expect(row()).toBe(Math.floor(0.6 * DONE)); });
  it('can do without them', async () => { await wait(3000); const go = k.done(); expect(shown()).toBe('leaves'); await wait(400); await go; expect(shown()).toBe(null); });
  it('is finished, and seen, before the lights come up, and only then is the title free', async () => {
    come(); await wait(2000); let free = false; k.done().then(() => { free = true; }); await wait(300); expect([shown(), row()]).toEqual(['on', DONE]); await wait(150); expect([shown(), free]).toEqual(['leaves', false]); expect(all.turns.ran[0].pause).toHaveBeenCalled(); await wait(350); expect([shown(), free]).toEqual([null, true]);
  });
  it('takes less than a second for that', async () => { come(); await wait(2000); const go = k.done(); await wait(850); await go; expect(shown()).toBe(null); });
  it('does not keep anybody who has hardly waited', async () => { come(); await wait(500); const go = k.done(); expect(shown()).toBe('leaves'); await wait(350); await go; expect(shown()).toBe(null); });
  it('comes back when something has to be made again', async () => { come(); k.to(1); await wait(4000); const go = k.done(); await wait(2000); await go; await k.done(); k.again(); expect(shown()).toBe('on'); expect(row()).toBe(0); k.to(1); await wait(3000); expect(row()).toBe(DONE); });
  it('stands still for whoever wants less motion, but still shows how far it is', async () => { vi.stubGlobal('matchMedia', () => ({ matches: true })); vi.clearAllTimers(); all.turns.ran = []; await load(); come(); await wait(0); k.to(0.5); expect(row()).toBe(Math.floor(DONE / 2)); await wait(3000); expect(all.turns.ran).toHaveLength(0); await k.done(); expect(shown()).toBe(null); });
  it('says so when the game cannot be fetched', () => { k.fail(); expect(all.kneadingNote.textContent).toMatch(/reload/); });
});
