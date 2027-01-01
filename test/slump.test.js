import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { bent, raised, SIDE, slumped } from '../src/view/slump.js';

describe('the death of a hero', () => {
  it('starts and ends as the figure was sculpted', () => { for (const f of [slumped(0), raised(1)]) { expect(f.tall).toBe(1); expect(f.wilt || 0).toBe(0); expect(f.raw).toBe(0); } });
  it('goes down once, and stays down', () => { let last = 0; for (let p = 0; p <= 1.001; p += 0.05) { const { wilt } = slumped(p); expect(wilt).toBeGreaterThanOrEqual(last - 1e-9); last = wilt; } expect(slumped(1).wilt).toBeGreaterThan(1.8); expect(slumped(1).tall).toBeLessThan(0.75); });
  it('begins to rise where it lay', () => { expect(raised(0).wilt).toBeGreaterThan(1.8); });
  it('lays the head on the floor, and puts nothing under it', () => { const { wilt, tall } = slumped(1), H = 1 * tall; for (const y of [0, 0.3, 0.6, 1]) for (const z of [-0.2, 0, 0.2]) { const v = new THREE.Vector3(0.1, y * H, z); bent(v, wilt, H, SIDE); expect(v.y).toBeGreaterThanOrEqual(0); expect(v.y).toBeLessThan(0.75); } });
  it('keeps every point as far from the others across the bend', () => { const a = new THREE.Vector3(0.2, 0.5, 0), b = new THREE.Vector3(-0.2, 0.5, 0), was = a.distanceTo(b); bent(a, 1, 1, 0); bent(b, 1, 1, 0); expect(a.distanceTo(b)).toBeCloseTo(was); });
});
