// The boot and the sack on the bench, which show how the hero is shod and how burdened.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { build, modelKey } from '../src/models/registry.js';
import { HEAVY, heavy } from '../src/models/props/carried.js';
import { BOOTS, bootsOf } from '../src/models/props/feet.js';
import { OPEN, SHOWN } from '../src/ui/bench/places.js';

const size = (o) => { const b = new THREE.Box3().setFromObject(o, true); return { ...b.getSize(new THREE.Vector3()), low: b.min.y, high: b.max.y }; }, of = (spec) => size(build({ kind: 'prop', ...spec }));
describe('the boot', () => {
  it('is the kind that is worn, and a bare foot without any', () => { expect(bootsOf(undefined)).toBe(''); expect(['low boots', 'high boots', 'iron shoes'].map((name) => bootsOf({ name }))).toEqual(['low', 'high', 'iron']); });
  it('does not give away which magic ones they are', () => { expect(new Set(['speed boots', 'water walking boots', 'jumping boots', 'elven boots', 'kicking boots', 'fumble boots', 'levitation boots'].map((name) => bootsOf({ name })))).toEqual(new Set(['magic'])); });
  it('stands in its place, each a model of its own', () => { const all = ['', ...Object.keys(BOOTS)].map((by) => SHOWN.kick({ by })[0]); expect(new Set(all.map((s) => modelKey({ kind: 'prop', ...s }))).size).toBe(all.length); for (const s of all) { const b = of(s); expect(b.low).toBeGreaterThan(-2.45); expect(b.low).toBeLessThan(-2.2); expect(b.high).toBeLessThan(-0.3); expect(b.x).toBeLessThan(1.5); } });
});
describe('the sack', () => {
  it('knows NetHack’s words for a burden', () => { expect(['', undefined, 'Burdened', 'Stressed', ' Strained ', 'Overtaxed', 'Overloaded', 'Blind'].map(heavy)).toEqual([0, 0, 1, 2, 3, 4, 5, 0]); });
  it('is wider with every step, shut and open, and no wider than its place', () => { for (const i of [0, 1]) { const all = HEAVY.map((_, stage) => of(SHOWN.bag({ stage })[i])); for (let n = 1; n < all.length; n++) expect(all[n].x, `${i} ${n}`).toBeGreaterThanOrEqual(all[n - 1].x - 0.01); expect(all[5].x).toBeGreaterThan(all[0].x + 0.1); expect(all[5].x).toBeLessThan(1.8); } expect(SHOWN.bag({})[1].name).toBe(OPEN.bag); });
});
