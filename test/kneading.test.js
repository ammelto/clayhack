// The lump of clay that turns into a pot while the title is being made (src/ui/kneading.js).
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DONE, potAt, shapeAt, turnAt } from '../src/ui/kneading.js';

describe('the pot', () => {
  it('begins as the lump that the page itself has, so that nothing jumps', () => { expect(readFileSync(new URL('../index.html', import.meta.url), 'utf8')).toContain(`<g id="pot">${potAt(0, 0)}</g>`); });
  it('changes little from one pose to the next, and is never out of its picture', () => {
    for (let s = 0, was = shapeAt(0); s <= DONE; s += 0.05) { const a = shapeAt(s); expect(Math.abs(a.high - was.high), `${s}`).toBeLessThan(2.5); a.wide.forEach((w, i) => expect(Math.abs(w - was.wide[i]), `${s} ${i}`).toBeLessThan(2)); expect(a.high).toBeLessThan(115); expect(Math.max(...a.wide)).toBeLessThan(62); was = a; }
  });
  it('can be drawn however far it is and however it is turned', () => { for (let s = 0; s <= DONE; s += 0.25) for (let t = 0; t < 7; t += 0.3) expect(potAt(s, t)).not.toMatch(/NaN|undefined|Infinity/); });
  it('has as much clay as before: what is no longer in the lump is in the wall', () => {
    // Round slices, less what is hollow: the wall leaves a part `open` of the radius free, and the floor is solid.
    const clay = (s) => { const { high, wide, open } = shapeAt(s); let v = 0; for (let i = 0; i < 100; i++) { const f = (i / 100) * (wide.length - 1), k = Math.floor(f), r = wide[k] + (wide[k + 1] - wide[k]) * (f - k); v += r * r * (1 - (i < 15 ? 0 : open * open)) * (high / 100); } return v; }, first = clay(0);
    for (let s = 0; s <= DONE; s += 0.25) { expect(clay(s) / first, `${s}`).toBeGreaterThan(0.45); expect(clay(s) / first, `${s}`).toBeLessThan(1.25); }
  });
});
describe('on the page', () => {
  let all, body, k; const shown = () => body.kneading ?? null;
  beforeEach(async () => {
    vi.useFakeTimers(); body = { kneading: 'on', screen: 'title' }; all = Object.fromEntries(['kneading', 'pot', 'turns', 'kneadingNote'].map((id) => [id, { dataset: {}, ran: [], animate(frames, how) { const a = { frames, how, pause: vi.fn(), cancel: vi.fn() }; this.ran.push(a); return a; }, innerHTML: '', textContent: '', had: {}, setAttribute(n, v) { this.had[n] = v; } }]));
    vi.stubGlobal('document', { getElementById: (id) => all[id] ?? null, body: { dataset: body } }); vi.resetModules(); k = await import('../src/ui/kneading.js');
  });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
  it('goes as far as the title has got, and never back', () => { k.to(0.5); vi.advanceTimersByTime(5000); const half = all.pot.innerHTML; expect(all.kneading.had['aria-valuenow']).toBe(50); k.to(0.2); expect(all.kneading.had['aria-valuenow']).toBe(50); expect(half).not.toBe(''); expect(shown()).toBe('on'); });
  it('is finished before it is lifted, and only then is the title free', async () => { let free = false; vi.advanceTimersByTime(2000); k.done().then(() => { free = true; }); vi.advanceTimersByTime(200); expect(shown()).toBe('on'); vi.advanceTimersByTime(200); expect(shown()).toBe('leaves'); expect(all.pot.innerHTML).toBe(turnAt(DONE)); await Promise.resolve(); expect(free).toBe(false); await vi.advanceTimersByTimeAsync(600); expect([shown(), free]).toEqual([null, true]); });
  it('has the wheel turned by the browser, which goes on while the page is busy', () => {
    const [{ frames, how }] = all.turns.ran; expect(how.iterations).toBe(Infinity); expect([frames[0].offset, frames.at(-1).offset]).toEqual([0, 1]); frames.slice(1).forEach((f, i) => expect(f.offset).toBeGreaterThan(frames[i].offset));
    expect(new Set(frames.map((f) => f.transform)).size).toBe(12); const turn = all.pot.innerHTML; expect(turn.match(/<g transform/g)).toHaveLength(12); expect(new Set(turn.match(/clipPath id="\w+"/g)).size).toBe(12);
    vi.advanceTimersByTime(3000); expect(all.pot.innerHTML).toBe(turn); k.to(0.5); vi.advanceTimersByTime(200); expect(all.pot.innerHTML).not.toBe(turn);      // and it is drawn again only when it has changed
  });
  it('takes less than a second for that', async () => { vi.advanceTimersByTime(2000); const go = k.done(); await vi.advanceTimersByTimeAsync(999); await go; expect(shown()).toBe(null); });
  it('does not keep anybody who has hardly waited: the lump is taken away as it is', async () => { vi.advanceTimersByTime(500); const go = k.done(); expect(shown()).toBe('leaves'); await vi.advanceTimersByTimeAsync(450); await go; expect(shown()).toBe(null); });
  it('comes back when something has to be made again', async () => { const go = k.done(); await vi.advanceTimersByTimeAsync(2000); await go; await k.done(); k.again(); expect(shown()).toBe('on'); expect(all.pot.innerHTML).toBe(turnAt(0)); });
  it('stands still for whoever wants less motion, but still shows how far it is', async () => { vi.stubGlobal('matchMedia', () => ({ matches: true })); vi.clearAllTimers(); vi.resetModules(); k = await import('../src/ui/kneading.js'); k.to(0.5); const half = all.pot.innerHTML; expect(half).toBe(potAt(DONE / 2, 0)); vi.advanceTimersByTime(3000); expect(all.pot.innerHTML).toBe(half); await k.done(); expect(shown()).toBe(null); });
  it('says so when the game cannot be fetched', () => { k.fail(); expect(all.kneadingNote.textContent).toMatch(/reload/); });
});
