// The Monk's mountains. Their one thing is the wall that leans in: white, with a dark red band under a golden roof, on ground where a goat would think twice.
import { WOOD } from '../form/ornament.js';
import { as1, at, ball, bit, disc, hoop, lathe, less, many, pair, point, put, rock, rod, round, slab, string } from '../form/bits.js';
import { DARK, SHADE, arch, door, footed, luck, pane, worn } from '../form/house.js';
import { GOLD, LIT, hip, lights, own } from '../form/village.js';
import { PI, TAU, abs, atan2, cos, hypot, max, min, saw, sin, sm, smax } from '../form/shapes.js';

const WHITE = 0xe9e2d2, ROCK = 0x8b8078, RED = 0x96402f, ROOF = 0xd08a34, PINE = 0x4f7a58;
// Walls that lean in, from y0 to y1.
const lean = (x, z, w, d, y0, y1, by = 0.13) => bit((a, b, c) => { const t = max(0, b - y0) * by; return 0.95 * smax(max(abs(a - x) - w + t, abs(c - z) - d + t), max(y0 - b, b - y1), 0.03); }, x - w, y0, z - d, x + w, y1, z + d);
const cell = (P, x, y, z, w, d, h, { roof = 0.13, doors = true, n = 2 } = {}) => [[WHITE, lean(x, z, w, d, y - 0.02, y + h)], [RED, slab(x, y + h * 0.77, z, w - h * 0.095 + 0.016, h * 0.11, d - h * 0.095 + 0.016, 0.016)], [ROOF, hip(w + 0.045, y + h + 0.015, roof, d + 0.045, { x, z, tile: null, lift: 0.045 })]];
const layered = (P, all, detail) => [WHITE, RED, ROOF].forEach((color) => put(P, color, all.filter(([c]) => c === color).map(([, b]) => b), { k: 0.008, detail, melt: 0.02 }));
export default [
  own('peace-house', (P) => {
    layered(P, [...cell(P, 0, 0, 0, 0.32, 0.29, 0.5, { roof: 0.09 }), ...cell(P, 0, 0.58, 0, 0.2, 0.18, 0.2, { roof: 0.14 })], 42); P.trim(GOLD, [ball(0, 0.95, 0, 0.042), rod([0, 0.88, 0], [0, 0.95, 0], 0.024)]); door(P, [0, 0, 0.275], 0.08, 0.14, { color: RED, frame: SHADE }); lights(P, [[-0.17, 0.3, 0.255], [0.17, 0.3, 0.255], [0, 0.67, 0.175]], 0.04, 0.048, DARK); P.trim(LIT, [[-0.17, 0.285, 0.265], [0.17, 0.285, 0.265], [0, 0.655, 0.182]].map((p) => slab(...p, 0.025, 0.028, 0.014, 0.01)));
  }),
  // Where somebody sits who has nothing to say. One bowl, one mat.
  own('peace-hermitage', (P) => {
    layered(P, cell(P, 0, 0.05, -0.05, 0.36, 0.26, 0.29, { roof: 0.2 }), 40); put(P, ROCK, footed(as1(0.03, slab(0, 0.03, 0.02, 0.46, 0.045, 0.38, 0.03), rock(-0.38, 0.05, 0.22, 0.12, 3), rock(0.4, 0.04, -0.2, 0.12, 7))), { detail: 38 }); put(P, DARK, at(arch(0.1, 0.12, 0.024), [0.06, 0.06, 0.185]), { detail: 44 }); P.trim(ROOF, [disc(0.06, 0.085, 0.29, 0.08, 0.02)]); P.trim(WOOD, [lathe([[0.075, 0.03], [0.1, 0.05], [0.12, 0.05]], { x: -0.12, z: 0.3 })]); P.trim(LIT, ball(-0.17, 0.22, 0.2, 0.042)); P.trim(GOLD, ball(0, 0.56, -0.05, 0.04));
  }),
  // A bell that is struck with a log, once.
  own('peace-bell', (P) => {
    put(P, WOOD, [...pair((s) => pair((t) => rod([s * 0.25, 0.03, t * 0.12], [s * 0.21, 0.54, t * 0.07], 0.032))), rod([-0.3, 0.55, 0], [0.3, 0.55, 0], 0.036)], { k: 0.016, detail: 44 }); put(P, ROCK, slab(0, 0.025, 0, 0.33, 0.035, 0.19, 0.02), { detail: 38 }); put(P, GOLD, [lathe([[0.17, 0.14], [0.21, 0.132], [0.36, 0.105], [0.45, 0.07], [0.48, 0.02]], { k: 0.014 }), rod([0, 0.47, 0], [0, 0.55, 0], 0.03), hoop(0, 0.27, 0, 0.122, 0.014)], { k: 0.01, detail: 50, shine: 0.6 });
    put(P, ROOF, hip(0.36, 0.6, 0.15, 0.2, { tile: null, lift: 0.06 }), { detail: 42 }); P.trim(WOOD, rod([0.16, 0.27, 0.05], [0.36, 0.3, 0.13], 0.034));
  }),
  // Sand, raked round three stones. Somebody does it again every morning.
  own('peace-sand', (P) => {
    const stones = [[-0.22, 0.04, 0.12], [0.16, -0.1, 0.09], [0.26, 0.13, 0.07]], near = (x, z) => min(...stones.map(([a, c, r]) => hypot(x - a, z - c) - r)); put(P, 0xe6dcc0, bit((x, y, z) => { const n = near(x, z), g = 0.013 * cos((n < 0.2 ? n : 0.2 + (z + 1) * 1) * 78); return 0.7 * smax(max(abs(x) - 0.56, abs(z) - 0.36), max(y - 0.065 - g, -y), 0.02); }, -0.56, 0, -0.36, 0.56, 0.09, 0.36), { detail: 42, melt: 0.01 });
    put(P, ROCK, stones.map(([x, z, r], i) => rock(x, 0.07 + r * 0.45, z, r * 1.05, i * 3 + 2, 1.1)), { detail: 44 }); put(P, WOOD, [...pair((s) => slab(0, 0.04, s * 0.39, 0.61, 0.05, 0.032, 0.016)), ...pair((s) => slab(s * 0.59, 0.04, 0, 0.032, 0.05, 0.4, 0.016))], { k: 0.008, detail: 38 });
  }),
  // A white dome on steps, with all the heavens on top of it in gold, ring over ring.
  own('peace-stupa', (P) => {
    put(P, WHITE, [...many(3, (i) => slab(0, 0.05 + i * 0.09, 0, 0.48 - i * 0.075, 0.05, 0.48 - i * 0.075, 0.024)), lathe([[0.26, 0.24], [0.36, 0.31], [0.5, 0.325], [0.62, 0.25], [0.68, 0.12]], { k: 0.03 }), slab(0, 0.71, 0, 0.12, 0.07, 0.12, 0.022)], { k: 0.012, detail: 38, melt: 0.03 }); put(P, GOLD, [...many(6, (i) => disc(0, 0.81 + i * 0.05, 0, 0.115 - i * 0.015, 0.02, 0.014)), rod([0, 0.76, 0], [0, 1.16, 0], 0.036, 0.018), ball(0, 1.17, 0, 0.042)], { k: 0.012, detail: 46, shine: 0.6 });
    put(P, RED, [slab(0, 0.095, 0, 0.485, 0.02, 0.485, 0.01), hoop(0, 0.39, 0, 0.31, 0.022)], { detail: 40 }); P.trim(DARK, [...pair((s) => ball(s * 0.05, 0.725, 0.12, 0.028, 0.018, 0.012)), at(arch(0.07, 0.08, 0.03), [0, 0.4, 0.315])]); P.trim(LIT, ball(0, 0.44, 0.35, 0.034)); [0xc8503c, 0x4a78b8, 0xe0a83a, 0x5f8f42].forEach((color, q) => P.trim(color, pair((s) => many(2, (i) => { const t = (q + i * 4 + 1) / 9; return [slab(s * (0.05 + t * 0.4), 0.98 - 0.86 * t + 0.09 * t * t - 0.03, 0.05 + t * 0.36, 0.03, 0.036, 0.013, 0.008)]; })))); P.trim(SHADE, pair((s) => string([[s * 0.03, 0.99, 0.04, 0.012], [s * 0.25, 0.58, 0.23, 0.012], [s * 0.46, 0.09, 0.42, 0.012]], 10)));
  }),
  // The mountain, with the houses holding on to it.
  own('peace-mountain', (P) => {
    const peak = as1(0.08, ...[[0, 0.05, -0.05, 0.56, 0.5, 0.5], [-0.05, 0.42, -0.12, 0.38, 0.5, 0.34], [0.06, 0.82, -0.16, 0.24, 0.46, 0.22], [0.1, 1.14, -0.18, 0.13, 0.26, 0.13]].map((b) => ball(...b))); put(P, ROCK, footed(worn(peak, (x, y, z) => 0.02 * (0.5 + 0.5 * cos(y * 31 + 0.8 * sin(atan2(x, z + 0.1) * 3))))), { detail: 30, melt: 0.03 });
    layered(P, [...cell(P, -0.27, 0.27, 0.22, 0.15, 0.13, 0.22, { roof: 0.09 }), ...cell(P, 0.24, 0.41, 0.14, 0.15, 0.13, 0.22, { roof: 0.09 }), ...cell(P, -0.16, 0.72, 0.06, 0.15, 0.13, 0.22, { roof: 0.09 }), ...cell(P, 0.08, 1.16, -0.12, 0.155, 0.13, 0.17, { roof: 0.13 }), [WHITE, lean(-0.27, 0.2, 0.19, 0.17, 0.02, 0.27, 0.16)], [WHITE, lean(0.24, 0.12, 0.185, 0.17, 0.05, 0.41, 0.12)], [WHITE, lean(-0.16, 0.04, 0.18, 0.16, 0.4, 0.72, 0.1)], [WHITE, lean(0.08, -0.13, 0.17, 0.15, 0.94, 1.17, 0.08)]], 34);
    lights(P, [[-0.27, 0.38, 0.335], [0.24, 0.52, 0.255], [-0.16, 0.83, 0.175], [0.08, 1.24, -0.005], [-0.32, 0.17, 0.355], [-0.2, 0.17, 0.355], [0.18, 0.28, 0.265], [0.3, 0.28, 0.265], [-0.21, 0.58, 0.175], [-0.1, 0.58, 0.175]], 0.028, 0.036); P.trim(GOLD, [ball(0.08, 1.51, -0.12, 0.04)]); door(P, [0.02, 0, 0.44], 0.07, 0.1, { color: RED, frame: SHADE });
  }),
  // Cloths on a line. The wind reads them.
  own('peace-flags', (P) => {
    put(P, WOOD, [rod([-0.28, 0, 0], [-0.28, 0.62, 0], 0.028), rod([0.28, 0, 0], [0.28, 0.72, 0], 0.028)], { detail: 46 }); P.trim(SHADE, string([[-0.28, 0.58, 0, 0.013], [-0.1, 0.48, 0, 0.013], [0.1, 0.52, 0, 0.013], [0.28, 0.68, 0, 0.013]], 12)); [0x4a78b8, 0xf4ebde, 0xc8503c, 0x5f8f42, 0xe0a83a].forEach((color, i) => P.trim(color, at(slab(0, 0, 0, 0.043, 0.055, 0.014, 0.01), [-0.19 + i * 0.095, [0.465, 0.43, 0.425, 0.455, 0.52][i], 0], { z: [-0.4, -0.15, 0.1, 0.35, 0.55][i] })));
    P.trim(ROCK, pair((s) => many(4, (i) => footed(rock(s * 0.28 + cos(i * 1.6) * 0.055, 0.03, sin(i * 1.6) * 0.055, 0.05, i))))); P.trim(GOLD, pair((s) => ball(s * 0.28, s > 0 ? 0.73 : 0.63, 0, 0.036)));
  }),
  // A pine that has had wind all its life.
  own('peace-pine', (P) => { put(P, 0x7a5a40, footed(string([[0, -0.02, 0, 0.075], [-0.04, 0.2, 0, 0.055], [0.06, 0.42, 0, 0.045], [0.0, 0.64, 0, 0.03]], 12)), { detail: 46 }); put(P, PINE, [[-0.13, 0.36, 0.03, 0.16], [0.17, 0.5, 0, 0.18], [-0.02, 0.7, 0, 0.19]].map(([x, y, z, r]) => worn(ball(x, y, z, r, r * 0.42, r * 0.85), (a, b, c) => { const t = 2 * saw((atan2(a - x, c - z) / TAU) * 8) - 1; return 0.018 * (1 - t * t); })), { k: 0.014, detail: 44, own: true }); put(P, 0x7a5a40, [rod([-0.04, 0.24, 0], [-0.13, 0.35, 0.03], 0.03), rod([0.05, 0.4, 0], [0.16, 0.48, 0], 0.03)], { detail: 46 }); }),
];
