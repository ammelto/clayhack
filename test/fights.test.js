// The marks of the fights on the finished dungeon (view/sculpture/fights.js): all that happened is there to be seen, and hides nothing.
import { describe, expect, it } from 'vitest';
import { dice, dungeon } from './dungeon.js';
import { KINDS } from '../src/game/atlas.js';
import { dungeonOf } from '../src/game/whole.js';
import { COLS } from '../src/protocol.js';
import { cutOpen } from '../src/view/sculpture/open.js';
import { layoutOf } from '../src/view/sculpture/layout.js';
import { cutStorey, jobOf } from '../src/view/sculpture/storey.js';
import { underOf } from '../src/view/sculpture/fights.js';

const FOES = ['newt', 'jackal', 'gnome', 'dwarf', 'troll', 'lizard', 'xorn', 'wolf', 'python', 'nymph'];
// Fights on every level, wherever one can stand, and right on the stairs too.
function fought(seed) {
  const g = dungeon({ main: 14, mines: 4, sokoban: 2, seed }), r = dice(seed + 5); let n = 0; for (const [id, l] of g.atlas.levels) {
    const open = [], holes = []; l.squares.forEach((k, i) => { const at = [i % COLS, Math.floor(i / COLS)]; if (['floor', 'hall', 'doorway', 'door'].includes(KINDS[k])) open.push(at); else if (/up|down/.test(KINDS[k])) holes.push(at); }); const one = (list) => list[Math.floor(r() * list.length)], pick = () => one(holes.length && r() < 0.15 ? holes : open);
    for (let k = 0; k < 14; k++) g.atlas.deeds.mark(id, 'glaze', ...pick()); for (const how of ['yellow', 'red', 'yellow']) g.atlas.deeds.mark(id, 'scar', ...pick(), how); for (let k = 0; k < 3; k++) g.atlas.deeds.mark(id, 'first', ...pick(), { name: FOES[n++ % 10], letter: 'x', color: 7 }); for (let k = 0; k < 5; k++) g.atlas.deeds.mark(id, 'taken', ...pick(), { item: 1 + (k % 9) });
  } return { ...g, layout: layoutOf(dungeonOf({ m: g.m, atlas: g.atlas }), g.atlas, seed) };
}

describe.each([1, 2, 3, 4, 5, 6])('the marks of the fights of game %i', (seed) => {
  const { atlas, layout } = fought(seed), marked = layout.storeys.filter((s) => s.marks);
  it('has every scar, every first of its kind and all that was picked up, each on a square of its own', () => {
    const all = marked.filter((s) => !s.twin); expect(all.length).toBe(atlas.levels.size); for (const s of all) { const { level } = s, two = [s, ...(s.other ? [s.other] : [])], marks = Object.fromEntries(['scars', 'firsts', 'taken'].map((k) => [k, two.flatMap((o) => o.marks[k])])), d = atlas.deeds.get(level); for (const k of ['scars', 'firsts', 'taken']) expect(marks[k].length, `${k} on ${level}`).toBe(d[k].length); expect(marks.scars.map((s) => s.how).sort()).toEqual(d.scars.map((s) => s.how).sort()); expect(marks.firsts.map((f) => f.name).sort()).toEqual(d.firsts.map((f) => f.name).sort()); for (const { marks: m } of two) { const at = [...m.scars, ...m.firsts, ...m.taken].map((o) => o.y * COLS + o.x); expect(new Set(at).size).toBe(at.length); } }
  });
  it('hides no stairs, and nothing of the building stands on a mark', () => {
    for (const s of marked) { const under = underOf(s); for (const { x, y } of [...s.marks.scars, ...s.marks.firsts, ...s.marks.taken]) { expect(['floor', 'hall', 'door', 'doorway', 'ice', 'bridge', 'air', 'cloud']).toContain(KINDS[s.squares[y * COLS + x]]); expect(under(x, y)).toBe(false); } for (const [x, y] of s.marks.glaze) expect(KINDS[s.squares[y * COLS + x]]).not.toMatch(/up|down|altar|wall|none/); for (const c of s.marks.scars) expect(c.long).toBeGreaterThan(0.1); }
  });
  it('is cut into the floors, coarse and fine', () => { for (const s of [marked.find((q) => q.open), marked.find((q) => !q.open)]) if (s) for (const q of [0, 1]) { const out = (s.open ? cutOpen : cutStorey)(jobOf(layout, s), q); expect(out.glaze.position.length).toBeGreaterThan(300); for (const g of Object.values(out)) expect(g.position.every(Number.isFinite)).toBe(true); } });
});
