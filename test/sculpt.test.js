import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Clay, Dough, START, spread, under, worked } from '../src/view/sculpt.js';

const ROOM = { back: -2.75, front: 2.85 }, grid = (f) => { for (let x = -9; x <= 9; x++) for (let z = -8; z <= 8; z++) f(x, z); };
const dungeon = () => {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 400), M = new THREE.Matrix4(); let n = 0; grid((x, z) => m.setMatrixAt(n++, M.makeTranslation(40 + x, 0, 10 + z))); m.count = n;
  const pet = new THREE.Group(), bed = new THREE.Object3D(); pet.position.set(41, 0, 10); pet.scale.setScalar(0.9); return { tiles: [m], things: [pet], beds: [bed] };
};

describe('the end of the dungeon', () => {
  it('is left alone until the palms get there', () => {
    grid((x, z) => expect(worked(x, z, spread(START, 0, z), ROOM), `${x},${z}`).toBeNull());
    expect(worked(8, 0, 3, ROOM)).toBeNull(); expect(worked(-8, 0, 3, ROOM)).toBeNull(); expect(worked(1, 0, 3, ROOM)).not.toBeNull();
  });
  it('is out of sight once they have passed, but for a ridge at the back that goes into the wall', () => {
    grid((x, z) => { const w = worked(x, z, 20, ROOM); if (z > ROOM.back) expect(w.tall, `${x},${z}`).toBe(0); else { expect(w.tall).toBeGreaterThan(0.2); expect(z + w.z).toBeLessThan(ROOM.back); expect(z + w.z).toBeGreaterThan(ROOM.back - 0.5); } expect(worked(x, z, 20, { ...ROOM, lift: 1 }).tall).toBe(0); });
  });
  it('never jumps: a little more rubbing moves things a little', () => {
    grid((x, z) => { let was = null; for (let e = START; e < 14; e += 0.02) { const w = worked(x, z, e, ROOM) || { x: 0, y: 0, z: 0, tall: 1 }; if (was && w.tall && was.tall) expect(Math.max(Math.abs(w.x - was.x), Math.abs(w.y - was.y), Math.abs(w.tall - was.tall)), `${x},${z} at ${e}`).toBeLessThan(0.08); was = w; } });
  });
  it('moves tiles, creatures and the bed, and gives the shapes back', () => {
    const d = dungeon(), clay = new Clay(d, { x: 40, y: 10 }), was = [...d.tiles[0].instanceMatrix.array], pet = d.things[0]; clay.work(START, 0, ROOM); expect([...d.tiles[0].instanceMatrix.array]).toEqual(was); expect(pet.scale.y).toBe(0.9);
    clay.work(4, 0, ROOM, 3); expect([...d.tiles[0].instanceMatrix.array]).not.toEqual(was); expect(pet.scale.y).toBeLessThan(0.1); expect(d.beds[0].position.y).toBe(-3);
    clay.work(START, 0, ROOM); expect([...d.tiles[0].instanceMatrix.array]).toEqual(was); clay.restore(); expect(pet.scale.y).toBe(0.9); expect(pet.position.x).toBe(41); expect(Math.abs(d.beds[0].position.y)).toBe(0);
  });
  it('gives way under the palms and the whole length of their sleeves, and nowhere else', () => {
    const palms = [{ x: -1, y: 0.03, z: 1 }, { x: 1, y: 0.03, z: 1 }];
    for (const [i, s] of [[0, -1], [1, 1]]) for (let k = 0; k <= 1; k += 0.05) { const x = palms[i].x + s * (0.06 + 2.84 * k), z = 1 + 0.72 + 6.68 * k, mid = 0.03 + 0.36 + 1.54 * k; expect(under(palms, x, z), `${s} ${k}`).toBeLessThan(mid - 0.2); }
    expect(under(palms, 1, 1)).toBeLessThan(0.1); expect(under(palms, 6, 1)).toBeGreaterThan(2); expect(under(palms, 0, -3)).toBeGreaterThan(2); expect(under([{ x: 0, y: 5, z: 5 }], 0, 5)).toBeGreaterThan(4);
    const d = dungeon(), clay = new Clay(d, { x: 40, y: 10 }), a = d.tiles[0].instanceMatrix.array, was = [...a]; clay.work(START, 0, ROOM, 0, palms); let low = 0; for (let i = 0; i < 289 * 16; i += 16) { if (a[i + 5] < was[i + 5]) low++; expect(a[i + 5]).toBeGreaterThan(0); } expect(low).toBeGreaterThan(5); expect(low).toBeLessThan(80); clay.work(START, 0, ROOM); expect([...a]).toEqual(was);
  });
  it('shapes a piece of the hall without touching the model it was copied from', () => {
    const whole = new THREE.BoxGeometry(2, 2, 2), g = new THREE.Group(), m = new THREE.Mesh(whole, new THREE.MeshBasicMaterial()), was = [...whole.attributes.position.array]; g.add(m); m.position.x = 5; const d = new Dough(m);
    d.shape((v) => { expect(v.x).toBeGreaterThan(3.9); v.y *= 0.5; }); expect(m.geometry).not.toBe(whole); expect(Math.max(...m.geometry.attributes.position.array.filter((_, i) => i % 3 === 1))).toBeCloseTo(0.5); expect([...whole.attributes.position.array]).toEqual(was); d.done(); expect(m.geometry).toBe(whole);
  });
});
