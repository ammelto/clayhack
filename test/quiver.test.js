// The quiver on the bench, which shows what is readied and how much of it there is.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { build, modelKey } from '../src/models/registry.js';
import { HIDE } from '../src/models/props/belt.js';
import { KINDS, MOST, kindOf, stageOf } from '../src/models/props/quiver.js';
import { bench, WORKED } from '../src/ui/bench/places.js';
import { clayOf } from '../src/models/bodies/dented.js';
import { Grip, still } from '../src/view/grip.js';
import { TURNED, Turned, kneaded } from '../src/view/work.js';

const of = (by, cols, rows = 1) => build({ kind: 'prop', name: 'carried-quiver', by, cols, rows }), box = (o) => new THREE.Box3().setFromObject(o, true), T = (n) => n / 12;
describe('what is in the quiver', () => {
  it('is known by what NetHack calls it', () => {
    const is = (name, cls = 'weapon') => kindOf({ name, cls }); expect(['arrow', 'elven arrow', 'ya', 'crossbow bolt', 'dart', 'shuriken', 'boomerang'].map((n) => is(n))).toEqual(['arrow', 'elven arrow', 'ya', 'crossbow bolt', 'dart', 'shuriken', 'boomerang']);
    expect(['dagger', 'elven dagger', 'knife', 'athame', 'crysknife', 'worm tooth'].map((n) => is(n))).toEqual(Array(6).fill('blade')); expect(['spear', 'dwarvish spear', 'javelin', 'trident'].map((n) => is(n))).toEqual(Array(4).fill('spear')); expect([is('flint', 'gem'), is('boulder', 'rock')]).toEqual(['stones', 'stones']); expect([is('war hammer'), is('apple', 'food'), is('', 'potion')]).toEqual(['else', 'else', 'else']);
  });
  it('is less the less there is, and never nothing while there is one', () => { const all = Array.from({ length: 60 }, (_, n) => stageOf(n)); expect(all.slice(0, 5)).toEqual([0, 1, 2, 3, 4]); for (let n = 1; n < 60; n++) expect(all[n]).toBeGreaterThanOrEqual(all[n - 1]); expect(all.at(-1)).toBe(MOST); });
  it('stays in its place on the bench, in every kind, shut and open', () => { for (const by of Object.keys(KINDS)) for (const rows of [1, 2]) { const b = box(of(by, MOST, rows)); expect(b.min.y, by).toBeGreaterThan(-2.45); expect(b.max.y, by).toBeLessThan(0.2); expect(Math.max(-b.min.x, b.max.x), by).toBeLessThan(0.95); } }, 60000);
  it('is long and narrow like the quiver of the belt that it opens, with nothing in it too', () => { const b = box(of('arrow', 0)); expect((b.max.y - b.min.y) / (b.max.x - b.min.x)).toBeGreaterThan(1.4); });
  it('is a model of its own for every one of them', () => { const keys = Object.keys(KINDS).flatMap((by) => [1, 2, 3].flatMap((cols) => [1, 2].map((rows) => modelKey({ kind: 'prop', name: 'carried-quiver', by, cols, rows })))); expect(new Set(keys).size).toBe(keys.length); });
  it('is never gone while it is pulled open, and is as it was once it is shut again', () => { const root = new THREE.Group(), shut = of('arrow', 3), t = new Turned(root, [shut, of('arrow', 3, 2)], WORKED.fire), high = (o) => { const b = box(o); return b.max.y - b.min.y; }, all = high(shut); t.at(0); t.go(true, 0); for (let n = 0; n <= TURNED; n++) { t.at(T(n)); expect(root.children).toHaveLength(1); expect(high(root)).toBeGreaterThan(all * 0.8); } t.go(false, 2); for (let n = 0; n <= TURNED; n++) t.at(2 + T(n)); expect(high(root)).toBeCloseTo(all, 3); expect(t.busy).toBe(false); });
  it('is the same lump where one kind is put down for another, and the very clay of its kind when that is over', () => {
    const all = [of('arrow', 6), of('blade', 2)], two = all.map((m) => m.clone()), g = two.map((m) => Grip.on(m, { land: 'menu', colour: HIDE.LEATHER })); kneaded(...g); for (const q of g) q.pose({ ...still, raw: 1 }); const [A, B] = two.map(box); for (const k of ['x', 'y', 'z']) { expect(Math.abs(A.min[k] - B.min[k]), k).toBeLessThan(0.15); expect(Math.abs(A.max[k] - B.max[k]), k).toBeLessThan(0.15); } for (const q of g) q.end();
    const root = new THREE.Group(), t = new Turned(root, all, { knead: HIDE.LEATHER }), now = () => clayOf(root).map((p) => p.o.geometry); t.at(0); t.go(true, 0); for (let n = 0; n <= TURNED; n++) { t.at(T(n)); expect(root.children).toHaveLength(1); } expect(now()).toEqual(clayOf(all[1]).map((p) => p.o.geometry)); expect(t.busy).toBe(false);
  });
});

describe('where it stands', () => {
  const ids = (o) => bench(o).parts.map((p) => p.id);
  it('is always on a wide bench, and on a phone beside the bag for as long as something is readied', () => { expect(ids({ small: false })).toContain('fire'); expect(ids({ small: true })).not.toContain('fire'); expect(ids({ small: true, armed: true })).toEqual(['health', 'power', 'bag', 'fire', 'kit']); expect(ids({ small: true, open: true, armed: true }).filter((id) => id === 'fire')).toHaveLength(1); });
  it('takes nobody’s place there, and makes the bench no higher', () => { for (const mini of [false, true]) { const p = bench({ small: true, armed: true, mini }), at = p.parts.map(({ x, hit: [a, , w] }) => [x + a, x + a + w]); expect(at[0][0]).toBeGreaterThanOrEqual(0); expect(at.at(-1)[1]).toBeLessThanOrEqual(p.w + 0.2); for (let i = 1; i < at.length; i++) expect(at[i][0]).toBeGreaterThanOrEqual(at[i - 1][1] - 0.25); expect(p.h).toBe(bench({ small: true, mini }).h); } });
});

describe('the bench on a phone', () => {
  const spans = (p) => p.parts.map(({ id, x, y, hit: [a, b, w, h] }) => ({ id, from: x + a, to: x + a + w, up: y - b, down: y - b - h })), all = [false, true].flatMap((mini) => [false, true].flatMap((armed) => [16.6, 32].map((wide) => ({ small: true, mini, armed, wide }))));
  it('has the heart and the star in the one corner and the kit in the other, with room between', () => { for (const o of all) { const p = bench(o), at = spans(p), i = at.findIndex(({ id }) => id === 'bag'); expect(p.w).toBe(o.wide); expect(at[0].from).toBeCloseTo(0); expect(at.at(-1).to).toBeCloseTo(p.w, 0); expect(at[i].from - at[i - 1].to).toBeGreaterThan(p.w * 0.35); expect(p.slips.x).toBeGreaterThanOrEqual(at[1].to); expect(p.slips.x + p.slips.w).toBeLessThanOrEqual(at[i].from); } });
  it('stands on the tablet, and is lower than the bench with a mouse', () => { for (const o of all) { const p = bench(o); expect(p.high).toBeLessThan(2.4); for (const s of spans(p)) { expect(s.down).toBeCloseTo(-3); expect(s.up).toBeCloseTo(p.high - 3); } } });
  it('opens the kit above all that, as large for the fingers whatever the size of the bar', () => { const [a, b] = [false, true].map((mini) => spans(bench({ small: true, open: true, mini, wide: 32 })).filter(({ id }) => !['health', 'power', 'kit'].includes(id))); expect(a).toHaveLength(7); expect(a).toEqual(b); for (const s of a) { expect(s.to - s.from).toBeGreaterThan(2.3); expect(s.down).toBeGreaterThan(-0.75); expect(s.from).toBeGreaterThanOrEqual(32 - 16.6 - 1e-6); } });
});
