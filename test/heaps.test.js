// Small things that stand too close together are pressed into one, or into the ground (src/view/heaps.js).
import { describe, expect, it } from 'vitest';
import { COLS } from '../src/protocol.js';
import { BITS, emptyWorld, finish, isSmall, isWild, lieOf, survey, wide } from '../src/view/diorama.js';
import { CLOSE, LATE, MANY, MOST, GRAINS, PUSHED, SETS, heapsOf, humpOf, patchOf, pushedTo, setsAt, sortsAt } from '../src/view/heaps.js';
import { themeFor } from '../src/view/themes.js';
import { MAPS, explore } from './levels.js';

const at = (x, z, model = 'scree') => [x, z, 0, model, 1];
describe('small things that stand close together', () => {
  it('are pressed together from four on, and never when they are fewer or farther apart', () => {
    const three = [at(5, 5), at(6, 5), at(5, 6)]; expect(heapsOf(three)).toEqual([]); expect(heapsOf([...three, at(12, 5)])).toEqual([]); expect(heapsOf([...three, at(6, 6)])).toHaveLength(1); expect(MANY).toBe(4);
  });
  it('are the same heaps in whatever order they came up, each thing in one of them, and none too large', () => {
    const list = Array.from({ length: 80 }, (_, i) => at((i * 7.3) % 16, (i * 3.7) % 9)), key = (h) => h.map((g) => g.map((t) => list.indexOf(t)).sort((a, b) => a - b).join()).sort(); const one = heapsOf(list, 4), two = heapsOf(list.slice().reverse(), 4); expect(key(two)).toEqual(key(one)); expect(one.length).toBeGreaterThan(3);
    const all = one.flat(); expect(new Set(all).size).toBe(all.length); for (const h of one) { expect(h.length).toBeGreaterThanOrEqual(MANY); expect(h.length).toBeLessThanOrEqual(MOST); for (const a of h) for (const b of h) expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeLessThanOrEqual(CLOSE * 2 + 1e-6); }
  });
  it('become something else than those in the places beside them', () => { for (let x = 0; x < 70; x += 4.5) for (let z = 0; z < 15; z += 4.5) { const it = sortsAt(x, z, 1234.5); expect(new Set(it).size).toBe(4); expect(sortsAt(x + 9, z, 1234.5)[0] === it[0] && sortsAt(x + 4.5, z, 1234.5)[0] === it[0]).toBe(false); expect(sortsAt(x, z + 9, 1234.5)[0] === it[0] && sortsAt(x, z + 4.5, 1234.5)[0] === it[0]).toBe(false); } });
  it('grow into the larger one of their own kind if most of them are of one', () => { const jars = [at(1, 1, 'jar'), at(2, 1, 'jar'), at(1, 2, 'jar'), at(2, 2)]; expect(setsAt('cellar', 1, 1, 0, jars)[0][0]).toBe('jar'); expect(setsAt('cellar', 1, 1, 0, jars)).toHaveLength(SETS.cellar.length); });
  it('come to things there are, larger than what is small', () => { for (const [kind, list] of Object.entries(SETS)) for (const [model, more] of list) { expect(BITS[model], `${kind} ${model}`).toBeTruthy(); expect(Math.max(BITS[model][1] * 1.6, BITS[model][2]) * more, `${kind} ${model}`).toBeGreaterThan(0.64); } for (const kind of Object.keys({ ...SETS, ...GRAINS })) { expect(patchOf(kind), kind).toBeGreaterThan(0); expect(patchOf(kind), kind).toBeLessThan(6); } });
  it('are pushed to the middle, never back, and are all there at the end', () => { for (let late = 0; late <= LATE; late++) { let last = 0; for (let n = 0; n <= PUSHED; n++) { const { way } = pushedTo(n, late); expect(way).toBeGreaterThanOrEqual(last); last = way; } expect(last).toBe(1); } });
});
describe('a level where that was done', () => {
  const levels = ['3', '8'].flatMap((m) => { const last = [...explore(MAPS[m], { cols: COLS })].at(-1); return [['main', 'Dlvl:2'], ['main', 'Dlvl:7'], ['gehennom', 'Dlvl:35']].map(([a, b]) => { const theme = themeFor(a, b); return { name: `${m} ${b}`, at: last.at, theme, world: finish(emptyWorld(), last.at, theme, 3), land: survey(last.at, true) }; }); });
  const pressed = (w) => [...w.roads.values()].filter((r) => r.from), plain = (w) => JSON.stringify([...w.roads.values()].map((r) => [r.steps, r.from, r.lie]));
  it('has several sorts of it, and hardly any crowd left', () => { const sorts = new Set(); for (const { name, world } of levels) { const set = pressed(world), small = [...world.roads.values()].flatMap((r) => (isWild(r) && r.a !== 'rails' ? r.steps.filter((s) => isSmall(r, s)) : [])); expect(set.length, name).toBeGreaterThan(6); for (const r of set) sorts.add(r.lie ? Math.sign(r.lie.h) : 'piece'); const many = small.filter((s) => small.filter((o) => Math.hypot(o[0] - s[0], o[1] - s[1]) <= CLOSE).length >= MANY); expect(many.length / small.length, name).toBeLessThan(0.12); } expect(sorts.size).toBe(4); });
  it('is the same for whoever works it out, and what was pressed together is not anywhere else', () => { for (const { at: is, theme, world } of levels.slice(0, 2)) { expect(plain(finish(emptyWorld(), is, theme, 3))).toBe(plain(world)); const there = new Set([...world.roads.values()].flatMap((r) => r.steps)); for (const r of pressed(world)) { expect(r.from.length).toBeGreaterThanOrEqual(MANY - 1); for (const s of r.from) expect(there.has(s)).toBe(false); } } });
  it('has nothing in what came of it, and does not fill up again', () => { for (const { name, at: is, theme, world } of levels.slice(0, 3)) { const all = [...world.roads.values()].flatMap((r) => r.steps.map((s) => [s, r])); for (const r of pressed(world)) for (const s of r.steps) for (const [o, by] of all) if (by !== r) expect(Math.hypot(o[0] - s[0], o[1] - s[1]), `${name} ${s[3]} ${o[3]}`).toBeGreaterThan(wide(o) + wide(s) - 0.13); const n = all.length; finish(world, is, theme, 3); expect([...world.roads.values()].flatMap((r) => r.steps).length, name).toBeLessThan(n * 1.03 + 1); } });
  it('is flat by the floors, and never steep or high', () => { for (const { name, theme, world, land } of levels) { const { high } = lieOf(world, land, theme); expect(Math.max(...high), name).toBeLessThan(0.7); expect(Math.min(...high), name).toBeGreaterThan(-0.4); for (let k = 0; k < high.length; k++) if (land.near[k] < 1) expect(Math.abs(high[k])).toBeLessThan(1e-6); } });
  it('goes down to nothing at the edge of a mound', () => { const lie = { x: 5, z: 5, r: 2, h: 0.5 }; expect(humpOf(lie, 5, 5)).toBeCloseTo(0.5, 5); expect(humpOf(lie, 7.01, 5)).toBe(0); });
});
