// The Healer's gardens. Their one thing is the snake that winds up a staff. White marble, green tiles, and water that is good for you.
import { as1, at, ball, bit, disc, hoop, lathe, less, many, pair, point, put, rock, rod, round, slab, string } from '../form/bits.js';
import { DARK, arch, door, footed, glazed, leaves, luck, pane, shingles, spire, worn } from '../form/house.js';
import { GOLD, LIT, gable, own, pillar } from '../form/village.js';
import { PI, TAU, abs, atan2, cos, hypot, max, min, saw, sin, sm, smax } from '../form/shapes.js';

const MARBLE = 0xe6e0d4, SHADE = 0xcfc6b8, TILE = 0x4f9a86, CLAY = 0xb8694a, WATER = 0x5fa8b8, HERB = 0x7fae5a, STEM = 0x8a6242;
const dome = (r, y, k = 0.85, z = 0) => bit((a, b, c) => { const p = hypot(a, (b - y) / k, c - z), t = 2 * saw((atan2(a, c - z) / TAU) * 12) - 1; return 0.8 * smax(p - r + 0.014 * abs(t) ** 6 * sm(y + r * k, y + r * k * 0.7, b), y - b, 0.02); }, -r, y, z - r, r, y + r * k, z + r);
const snake = (x, z, r, y0, y1, turns, thick = 0.032) => string(many(turns * 8 + 1, (i, t) => { const a = t * turns * TAU; return [[x + sin(a) * r, y0 + (y1 - y0) * t, z + cos(a) * r, thick * (0.55 + 0.6 * t)]]; }), turns * 14);
const plinth = (w, d, y = 0.08) => [slab(0, y * 0.3, 0, w, y * 0.35, d, 0.02), slab(0, y * 0.72, 0, w - 0.045, y * 0.34, d - 0.045, 0.02)];
export default [
  // A round house with a green dome, and a lamp over the door for whoever comes at night.
  own('cure-house', (P) => {
    put(P, MARBLE, [lathe([[-0.02, 0.35], [0.05, 0.35], [0.08, 0.31], [0.5, 0.29], [0.54, 0.35], [0.6, 0.35]], { k: 0.02 })], { detail: 40, melt: 0.03 }); put(P, TILE, dome(0.32, 0.59, 0.92), { detail: 42, melt: 0.02 }); put(P, GOLD, [ball(0, 0.92, 0, 0.05), rod([0, 0.86, 0], [0, 0.94, 0], 0.03)], { detail: 50, shine: 0.6 });
    door(P, [0, 0, 0.3], 0.085, 0.17, { color: TILE, frame: SHADE }); pane(P, [[0.265, 0.34, 0.135, 1.1], [-0.265, 0.34, 0.135, -1.1]], 0.052, { frame: SHADE }); P.trim(LIT, ball(0, 0.44, 0.33, 0.042));
  }),
  // Where they lie who are getting better: long and low, with a porch to sit in.
  own('cure-ward', (P) => {
    put(P, MARBLE, [slab(0, 0.2, -0.07, 0.44, 0.2, 0.2, 0.03), ...plinth(0.5, 0.36, 0.07)], { k: 0.012, detail: 38 }); put(P, SHADE, many(4, (i, t) => pillar((t * 2 - 1) * 0.4, 0.26, 0.05, 0.36, 0.036)), { detail: 46 }); put(P, TILE, gable(0.5, 0.39, 0.24, 0.37, { x: 0, z: 0, t: 0.04 }), { detail: 40, melt: 0.03 });
    door(P, [0, 0.06, 0.13], 0.075, 0.13, { color: TILE, frame: SHADE }); pane(P, [[-0.27, 0.22, 0.13], [0.27, 0.22, 0.13]], 0.048, { frame: SHADE });
  }),
  // The staff, and the snake on it.
  own('cure-staff', (P) => {
    put(P, MARBLE, [lathe([[0, 0.24], [0.06, 0.24], [0.08, 0.18], [0.15, 0.17], [0.17, 0.13], [0.2, 0.12]], { k: 0.014 })], { detail: 46 }); put(P, STEM, [rod([0, 0.16, 0], [0, 0.93, 0], 0.036, 0.042), ball(0, 0.95, 0, 0.055)], { k: 0.02, detail: 50 });
    put(P, TILE, [snake(0, 0, 0.085, 0.22, 0.78, 2.5), string([[0, 0.78, -0.085, 0.05], [0.05, 0.86, -0.02, 0.05], [0.07, 0.88, 0.09, 0.05], [0.055, 0.86, 0.17, 0.036]], 10)], { k: 0.016, detail: 52, shine: 0.4 }); P.trim(DARK, pair((s) => ball(0.066 + s * 0.036, 0.9, 0.11, 0.015)));
  }),
  // Beds of herbs with a path between them, and somebody's watering pot.
  own('cure-garden', (P) => {
    put(P, SHADE, pair((s) => pair((t) => slab(s * 0.31, 0.05, t * 0.24, 0.26, 0.055, 0.19, 0.025))), { detail: 38 }); put(P, 0x7a5642, pair((s) => pair((t) => slab(s * 0.31, 0.095, t * 0.24, 0.215, 0.026, 0.145, 0.02))), { detail: 38 });
    [HERB, 0x5f8f6a].forEach((color, q) => put(P, color, pair((s) => pair((t) => ((s * t > 0 ? 0 : 1) === q ? many(3, (i) => pair((k) => ball(s * 0.31 - 0.14 + i * 0.14, 0.145, t * 0.24 + k * 0.066, 0.06, 0.055, 0.055))) : []))), { k: 0.004, detail: 44 }));
    P.trim(0xd98aa8, [[-0.31, 0.2, -0.17], [-0.45, 0.2, -0.3], [0.31, 0.2, 0.3], [0.17, 0.2, 0.17]].map((p) => ball(...p, 0.032))); P.trim(0xf4ebde, [[0.45, 0.2, -0.17], [0.31, 0.2, -0.3], [-0.45, 0.2, 0.17], [-0.17, 0.2, 0.3]].map((p) => ball(...p, 0.03))); P.trim(CLAY, [lathe([[0.0, 0.05], [0.06, 0.07], [0.14, 0.05]], { x: 0, z: 0.1 }), rod([0.04, 0.07, 0.1], [0.12, 0.15, 0.1], 0.018)]);
  }),
  // A temple with a front of pillars, and the snake in its gable.
  own('cure-temple', (P) => {
    put(P, MARBLE, [slab(0, 0.36, -0.13, 0.42, 0.3, 0.32, 0.03), ...many(3, (i) => slab(0, 0.03 + i * 0.045, 0.02 - i * 0.02, 0.58 - i * 0.045, 0.027, 0.53 - i * 0.045, 0.016))], { k: 0.01, detail: 34 }); put(P, MARBLE, [...many(4, (i, t) => pillar((t * 2 - 1) * 0.42, 0.33, 0.13, 0.64, 0.052)), slab(0, 0.68, 0, 0.51, 0.045, 0.43, 0.02)], { k: 0.01, detail: 38 });
    put(P, TILE, gable(0.47, 0.75, 0.25, 0.54, { flip: true, t: 0.03 }), { detail: 36, melt: 0.03 }); put(P, SHADE, bit((x, y, z) => 0.7 * smax(max(y - 0.92 + abs(x) * 0.46, 0.74 - y), abs(z - 0.455) - 0.03, 0.015), -0.42, 0.73, 0.42, 0.42, 0.94, 0.49), { detail: 42 }); put(P, GOLD, [snake(0, 0.5, 0.045, 0.77, 0.87, 1.5, 0.024), ball(0, 1.04, 0.45, 0.045), ...pair((s) => ball(s * 0.52, 0.8, 0.45, 0.038))], { detail: 54, shine: 0.6 }); door(P, [0, 0.12, 0.19], 0.1, 0.24, { color: TILE, frame: SHADE });
  }),
  // The spring under its dome. The water comes down over the steps.
  glazed(own('cure-spring', (P) => {
    put(P, MARBLE, [lathe([[-0.02, 0.6], [0.06, 0.6], [0.08, 0.54], [0.14, 0.54], [0.16, 0.48], [0.22, 0.48]], { k: 0.014 })], { detail: 30 }); put(P, MARBLE, [...round(8, (c, s) => pillar(c * 0.38, s * 0.38, 0.2, 0.76, 0.048), PI / 8), lathe([[0.74, 0.44], [0.8, 0.46], [0.86, 0.46], [0.9, 0.42]], { k: 0.012 })], { k: 0.01, detail: 34 });
    put(P, TILE, dome(0.41, 0.88, 0.95), { detail: 36, melt: 0.02 }); put(P, MARBLE, [...round(6, (c, s) => pillar(c * 0.09, s * 0.09, 1.23, 1.36, 0.02)), disc(0, 1.24, 0, 0.13, 0.026), disc(0, 1.37, 0, 0.13, 0.024)], { detail: 46 }); put(P, GOLD, [lathe([[1.38, 0.115], [1.44, 0.09], [1.5, 0.03], [1.56, 0.018]], { k: 0.012 }), ball(0, 1.57, 0, 0.036), snake(0, 0, 0.07, 0.24, 0.62, 2, 0.028), rod([0, 0.2, 0], [0, 0.68, 0], 0.03)], { k: 0.008, detail: 48, shine: 0.6 });
    put(P, WATER, [disc(0, 0.225, 0, 0.29, 0.02), slab(0, 0.2, 0.42, 0.075, 0.035, 0.11, 0.02), slab(0, 0.13, 0.53, 0.08, 0.035, 0.05, 0.02), slab(0, 0.06, 0.6, 0.085, 0.035, 0.05, 0.02)], { k: 0.02, detail: 40, shine: 1 });
  }), 5),
  // A poplar: a flame of leaves.
  own('poplar', (P) => { put(P, 0x6fa35a, worn(lathe([[0.16, 0.05], [0.24, 0.13], [0.42, 0.165], [0.65, 0.13], [0.86, 0.065], [0.97, 0.012]], { k: 0.03 }), (x, y, z) => { const t = 2 * saw((atan2(x, z) / TAU) * 6 + y * 1.3) - 1; return 0.02 * (1 - t * t); }), { detail: 44, own: true }); put(P, STEM, footed(rod([0, -0.02, 0], [0, 0.24, 0], 0.055, 0.04)), { detail: 46 }); }),
  own('cure-pot', (P) => { put(P, CLAY, [lathe([[0, 0.12], [0.05, 0.13], [0.2, 0.18], [0.24, 0.2], [0.28, 0.2]], { k: 0.014 })], { detail: 48 }); put(P, HERB, leaves([[0, 0.37, 0, 0.17], [0.11, 0.31, 0.07, 0.11], [-0.11, 0.31, 0.06, 0.11]]), { detail: 46, own: true }); P.trim(0xd98aa8, [[-0.08, 0.44, 0.11], [0.05, 0.47, 0.09], [0.13, 0.37, 0.14], [-0.15, 0.35, 0.13]].map((p) => ball(...p, 0.034))); }),
];
