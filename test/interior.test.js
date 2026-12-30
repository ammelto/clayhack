// What is in the rooms of the small slabs (view/interior.js) and what their floors are laid with (view/tiles.js): on the map, on the rack and in the finished sculpture.
import { describe, expect, it } from 'vitest';
import { ITEMS, KINDS } from '../src/game/atlas.js';
import { COLS, ROWS } from '../src/protocol.js';
import { FOUND, interior, told } from '../src/view/interior.js';
import { tablet } from '../src/view/tablet.js';
import { decorFor, themeFor } from '../src/view/themes.js';
import { isTiled } from '../src/view/tiles.js';
import { modelKey } from '../src/models/registry.js';

const K = (k) => KINDS.indexOf(k), I = (k) => ITEMS.indexOf(k), SIGN = { ' ': 'none', '-': 'wall', '.': 'floor', '#': 'hall', '+': 'door', '<': 'up', '}': 'water', _: 'altar' };
const MAP = ['-------------', '|...........-', '|..<....}...+##', '|......_.....  #', '-------------'];
const level = (map = MAP) => { const squares = new Uint8Array(COLS * ROWS), items = new Uint8Array(COLS * ROWS); map.forEach((row, y) => [...row].forEach((c, x) => { squares[(y + 5) * COLS + x + 20] = K(SIGN[c === '|' ? '-' : c]); })); items[6 * COLS + 23] = I('weapon'); items[6 * COLS + 25] = I('corpse'); items[6 * COLS + 27] = I('boulder'); return { level: 3, squares, items }; };
const THEMES = [['main', 'Dlvl:2'], ['mines', 'Dlvl:3'], ['main', 'Dlvl:12'], ['main', 'Dlvl:23'], ['gehennom', 'Dlvl:30']].map(([s, n]) => themeFor(s, n));

describe('the rooms of a small slab', () => {
  it('have on their walls what is on them in the game, where it is there', () => {
    let some = 0; for (const t of THEMES) { const l = level(), at = told(l), want = []; for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (l.squares[y * COLS + x] === K('wall')) want.push(...decorFor(x, y, at, t)); const got = interior(l, t).filter((o) => o.spec.kind === 'decor'); some += got.length; expect(got.map((o) => o.spec.name)).toEqual(want.map((d) => d.model)); got.forEach((o, i) => { expect(Math.abs(o.x - want[i].x)).toBeLessThan(0.06); expect(Math.abs(o.z - want[i].z)).toBeLessThan(0.06); expect(o.turn).toBe(want[i].turn); }); } expect(some).toBeGreaterThan(10);
  });
  it('have their stairs, altars, doors and things, and none of the dead', () => {
    const l = level(), out = interior(l, THEMES[0]), on = (x, y) => out.filter((o) => o.spec.kind !== 'decor' && o.x === x && o.z === y).map((o) => o.spec.sym || o.spec.name); expect(on(23, 7)).toEqual([FOUND.up[0]]); expect(on(27, 8)).toEqual([FOUND.altar[0]]); expect(on(32, 7)).toEqual(['S_vcdoor']); expect(on(23, 6)).toEqual(['any weapon']); expect(on(27, 6)).toEqual(['boulder']); expect(on(25, 6)).toEqual([]);
    for (const o of out) expect(modelKey(o.spec)).toBeTruthy();
  });
  it('have doors, stairs and altars made as their place is built, but stairs down as they are where there is no hole for them', () => {
    const l = level(); l.squares[8 * COLS + 24] = K('down'); for (const t of THEMES) { const of = (re) => interior(l, t).filter((o) => re.test(o.spec.sym)).map((o) => o.spec.form); expect([...of(/upstair|altar/), ...of(/door/)].map((f) => f.split('/')[0])).toEqual(Array(3).fill(t.walls)); expect(of(/dnstair/)).toEqual([undefined]); }
  });
  it('give nothing away of what nobody has seen', () => {
    for (const t of THEMES) { expect(interior({ level: 1, squares: new Uint8Array(COLS * ROWS), items: new Uint8Array(COLS * ROWS) }, t)).toEqual([]); const l = level(); for (const o of interior(l, t)) expect(l.squares[Math.round(o.z) * COLS + Math.round(o.x)] || l.squares[Math.round(o.z - 0.6) * COLS + Math.round(o.x)] || l.squares[Math.round(o.z + 0.6) * COLS + Math.round(o.x)], o.spec.name).toBeGreaterThan(0); }
  });
});

describe('the floor of a small slab', () => {
  it('has a tile on every floor there is, and nowhere else', () => {
    const l = level(), m = 6, n = [...l.squares].filter(isTiled).length, bare = tablet(l.squares, THEMES[0], { n: 3 }), laid = tablet(l.squares, THEMES[0], { n: 3, tiles: m }); expect(laid.attributes.position.count - bare.attributes.position.count).toBe(n * (m + 1) ** 2);
    for (const k of ['none', 'wall', 'water', 'lava', 'air']) expect(isTiled(K(k)), k).toBe(false); for (const k of ['floor', 'hall', 'door', 'up', 'altar']) expect(isTiled(K(k)), k).toBe(true); for (const a of ['position', 'normal', 'color']) expect(laid.attributes[a].array.every(Number.isFinite), a).toBe(true);
  });
  it('comes out the same every time', () => { const make = () => tablet(level().squares, THEMES[1], { n: 3, tiles: 6 }).attributes.position.array; expect(make()).toEqual(make()); });
});
