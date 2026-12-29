// A boulder that is pushed: it rolls, stays on the floor, and the clay is out of its way before it gets there.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { COLS } from '../src/protocol.js';
import { build } from '../src/models/registry.js';
import { BALL, rollBy, seat } from '../src/view/boulder.js';
import { Memory } from '../src/view/memory.js';
import { Slab } from '../src/view/slab.js';
import { FPS, ROLL, shoving } from '../src/view/stir.js';
import { themeFor } from '../src/view/themes.js';

describe('a boulder', () => {
  const o = build({ kind: 'object', name: 'boulder', cls: 'rock', color: 7 });
  it('rests on the floor whichever way it has been rolled, with its middle over its square', () => {
    let lay = seat.yaw(1.1); for (const [dx, dy] of [[0, 0], [1, 0], [1, 0], [0, 1], [-1, 1], [1, -1], [0, -1]]) {
      lay = rollBy(lay, dx, dy); o.position.copy(seat(o, lay)); o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o, true), middle = new THREE.Vector3(0, BALL, 0).applyMatrix4(o.matrixWorld);
      expect(Math.abs(b.min.y)).toBeLessThan(0.02); expect(Math.hypot(middle.x, middle.z)).toBeLessThan(1e-6); expect(Math.max(b.max.x, -b.min.x, b.max.z, -b.min.z)).toBeLessThan(0.6);
    }
  });
  it('is no darker underneath, or the shade would come up as it rolls', () => {
    let mesh; o.traverse((c) => { if (c.isMesh) mesh ||= c; }); const { position: p, color: c } = mesh.geometry.attributes, mean = (test) => { let n = 0, sum = 0; for (let i = 0; i < p.count; i++) if (test(p.getY(i))) { n++; sum += c.getX(i); } return sum / n; };
    expect(mean((y) => y < 0.1)).toBeGreaterThan(0.9 * mean((y) => y > 0.6));
  });
  it('turns over the way it goes', () => { const top = new THREE.Vector3(0, 1, 0); for (const [dx, dy] of [[0.3, 0], [0, 0.3], [-0.2, 0.2]]) { const v = top.clone().applyQuaternion(rollBy(seat.yaw(0), dx, dy)); expect(v.x * dx + v.z * dy).toBeGreaterThan(0.1); expect(Math.abs(v.x * dy - v.z * dx)).toBeLessThan(1e-6); } });
  it('shoves clay up before it, which sinks back once it is there', () => {
    let last = 0; for (let t = 0; t < ROLL; t += 0.02) { const s = shoving(t); expect(s.p).toBeGreaterThanOrEqual(last); expect(s.open).toBeGreaterThanOrEqual(s.p); expect(s.heap).toBeGreaterThan(0); last = s.p; }
    const after = []; for (let t = ROLL; shoving(t); t += 1 / FPS) after.push(shoving(t)); expect(after.length).toBeLessThan(6); expect(after.every((s) => s.p === 1)).toBe(true); expect(after.map((s) => s.heap)).toEqual(after.map((s) => s.heap).sort((a, b) => b - a)); expect(after.at(-1).heap).toBeLessThan(0.03);
  });
  it('leaves one groove, that grows behind it', () => { const m = new Memory(); let g = null; for (const x of [5.2, 5.5, 6]) g = m.roll({ x: 5, y: 5 }, { x, y: 5 }, g); expect(m.marks).toEqual([g]); expect(g.x).toBe(5.5); expect(g.l).toBeCloseTo(0.6); });
});

describe('the clay before a boulder', () => {
  const sq = 5 * COLS + 6, level = () => { const hall = () => ({ terrain: { sym: 'S_corr' } }), known = new Map([[sq - 1, hall()]]), t = { known, theme: themeFor('main', 'Dlvl:3'), stage: { calm: false }, tall: false, newly: new Map(), now: 0, push: null, cell: (x, y) => known.get(y * COLS + x) }, s = new Slab(t); s.pose(); known.set(sq, hall()); s.touch(); return { t, s }; };
  it('waits for it, and then the whole square opens', () => {
    const { t, s } = level(); t.push = { sq, p: 0.5 }; for (let i = 0; i < 5; i++) s.pose(); expect(s.open[sq]).toBe(0); t.push.p = 1; s.pose(); expect(s.open[sq]).toBeGreaterThan(0); for (let i = 0; i < 4; i++) s.pose(); expect(s.open[sq]).toBe(1);
  });
  it('stays as loose as it was until it opens, and never springs back', () => { const { t, s } = level(); expect(s.loose[sq]).toBe(1); t.push = { sq, p: 0.5 }; s.pose(); expect(s.loose[sq]).toBe(1); t.push.p = 1; let was = 1; for (let i = 0; i < 6; i++) { s.pose(); expect(s.loose[sq]).toBeLessThanOrEqual(was); was = s.loose[sq]; expect(s.loose[sq] + s.open[sq]).toBeLessThanOrEqual(1.35); } expect(was).toBe(0); });
});
