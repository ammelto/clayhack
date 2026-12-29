// The slab the level is dug into. It may look like anything, but it must never tell the player what they have not seen, nor hide what they have.
import { describe, expect, it } from 'vitest';
import { COLS, ROWS } from '../src/protocol.js';
import { KINDS } from '../src/game/atlas.js';
import { propNamed } from '../src/models/registry.js';
import { CLIMB, COURSE, EDGE, HALF, INSIDE, LIP, TOP, courseOf, cutOf, heightAt, lowAt, rawAt } from '../src/view/dig.js';
import { THEME_NAMES, themeFor } from '../src/view/themes.js';
import { Slab } from '../src/view/slab.js';
import { SIZE, flat, tablet } from '../src/view/tablet.js';
import { TOOLS } from '../src/view/worked.js';

const SIGN = { '-': 'S_hwall', '|': 'S_vwall', '.': 'S_room', '#': 'S_corr', '+': 'S_vodoor', '}': 'S_pool', W: 'S_water', 1: 'S_tlcorn', 2: 'S_trcorn', 3: 'S_blcorn', 4: 'S_brcorn', o: 'S_stone' };
const MAP = ['                    ', ' 1----2     1-----2 ', ' |....|     |.....| ', ' |....+###  |.....| ', ' |.}}.|  ####.....| ', ' |....|     |.....| ', ' 3----4     3-----4 ', '  ##                ', ' 1----2             ', ' |....|      #      ', ' 3----4     # #     ', '             #      '];
const level = (map, rest = null, stood = '') => (x, y) => { const c = map[y]?.[x] ?? ' '; return c === ' ' ? rest && (x >= 0 && y >= 0 && x < COLS && y < ROWS ? { terrain: { ...rest }, stood: stood === `${x},${y}` } : undefined) : { terrain: { sym: SIGN[c] }, stood: stood === `${x},${y}` }; };
const known = level(MAP), every = (f) => { for (let y = 0; y < MAP.length; y++) for (let x = 0; x < MAP[0].length; x++) f(x, y, MAP[y][x]); }, STEP = 0.1;
const over = (f, [a, b, c, d] = [-1, -1, 20, 12]) => { for (let z = b; z <= d; z += STEP) for (let x = a; x <= c; x += STEP) f(x, z); };

describe('the slab', () => {
  it('is as high where nobody has looked as where the hero saw rock, so that it neither promises a way on nor takes one back', () => {
    const seen = level(MAP, { sym: 'S_stone' }), dark = level(MAP, { sym: 'S_stone', unknown: true });
    over((x, z) => { const h = heightAt(x, z, known); if (heightAt(x, z, dark) !== h || heightAt(x, z, seen) !== h) throw new Error(`${x}, ${z}`); });
  });
  it('is raw where nobody has looked, but only next to a floor, and finished where the hero saw rock', () => {
    const seen = level(MAP, { sym: 'S_stone' }), dark = level(MAP, { sym: 'S_stone', unknown: true }), beside = (x, y) => { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (/[.#+]/.test(MAP[y + j]?.[x + i] ?? ' ')) return true; return false; }; let raw = 0;
    for (let y = -1; y < 13; y++) for (let x = -1; x < 21; x++) { expect(rawAt(x, y, seen)).toBe(false); expect(rawAt(x, y, dark)).toBe(rawAt(x, y, known)); if (rawAt(x, y, known)) { raw++; expect(cutOf(x, y, known)).toBeNull(); expect(beside(x, y), `${x} ${y}`).toBe(true); } } expect(raw).toBeGreaterThan(10);
  });
  it('is raw at the end of a hallway nobody has followed, and finished at a dead end', () => {
    const map = ['', '', '', '', '   ####   '], hall = (x, y) => (y >= 3 && y <= 5 && x >= 2 && x <= 5 && map[y]?.[x] !== '#' ? { terrain: { sym: 'S_stone' } } : level(map)(x, y));
    expect(rawAt(2, 4, hall)).toBe(false); for (const y of [3, 4, 5]) expect(rawAt(7, y, hall)).toBe(true); for (const x of [2.2, 6.8]) expect(heightAt(x, 4, hall)).toBeGreaterThan(1.1);
  });
  it('leads on from a door only straight ahead', () => { const at = level(['', '  |', '  +', '  |']); expect(rawAt(3, 2, at)).toBe(true); expect(rawAt(3, 1, at)).toBe(false); expect(rawAt(3, 3, at)).toBe(false); });
  it('is as nobody touched it away from what has been found', () => { over((x, z) => { let near = false; for (let j = -5; j <= 3; j++) for (let i = -3; i <= 3; i++) if ((MAP[Math.round(z) + j]?.[Math.round(x) + i] ?? ' ') !== ' ') near = true; if (!near && heightAt(x, z, known) !== TOP) throw new Error(`${x}, ${z}`); }, [-1, -1, 40, 20]); });
  it('is dug away under everything that has been found', () => every((x, y, c) => { if (c !== ' ') for (const [i, j] of [[0, 0], [0.45, 0.45], [-0.45, 0.45], [0.45, -0.45]]) expect(heightAt(x + i, y + j, known), `${c} ${x} ${y}`).toBeLessThan(0); }));
  it('stands high at the far side and the ends of a hallway, so that it holds the hero in', () => {
    const hall = level(['', '', '', '', '   ####   '], { sym: 'S_stone' }); expect(heightAt(4, 3.2, hall)).toBeGreaterThan(1.1); expect(heightAt(2.2, 4, hall)).toBeGreaterThan(1.1); expect(heightAt(6.8, 4, hall)).toBeGreaterThan(1.1); expect(heightAt(4, 4.8, hall)).toBeGreaterThan(0.35); expect(heightAt(4, 6, hall)).toBeGreaterThan(1.1);
  });
  it('hides next to nothing of a floor from the camera', () => {
    // The camera looks down 10.2 for every 8.6 it looks along. From each floor, go that way until clear of the clay.
    const up = 10.2 / 8.6; expect(CLIMB).toBeLessThan(up); every((x, y, c) => { if (c === ' ' || /[-|1-4]/.test(c)) return; for (const i of [-0.3, 0, 0.3]) for (let k = 0; k < 3; k += 0.05) { const z = y + 0.12 + k; expect(heightAt(x + i, z, known), `${c} ${x} ${y}`).toBeLessThan(Math.max(0.01, k * up + 0.05)); } }); expect(LIP / up).toBeLessThan(0.4);
  });
  it('gives way around whoever is in the rock, and only there', () => { const at = level(MAP, { sym: 'S_stone' }), stood = (x, y) => (x === 9 && y === 8 ? { terrain: { sym: 'S_stone' }, stood: true } : at(x, y)); expect(cutOf(9, 8, at)).toBeNull(); expect(heightAt(9, 8, stood)).toBeLessThan(0.01); expect(heightAt(9, 8, stood)).toBeGreaterThan(-0.05); expect(heightAt(9, 3, stood)).toBe(heightAt(9, 3, at)); expect(heightAt(14, 9, stood)).toBe(TOP); });
  it('is only there from inside where rock has been seen, and high enough not to be looked over', () => {
    const at = (x, y) => (y === 4 && x > 2 && x < 6 ? { terrain: { sym: 'S_corr' } } : Math.abs(y - 4) < 2 && x < 6 ? { terrain: { sym: 'S_stone' } } : undefined); expect(heightAt(4, 3, at, true)).toBeCloseTo(INSIDE); expect(heightAt(4, 5, at, true)).toBeCloseTo(INSIDE); expect(heightAt(7, 4, at, true)).toBeLessThan(0); expect(heightAt(6, 4, at, true)).toBeLessThan(0);
  });
  it('reaches past every square of the map', () => { expect(EDGE.x0 + EDGE.round).toBeLessThan(-0.5); expect(EDGE.z0 + EDGE.bevel).toBeLessThan(-0.5); expect(EDGE.x1 - EDGE.round).toBeGreaterThan(COLS - 0.5); expect(EDGE.z1 - EDGE.round).toBeGreaterThan(ROWS - 0.5); });
});

describe('a new level', () => {
  it('shows nothing of the last one', () => {
    const known = new Map([[5 * COLS + 5, { terrain: { sym: 'S_room' } }]]), t = { known, theme: themeFor('main', 'Dlvl:3'), stage: { calm: true }, tall: false, newly: new Map(), cell: (x, y) => known.get(y * COLS + x) }, s = new Slab(t); s.pose(); expect(s.open[5 * COLS + 5]).toBe(1); s.dirty = null; s.whole = false;
    known.clear(); s.reset(); s.pose(); expect(s.open.every((v) => v === 0)).toBe(true); expect(s.whole).toBe(true); expect(s.dirty).toEqual([0, 0, COLS - 1, ROWS - 1]); for (let i = 0; i < s.open.length; i++) if (s.cells.image.data[i * 4]) throw new Error(`${i}`);
  });
});

describe('walls in the slab', () => {
  it('stand clear of the clay, but never between the camera and a floor', () => {
    every((x, y, c) => { if (!/[-|1-4]/.test(c)) { expect(courseOf(x, y, known)).toBe(0); return; } const behind = /[.#+}]/.test(MAP[y - 1][x]); expect(lowAt(x, y, known), `${x} ${y}`).toBe(behind); expect(courseOf(x, y, known), `${x} ${y}`).toBe(!behind ? COURSE : /[.#+}]/.test(MAP[y + 1][x]) ? HALF : 0); }); expect(COURSE + 0.7).toBeGreaterThan(TOP + 0.1);
  });
  it('do not hide whoever goes through them', () => { const at = (x, y) => (x === 3 && y === 1 ? { ...known(x, y), stood: true } : known(x, y)); expect(courseOf(3, 1, known)).toBe(COURSE); expect(courseOf(3, 1, at)).toBe(0); });
  it('of water are no higher than they were', () => expect(courseOf(1, 1, level(['   ', ' W ', '   ']))).toBe(0));
});

describe('what the slab lies on', () => {
  it('is a table for all but the Planes, which hang in the air', () => { for (const n of THEME_NAMES) { const t = themeFor(n, n), plane = /Plane|Air|Earth|Fire|Water/.test(n); expect(t.clouds !== undefined, n).toBe(plane); expect(t.slab === false, n).toBe(/Air|Water/.test(n)); expect(TOOLS, n).toContain(t.tool); } });
  it('has its tools', () => { for (const n of ['loop-tool', 'water-bowl']) expect(propNamed(`table-${n}`), n).toBeTruthy(); });
});

describe('the map in the corner', () => {
  const squares = (map) => { const s = new Uint8Array(COLS * ROWS); map.forEach((l, y) => [...l].forEach((c, x) => { s[y * COLS + x] = KINDS.indexOf(c === ' ' ? 'none' : /[-|1-4]/.test(c) ? 'wall' : c === '#' ? 'hall' : c === '+' ? 'doorway' : c === '}' ? 'water' : 'floor'); })); return s; };
  const theme = themeFor('main', 'Dlvl:3'), g = tablet(squares(MAP), theme), p = g.attributes.position, near = (x, y, r = 0.02) => { const [a, b] = flat(x, y), out = []; for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i) - a) < r && Math.abs(p.getZ(i) - b) < r) out.push(p.getY(i) * 10); return out; };
  it('is the same slab, whatever has been seen of the level', () => { for (const s of [new Uint8Array(COLS * ROWS), squares(MAP)]) { const t = tablet(s, theme); t.computeBoundingBox(); const { min, max } = t.boundingBox; for (const [a, b] of [[min.x, SIZE.x0], [max.x, SIZE.x1], [min.z, SIZE.z0], [max.z, SIZE.z1], [min.y, SIZE.y0]]) expect(a).toBeCloseTo(b, 2); } });
  it('is dug where the level is, with the walls standing out of it, and nowhere else', () => {
    every((x, y, c) => { const h = near(x, y); expect(h.length).toBeGreaterThan(0); for (const v of h) if (/[.#+]/.test(c)) expect(v).toBeCloseTo(0, 5); else if (c === '}') expect(v).toBeLessThan(0); else if (/[-|1-4]/.test(c)) expect(v).toBeGreaterThan(0.2); }); for (const [x, y] of [[40, 10], [70, 3], [12, 18]]) for (const v of near(x, y)) expect(v).toBeCloseTo(TOP, 5);
  });
  it('faces up and outwards', () => { g.computeBoundingSphere(); const n = g.attributes.normal; let up = 0, all = 0; for (let i = 0; i < p.count; i++) { if (![p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i)].every(Number.isFinite)) throw new Error(`${i}`); if (p.getX(i) > SIZE.x0 + 0.1 && p.getX(i) < SIZE.x1 - 0.1 && p.getZ(i) > SIZE.z0 + 0.1 && p.getZ(i) < SIZE.z1 - 0.1) { all++; if (n.getY(i) > 0) up++; } } expect(up / all).toBeGreaterThan(0.99); });
});
