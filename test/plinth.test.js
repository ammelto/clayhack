// The room the finished sculpture stands in, and the corner with the kiln: it fits a game of any size, and nothing is ever in front of what was made.
import { beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { build, propNamed } from '../src/models/registry.js';
import { boxer, called, together } from './placed.js';

let P, boxOf; const SIZES = { 'one level': [28, 27], 'a few': [43, 40], 'a whole dungeon': [78, 53], 'all there is': [180, 120], 'a long thin one': [90, 26] };
beforeAll(async () => { globalThis.matchMedia ||= () => ({ matches: false, addEventListener() {} }); globalThis.Worker ||= class { postMessage() {} }; P = await import('../src/view/plinth.js'); boxOf = await boxer(); });
const crowded = (all, room) => {
  const bad = [], inside = new THREE.Box3(new THREE.Vector3(room.x0, room.y0, room.z0), new THREE.Vector3(room.x1, room.y1, room.z1)).expandByScalar(0.3);
  all.forEach(([a, p, t], i) => { if (!inside.containsBox(p)) bad.push(`${a} is not in the room`); const q = p.clone().expandByScalar(-0.12); for (const [b, o, u] of all.slice(i + 1)) if (!together(t, u) && q.intersectsBox(o)) bad.push(`${a} and ${b} at ${t.x.toFixed(1)}, ${t.z.toFixed(1)}`); }); return bad;
};

describe('where the sculpture stands', () => {
  for (const [name, [wide, deep]] of Object.entries(SIZES)) it(`${name}: is on the tables, with room for everything, and all else goes with a wall`, () => {
    const { k, room } = P.plinthOf(wide, deep), all = room.things.map((t) => [called(t), boxOf(t), t]), of = (make) => all.find(([, , t]) => t.make === make)[1], tables = of('tables'), board = of('board'); expect(k).toBeGreaterThanOrEqual(1); expect(crowded(all, room)).toEqual([]);
    expect(board.max.x - board.min.x).toBeGreaterThan(wide / k); expect(board.max.z - board.min.z).toBeGreaterThan(deep / k); expect(tables.max.x).toBeGreaterThan(board.max.x + 1); expect(tables.max.z).toBeGreaterThan(board.max.z + 1); expect(board.min.y).toBeCloseTo(tables.max.y, 1);
    // What stands by a wall goes away with it when the camera comes within four of it, so everything has to be nearer to it than the tables are, by more than the camera could be.
    for (const [a, b, t] of all) if (!/^(tables|board)$/.test(t.make || '')) { expect(t.walls.length, a).toBe(1); expect(b.intersectsBox(tables), a).toBe(false); }
  });
  it('has a model for all of it', () => { for (const t of [...P.plinthOf(40, 40).room.things, ...P.kilnCorner().things]) if (t.name) expect(propNamed(t.name), t.name).toBeTruthy(); });
  it('has nothing in the way of the kiln, its door and the logs', () => {
    const room = P.kilnCorner(), all = room.things.map((t) => [called(t), boxOf(t), t]); expect(crowded(all, room)).toEqual([]);
    for (const [name, x, z, turn] of [['shop-kiln', 0, 0, 0], ['shop-kiln-door', -3.6, 2.2, 0.35], ['shop-logs', 4.9, 0.6, -0.3]]) { const o = build({ kind: 'prop', name }); o.position.set(x, 0, z); o.rotation.y = turn; const b = new THREE.Box3().setFromObject(o, true); for (const [a, p] of all) expect(b.intersectsBox(p), `${name} and ${a}`).toBe(false); }
  });
});
