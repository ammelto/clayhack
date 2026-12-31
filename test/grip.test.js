import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { build } from '../src/models/registry.js';
import { clayOf, dent } from '../src/models/bodies/dented.js';
import { Grip, MOST, flattened, inLump, kneaded, lumpOf, poured, pressed } from '../src/view/grip.js';

const newt = build({ kind: 'creature', name: 'newt', letter: ':', color: 3 }), dragon = build({ kind: 'creature', name: 'red dragon', letter: 'D', color: 1 }), hero = build({ kind: 'creature', name: 'knight', letter: '@', color: 15, level: 30 });
const shapes = (o) => clayOf(o).map((p) => p.o.geometry), high = (o) => new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()).y, rest = { raw: 0, tall: 1, hold: 0, twist: 0, run: 0, up: 0, lit: 0 };

describe('clay in an unseen grip', () => {
  it('begins as a lump and ends as nothing but the figure itself', () => {
    expect(kneaded(0).raw).toBe(1); expect(kneaded(1)).toMatchObject(rest); expect(poured(1, false)).toMatchObject(rest); expect(poured(0, true)).toMatchObject({ raw: 0, up: 0 }); expect(poured(1, true)).toMatchObject({ raw: 1, lit: 1 }); expect(poured(0, false)).toMatchObject({ raw: 1, lit: 1 });
    let was = 2; for (let p = 0; p <= 1; p += 1 / 24) { const { raw } = kneaded(p); expect(raw).toBeLessThanOrEqual(was); was = raw; } expect(flattened(1).tall).toBeLessThan(0.05);
  });
  it('only changes a body by hand while it is held: no glow, and it stays on the floor', () => { for (let p = 0; p <= 1; p += 1 / 12) for (const s of [kneaded(p), flattened(p)]) expect(s).toMatchObject({ lit: 0, up: 0, run: 0 }); expect(poured(0.7, true).up).toBeGreaterThan(0); });
  it('has fingers of one size, more of them on a bigger lump', () => {
    const small = lumpOf([-0.2, 0, -0.2, 0.2, 0.25, 0.2]), big = lumpOf([-0.6, 0, -0.5, 0.6, 1.3, 0.5]); expect(small.tips.length).toBeLessThan(big.tips.length); expect(big.tips[1] - big.tips[0]).toBeCloseTo(0.17); expect(lumpOf([-0.6, 0, -0.5, 0.6, 1.3, 0.5], 0.1).wide).toBeLessThan(big.wide);
    expect(pressed(big, 1, 1, 0, big.r, 0, big.tips[1])).toBeGreaterThan(0.1); expect(pressed(big, 1, 1, 0, big.r, 0, big.tips[1] + 0.17 / 2)).toBeLessThan(0.02); expect(pressed(big, 1, 1, 0, -big.r, 0, big.high * 0.55)).toBeGreaterThan(0.1); expect(pressed(big, 0, 1, 0, big.r, 0, big.tips[1])).toBe(0);
  });
  it('keeps what is outside outside', () => { const L = lumpOf([-0.3, 0, -0.3, 0.3, 1, 0.3]), far = (x) => Math.hypot(...inLump(L, x, 0.5, 0).map((v, i) => v - [0, L.high / 2, 0][i])); expect(far(0.2)).toBeLessThan(far(0.24)); expect(far(0.24)).toBeLessThan(far(0.3)); });

  for (const [name, model] of [['a newt', newt], ['a knight', hero]]) it(`gives ${name} back the very clay it shares with all others of its kind`, () => {
    const o = model.clone(), was = shapes(o), clays = clayOf(o).map((p) => p.o.material), at = was.map((g) => g.attributes.position.array.slice()), tall = high(o), g = Grip.on(o, { magic: true }); expect(shapes(o)).not.toEqual(was);
    g.pose(kneaded(0)); expect(high(o)).toBeLessThan(tall * 0.95); g.pose(poured(0.6, true), 0.2); for (const s of shapes(o)) for (const v of s.attributes.position.array) if (!Number.isFinite(v)) throw new Error('a point is nowhere');
    g.end(); g.end(); shapes(o).forEach((s, i) => { expect(s).toBe(was[i]); expect(s.attributes.position.array).toEqual(at[i]); }); clayOf(o).forEach((p, i) => expect(p.o.material).toBe(clays[i])); expect(high(o)).toBe(tall);
  });
  it('is in the right place with nothing left to do', () => { const o = hero.clone(), was = shapes(o).map((g) => g.attributes.position.array), g = Grip.on(o); g.pose(kneaded(1)); shapes(o).forEach((s, i) => { let most = 0; const now = s.attributes.position.array; for (let k = 0; k < now.length; k++) most = Math.max(most, Math.abs(now[k] - was[i][k])); expect(most).toBeLessThan(1e-4); }); g.end(); });
  it('leaves a wound as it was', () => { const o = newt.clone(); dent(o, { at: [0, 0.1, 1], way: [0, 0, -1], r: 0.1, deep: 0.05 }); const was = shapes(o), g = Grip.on(o); g.pose(kneaded(0.4)); g.end(); shapes(o).forEach((s, i) => expect(s).toBe(was[i])); expect(shapes(o)).not.toEqual(shapes(newt)); });
  it('forms only so many at once', () => { const all = Array.from({ length: MOST + 2 }, () => Grip.on(newt.clone())); expect(all.filter(Boolean)).toHaveLength(MOST); for (const g of all) g?.end(); const g = Grip.on(newt.clone()); expect(g).not.toBeNull(); g.end(); });
  it('is quick', () => { for (const [name, m] of [['newt', newt], ['red dragon', dragon], ['knight', hero]]) { const o = m.clone(), g = Grip.on(o, { magic: true }), n = shapes(o).reduce((k, s) => k + s.attributes.position.count, 0); g.pose(kneaded(0.1)); const t = performance.now(); for (let i = 0; i < 12; i++) g.pose(poured(i / 12, true), i / 12); const each = (performance.now() - t) / 12; g.end(); console.log(`${name}: ${n} points, ${each.toFixed(1)} ms a pose`); expect(each, name).toBeLessThan(25); } });
});
