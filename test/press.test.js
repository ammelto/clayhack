// The slabs' own detail in the finished sculpture: tiles and walls pressed from the ones in play (view/sculpture/press.js), and what was done to the clay, carried to the shader that draws it (worked.js).
import { describe, expect, it } from 'vitest';
import { dungeonOf } from '../src/game/whole.js';
import { Dough, pack } from '../src/view/sculpture/dough.js';
import { layoutOf } from '../src/view/sculpture/layout.js';
import { STAMP, keysOf, numbered, stamp } from '../src/view/sculpture/press.js';
import { cut, restOf } from '../src/view/sculpture/rest.js';
import { jobOf } from '../src/view/sculpture/storey.js';
import { COPY, ROAD, faceOf, landOf, skinOf } from '../src/view/sculpture/worked.js';
import { GAMES, dungeon } from './dungeon.js';

const g = dungeon(GAMES.middle), layout = layoutOf(dungeonOf(g), g.atlas), levels = layout.storeys.filter((s) => !s.raw).map((s) => jobOf(layout, s)), keys = new Set(levels.flatMap((j) => [...keysOf(j.squares, j.theme)])), thirds = (p) => { const out = new Set(); for (let i = 2; i < p.work.length; i += 4) out.add(p.work[i]); return [...out]; };
describe('the stamps', () => {
  it('fit in one stack, for the largest dungeon as well, and every tile has one of its own pattern', () => {
    const w = dungeon(GAMES.whole), l = layoutOf(dungeonOf(w), w.atlas), wants = l.storeys.filter((s) => !s.raw).map((s) => jobOf(l, s)).map((j) => keysOf(j.squares, j.theme)), first = ['side/loaf/head/0', 'side/loaf/head/1'], { list, of } = numbered(first, wants, 256), same = (k) => k.slice(0, k.lastIndexOf('/')); expect(new Set(wants.flatMap((q) => [...q])).size).toBeGreaterThan(256); expect(list.length).toBe(256); expect(new Set(list).size).toBe(256); expect(list.slice(0, 2)).toEqual(first);
    for (const q of wants) for (const k of q) { expect(of.has(k), k).toBe(true); expect(same(list[of.get(k)])).toBe(same(k)); }
  });
  it('have something pressed into them, and are always the same', () => { for (const w of ['floor', 'top', 'side']) { const k = [...keys].find((q) => q.startsWith(w)), a = stamp(k), high = a.filter((_, i) => i % 4 === 0); expect(a.length).toBe(STAMP * STAMP * 4); expect(Math.max(...high) - Math.min(...high), k).toBeGreaterThan(8); expect(stamp(k)).toEqual(a); } });
});
describe('what was done to the clay', () => {
  const job = levels.find((j) => j.open) || levels[0]; job.stamps = Object.fromEntries([...keys].map((k, i) => [k, i + 1]));
  it('is told apart by its number', () => { const all = [skinOf('mines'), skinOf('crypt'), ROAD, landOf('mines'), faceOf(0), faceOf(COPY * 2)]; expect(new Set(all).size).toBe(all.length); expect(all.every((n) => n < 0)).toBe(true); });
  it('is on every level: its tiles and walls from the stamps, and its skin worked', () => { const p = cut(job, 1).slab, n = thirds(p); expect(p.work.length).toBe((p.position.length / 3) * 4); expect(n.filter((v) => v > 0).length).toBeGreaterThan(3); expect(Math.max(...n)).toBeLessThanOrEqual(keys.size); expect(n).toContain(skinOf(job.theme.kind)); });
  it('is on the ground and its roads', () => { const all = new Set(restOf(layout).filter((j) => j.what === 'hill').flatMap((j) => thirds(cut(j, 0).clay))); expect(all.has(ROAD)).toBe(true); expect([...all].some((n) => n <= -10 && n > -20)).toBe(true); });
  it('goes through packing, and clay that was not worked has none', () => { const d = new Dough(); d.grid(1, 1, (a, b, p) => p.set(a, 0, -b), null, [0.5, 1.25, -11, 0]); const q = pack(d.done()); expect([...q.work.slice(0, 4)]).toEqual([128, 320, -11, 0]); const e = new Dough(); e.grid(1, 1, (a, b, p) => p.set(a, 0, -b)); expect(pack(e.done()).work).toBeUndefined(); });
});
