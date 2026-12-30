// A level cut in two for a tower (view/sculpture/halves.js): where, and that nothing gets lost.
import { describe, expect, it } from 'vitest';
import { KINDS } from '../src/game/atlas.js';
import { COLS, ROWS } from '../src/protocol.js';
import { DOWN, LEAST, UP, crossings, cutAt, deedsOf, halve, mapOf, offHalf, ontoHalf, within } from '../src/view/sculpture/halves.js';
import { holeOf } from '../src/view/sculpture/slabs.js';
import { madeUp } from './madeup.mjs';

const k = (name) => KINDS.indexOf(name), blank = () => new Array(COLS * ROWS).fill(0), dig = (map, x0, x1, y0, y1, kind) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) map[y * COLS + x] = k(kind); return map; }, { run } = await madeUp(12, { levels: 24, style: 'thorough' }), maps = [...run.atlas.levels.values()].map((l) => [...l.squares]), col = (i) => i % COLS;

describe('where a level is cut', () => {
  it('is between the way in and the way out, and through a hallway rather than a room', () => {
    const m = blank(); dig(m, 10, 41, 4, 9, 'floor'); dig(m, 42, 47, 6, 6, 'hall'); dig(m, 48, 60, 4, 9, 'floor'); m[5 * COLS + 12] = k('up'); m[7 * COLS + 58] = k('down'); const c = cutAt(m); expect(c).toBeGreaterThanOrEqual(42); expect(c).toBeLessThanOrEqual(48); expect(crossings(m, c)).toEqual([6]);
  });
  it('parts them wherever that can be done, and leaves no half too narrow', () => { let parted = 0; for (const m of maps) { const c = cutAt(m), up = holeOf(m, UP), dn = holeOf(m, DOWN); expect(c % 2).toBe(0); expect(c).toBeGreaterThanOrEqual(LEAST); expect(c).toBeLessThanOrEqual(COLS - LEAST); if (up !== null && dn !== null && col(up) < c !== col(dn) < c) parted++; } expect(parted).toBeGreaterThan(5); });
});

describe('the halves', () => {
  it('have every square between them, once, whichever way they lie', () => { for (const m of maps) for (const to of [-1, 0, 1]) { const all = halve(m, to), seen = new Set(); expect(all[0].many + all[1].many).toBe(COLS); for (const h of all) { const own = mapOf(m, h); expect(h.cut).toBe(to || -h.side); for (let i = 0; i < m.length; i++) if (within(h, col(i))) { const [x, y] = ontoHalf(h, col(i), (i - col(i)) / COLS); expect(own[y * COLS + x]).toBe(m[i]); expect(offHalf(h, x, y)).toEqual([col(i), (i - col(i)) / COLS]); seen.add(i); } } expect(seen.size).toBe(COLS * ROWS); } });
  it('begin with the one that has the way in', () => { for (const m of maps) { const up = holeOf(m, UP); if (up !== null) for (const to of [-1, 0, 1]) expect(within(halve(m, to)[0], col(up))).toBe(true); } });
  it('have a door, and a way to it, for everything that was cut through', () => { for (const m of maps) for (const to of [-1, 1]) for (const h of halve(m, to)) { const own = mapOf(m, h), edge = h.cut < 0 ? (COLS - h.many) / 2 : COLS - 1 - (COLS - h.many) / 2; expect(h.ends.length ? h.doors.length : 1).toBeGreaterThan(0); for (const e of h.ends) { let y = Math.floor(e); const door = h.doors.map(Math.floor).reduce((a, d) => (Math.abs(d - y) < Math.abs(a - y) ? d : a)); for (; ; y += Math.sign(door - y)) { expect(own[y * COLS + edge + h.cut]).not.toBe(0); if (y === door) break; } expect(own[door * COLS + edge + 2 * h.cut]).not.toBe(0); } } });
  it('keep each mark of the fights on its own square', () => { const { order, deeds, levels } = run.atlas; let n = 0; for (const l of order) { const d = deeds.get(l); if (!d) continue; const m = [...levels.get(l).squares], two = halve(m, 1), parts = two.map((h) => deedsOf(d, h)); for (const what of ['glaze', 'scars', 'firsts', 'taken']) expect(parts[0][what].length + parts[1][what].length).toBe(d[what].length); two.forEach((h, i) => { const own = mapOf(m, h); for (const [x, y] of parts[i].glaze) { const [a, b] = offHalf(h, x, y); expect(own[y * COLS + x]).toBe(m[b * COLS + a]); n++; } }); } expect(n).toBeGreaterThan(50); });
});
