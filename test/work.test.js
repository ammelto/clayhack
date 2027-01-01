import { beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { build } from '../src/models/registry.js';
import { clayOf } from '../src/models/bodies/dented.js';
import { Grip, still } from '../src/view/grip.js';
import { Steps, TURNED, Turned, becomes, kneaded, patted } from '../src/view/work.js';
import { OPEN, SHOWN, WORKED } from '../src/ui/bench/places.js';

const shapes = (o) => clayOf(o).map((p) => p.o.geometry), box = (o) => new THREE.Box3().setFromObject(o, true), T = (n) => n / 12;
// How much room a closed shape takes up, which is how much clay it is.
const clay = (o) => { let sum = 0; const [a, b, c] = [0, 1, 2].map(() => new THREE.Vector3()); for (const { o: m, to } of clayOf(o)) { const p = m.geometry.attributes.position, I = m.geometry.index; for (let i = 0; i < I.count; i += 3) { [a, b, c].forEach((v, k) => v.fromBufferAttribute(p, I.getX(i + k)).applyMatrix4(to)); sum += a.dot(b.cross(c)) / 6; } } return Math.abs(sum); };

describe('how far something has been worked', () => {
  it('goes a pose at a time, twelve to a second, and is done at the end', () => { const s = new Steps(4); s.go(4, 0); expect([0, 1, 2, 3, 4, 9].map((n) => s.at(T(n)))).toEqual([1, 2, 3, 4, 4, 4]); expect(s.busy).toBe(false); });
  it('is turned round from the very pose it is in', () => { const s = new Steps(9); s.go(9, 0); s.at(T(4)); expect(s.k).toBe(5); s.go(0, T(5)); expect(s.at(T(5))).toBe(4); s.go(9, T(6)); expect(s.at(T(6))).toBe(5); });
  it('catches up after a page was not looked at', () => { const s = new Steps(14); s.go(14, 0); expect(s.at(60)).toBe(14); });
});

describe('a sack on the bench that is pulled open', () => {
  const of = (name) => build({ kind: 'prop', name }); let shut, open; beforeAll(() => { shut = of('carried-sack'); open = of(OPEN.bag); });
  const work = () => { const root = new THREE.Group(), t = new Turned(root, [shut, open], WORKED.bag); return { root, t }; };
  it('is as much clay before as after, and about as much all the way', () => {
    const a = clay(shut), { root, t } = work(); expect(clay(open) / a).toBeGreaterThan(0.75); expect(clay(open) / a).toBeLessThan(1.25); t.at(0); t.go(true, 0);
    for (let n = 0; n < TURNED; n++) { t.at(T(n)); const c = clay(root) / a; expect(c, `pose ${n}`).toBeGreaterThan(0.65); expect(c, `pose ${n}`).toBeLessThan(1.35); }
  });
  it.each([0, 1, 2, 3, 4, 5])('has nearly the same outline where the one is put down for the other, at burden %i', (stage) => {
    const [a, b] = SHOWN.bag({ stage }).map((s) => build({ kind: 'prop', ...s })), g = [a, b].map((m) => Grip.on(m, { land: 'menu' })); becomes(...g, WORKED.bag.mouth); g[0].pose({ ...still, raw: 0.5, dull: 0 }); g[1].pose({ ...still, raw: 0.5, dull: 0 }); const A = box(a), B = box(b); for (const k of ['x', 'y']) { expect(Math.abs(A.min[k] - B.min[k])).toBeLessThan(0.12); expect(Math.abs(A.max[k] - B.max[k])).toBeLessThan(0.12); } for (const q of g) q.end();
  });
  it('is the very clay of its kind again when it is over, both ways', () => {
    const { root, t } = work(), is = (m) => { const now = shapes(root), all = shapes(m); expect(root.children).toHaveLength(1); expect(now).toHaveLength(all.length); now.forEach((g, i) => expect(g).toBe(all[i])); };
    t.at(0); is(shut); t.go(true, 0); for (let n = 0; n <= TURNED; n++) t.at(T(n)); is(open); expect(t.busy).toBe(false); t.go(false, 2); for (let n = 0; n <= TURNED; n++) t.at(2 + T(n)); is(shut); expect(t.busy).toBe(false);
  });
  it('can be shut again halfway', () => { const { root, t } = work(); t.at(0); t.go(true, 0); t.at(T(0)); t.at(T(1)); t.go(false, T(2)); for (let n = 2; n < 9; n++) t.at(T(n)); expect(shapes(root)[0]).toBe(shapes(shut)[0]); expect(t.busy).toBe(false); });
  it('takes nobody else’s place', () => { const { t } = work(); t.go(true, 0); t.at(0); const all = Array.from({ length: 6 }, () => Grip.on(shut.clone())); expect(all.every(Boolean)).toBe(true); for (const g of all) g.end(); t.end(); });
});

// The book that is shut and the one that is open.
describe.each([['cast', 'carried-book']])('the icon for %s, which is kneaded into something else', (id, name) => {
  const of = (n) => build({ kind: 'prop', name: n }); let shut, open; beforeAll(() => { shut = of(name); open = of(OPEN[id]); });
  it('is the same lump where the one is put down for the other, in shape and in colour', () => {
    const { knead, flat } = WORKED[id], a = shut.clone(), b = open.clone(), g = [a, b].map((m) => Grip.on(m, { land: 'menu', colour: knead })); (flat ? patted : kneaded)(...g); for (const q of g) q.pose({ ...still, raw: 1 });
    const A = box(a), B = box(b); for (const k of ['x', 'y', 'z']) { expect(Math.abs(A.min[k] - B.min[k]), k).toBeLessThan(0.15); expect(Math.abs(A.max[k] - B.max[k]), k).toBeLessThan(0.15); } for (const q of g) q.end();
  });
  it('is never gone on the way, and is the very clay of its kind again when it is over, both ways', () => {
    const root = new THREE.Group(), t = new Turned(root, [shut, open], WORKED[id]), is = (m) => { const now = shapes(root), all = shapes(m); expect(now).toHaveLength(all.length); now.forEach((q, i) => expect(q).toBe(all[i])); }; t.at(0); is(shut);
    const least = Math.min(clay(shut), clay(open)); t.go(true, 0); for (let n = 0; n <= TURNED; n++) { t.at(T(n)); expect(root.children).toHaveLength(1); expect(clay(root), `pose ${n}`).toBeGreaterThan(least * 0.6); } is(open); t.go(false, 2); for (let n = 0; n <= TURNED; n++) t.at(2 + T(n)); is(shut); expect(t.busy).toBe(false);
  });
});
