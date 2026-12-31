// Where the signs of the levels stand on the finished sculpture (view/sculpture/signs.js): on the ground, beside their own level, and in nobody's way.
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Signs } from '../src/view/sculpture/signs.js';

const box = (x, z, r = 2, y = 0) => new THREE.Box3(new THREE.Vector3(x - r, y, z - r), new THREE.Vector3(x + r, y + 1.5, z + r)), P = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
// Flat land, this wide, with levels on it.
function land(boxes, { wide = 30, taken = [], soil } = {}) {
  const ground = (ray) => { let best = null; const see = (at, storey) => { const far = at.distanceTo(ray.origin); if (!best || far < best.far) best = { at: at.clone(), far, storey }; }; boxes.forEach((b, i) => { if (ray.intersectBox(b, P)) see(P, { level: i }); }); if (ray.intersectPlane(new THREE.Plane(UP, 0), P) && Math.max(Math.abs(P.x), Math.abs(P.z)) < wide) see(P, null); return best; };
  const s = new Signs({ ground, soil, table: -3, taken }); s.plan(boxes.map((b, index) => ({ index, title: `Level ${index}`, leaves: [[{ text: 'A fountain.' }]], box: b, turn: 0, tilt: 0.32 }))); for (const o of s.all.values()) s.place(o); return [...s.all.values()];
}
describe('the signs of the levels', () => {
  it('stand on the ground, beside the level and not in it', () => { const all = land([box(0, 0)]); expect(all[0].at.y).toBe(0); expect(all[0].box.distanceToPoint(all[0].at)).toBeGreaterThan(all[0].w / 2); expect(all[0].box.distanceToPoint(all[0].at)).toBeLessThan(4); });
  it('keep clear of each other, and each is nearest to its own level', () => {
    const all = land([box(-8, 0), box(0, 0), box(8, 0), box(0, 9), box(0, -9)]); for (const a of all) for (const b of all) if (a !== b) { expect(a.at.distanceTo(b.at)).toBeGreaterThan(a.w); expect(b.box.distanceToPoint(a.at)).toBeGreaterThanOrEqual(a.box.distanceToPoint(a.at) - 1e-6); }
  });
  it('keep out of the trophy room', () => { const room = box(4.5, 0, 2), [a] = land([box(0, 0)], { taken: [room] }); expect(room.distanceToPoint(a.at)).toBeGreaterThanOrEqual(a.w / 2); });
  it('keep their feet dry, and off the road if they can', () => { for (const what of ['wet', 'road']) { const [a] = land([box(0, 0)], { soil: (x) => (x > 2 ? what : null) }); expect(a.at.x + a.w / 2).toBeLessThanOrEqual(2 + 1e-6); } });
  it('stand on the table before it where there is no land', () => { const [a] = land([box(0, 0)], { wide: 2.2 }); expect(a.at.y).toBe(-3); expect(a.at.z).toBeGreaterThan(2); });
  it('can be looked for a little at a time, and come out the same', () => { const boxes = [box(0, 0), box(6, 1)], want = land(boxes).map((o) => o.at.toArray()), s = land(boxes); expect(s.map((o) => o.at.toArray())).toEqual(want); });
});
