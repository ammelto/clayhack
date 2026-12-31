// The Ranger's forest. Their one thing is the shelf of fungus that goes up a trunk like stairs. They have built nothing that was not growing already.
import { WOOD } from '../form/ornament.js';
import { as1, at, ball, bit, disc, hoop, lathe, less, many, pair, point, put, rock, rod, round, slab, string } from '../form/bits.js';
import { DARK, arch, door, footed, leaves, luck, pane, worn } from '../form/house.js';
import { LIT, own } from '../form/village.js';
import { PI, TAU, abs, atan2, cos, hypot, max, min, saw, sin, sm, smax } from '../form/shapes.js';

const BARK = 0x7d5c42, INNER = 0xc9a270, MOSS = 0x6f8f4a, THATCH = 0xb8935a, CAP = 0xc9874f, GREEN = 0x5a8a42, YOUNG = 0x83a850;
const bark = (a, x0 = 0, z0 = 0, n = 9) => worn(a, (x, y, z) => { const t = 2 * saw((atan2(x - x0, z - z0) / TAU) * n + 0.12 * sin(y * 7)) - 1; return 0.024 * (1 - sm(0.0, 0.8, 1 - abs(t))); });
const trunk = (r, h, top = 0.8, x = 0, z = 0) => bark(as1(0.05, lathe([[-0.02, r * 1.35], [0.08, r * 1.08], [h * 0.5, r * 0.9], [h, r * top]], { x, z, k: 0.03 }), ...round(5, (c, s, i) => rod([x + c * r * 0.6, 0.09, z + s * r * 0.6], [x + c * r * 1.7, 0.0, z + s * r * 1.7], r * 0.32, r * 0.16), 0.6)), x, z);
// Fungus that grows out of the bark, one step over the other.
const steps = (x, z, r, y0, y1, n, from, by, size = 0.075) => many(n, (i, t) => { const a = from + t * by, k = size * (1 - 0.25 * t); return at(footed(ball(0, 0, 0, k * 1.15, k * 0.55, k * 0.9), -0.008, 0.012), [x + sin(a) * (r + k * 0.42), y0 + (y1 - y0) * t, z + cos(a) * (r + k * 0.42)], { y: a }); });
const thatch = (x, y, z, r, h, n = 13) => worn(lathe([[y - 0.05, r], [y, r * 0.96], [y + h * 0.5, r * 0.55], [y + h, 0.025]], { x, z, k: 0.02 }), (a, b, c) => { const t = 2 * saw((atan2(a - x, c - z) / TAU) * n) - 1; return 0.016 * t * t; });
export default [
  // A hut on a trunk, with steps nobody had to make.
  own('wood-perch', (P) => {
    put(P, BARK, [trunk(0.16, 0.42, 0.95), disc(0, 0.43, 0, 0.29, 0.03)], { k: 0.03, detail: 42 }); put(P, INNER, lathe([[0.44, 0.215], [0.68, 0.205]], { k: 0.02 }), { detail: 44 }); put(P, THATCH, thatch(0, 0.68, 0, 0.32, 0.36), { detail: 42, melt: 0.02 }); put(P, CAP, steps(0, 0, 0.16, 0.09, 0.4, 5, -0.4, 2.1), { detail: 48 });
    door(P, [0, 0.45, 0.21], 0.062, 0.09, { color: WOOD, frame: BARK, r: 0.026 }); pane(P, [[0.17, 0.56, 0.125, 0.94], [-0.17, 0.56, 0.125, -0.94]], 0.042, { frame: BARK });
  }),
  // A hill with moss on it and a door in it.
  own('wood-burrow', (P) => {
    put(P, MOSS, footed(worn(as1(0.06, ball(0, 0.02, -0.05, 0.45, 0.42, 0.4), ball(0.26, 0.02, 0.08, 0.22, 0.2, 0.2), ball(-0.27, 0.02, 0.05, 0.22, 0.22, 0.22)), (x, y, z) => 0.012 * (0.5 + 0.5 * sin(x * 31 + sin(z * 23)) * sin(z * 29 + y * 21)))), { detail: 40, melt: 0.03 }); put(P, BARK, [at(hoop(0, 0, 0, 0.145, 0.042), [0, 0.155, 0.31], { x: PI / 2 - 0.15 }), ...pair((s) => string([[s * 0.13, 0.05, 0.3, 0.04], [s * 0.25, 0.03, 0.36, 0.035], [s * 0.33, 0, 0.42, 0.02]], 8))], { k: 0.025, detail: 44 });
    P.trim(WOOD, at(disc(0, 0, 0, 0.13, 0.024), [0, 0.155, 0.31], { x: PI / 2 - 0.15 })); P.trim(LIT, [ball(0.07, 0.15, 0.345, 0.022), ball(-0.27, 0.13, 0.24, 0.05)]); put(P, CAP, [[0.25, 0.17, 0.18, 0.075], [0.34, 0.12, 0.12, 0.055], [-0.03, 0.42, -0.02, 0.08]].map(([x, y, z, r]) => at(footed(ball(0, 0, 0, r, r * 0.7, r)), [x, y + 0.055, z])), { detail: 46 }); P.trim(INNER, [[0.25, 0.17, 0.18], [0.34, 0.12, 0.12], [-0.03, 0.42, -0.02]].map(([x, y, z]) => rod([x, y - 0.05, z], [x, y + 0.07, z], 0.028))); P.trim(BARK, [rod([0.14, 0.36, -0.12], [0.15, 0.53, -0.13], 0.034)]);
  }),
  // Everybody here has shot at it. One of them has hit it.
  own('wood-target', (P) => {
    put(P, WOOD, [...pair((s) => rod([s * 0.17, 0, 0.09], [s * 0.06, 0.62, -0.05], 0.027)), rod([0, 0, -0.24], [0, 0.6, -0.05], 0.027)], { k: 0.014, detail: 46 }); [[0.24, THATCH, 0], [0.175, 0xf4ebde, 0.014], [0.115, 0xc8503c, 0.026], [0.05, LIT, 0.038]].forEach(([r, color, up]) => put(P, color, at(disc(0, up, 0, r, 0.03, 0.02), [0, 0.38, 0.05], { x: PI / 2 - 0.2 }), { detail: 44 }));
    P.trim(BARK, [[0.02, 0.4, 0.09, 0.05, 0.05], [-0.13, 0.3, 0.09, -0.07, 0.03]].map(([x, y, z, a, b]) => rod([x, y, z], [x + a, y + b, z + 0.22], 0.015))); P.trim(0xc8503c, [[0.07, 0.45, 0.31], [-0.2, 0.33, 0.31]].map(([x, y, z]) => point([x, y, z - 0.045], [x + 0.005, y + 0.01, z + 0.03], 0.034)));
  }),
  // A ring of toadstools. You do not step into it.
  own('wood-ring', (P) => {
    const all = many(9, (i) => { const a = (i / 9) * TAU + 0.2; return [[sin(a) * 0.45, cos(a) * 0.4, 0.075 + 0.035 * luck(i, 2), 0.1 + 0.07 * luck(i, 5)]]; }); put(P, INNER, all.map(([x, z, r, h]) => footed(rod([x, -0.01, z], [x * 1.02, h, z * 1.02], r * 0.52, r * 0.4))), { detail: 44 }); put(P, CAP, all.map(([x, z, r, h]) => at(footed(ball(0, 0, 0, r * 1.15, r * 0.85, r * 1.15)), [x * 1.02, h, z * 1.02])), { detail: 44 });
    put(P, MOSS, footed(worn(ball(0, 0, 0, 0.6, 0.045, 0.54), (x, y, z) => 0.008 * (1 + sin(x * 30) * sin(z * 34)))), { detail: 30 }); P.trim(0xf6f0e4, all.flatMap(([x, z, r, h]) => [ball(x * 1.02 - r * 0.3, h + r * 0.72, z * 1.02 + r * 0.35, 0.024), ball(x * 1.02 + r * 0.45, h + r * 0.55, z * 1.02 + r * 0.45, 0.022)])); P.trim(LIT, [[0.05, 0.05, 0.03], [-0.13, 0.05, -0.08], [0.16, 0.05, -0.05]].map((p) => ball(...p, 0.028)));
  }),
  // A stump that was a tree when the mountains were not there yet. They live in it, and it is not dead.
  own('wood-stump', (P) => {
    put(P, BARK, less(0.02, trunk(0.36, 0.66, 0.96), lathe([[0.58, 0.28], [0.8, 0.3]], { k: 0.02 })), { detail: 34, melt: 0.03 }); put(P, INNER, worn(disc(0, 0.585, 0, 0.31, 0.03), (x, y, z) => (y > 0.59 ? 0.012 * (0.5 + 0.5 * cos(hypot(x, z) * 95)) : 0)), { detail: 46, melt: 0.01 }); put(P, CAP, steps(0, 0, 0.35, 0.13, 0.55, 6, 0.75, 1.7, 0.1), { detail: 42 });
    put(P, BARK, string([[-0.1, 0.55, -0.08, 0.05], [-0.13, 0.75, -0.08, 0.036], [-0.06, 0.95, -0.06, 0.028]], 9), { detail: 44 }); put(P, YOUNG, leaves([[-0.04, 1.03, -0.06, 0.16], [-0.17, 0.92, -0.04, 0.1], [0.1, 0.93, -0.03, 0.1]]), { detail: 42, own: true }); door(P, [-0.05, 0, 0.35], 0.095, 0.17, { color: WOOD, frame: INNER }); pane(P, [[-0.27, 0.37, 0.205, -0.95], [0.11, 0.42, 0.325, 0.35]], 0.052, { frame: INNER });
  }),
  // The old tree, and the village in it.
  own('wood-elder', (P) => {
    put(P, BARK, [trunk(0.21, 0.8, 0.72), ...[[-0.36, 0.86, 0.08], [0.36, 0.95, 0.06], [0.05, 1.1, -0.2], [-0.08, 1.05, 0.1]].map(([x, y, z]) => string([[0, 0.6, 0, 0.11], [x * 0.45, y * 0.86, z * 0.45, 0.075], [x, y, z, 0.045]], 9))], { k: 0.05, detail: 32, melt: 0.03 }); put(P, GREEN, leaves([[-0.34, 1.0, -0.02, 0.23], [0.36, 1.08, -0.02, 0.23], [0.02, 1.27, -0.12, 0.29], [-0.1, 1.06, 0.2, 0.17], [0.17, 1.12, 0.16, 0.18]]), { detail: 32, own: true, melt: 0.03 });
    put(P, WOOD, [disc(-0.36, 0.615, 0.12, 0.15, 0.024), disc(0.33, 0.7, 0.13, 0.15, 0.024), rod([-0.36, 0.6, 0.12], [-0.1, 0.38, 0.05], 0.034), rod([0.33, 0.69, 0.13], [0.1, 0.45, 0.05], 0.034), string([[-0.24, 0.63, 0.17, 0.018], [0, 0.57, 0.25, 0.018], [0.22, 0.71, 0.18, 0.018]], 10)], { k: 0.02, detail: 40 }); put(P, INNER, [lathe([[0.62, 0.105], [0.77, 0.1]], { x: -0.36, z: 0.12, k: 0.014 }), lathe([[0.705, 0.105], [0.855, 0.1]], { x: 0.33, z: 0.13, k: 0.014 })], { detail: 44 }); put(P, THATCH, [thatch(-0.36, 0.77, 0.12, 0.155, 0.19, 9), thatch(0.33, 0.855, 0.13, 0.155, 0.19, 9)], { detail: 44 });
    put(P, CAP, steps(0, 0, 0.19, 0.12, 0.56, 6, -1.0, 2.5, 0.085), { detail: 42 }); door(P, [0, 0, 0.235], 0.08, 0.13, { color: WOOD, frame: INNER }); pane(P, [[-0.36, 0.69, 0.225], [0.33, 0.78, 0.235]], 0.04, { frame: BARK }); P.trim(LIT, [ball(0, 0.52, 0.25, 0.04), ball(-0.2, 0.84, 0.3, 0.036), ball(0.17, 0.87, 0.31, 0.036)]); P.trim(BARK, [rod([-0.2, 0.86, 0.3], [-0.15, 1.0, 0.24], 0.014), rod([0.17, 0.89, 0.31], [0.17, 1.05, 0.24], 0.014)]);
  }),
  // A log with fungus on it, and a fern that likes it there.
  own('wood-log', (P) => { put(P, BARK, bark(as1(0.02, rod([-0.3, 0.1, -0.05], [0.28, 0.11, 0.05], 0.115, 0.1), rod([0.05, 0.14, 0], [0.1, 0.29, -0.03], 0.04, 0.034)), 0, 0, 7), { detail: 44 }); put(P, INNER, at(disc(0, 0, 0, 0.082, 0.024), [0.36, 0.11, 0.06], { z: PI / 2, y: -0.17 }), { detail: 48 }); put(P, CAP, [[-0.17, 0.13, 0.05, 0.075], [-0.05, 0.16, 0.08, 0.062], [-0.2, 0.2, 0.02, 0.055]].map(([x, y, z, r]) => at(footed(ball(0, 0, 0, r, r * 0.55, r)), [x, y, z])), { detail: 50 }); put(P, MOSS, round(5, (c, s) => string([[0.17, 0, 0.17, 0.024], [0.17 + c * 0.07, 0.15, 0.17 + s * 0.06, 0.03], [0.17 + c * 0.15, 0.13, 0.17 + s * 0.12, 0.018]], 7)), { k: 0.012, detail: 50, own: true }); }),
  // The young ones, three together.
  own('wood-saplings', (P) => { const all = [[-0.17, 0.02, 0.56, 0.15], [0.14, -0.06, 0.74, 0.17], [0.06, 0.18, 0.36, 0.115]]; put(P, BARK, all.map(([x, z, h, r]) => footed(rod([x, -0.01, z], [x * 0.9, h, z * 0.9], r * 0.26, r * 0.2))), { detail: 48 }); put(P, GREEN, leaves(all.map(([x, z, h, r]) => [x * 0.9, h, z * 0.9, r])), { detail: 44, own: true }); P.trim(CAP, [at(footed(ball(0, 0, 0, 0.05, 0.036, 0.05)), [-0.06, 0.05, 0.14])]); P.trim(INNER, rod([-0.06, 0, 0.14], [-0.06, 0.06, 0.14], 0.022)); }),
];
