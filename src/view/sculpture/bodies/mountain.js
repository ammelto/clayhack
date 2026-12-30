// A mountain with caves in it to both sides of a cleft, one above and behind the other, and steps that go to and fro in the cleft. No two have the same summits, and where one is high enough there is snow on it.
import { drum, fuse, less, slab, torn } from '../../../models/form/solid.js';
import { SNOW, tint } from '../halls/bits.js';
import { BACK, FRONT, G, HIGH, T, at, cave, clad, layers, ways } from './tools.js';

const { max, min, sign } = Math;
export default (k) => {
  const { put, floors, s, n, r, free, top, seed } = k, rock = tint(floors[0].wall, k.rock, 0.45), H = floors[0].F + HIGH, all = [], cut = (z) => 0.8 * (z - 0.5);
  for (const [i, f] of floors.entries()) {      // the clay round each cave: thick below, and with a crag over it that leans to the summit
    const side = (near, far, y0, y1, back, front, o) => { const a = f.cut * (f.wide + near), b = -f.cut * (f.wide + far); return at(f, slab(min(a, b), max(a, b), y0 - f.F, y1, BACK - back, FRONT + front, o)); }, low = floors.length - 1 - i, x = -f.cut * f.wide;
    all.push(side(T, 0.6, G, HIGH + 0.4, 1.1, 0.42, { r: 0.5, top: [0.74, 0.5] }), side(-0.3, 1.0 + 0.35 * r(), G, 0.5, 1.5, 0.6 + 0.3 * r(), { r: 0.35, top: [0.82, 0.8] }));
    all.push(side(T - 0.05, 0.42 + 0.3 * r(), f.F - 0.7, HIGH + 0.3, 0.4, 0.62, { r: 0.42, top: [0.93, 0.86] }));      // its face, in which the holes are
    all.push(at(f, drum(x * (0.35 + 0.5 * r()), BACK - 0.1, [[1.7, G - f.F], [1.45, 0.8], [0.95, HIGH + 0.45], [0.3, HIGH + 0.75 + 0.55 * r()]], { sides: 5 + (i % 3), turn: r() * 2, flat: 0.8 })), low < 2 && at(f, drum(x * 1.25, 0.2 + cut(r()), [[1.25, G - f.F], [1.0, 0.45], [0.35, 1.0 + 0.5 * r()]], { sides: 5, turn: r() * 2, flat: 1.2 })));
  }
  const back = floors[0].v - 1.7, peak = (x, z, R, h, sides) => drum(x, z, [[R * 1.15, G], [R * 0.86, h * 0.34], [R * 0.5, h * 0.66], [R * 0.24, h * 0.88], [0.1, h]], { sides, turn: r() * 2, flat: 0.8 }), [first, second] = floors, tall = H + 1.5 + 0.4 * n, look = seed % 3;
  if (look === 0) all.push(peak(first.u * 0.5, back, 3.4 + 0.3 * n, tall, 7), peak(second.u * 0.8, back + 0.3, 2.7 + 0.2 * n, tall * 0.76, 6)); else if (look === 1) all.push(peak(0.3 * s, back + 0.2, 4.0 + 0.3 * n, tall + 0.7, 6), peak(first.u * 1.25, back, 2.0, tall * 0.55, 5)); else all.push(peak(first.u * 0.9, back + 0.1, 2.7 + 0.2 * n, tall * 0.88, 6), peak(-0.2 * s, back - 0.2, 2.7 + 0.2 * n, tall * 0.98, 5), peak(second.u, back + 0.1, 2.5, tall * 0.68, 6));
  all.push(peak(second.u + sign(second.u) * 1.6, floors.at(-1).v - 1.4, 2.1, H * (0.42 + 0.12 * r()), 5));
  const form = torn(torn(fuse(0.55, all), 0.2, 0.7, 3 + (seed % 5)), 0.035, 2.1, 8), whole = less(0.06, form, free, floors.map((f, i) => cave(f, { seed: i * 3 + seed, out: 1.6 }))), marks = layers({ deep: 0.05, lean: 0.1 * s });
  put(clad(form, rock, top, { cap: SNOW, line: max(3.6, tall * 0.64) }), whole, { fine: marks, soil: 0.5, grows: true }); ways(k, tint(rock, 0xf0dcc4, 0.18), { soil: 0.2, fine: layers({ deep: 0.022 }) });
};
