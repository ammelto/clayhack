// Where the sculptors may build: only where nothing can be hidden any more, as far as a player can tell. Tried on levels NetHack made.
import { describe, expect, it } from 'vitest';
import { COLS } from '../src/protocol.js';
import { clear, dueOn, emptyWorld, found, inTheWay, isWild, nextTask, spotsOf, stepClear, survey, workOf } from '../src/view/diorama.js';
import { hash, themeFor } from '../src/view/themes.js';
import { unseen } from '../src/view/unseen.js';
import { MAPS, explore } from './levels.js';

const mapOf = (rows, stone = true) => { const list = rows.split('\n').slice(1), sym = { '|': 'S_vwall', '+': 'S_vodoor', '#': 'S_corr', '.': 'S_room', ',': 'S_stone' }; return (x, y) => { const s = sym[list[y]?.[x]]; return s ? { terrain: { sym: s }, thing: null } : undefined; }; };
const has = (list, x, y) => list.some(([a, b]) => a === x && b === y);
// Builds while the hero explores, a job for every so many steps, and counts what had to go again.
function play(name, pace, dark) {
  const theme = themeFor(name === 'town' ? 'mines' : 'main', `Dlvl:${+name || 7}`), world = emptyWorld(), o = { built: 0, lost: 0, homes: 0, steps: 0 }; let land = null, news = true; for (const s of explore(MAPS[name], { cols: COLS, dark })) {
    o.steps++; if (s.fresh) { news = true; const real = found(s.at); for (const p of [...world.plots.values()]) { const w = workOf(p, theme); if (clear(p.x, p.z, w.r, w.tall, real)) continue; o.lost++; o.homes++; world.plots.delete(p.id); for (const r of [...world.roads.values()]) if (r.a === p.id || r.b === p.id) world.roads.delete(r.id); } for (const r of [...world.roads.values()]) { const n = r.steps.length; if (isWild(r)) { r.steps = r.steps.filter((q) => stepClear(r, q, real)); if (r.steps.length < n) o.lost++; } else if (!r.steps.every((q) => stepClear(r, q, real))) { o.lost++; world.roads.delete(r.id); } } }
    if (o.steps % pace) continue; if (news) land = survey(s.at); news = false; const t = nextTask(world, land, theme, 0); if (!t) continue; if (t.kind === 'grow') { const p = world.plots.get(t.id); p.n = dueOn(p, workOf(p, theme), land.floors); continue; } o.built++; world.next++;
    if (!t.road || !isWild(t.road)) for (const r of world.roads.values()) if (isWild(r) && r.a !== 'rails') { const no = new Set(inTheWay(r, spotsOf(t))); r.steps = r.steps.filter((_, i) => !no.has(i)); } if (t.kind === 'plot') world.plots.set(t.plot.id, { ...t.plot, n: dueOn(t.plot, workOf(t.plot, theme), land.floors) }); else { if (t.yard) world.plots.get(t.yard).yard = true; world.roads.set(t.road.id, t.road); }
  } return { ...o, plots: world.plots.size };
}

describe('what may still be hidden', () => {
  it('is nothing at all when there is nowhere left to look', () => { const u = unseen(mapOf(`

    |||||||
    |.....|
    |.....|
    |||||||`)); expect(u).toMatchObject({ floors: [], walls: [], open: false }); });
  it('is whatever lies past a door nobody has gone through, the end of a passage, or the dark side of a room', () => {
    const door = unseen(mapOf(`





                    |||||||
                    |.....+
                    |.....|
                    |||||||`)); expect(door.open).toBe(true); for (let x = 27; x < 32; x++) expect(has(door.floors, x, 7), `${x}`).toBe(true); expect(has(door.floors, 24, 5) || has(door.walls, 24, 5)).toBe(false);
  });
  it('is never a room where none would fit between those that are known', () => {
    const at = mapOf(`





                    ||||||||    ||||||||
                    |......|    |......|
                    |......|,,,,|......|
                    |......+####+......|
                    |......|,,, |......|
                    |......|    |......+
                    ||||||||    ||||||||`), u = unseen(at); for (const y of [6, 7]) for (const x of [29, 30]) expect(has(u.floors, x, y) || has(u.walls, x, y), `${x} ${y}`).toBe(false); expect(u.snug[7 * COLS + 30]).toBeGreaterThan(u.snug[18 * COLS + 5]);
  });
  // A vault nobody has found must not show by the clay over it being left plain. There is one in MAPS[8].
  it('says nothing about secret rooms: once all the rest is known the clay over them is like any other', () => {
    let last; for (const s of explore(MAPS[8], { cols: COLS })) last = s; const rows = MAPS[8].rows.split('\n').slice(1), vault = rows.flatMap((l, y) => { const x = l.indexOf('|..|'); return x < 0 ? [] : [[x + 1, y], [x + 2, y]]; }); expect(vault).toHaveLength(4); for (const [x, y] of vault) expect(last.at(x, y)).toBeUndefined();
    const whole = unseen(last.at), known = new Map(last.known); for (const [q, c] of known) if (c.terrain.sym !== 'S_stone') for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const n = q + j * COLS + i; if (!known.has(n)) known.set(n, { terrain: { sym: 'S_stone' }, thing: null }); } const u = unseen((x, y) => known.get(y * COLS + x)); expect(u.open).toBe(false); for (const [x, y] of vault) expect(has(u.floors, x, y) || has(u.walls, x, y)).toBe(false); expect(whole).toBeTruthy();
  });
});
describe('building while the hero explores', () => {
  for (const name of Object.keys(MAPS)) it(`hardly ever has to take anything away again: ${name}`, () => {
    const lit = play(name, 8, () => false), dim = play(name, 4, (x, y) => hash(Math.floor(x / 14), Math.floor(y / 7), 5) < 0.5); expect(lit.plots).toBeGreaterThan(1); expect(lit.lost, JSON.stringify(lit)).toBeLessThanOrEqual(name === 'town' ? 6 : 1); expect(dim.lost, JSON.stringify(dim)).toBeLessThanOrEqual(name === 'town' ? 30 : 1); expect(dim.homes, JSON.stringify(dim)).toBeLessThanOrEqual(name === 'town' ? 8 : 1);
  }, 30000);
});
