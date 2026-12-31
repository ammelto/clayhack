// Where the sculptors may build: only where nothing can be hidden any more, as far as a player can tell. Tried on levels NetHack made.
import { describe, expect, it } from 'vitest';
import { COLS } from '../src/protocol.js';
import { clear, emptyWorld, found, growing, survey, workOf } from '../src/view/diorama.js';
import { hash, themeFor } from '../src/view/themes.js';
import { snugOf, unseen } from '../src/view/unseen.js';
import { MAPS, explore } from './levels.js';

const mapOf = (rows, stone = true) => { const list = rows.split('\n').slice(1), sym = { '|': 'S_vwall', '+': 'S_vodoor', '#': 'S_corr', '.': 'S_room', ',': 'S_stone' }; return (x, y) => { const s = sym[list[y]?.[x]]; return s ? { terrain: { sym: s }, thing: null } : undefined; }; };
const has = (list, x, y) => list.some(([a, b]) => a === x && b === y);
// Lets the towns grow while the hero explores, every so many steps, and counts the buildings that had to go again.
function play(name, pace, dark) {
  const theme = themeFor(name === 'town' ? 'mines' : 'main', `Dlvl:${+name || 7}`), world = emptyWorld(); let lost = 0, n = 0;
  for (const s of explore(MAPS[name], { cols: COLS, dark })) { if (n++ % pace) continue; const real = found(s.at); for (const p of [...world.plots.values()]) { const w = workOf(p, theme); if (!clear(p.x, p.z, w.r, w.tall, real)) { lost++; world.plots.delete(p.id); } } for (const _ of growing(world, survey(s.at, false, s), theme)); } return { lost, plots: world.plots.size };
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
                    |||||||`)); expect(door.open).toBe(true); for (let x = 27; x < 32; x++) expect(has(door.floors, x, 7), `${x}`).toBe(true); expect(has(door.floors, 24, 5) || has(door.walls, 24, 5)).toBe(false); expect(has(door.ends, 27, 7)).toBe(true); expect(has(door.ends, 31, 7)).toBe(false);
  });
  it('is never a room where none would fit between those that are known', () => {
    const at = mapOf(`





                    ||||||||    ||||||||
                    |......|    |......|
                    |......|,,,,|......|
                    |......+####+......|
                    |......|,,, |......|
                    |......|    |......+
                    ||||||||    ||||||||`), u = unseen(at); for (const y of [6, 7]) for (const x of [29, 30]) expect(has(u.floors, x, y) || has(u.walls, x, y), `${x} ${y}`).toBe(false); const snug = snugOf((q) => !!at(q % COLS, Math.floor(q / COLS))); expect(snug[7 * COLS + 30]).toBeGreaterThan(snug[18 * COLS + 5]);
  });
  // A boulder in the corner of a room keeps what is behind it from being seen, and nobody can move it out of there.
  const ROOM = `





                    |||||||||
                    |.......|
                    |.......|
                    |......0
                    ||||||| `, PASSAGE = `





                    |||||||,,,,,,
                    |.....+####0
                    |.....|,,,,,
                    |||||||`;
  const rocky = (rows) => { const at = mapOf(rows.replace('0', '.')), list = rows.split('\n').slice(1), y = list.findIndex((l) => l.includes('0')), x = list[y].indexOf('0'), sym = rows === PASSAGE ? 'S_corr' : 'S_room'; return { x, y, at: (a, b) => (a === x && b === y ? { terrain: { sym }, thing: { kind: 'object', name: 'boulder' } } : at(a, b)) }; };
  for (const [what, rows] of [['the corner of a room', ROOM], ['a passage that is all there is left', PASSAGE]]) it(`forgives what a boulder keeps from being seen in ${what}, once the hero has gone away from it`, () => {
    const { at, x, y } = rocky(rows), there = unseen(at, { x: x - 1, y }), away = unseen(at, { x: x - 8, y }); expect(there.open).toBe(true); expect(there.held.length).toBeGreaterThan(0); expect(away).toMatchObject({ open: false, floors: [], walls: [], held: [] }); expect(away.left.length).toBeGreaterThan(0);
    const land = survey(at, false, { x: x - 8, y }), near = survey(at, false, { x: x - 1, y }), whole = survey(mapOf(rows.replace(/0 ?/, rows === ROOM ? '.|' : '|').replace('||||||| ', '|||||||||'))), q = (y - 5) * COLS + x + 1; expect(land.share[q]).toBeGreaterThan(whole.share[q] - 0.05); expect(near.share[q]).toBeLessThan(land.share[q]); for (const [a, b] of away.left) expect(land.room[Math.round((b + 1.6) * 2) * 168 + Math.round((a + 2) * 2)]).toBeLessThanOrEqual(0);      // nothing is put on the very spot
  });
  it('does not forgive a way on: a passage with nothing in it, or one past a boulder while there is more to find', () => {
    const { at, x, y } = rocky(PASSAGE), hero = { x: 5, y: 18 }, bare = (a, b) => (a === x && b === y ? { terrain: { sym: 'S_corr' }, thing: null } : at(a, b)); expect(unseen(bare, hero)).toMatchObject({ open: true, left: [] });
    const two = (a, b) => (a === 20 && b === 7 ? { terrain: { sym: 'S_vodoor' }, thing: null } : at(a, b)); expect(unseen(two, hero)).toMatchObject({ open: true, left: [] });
  });
  it('takes a gap in a wall for a way out, unless there is a boulder in front of it, and a corner for nothing', () => {
    const wall = (gx, gy) => mapOf(ROOM.replace('0', '.|').split('\n').map((l, i, a) => (i === a.length - 1 ? l.replace(/ $/, '||') : i === 9 ? l.trimEnd() : l)).map((l, i) => (i === gy + 1 ? l.slice(0, gx) + ' ' + l.slice(gx + 1) : l)).join('\n')), hero = { x: 5, y: 18 };
    expect(unseen(wall(24, 5), hero)).toMatchObject({ open: true, left: [] }); expect(unseen(wall(20, 5), hero)).toMatchObject({ open: false, left: [[20, 5]] });
  });
  // A vault nobody has found must not show by the clay over it being left plain. There is one in MAPS[8].
  it('says nothing about secret rooms: once all the rest is known the clay over them is like any other', () => {
    let last; for (const s of explore(MAPS[8], { cols: COLS })) last = s; const rows = MAPS[8].rows.split('\n').slice(1), vault = rows.flatMap((l, y) => { const x = l.indexOf('|..|'); return x < 0 ? [] : [[x + 1, y], [x + 2, y]]; }); expect(vault).toHaveLength(4); for (const [x, y] of vault) expect(last.at(x, y)).toBeUndefined();
    const whole = unseen(last.at), known = new Map(last.known); for (const [q, c] of known) if (c.terrain.sym !== 'S_stone') for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const n = q + j * COLS + i; if (!known.has(n)) known.set(n, { terrain: { sym: 'S_stone' }, thing: null }); } const u = unseen((x, y) => known.get(y * COLS + x)); expect(u.open).toBe(false); for (const [x, y] of vault) expect(has(u.floors, x, y) || has(u.walls, x, y)).toBe(false); expect(whole).toBeTruthy();
  });
});
describe('building while the hero explores', () => {
  for (const name of Object.keys(MAPS)) it(`hardly ever has to take a building away again: ${name}`, () => {
    for (const [how, dark] of [['lit', () => false], ['dim', (x, y) => hash(Math.floor(x / 14), Math.floor(y / 7), 5) < 0.5]]) { const o = play(name, 12, dark); expect(o.plots, how).toBeGreaterThan(0); expect(o.lost, how).toBeLessThanOrEqual(name === 'town' ? 12 : 2); }
  }, 60000);
});
