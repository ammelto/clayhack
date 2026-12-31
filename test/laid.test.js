// How each sculptor lays floors and walls (models/form/ways.js): one rule for each hand, which goes for every form there is.
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { marked } from '../src/models/bodies/marks.js';
import { FLOORS, floorOf, underOf } from '../src/models/form/floor.js';
import { FINISHES } from '../src/models/form/finish.js';
import { COPIES, WALLS, wall } from '../src/models/form/wall.js';
import { WAYS, by, handIn, nameOf } from '../src/models/form/ways.js';
import { themeFor } from '../src/view/themes.js';

const HANDS = Object.keys(WAYS), rnd = (() => { let s = 7; return (a, b) => { s = (s * 16807) % 2147483647; return a + (b - a) * (s / 2147483647); }; })();
describe('the way each sculptor lays a floor', () => {
  it('is that of a sculptor there is, and its name goes along with that of the form', () => {
    expect([...HANDS].sort()).toEqual(Object.keys(FINISHES).sort()); expect(by('flag', 'swirled')).toBe('flag~swirled'); expect(by('flag~brushed', 'swirled')).toBe('flag~swirled'); expect(by('flag', 'nobody')).toBe('flag'); expect([nameOf('flag~swirled'), handIn('flag~swirled'), handIn('flag')]).toEqual(['flag', 'swirled', '']);
    expect(underOf('flag~swirled', 'thumbs')).toBe('slab~swirled'); expect(underOf('flag~swirled', 'checker')).toBe('flag~swirled');
    const t = themeFor('main', 'Dlvl:2', 'swirled'); expect([t.floors, t.blocks, t.walls]).toEqual(['flag~swirled', 'loaf~swirled', 'loaf']); expect(themeFor('main', 'Dlvl:2').floors).toBe('flag');
  });
  it('never leaves its square, or stands up from it: what does on a floor is a thing', () => {
    for (const h of HANDS) for (const k of FLOORS) for (let v = 0; v < 3; v++) { const { f } = floorOf(`${k}~${h}`, v); for (let i = 0; i < 500; i++) { const x = rnd(-0.5, 0.5), z = rnd(-0.5, 0.5); expect(f(x, 0.27, z), `${k} ${h}`).toBeGreaterThan(0); expect(f(0.505, 0.15, z)).toBeGreaterThan(0); expect(f(x, 0.15, -0.505)).toBeGreaterThan(0); } expect(f(0, 0.05, 0)).toBeLessThan(0); }
  });
  it('can be told from the next, wherever a floor is made of pieces', () => {
    const top = (name) => { const { f } = floorOf(name, 1), out = []; for (let x = -0.45; x < 0.46; x += 0.03) for (let z = -0.45; z < 0.46; z += 0.03) { let a = 0.05, b = 0.3; for (let k = 0; k < 12; k++) { const m = (a + b) / 2; if (f(x, m, z) > 0) b = m; else a = m; } out.push(a); } return out; };
    for (const k of ['flag', 'step', 'bands', 'shard', 'plate', 'brick']) { const all = ['', ...HANDS].map((h) => top(h ? `${k}~${h}` : k)); for (let i = 0; i < all.length; i++) for (let j = 0; j < i; j++) expect(Math.max(...all[i].map((v, n) => Math.abs(v - all[j][n]))), `${k}: ${i} and ${j}`).toBeGreaterThan(0.008); }
  });
});
describe('a pattern in a tile', () => {
  // Where the other clay is, whatever its colour: more than half of the most there is of it.
  const inked = (hand) => { const m = marked({ THREE }, floorOf(underOf(by('flag', hand), 'inlaid'), 1).f, 0xd6b48c, 'inlaid', 0x5a78c8, 1, by('flag', hand)), out = [], c = new THREE.Color(), bare = c.set(0xd6b48c).r; for (let x = -0.44; x < 0.45; x += 0.04) for (let z = -0.44; z < 0.45; z += 0.04) out.push(bare - c.set(m.paint(x, 0.24, z)).r); const half = Math.max(...out) / 2; return out.map((v) => v > half); };
  it('is in the same places from every sculptor, but for its edges, which are not quite the same', () => {
    const all = ['', ...HANDS].map(inked), apart = (a, b) => a.filter((v, i) => v !== b[i]).length / a.length, of = (h) => all[1 + HANDS.indexOf(h)];
    for (const [i, h] of HANDS.entries()) expect(apart(all[i + 1], all[0]), h).toBeLessThan(0.15);
    for (const [a, b] of [['swirled', 'brushed'], ['swirled', 'paddled'], ['brushed', 'paddled']]) expect(apart(of(a), of(b)), `${a} ${b}`).toBeGreaterThan(0.03);
  });
});
describe('the way each sculptor builds a wall', () => {
  it('goes on into the next piece without a step, as the walls do that nobody has bent', () => {
    const spots = Array.from({ length: 400 }, () => [rnd(0, 0.9), rnd(-0.6, 0.6)]), step = (name, part) => { const all = Array.from({ length: COPIES.s }, (_, v) => wall(name, { join: 's', part, v })); let most = 0; for (const [y, z] of spots) for (const a of all) most = Math.max(most, Math.abs(a.f(0.5, y, z) - all[0].f(-0.5, y, z))); return most; };
    for (const h of HANDS) for (const k of WALLS) for (const part of ['head', 'foot']) expect(step(`${k}~${h}`, part), `${k} ${h} ${part}`).toBeLessThan(Math.max(0.008, step(k, part) * 1.15));
  });
});
