// In what order the world on the clay is made: by one pair of hands, from spot to spot, and from what is large to what is small.
import { describe, expect, it } from 'vitest';
import { SPAN, besideOf, inSight, looseOf, nextAt, roundFor, spotFor } from '../src/view/making.js';

const thing = (kind, x, z, r = { center: 1.2, home: 1, large: 0.7, path: 0.25, small: 0.3 }[kind]) => ({ kind, x, z, r }), far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const all = (list, next) => { const left = [...list], out = []; for (let n = 0; n < 99; n++) { const o = next(left, out.at(-1)); if (!o) break; left.splice(left.indexOf(o), 1); out.push(o); } return out; };

describe('at one spot', () => {
  const house = thing('home', 20, 10), tree = thing('large', 22, 10, 0.9), rock = thing('large', 19, 12, 0.6), step = thing('path', 20, 11.3), bits = [thing('small', 18.5, 9), thing('small', 21.5, 11.5), thing('small', 18.8, 9.6), thing('small', 21.2, 12)], list = [bits[0], step, rock, bits[1], tree, bits[2], house, bits[3]];
  it('the largest is made first, the lesser ones are set against it, then the path, and the small things last', () => { const at = spotFor(list, { x: 18, z: 9 }), made = all(list, (left, last) => nextAt(at, left, last)); expect(at).toEqual({ x: 20, z: 10 }); expect(made.slice(0, 4)).toEqual([house, tree, rock, step]); expect(new Set(made.slice(4))).toEqual(new Set(bits)); });
  it('the small things are made one beside the other, and not now here and now there', () => { const made = all(bits, (left, last) => nextAt(house, left, last)), hops = made.slice(1).map((o, i) => far(o, made[i])); expect(hops.filter((d) => d > 1).length).toBe(1); });
  it('nothing is made that belongs to another', () => { expect(nextAt(house, [thing('small', 20 + SPAN + 0.1, 10)])).toBeNull(); expect(nextAt(house, [])).toBeNull(); });
});

describe('from one spot to the next', () => {
  const me = { x: 20, z: 10 };
  it('they go to what is near the hero, and of that to what is near them', () => { const left = thing('home', 15, 10), right = thing('home', 25, 10), away = thing('home', 50, 10); expect(spotFor([left, right, away], me, { x: 26, z: 12 })).toEqual({ x: 25, z: 10 }); expect(spotFor([left, right, away], me, { x: 14, z: 12 })).toEqual({ x: 15, z: 10 }); expect(spotFor([away, left], me, { x: 49, z: 10 })).toEqual({ x: 15, z: 10 }); });
  it('what can be seen comes first, however near the rest is', () => { const near = { ...thing('home', 20, 4), off: true }, seen = thing('small', 28, 12); expect(spotFor([near, seen], me)).toEqual({ x: 28, z: 12 }); expect(spotFor([near], me)).toEqual({ x: 20, z: 4 }); expect(inSight([near, seen])).toEqual([seen]); expect(inSight([near])).toEqual([near]); });
  it('a column comes before a house that is a little nearer, and bare clay before clay that is not', () => { const house = thing('home', 24, 10), column = thing('center', 14, 10), bare = thing('home', 15.5, 10); expect(spotFor([house, column], me)).toEqual({ x: 14, z: 10 }); expect(spotFor([house, bare], me)).toEqual({ x: 24, z: 10 }); expect(spotFor([house, bare], me, null, (o) => (o === bare ? 1 : 0))).toEqual({ x: 15.5, z: 10 }); });
  it('there is none when nothing waits', () => { expect(spotFor([], me)).toBeNull(); });
});

describe('round a room', () => {
  const middle = { x: 20, z: 10 }, ring = (kind, n, r) => Array.from({ length: n }, (_, i) => thing(kind, 20 + r * Math.cos(i / n * 6.283), 10 + r * Math.sin(i / n * 6.283)));
  const go = (list, most) => { const left = [...list], out = [], n = { ...most }; let hand = { x: 27, z: 10 }; while (n.large + n.small > 0) { const may = left.filter((o) => n[o.kind] > 0); if (!may.length) break; const big = may.some((o) => o.kind === 'large'), what = big ? 'large' : 'small', o = roundFor(may, middle, hand, most[what], n[what]); left.splice(left.indexOf(o), 1); n[o.kind]--; out.push(o); hand = o; } return out; };
  const side = (o) => Math.floor(((Math.atan2(o.z - 10, o.x - 20) / 6.2832 + 1.0001) % 1) * 4);
  it('the large forms are blocked in first, on every side of it, and then the small things, on every side as well', () => { const made = go([...ring('small', 40, 6), ...ring('large', 24, 7)], { large: 6, small: 12 }); expect(made.map((o) => o.kind)).toEqual([...Array(6).fill('large'), ...Array(12).fill('small')]); for (const kind of ['large', 'small']) expect(new Set(made.filter((o) => o.kind === kind).map(side)).size, kind).toBe(4); });
  it('they keep going the same way round', () => { const made = go(ring('small', 12, 6), { large: 0, small: 12 }), turn = made.slice(1).map((o, i) => { const a = Math.atan2(o.z - 10, o.x - 20) - Math.atan2(made[i].z - 10, made[i].x - 20); return ((a % 6.2832) + 6.2832) % 6.2832; }); expect(made).toHaveLength(12); expect(turn.filter((a) => a > 1).length).toBe(0); });
  it('few things are made one after another, without leaping over any', () => { const made = go(ring('large', 3, 7).concat(thing('large', 27, 10.9)), { large: 6, small: 0 }); expect(made).toHaveLength(4); expect(far(made[0], made[1])).toBeLessThan(1.5); });
});

describe('in a passage', () => {
  it('they stay on the side they are on', () => { const me = { x: 20, z: 10 }, up = thing('small', 20.5, 8), down = thing('small', 20.4, 12); expect(besideOf([up, down], me)).toBe(down); expect(besideOf([up, down], me, { x: 19, z: 8 })).toBe(up); });
  it('nothing small is set down where something large is still going to be made, unless there is nothing else', () => { const big = thing('large', 20, 10), by = thing('small', 21, 10), free = thing('small', 25, 10); expect(looseOf([by, free], [big])).toEqual([free]); expect(looseOf([by], [big])).toEqual([by]); });
});
