// The world on the clay as the map shows it: a lump for every piece that stands, and none that reaches a room.
import { describe, expect, it } from 'vitest';
import { SHAPES, all, garnish, pieces, told } from '../src/view/garnish.js';
import { BITS, LOTS, WILD, WORLDS, emptyWorld, wide } from '../src/view/diorama.js';
import { decorNamed, sceneryNamed } from '../src/models/registry.js';
import { themeFor } from '../src/view/themes.js';

const plots = Object.keys(LOTS).map((name, id) => ({ id, name, x: id * 4, z: 5, turn: 0, n: LOTS[name].parts.length })), steps = [[1, 1, 0], ...Object.keys(BITS).map((m, i) => [i * 3, 9, 0, m, 1])];
describe('the world on the map', () => {
  it('shows every building, path and wild thing, in shapes there is a lump for', () => {
    for (const p of plots) expect(garnish({ plots: [p], steps: [] }).length, p.name).toBeGreaterThan(0);
    for (const s of steps) expect(garnish({ plots: [], steps: [s] }), s[3]).toHaveLength(1);
    for (const [shape, , , r, h] of garnish({ plots, steps })) { expect(SHAPES).toContain(shape); expect(r).toBeGreaterThan(0); expect(h).toBeGreaterThan(0); }
  });
  it('never has one that is so wide that it would reach a floor', () => {
    for (const p of plots) for (const [, , , r] of garnish({ plots: [p], steps: [] })) expect(r).toBeLessThanOrEqual(LOTS[p.name].r * 1.12 + 1e-9);
    for (const s of steps) for (const [, , , r] of garnish({ plots: [], steps: [s] })) expect(r).toBeLessThanOrEqual(wide(s) + 0.06);
  });
  it('is made of the real pieces from close by', () => {
    for (const kind of Object.keys(WORLDS)) { const theme = { ...themeFor('main', 'Dlvl:1'), kind }, of = new Set([...WORLDS[kind].homes, ...WORLDS[kind].great, WORLDS[kind].wonder]), own = plots.filter((p) => of.has(p.name)); const list = pieces({ plots: own, steps: WILD[kind].map((m) => [1, 1, 0, m, 1]) }, theme, 5); expect(list.length).toBeGreaterThan(own.length); for (const [model] of list) expect(!!(sceneryNamed(model) || decorNamed(model)), model).toBe(true); }
  });
  it('is only drawn again when something is another way', () => {
    const w = emptyWorld(); expect(all(null)).toBe(null); w.plots.set(1, { id: 1, name: 'well', x: 3, z: 4, turn: 0, n: 0 }); w.plots.set(2, { id: 2, name: 'hall', x: 9, z: 4, turn: 0, n: -1 }); w.roads.set(3, { id: 3, a: 1, b: null, ends: [], steps: [[2, 2, 0]] });
    const a = all(w); expect(a.plots).toHaveLength(1); expect(a.steps).toHaveLength(1); expect(all(w).mark).toBe(a.mark); w.plots.get(1).x = 5; expect(all(w).mark).not.toBe(a.mark); expect(told(a.plots, []).mark).not.toBe(told(a.plots, a.steps).mark);
  });
});
