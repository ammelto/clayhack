// The workshop: the tower stands on a stand as high as the table, and nothing in it is in the way of anything else. The room is in the sizes of the workshop, and the tower and the table in those of the small slabs, which are REAL times as many.
import { beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { build, propNamed } from '../src/models/registry.js';
import { WING, placeOf, rackOf } from '../src/view/rack.js';
import { REAL } from '../src/view/size.js';
import { EDGE } from '../src/view/dig.js';
import { SIZE, SQUARE, flat } from '../src/view/tablet.js';
import { DESK, HAND, MOST, TOOLS, leftAt, table } from '../src/view/table.js';
import { BENCH } from '../src/view/room.js';
import { boxer, called, together } from './placed.js';

let WORK, shopOf, deskAt, boxOf;
beforeAll(async () => { globalThis.matchMedia ||= () => ({ matches: false, addEventListener() {} }); globalThis.Worker ||= class { postMessage() {} }; ({ WORK } = await import('../src/view/tower.js')); ({ shopOf, deskAt } = await import('../src/view/shop.js')); boxOf = await boxer(); });
const floor = (n, col = 0) => ({ level: n + col * 50, dungeon: col ? 'The Gnomish Mines' : 'The Dungeons of Doom', n, col, row: n }), many = (n, col) => Array.from({ length: n }, (_, i) => floor(i + 1, col));
const TOWERS = { 'a new game': many(1), 'some levels': many(6), 'wings on both sides': [...many(9), floor(4, 1), floor(5, 1), floor(6, -1)], 'the bottom of it': many(48) };
const setUp = (floors) => { const rack = rackOf(floors, { legs: true }), work = new THREE.Vector3(0, rack.desk - SIZE.y0, WORK); return { rack, work, shop: shopOf(rack, work), desk: deskAt(work).map((v) => v / REAL) }; };

describe('the workshop', () => {
  for (const [name, floors] of Object.entries(TOWERS)) it(`${name}: the table is as high as what the tower stands on, and lower than every slab`, () => {
    const { rack, work, shop } = setUp(floors); expect(shop.y0 * REAL).toBeCloseTo(rack.y0); expect((rack.desk - rack.y0) / REAL).toBeCloseTo(BENCH); expect(work.y + SIZE.y0).toBeCloseTo(rack.desk); for (const f of floors) expect(placeOf(f).y + SIZE.y0).toBeGreaterThan(rack.desk + 0.5); expect(shop.y1 * REAL).toBeGreaterThan(rack.y1);
    const stand = boxOf(shop.things.find((t) => t.make === 'rack' && t.boards.includes(BENCH))); expect(stand.max.y * REAL).toBeCloseTo(rack.desk, 1); for (const p of rack.posts) { expect(stand.min.x * REAL).toBeLessThan(p.x - 0.17); expect(stand.max.x * REAL).toBeGreaterThan(p.x + 0.17); } expect(stand.min.z * REAL).toBeLessThan(rack.z0); expect(stand.max.z * REAL).toBeGreaterThan(rack.z1);
  });
  for (const [name, floors] of Object.entries(TOWERS)) it(`${name}: everything has room`, () => {
    const { rack, shop, desk } = setUp(floors), all = shop.things.map((t) => [called(t), boxOf(t), t]), slack = 0.12, room = new THREE.Box3(new THREE.Vector3(shop.x0, shop.y0, shop.z0), new THREE.Vector3(shop.x1, shop.y1, shop.z1)).expandByScalar(0.3);
    const bench = new THREE.Box3(new THREE.Vector3(desk[0], shop.y0, desk[2]), new THREE.Vector3(desk[1], shop.y0 + BENCH, desk[3])); expect(desk[2] * REAL).toBeGreaterThan(rack.z1 + 0.3); const posts = rack.posts.map((p) => new THREE.Box3(new THREE.Vector3(p.x - 0.17, rack.desk, rack.z0).divideScalar(REAL), new THREE.Vector3(p.x + 0.17, p.y, rack.z1).divideScalar(REAL)));
    all.forEach(([a, p, t], i) => {
      expect(room.containsBox(p), `${a} is in the room`).toBe(true); const q = p.clone().expandByScalar(-slack); expect(q.intersectsBox(bench), `${a} and the table`).toBe(false); for (const b of posts) expect(q.intersectsBox(b), `${a} and the tower`).toBe(false);
      for (const [b, o, u] of all.slice(i + 1)) { if (together(t, u)) continue; expect(q.intersectsBox(o), `${a} and ${b}`).toBe(false); }
    });
  });
  it('has a model for all of it', () => { for (const t of setUp(many(48)).shop.things) if (t.name) expect(propNamed(t.name), t.name).toBeTruthy(); for (const [name] of TOOLS) expect(propNamed(name), name).toBeTruthy(); });
  it('has the kiln in it, in the light of its own fire', () => { const { shop } = setUp(many(3)), kiln = shop.things.find((t) => t.name === 'shop-kiln'); expect(kiln).toBeTruthy(); expect(shop.fire.distanceTo(new THREE.Vector3(kiln.x, shop.fire.y, kiln.z))).toBeLessThan(6); });
  it('has a table with room for a slab, and for the peel in front of it, and what lies on it is not in their way', () => {
    const [d0, d1, d2, d3] = deskAt(new THREE.Vector3(0, 0, WORK)); expect(d0).toBeLessThan(SIZE.x0 - 1); expect(d1).toBeGreaterThan(SIZE.x1 + 1); expect(d2).toBeLessThan(WORK + SIZE.z0 - 1); expect(d3).toBeGreaterThan(WORK + SIZE.z1 + 1.5 * (SIZE.z1 - SIZE.z0));
    const [x] = flat(0, 0), square = (v) => (v - x) / SQUARE;
    for (const [name, px, pz, turn, big] of TOOLS) { const o = build({ kind: 'prop', name }); o.position.set(px, 0, pz); o.rotation.y = turn; o.scale.multiplyScalar(big); const b = new THREE.Box3().setFromObject(o, true); expect(b.min.x, name).toBeGreaterThan(DESK.x0); expect(b.max.x, name).toBeLessThan(DESK.x1); expect(b.min.z, name).toBeGreaterThan(DESK.z0); expect(b.max.z, name).toBeLessThan(DESK.z1); if (name !== HAND) expect(b.max.x < square(SIZE.x0) || b.min.x > square(SIZE.x1) || (b.max.z < EDGE.z0 && b.max.y < 7), name).toBe(true); }
  });
  it('has whatever the work needs next on that table, beside the slab, and none of it on anything else', () => {
    for (let step = 1; step <= MOST; step++) {
      const all = leftAt(step).map(([name, x, z, turn, big]) => { expect(propNamed(name), name).toBeTruthy(); const o = build({ kind: 'prop', name }); o.position.set(x, 0, z); o.rotation.y = turn; o.scale.multiplyScalar(big); return [name, new THREE.Box3().setFromObject(o, true)]; });
      all.forEach(([name, b], i) => { expect(b.min.x > DESK.x0 && b.max.x < DESK.x1 && b.min.z > DESK.z0 && b.max.z < DESK.z1, name).toBe(true); expect(b.max.x < EDGE.x0 || b.min.x > EDGE.x1 || b.max.z < EDGE.z0 || b.min.z > EDGE.z1, `${name} at ${step}`).toBe(true); for (const [other, c] of all.slice(i + 1)) expect(b.intersectsBox(c), `${name} and ${other} at ${step}`).toBe(false); });
    }
  });
  it('has a table that is dead level where the slab lies', () => { const top = table().children[0].geometry.attributes.position; let high = -Infinity; for (let i = 0; i < top.count; i++) high = Math.max(high, top.getY(i)); let level = 0; for (let i = 0; i < top.count; i++) { const y = top.getY(i); if (y > high - 1e-6) level++; } expect(high).toBeCloseTo(SIZE.y0 / SQUARE, 5); expect(level).toBeGreaterThan(400); expect(WING).toBeGreaterThan(SIZE.x1 - SIZE.x0); });
});
