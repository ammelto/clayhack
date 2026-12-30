// What stands on top of a wall, or on the corner of a room: from y = 0 up. Small enough not to hide what is behind.
import { ring, strokes, round } from '../form/marks.js';
import { TAU, abs, atan2, ball, both, cl, cos, floor, hypot, join, keep, limb, line, max, min, minus, moved, press, roll, side, sin, sm, smax, turned } from '../form/shapes.js';
import { BONE, GOLD, box, one } from '../form/ornament.js';

// A cap pressed over a thumb, on a fat stalk.
const cap = (P, x, z, h, r, color, lean = 0.02) => {
  P.add(0xf2e6d0, [x - r, -0.05, z - r, x + r + lean, h + 0.04, z + r], roll([[x, -0.02, z, r * 0.52], [x + lean * 0.5, h * 0.5, z, r * 0.4], [x + lean, h, z, r * 0.42]]));
  const dome = (a, b, c) => { const q = hypot(a - x - lean, c - z) / r, t = b - h; return 0.7 * smax(hypot(q, max(0, t) / (r * 0.86)) * r - r, -t - 0.03 * r + 0.16 * r * (1 - q * q), 0.03); };
  P.add(color, [x + lean - r - 0.03, h - 0.06, z - r - 0.03, x + lean + r + 0.03, h + r, z + r + 0.03], dome, { melt: 0.024 });
  P.add(0xfaf2e4, [x + lean - r, h, z - r, x + lean + r, h + r, z + r], join(0.002, ...[[0, 0.93, 0.05], [0.7, 0.55, 2], [0.72, 0.55, 4.1], [0.7, 0.58, 0.1]].map(([q, y, a]) => press([x + lean + r * q * sin(a), h + r * 0.86 * y, z + r * q * cos(a)], [q * sin(a), y, q * cos(a)], r * 0.21, 0.018))), { melt: 0.012, detail: 48 });
};
// Pulled up to a point between the fingers, which leave their flats on it.
const spire = (x, z, r, h, lean = 0, turn = 0) => (a, b, c) => { const t = cl(b / h), q = max(0, 1 - t), mx = x + lean * t * t, u = a - mx, v = c - z, w = r * q ** 0.8 * (1 - 0.13 * cos(3 * atan2(u, v) + turn)) + 0.008; return 0.62 * max(hypot(u, v) - w, b - h, -b - 0.04); };
// A crystal: six flat sides, cut off aslant.
const prism = (x, z, r, h, lx, lz) => { const n = hypot(lx, h, lz), A = [lx / n, h / n, lz / n]; return (a, b, c) => { const p = a - x, q = b + 0.03, s = c - z, t = p * A[0] + q * A[1] + s * A[2], u = p - A[0] * t, v = s - A[2] * t; let d = -9; for (let i = 0; i < 3; i++) { const g = (i * Math.PI) / 3 + 0.3; d = max(d, abs(u * cos(g) + v * sin(g))); } const wide = r * (t < h * 0.62 ? 0.86 + 0.14 * cl(t / (h * 0.62)) : 1), tip = (t - h) * 0.62 + (d + 0.5 * u) * 0.62; return smax(d - wide, tip, 0.012); }; };
const cluster = (P, color, list, shine = 0.8) => P.add(color, [-0.3, -0.04, -0.26, 0.3, 0.5, 0.26], join(0.012, ...list.map((l) => prism(...l))), { shine, paint: (x, y, z) => (y > 0.2 ? 0xc8f4f2 : color) });

export default [
  one('mushrooms', (P) => { cap(P, -0.11, 0.02, 0.13, 0.12, 0xd8564a); cap(P, 0.14, -0.05, 0.08, 0.085, 0xe89a4a, 0.015); }),
  one('toadstool', (P) => cap(P, 0, 0, 0.21, 0.27, 0xd8564a, 0.03)),
  // Thrown on a wheel in one go, and a coil laid round its shoulder.
  one('urn', (P) => {
    P.add(0xc89a78, [-0.16, -0.02, -0.16, 0.16, 0.34, 0.16], minus(0.012, turned([[-0.01, 0.075], [0.025, 0.07], [0.09, 0.115], [0.16, 0.128], [0.225, 0.09], [0.255, 0.055], [0.285, 0.066], [0.305, 0.082]]), ball(0, 0.33, 0, 0.055, 0.05, 0.055)), { fine: () => (x, y) => 0.006 * (0.5 + 0.5 * cos(y * 130)) });
    P.add(0x6a7fb8, [-0.17, 0.14, -0.17, 0.17, 0.24, 0.17], (x, y, z) => hypot(hypot(x, z) - 0.114, y - 0.19) - 0.021, { melt: 0.02 });
  }),
  one('crystals', (P) => cluster(P, 0x8fd8dc, [[0, 0, 0.075, 0.34, 0.03, 0.01], [-0.1, 0.05, 0.058, 0.22, -0.09, 0.04], [0.11, 0.02, 0.05, 0.18, 0.09, 0.02]])),
  one('shards', (P) => cluster(P, 0x7cc4d0, [[0, 0, 0.095, 0.46, -0.03, 0.02], [-0.13, 0.06, 0.07, 0.31, -0.12, 0.04], [0.13, 0.05, 0.065, 0.27, 0.12, 0.05], [0.05, 0.14, 0.05, 0.18, 0.04, 0.11], [-0.03, -0.13, 0.055, 0.25, -0.02, -0.1]])),
  one('stalagmite', (P) => { const f = join(0.05, spire(0, 0, 0.17, 0.42, 0.03), spire(-0.16, 0.08, 0.1, 0.2, -0.03, 2), spire(0.17, -0.04, 0.11, 0.26, 0.04, 4)); P.add(0xb09070, [-0.32, -0.04, -0.24, 0.34, 0.44, 0.24], f, { fine: () => strokes(f, [0.3, 2.2, 4.4].map((a) => round([[a, 0.33], [a + 0.15, 0.2], [a + 0.25, 0.06]])), 0.026, 0.45) }); }),
  // A foot, a drum and a slab, and a ball that a palm pushed down on it.
  one('pillar', (P) => {
    P.add(0xc9bfd4, [-0.33, -0.02, -0.33, 0.33, 0.33, 0.33], join(0.03, box(0, 0.045, 0, 0.29, 0.055, 0.29, 0.035), turned([[0.07, 0.2], [0.13, 0.17], [0.2, 0.17], [0.25, 0.21]]), box(0, 0.265, 0, 0.245, 0.04, 0.245, 0.03)), { detail: 32 });
    P.add(GOLD, [-0.14, 0.26, -0.14, 0.14, 0.52, 0.14], ball(0, 0.385, 0, 0.128, 0.115, 0.128), { shine: 0.6 });
  }),
  // One great lump on a collar, with a thumb all the way round to seat it.
  one('knob', (P) => {
    const collar = turned([[-0.02, 0.28], [0.03, 0.3], [0.08, 0.28], [0.12, 0.21]]), lump = ball(0, 0.25, 0, 0.205, 0.175, 0.205);
    P.add(0xa99cc4, [-0.33, -0.03, -0.33, 0.33, 0.14, 0.33], collar, { fine: () => ring(collar, 9, 0.095, 0.06), detail: 34 }); P.add(0xc2b6d6, [-0.23, 0.06, -0.23, 0.23, 0.45, 0.23], lump, { detail: 34 });
  }),
  // Flat stones, the biggest at the bottom.
  one('cairn', (P) => [[0, 0.055, 0, 0.2, 0.075, 0xb9ac9a], [0.025, 0.165, 0.01, 0.145, 0.062, 0x9c9890], [-0.015, 0.258, 0, 0.1, 0.05, 0xc7b8a0], [0.01, 0.33, 0, 0.06, 0.036, 0xa8a49a]].forEach(([x, y, z, r, h, c], i) => P.add(c, [x - r - 0.02, y - h - 0.02, z - r - 0.02, x + r + 0.02, y + h + 0.02, z + r + 0.02], (a, b, d) => { const p = a - x, q = d - z, w = r * (1 + 0.07 * cos(3 * atan2(p, q) + i * 2)); return 0.7 * (hypot(p / w, (b - y) / h, q / (w * 0.9)) - 1) * h; }, { melt: 0.016 }))),
  // A spire with a bud at every turn of it, on a stone foot.
  one('finial', (P) => {
    P.add(0xaab6d2, [-0.24, -0.02, -0.24, 0.24, 0.2, 0.24], join(0.015, box(0, 0.04, 0, 0.21, 0.05, 0.21, 0.02), box(0, 0.115, 0, 0.15, 0.04, 0.15, 0.02))); const four = (x, z) => 0.5 * (abs(x + z) + abs(x - z));
    P.add(0xc3cce2, [-0.17, 0.1, -0.17, 0.17, 0.62, 0.17], join(0.014, (x, y, z) => 0.8 * smax(four(x, z) - 0.095 * cl((0.56 - y) / 0.42) - 0.012, max(y - 0.56, 0.12 - y), 0.012), ...[0, 1, 2].flatMap((i) => [0, 1, 2, 3].map((k) => { const a = (k + 0.5) * TAU / 4, r = 0.105 - i * 0.03, y = 0.22 + i * 0.105; return ball(sin(a) * r, y, cos(a) * r, 0.034 - i * 0.004); })), ball(0, 0.565, 0, 0.042)), { detail: 46 });
  }),
  // A coil wound up to a point, each turn drawn down a little over the last.
  one('whorl', (P) => {
    const coil = limb(Array.from({ length: 31 }, (_, i) => { const t = i / 30, a = t * TAU * 3.6; return [0.17 * (1 - t) ** 0.85 * sin(a), 0.055 + 0.27 * t, 0.17 * (1 - t) ** 0.85 * cos(a), 0.06 - 0.03 * t]; }), 60);
    P.add(0xd49a92, [-0.26, -0.03, -0.26, 0.26, 0.4, 0.26], join(0.02, coil, turned([[-0.01, 0.17], [0.08, 0.16], [0.24, 0.05]])), { paint: (x, y) => (y > 0.3 ? 0xf0c8b8 : 0xd49a92) });
  }),
  // A little tower with a rim of teeth.
  one('turret', (P) => {
    const wall = (x, y, z) => { const r = hypot(x, z), a = atan2(x, z), gap = sm(0.2, 0.26, abs(((a / TAU) * 6 - floor((a / TAU) * 6)) - 0.5)) , out = 0.185 - 0.05 * y + 0.055 * sm(0.24, 0.28, y); return 0.8 * smax(smax(r - out, 0.13 - r, 0.02), y - 0.36 - 0.075 * (1 - gap), 0.02); };
    P.add(0xd8b04a, [-0.26, -0.02, -0.26, 0.26, 0.47, 0.26], (x, y, z) => min(wall(x, y, z), max(hypot(x, z) - 0.15, y - 0.3)), { detail: 42, fine: () => (x, y, z) => { const a = (atan2(x, z) / TAU) * 6, row = floor(y / 0.07); return y > 0.24 ? 0 : 0.012 * max(line(y / 0.07 - Math.round(y / 0.07), 0.2), line(a + row * 0.5 - Math.round(a + row * 0.5), 0.1)); } });
    P.add(0xa02c3c, [-0.12, 0.26, -0.12, 0.12, 0.64, 0.12], turned([[0.28, 0.1], [0.33, 0.115], [0.45, 0.062], [0.62, 0.008]]));
  }),
  // Two wings folded upright, feather over feather.
  one('wings', (P) => {
    P.add(0xe4dcf4, [-0.22, -0.02, -0.18, 0.22, 0.13, 0.18], join(0.012, box(0, 0.035, 0, 0.19, 0.045, 0.15, 0.02), box(0, 0.09, 0, 0.13, 0.03, 0.1, 0.02)));
    const feather = (i) => press([0.085 + i * 0.05, 0.27 - i * 0.045, 0.014 * i], [-0.1, 0, 1], 0.045, 0.026, { long: 3.5 - i * 0.5, up: [0.3 + i * 0.22, 1, 0] }), all = [0, 1, 2, 3].map(feather);
    P.add(0xfbf8ff, [-0.36, 0.06, -0.06, 0.36, 0.54, 0.1], both((x, y, z) => { let d = 9; for (const f of all) d = min(d, f(x, y, z)); return d; }), { detail: 48 }); P.add(0xf3cd4b, [-0.07, 0.08, -0.07, 0.07, 0.24, 0.07], ball(0, 0.16, 0, 0.056), { shine: 0.8 });
  }),
  // Clay pulled up into tongues, like fire that stood still.
  one('tongues', (P) => {
    const t = (x, z, h, r, s) => limb([[x, 0, z, r], [x + s * 0.05, h * 0.4, z, r * 0.75], [x - s * 0.03, h * 0.75, z, r * 0.4], [x + s * 0.05, h, z, 0.008]]); P.add(0xd8602c, [-0.3, -0.03, -0.2, 0.32, 0.5, 0.2], join(0.045, t(0, 0, 0.45, 0.13, 1), t(-0.16, 0.04, 0.27, 0.09, -1), t(0.16, -0.03, 0.31, 0.095, 1)), { paint: (x, y) => (y > 0.3 ? 0xf0a23c : y > 0.16 ? 0xe67c30 : 0xd0552a) });
  }),
  one('ball', (P) => P.add(0xf3e6d0, [-0.18, -0.02, -0.18, 0.18, 0.33, 0.18], ball(0, 0.155, 0, 0.155), { paint: (x, y, z) => (abs(y - 0.155 + x * 0.35) < 0.05 ? 0xd8604c : 0xf3e6d0) })),
  // Cut from a slab with a wire, and the corners tapped round.
  one('blocks', (P) => [[0xe0a83a, -0.11, 0.1, 0.02, 0.105, 0.3], [0xd8604c, 0.125, 0.088, -0.02, 0.09, -0.4], [0x6aa85a, -0.02, 0.272, 0.01, 0.08, 0.7]].forEach(([c, x, y, z, r, turn]) => { const f = moved(box(0, 0, 0, r, r, r, 0.03), [x, y, z], { y: turn }), dish = moved((a, b, q) => (max(abs(a), abs(q)) < r ? 0.013 * sm(r * 0.62, r * 0.42, max(abs(a), abs(q))) + 0.013 * sm(r * 0.62, r * 0.42, max(abs(a), abs(b))) : 0), [x, y, z], { y: turn }); P.add(c, [x - r * 1.45, y - r - 0.02, z - r * 1.45, x + r * 1.45, y + r + 0.02, z + r * 1.45], f, { fine: () => dish, melt: 0.012 }); })),
  one('spikes', (P) => P.add(0x6a3a38, [-0.32, -0.04, -0.16, 0.34, 0.4, 0.18], join(0.04, spire(-0.2, 0, 0.08, 0.24, -0.05), spire(0, 0.03, 0.1, 0.37, 0.03, 2), spire(0.2, -0.02, 0.08, 0.22, 0.06, 4)), { paint: (x, y) => (y > 0.2 ? 0xe0cdb4 : y > 0.14 ? 0xa87a68 : 0x6a3a38) })),
  // The horns of something that is under the wall.
  one('horns', (P) => {
    P.add(0x4a2c30, [-0.32, -0.03, -0.28, 0.32, 0.28, 0.28], join(0.05, turned([[-0.02, 0.27], [0.05, 0.27], [0.1, 0.2]]), ball(0, 0.13, 0, 0.18, 0.12, 0.15)), { detail: 34 });
    const horn = limb([[0.09, 0.17, 0, 0.065], [0.24, 0.24, 0.02, 0.058], [0.29, 0.4, 0.05, 0.04], [0.2, 0.56, 0.09, 0.008]]); P.add(BONE, [-0.36, 0.09, -0.08, 0.36, 0.59, 0.15], both(horn), { fine: () => (x, y, z) => 0.012 * line((horn.where(abs(x), y, z).t * 7) % 1 - 0.5, 0.3) });
  }),
];
