import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { crush, eyesOf, fidget, squashed } from '../src/models/bodies/squashed.js';

// Two thin legs, a stout body and a big head.
const figure = () => { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial(), add = (geo, x, y) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, 0); g.add(o); return o; }; for (const x of [-0.08, 0.08]) add(new THREE.CylinderGeometry(0.04, 0.04, 0.3, 12, 8), x, 0.15); add(new THREE.CylinderGeometry(0.16, 0.16, 0.35, 24, 10), 0, 0.475); add(new THREE.SphereGeometry(0.2, 24, 16), 0, 0.82); const eye = new THREE.Group(); eye.userData.pupil = true; eye.add(new THREE.Mesh(new THREE.SphereGeometry(0.04), m)); eye.position.set(0.07, 0.85, 0.18); g.add(eye); return g; };
const points = (g) => { const l = [], p = new THREE.Vector3(); g.updateMatrixWorld(true); g.traverse((o) => { if (o.isMesh) for (let i = 0; i < o.geometry.attributes.position.count; i++) l.push(p.fromBufferAttribute(o.geometry.attributes.position, i).applyMatrix4(o.matrixWorld).toArray()); }); return l; };
const span = (g) => new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3());

describe('squashed from head to toe', () => {
  it('is much lower and wider, and stands on the floor', () => {
    const g = figure(), was = span(g), s = squashed(g), now = span(s.model), box = new THREE.Box3().setFromObject(s.model);
    expect(now.y / was.y).toBeGreaterThan(0.3); expect(now.y / was.y).toBeLessThan(0.55); expect(now.x / was.x).toBeGreaterThan(1.2); expect(now.z / was.z).toBeGreaterThan(1.2); expect(box.min.y).toBeGreaterThanOrEqual(0); expect(box.min.y).toBeLessThan(0.02);
  });
  it('gives way most where it is thinnest, and keeps its head on top', () => {
    const { warp } = crush(points(figure())), y = (h) => warp([0, h, 0])[1]; expect(y(0.25) / 0.25).toBeLessThan((y(0.6) - y(0.35)) / 0.25); let last = -1; for (let h = 0; h <= 0.9; h += 0.05) { expect(y(h)).toBeGreaterThan(last); last = y(h); }
  });
  it('leaves the model alone, with faces that still face outwards', () => {
    const g = figure(), before = points(g), s = squashed(g); expect(points(g)).toEqual(before);
    for (const m of s.model.children.filter((o) => o.isMesh)) { const { position, normal } = m.geometry.attributes, I = m.geometry.index.array, v = (a, i) => new THREE.Vector3().fromBufferAttribute(a, i); let good = 0, all = 0; for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [v(position, I[i]), v(position, I[i + 1]), v(position, I[i + 2])], n = b.sub(a).cross(c.sub(a)); if (n.length() < 1e-7) continue; all++; if (n.dot(v(normal, I[i])) > 0) good++; } expect(good / all).toBeGreaterThan(0.9); expect([...position.array, ...normal.array].every(Number.isFinite)).toBe(true); }
  });
  it('carries the eyes along whole', () => { const s = squashed(figure()), [eye] = eyesOf(s.model); expect(eye.position.z).toBeGreaterThan(0.18); expect(eye.scale.x).toBeCloseTo(eye.scale.y); });
});

describe('standing still', () => {
  const poses = Array.from({ length: 12 * 60 }, (_, i) => fidget(i / 12));
  it('blinks now and then, and is otherwise wide awake', () => { const shut = poses.filter((p) => p.lid < 0.2).length; expect(shut).toBeGreaterThan(10); expect(poses.filter((p) => p.lid === 1).length / poses.length).toBeGreaterThan(0.85); });
  it('twitches a little, rarely, and never sways', () => { const moved = poses.filter((p) => p.tall !== 1 || p.lean); expect(moved.length).toBeGreaterThan(8); expect(moved.length / poses.length).toBeLessThan(0.15); for (const p of poses) { expect(p.lean).toBeGreaterThanOrEqual(0); expect(p.lean).toBeLessThan(0.05); } });
});
