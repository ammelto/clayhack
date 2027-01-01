import { beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { build } from '../src/models/registry.js';
import { clayOf } from '../src/models/bodies/dented.js';
import { Grip, still } from '../src/view/grip.js';
import { RAISED, Steps, TURNED, Turned, becomes, carried, carriedBack, pressedDown, raised } from '../src/view/work.js';
import { OPEN, WORKED } from '../src/ui/bench/places.js';

const shapes = (o) => clayOf(o).map((p) => p.o.geometry), box = (o) => new THREE.Box3().setFromObject(o, true), T = (n) => n / 12;
// How much room a closed shape takes up, which is how much clay it is.
const clay = (o) => { let sum = 0; const [a, b, c] = [0, 1, 2].map(() => new THREE.Vector3()); for (const { o: m, to } of clayOf(o)) { const p = m.geometry.attributes.position, I = m.geometry.index; for (let i = 0; i < I.count; i += 3) { [a, b, c].forEach((v, k) => v.fromBufferAttribute(p, I.getX(i + k)).applyMatrix4(to)); sum += a.dot(b.cross(c)) / 6; } } return Math.abs(sum); };

describe('how far something has been worked', () => {
  it('goes a pose at a time, twelve to a second, and is done at the end', () => { const s = new Steps(4); s.go(4, 0); expect([0, 1, 2, 3, 4, 9].map((n) => s.at(T(n)))).toEqual([1, 2, 3, 4, 4, 4]); expect(s.busy).toBe(false); });
  it('is turned round from the very pose it is in', () => { const s = new Steps(9); s.go(9, 0); s.at(T(4)); expect(s.k).toBe(5); s.go(0, T(5)); expect(s.down).toBe(true); expect(s.at(T(5))).toBe(4); s.go(9, T(6)); expect(s.down).toBe(false); expect(s.at(T(6))).toBe(5); });
  it('can take fewer poses on the way back, from wherever it is', () => { const s = new Steps(9, [7, 4, 2, 0]); s.set(9); s.go(0, 0); expect([0, 1, 2, 3].map((n) => s.at(T(n)))).toEqual([7, 4, 2, 0]); s.set(5); s.go(0, 1); expect(s.at(1)).toBe(4); });
  it('can be left alone first, and then has never been away', () => { const s = new Steps(3); s.set(3); s.go(0, 0, 3); expect(s.at(T(2))).toBe(3); s.go(3, T(2)); expect(s.at(5)).toBe(3); });
  it('catches up after a page was not looked at', () => { const s = new Steps(14); s.go(14, 0); expect(s.at(60)).toBe(14); });
});

describe('clay that is drawn up out of the bench', () => {
  it('begins and ends as the clay of the bench, and is itself in between', () => {
    for (const way of [raised, carried, pressedDown, carriedBack]) { expect(way(0)).toBeUndefined(); expect(way(RAISED + 1)).toBeNull(); for (let k = 1; k <= RAISED; k++) { const f = way(k); for (const v of Object.values(f)) if (v !== undefined) expect(Number.isFinite(v)).toBe(true); expect(f.lit || f.run).toBeFalsy(); } }
    for (const way of [raised, carried, pressedDown, carriedBack]) { expect(way(1).into).toBe(1); expect(way(1).tall).toBeLessThan(0.4); }
  });
  it('is less and less of a lump on the way there, and more and more of one on the way back', () => {
    for (const way of [raised, carried]) for (let k = 2; k <= RAISED; k++) expect(way(k).raw, `pose ${k}`).toBeLessThanOrEqual(way(k - 1).raw); for (const way of [pressedDown, carriedBack]) for (let k = RAISED; k > 1; k--) expect(way(k - 1).raw, `pose ${k - 1} of the way back`).toBeGreaterThanOrEqual(way(k).raw);
    for (const way of [raised, carried]) expect(way(RAISED).raw).toBeLessThan(0.1); for (const way of [pressedDown, carriedBack]) expect(way(RAISED).raw).toBeLessThan(0.3);
  });
  // How high it stands: a lump is not half as high as the bag.
  it('grows by about as much in every pose', () => { const high = (f) => (f ? f.tall * (1 - 0.55 * f.raw) : 1); for (const way of [raised, pressedDown]) for (let k = 2; k <= RAISED + 1; k++) { const step = high(way(k)) - high(way(k - 1)); expect(step, `pose ${k}`).toBeGreaterThan(-0.03); expect(step, `pose ${k}`).toBeLessThan(0.33); } });
  it('is never drawn up higher than there is room for', () => { for (const way of [raised, carried]) for (let k = 1; k <= RAISED; k++) expect(way(k).tall).toBeLessThanOrEqual(1.06); });
  it('is taken from the bench as a lump, and is there before it is drawn up', () => { expect([1, 2, 3].map((k) => carried(k).off)).toEqual([1, 0.5, 0]); expect([1, 2, 3].map((k) => carried(k).raw)).toEqual([1, 1, 1]); expect(carried(4).off).toBeUndefined(); expect([3, 2, 1].map((k) => carriedBack(k).off)).toEqual([0, 0.5, 1]); });
});

describe('a sack on the bench that is pulled open', () => {
  const of = (name) => build({ kind: 'prop', name }); let shut, open; beforeAll(() => { shut = of('carried-sack'); open = of(OPEN.bag); });
  const work = () => { const root = new THREE.Group(), t = new Turned(root, [shut, open], WORKED.bag); return { root, t }; };
  it('is as much clay before as after, and about as much all the way', () => {
    const a = clay(shut), { root, t } = work(); expect(clay(open) / a).toBeGreaterThan(0.75); expect(clay(open) / a).toBeLessThan(1.25); t.at(0); t.go(true, 0);
    for (let n = 0; n < TURNED; n++) { t.at(T(n)); const c = clay(root) / a; expect(c, `pose ${n}`).toBeGreaterThan(0.65); expect(c, `pose ${n}`).toBeLessThan(1.35); }
  });
  it('has nearly the same outline where the one is put down for the other', () => {
    const a = shut.clone(), b = open.clone(), g = [a, b].map((m) => Grip.on(m, { land: 'menu' })); becomes(...g, WORKED.bag.mouth); g[0].pose({ ...still, raw: 0.5, dull: 0 }); g[1].pose({ ...still, raw: 0.5, dull: 0 }); const A = box(a), B = box(b); for (const k of ['x', 'y']) { expect(Math.abs(A.min[k] - B.min[k])).toBeLessThan(0.12); expect(Math.abs(A.max[k] - B.max[k])).toBeLessThan(0.12); } for (const q of g) q.end();
  });
  it('is the very clay of its kind again when it is over, both ways', () => {
    const { root, t } = work(), is = (m) => { const now = shapes(root), all = shapes(m); expect(root.children).toHaveLength(1); expect(now).toHaveLength(all.length); now.forEach((g, i) => expect(g).toBe(all[i])); };
    t.at(0); is(shut); t.go(true, 0); for (let n = 0; n <= TURNED; n++) t.at(T(n)); is(open); expect(t.busy).toBe(false); t.go(false, 2); for (let n = 0; n <= TURNED; n++) t.at(2 + T(n)); is(shut); expect(t.busy).toBe(false);
  });
  it('can be shut again halfway', () => { const { root, t } = work(); t.at(0); t.go(true, 0); t.at(T(0)); t.at(T(1)); t.go(false, T(2)); for (let n = 2; n < 9; n++) t.at(T(n)); expect(shapes(root)[0]).toBe(shapes(shut)[0]); expect(t.busy).toBe(false); });
  it('takes nobody else’s place', () => { const { t } = work(); t.go(true, 0); t.at(0); const all = Array.from({ length: 6 }, () => Grip.on(shut.clone())); expect(all.every(Boolean)).toBe(true); for (const g of all) g.end(); t.end(); });
});
