// What stands on the grass on top of the tower (src/game/meadow.js says where), and the ways down into the dungeon.
// White parts are coloured one by one when they are planted. They are small and seen from far away: one outline each, pressed with a thumb where a leaf would be too little to make.
import { sized } from '../form/prop.js';
const one = sized(1), { PI, hypot, max, sin } = Math, STONE = 0xb9aca6, DARK = 0x3a2c38, WOOD = 0xb4733a, MOSS = 0x6fae48;
// Thumbs all round something at x, y, z, r wide: one row of them beside the other, like the leaves of a tree from far away.
const leaves = (F, a, [x, y, z], r, n = 7) => F.thumbs(a, [-0.35, 0.35].flatMap((h, j) => F.round(n, (c, s) => [[x + c * r * 0.94, y + h * r, z + s * r * 0.94, r * 0.42, 0.028]], j * PI / n)));
export default [
  one('trunk', (F) => F.put(WOOD, [F.rod([0, -0.05, 0], [0.02, 0.42, 0], 0.062, 0.045), F.round(3, (c, s) => F.rod([0, 0.07, 0], [c * 0.09, -0.01, s * 0.09], 0.035, 0.022), 0.5)], { k: 0.04 })),
  one('crown', (F) => F.put(0xffffff, leaves(F, F.melt(0.03, F.ball(0.02, 0.57, 0, 0.23), F.ball(0.17, 0.52, 0.06, 0.155), F.ball(-0.15, 0.51, 0.05, 0.165), F.ball(0.04, 0.69, -0.02, 0.18), F.ball(-0.09, 0.66, 0.02, 0.15)), [0.01, 0.57, 0], 0.27), { d: 30 })),
  // Three skirts, one over the other, each drawn down with the fingers.
  one('pine', (F) => F.put(0xffffff, [[0.2, 0.29, 0.08, 0.28], [0.41, 0.23, 0.06, 0.26], [0.61, 0.165, 0.02, 0.29]].map(([y, r, q, h], i) => F.drawn(F.lathe([[y, r], [y + h * 0.55, (r + q) * 0.42], [y + h, q]], { k: 0.04 }), 9 - i, 0.035, { twist: i * 0.4, over: (v) => max(0, 1 - (v - y) / h) })), { k: 0.02, d: 32 })),
  one('parasol', (F) => F.put(0xffffff, F.drawn(F.melt(0.06, F.lathe([[0.42, 0.3], [0.5, 0.33], [0.6, 0.2], [0.65, 0.05]], { k: 0.05 }), F.ball(0, 0.5, 0, 0.3, 0.09, 0.3)), 8, 0.035), { d: 32 })),
  one('bush', (F) => F.put(0xffffff, leaves(F, F.melt(0.025, F.ball(0, 0.1, 0, 0.16, 0.14, 0.15), F.ball(0.13, 0.06, 0.04, 0.11, 0.1, 0.1), F.ball(-0.12, 0.06, 0.02, 0.12, 0.1, 0.11)), [0, 0.09, 0.01], 0.17, 6), { d: 34 })),
  one('stalk', (F) => F.put(0x5c9c4c, F.rod([0, -0.02, 0], [0, 0.12, 0], 0.016), { d: 50 })),
  one('flower', (F) => F.put(0xffffff, [F.round(5, (c, s) => F.thumbs(F.ball(c * 0.043, 0.14, s * 0.043, 0.036, 0.022, 0.036), [[c * 0.048, 0.163, s * 0.048, 0.026, 0.01]])), F.ball(0, 0.152, 0, 0.026)], { k: 0.006, d: 60 })),
  // Its wool is one long roll of clay, wound round it.
  one('sheep', (F) => {
    F.put(0xfbf4e6, F.coiled(F.ball(0, 0.215, -0.01, 0.145, 0.135, 0.185), 0.085, 0.03, 1), { d: 52 }); const FACE = 0x6b4f4a; F.put(FACE, [F.thumbs(F.ball(0, 0.25, 0.185, 0.062, 0.075, 0.075), [-1, 1].map((s) => [s * 0.034, 0.275, 0.245, 0.03, 0.01])), F.both((s) => F.ball(s * 0.085, 0.285, 0.165, 0.042, 0.02, 0.024))], { k: 0.02, d: 64 });
    F.put(FACE, F.both((s) => [F.rod([s * 0.065, 0, 0.09], [s * 0.065, 0.12, 0.08], 0.026), F.rod([s * 0.065, 0, -0.09], [s * 0.065, 0.12, -0.08], 0.026)]), { d: 50 }); F.P.eyes([0.034, 0.276, 0.243], [0.014, 0.016, 0.011], 0x241a20);
  }),
  // The ways in. Each faces +z, and is dark inside.
  one('way-cave', (F) => {
    F.put(MOSS, F.cut(F.melt(0.15, F.ball(0, 0.12, -0.12, 0.62, 0.55, 0.45), F.ball(-0.42, 0.05, -0.05, 0.32, 0.28, 0.3), F.ball(0.45, 0.05, -0.1, 0.3, 0.34, 0.3)), F.ball(0, 0.14, 0.3, 0.25, 0.32, 0.38), 0.03), { d: 28 }); F.put(DARK, F.ball(0, 0.14, 0.02, 0.27, 0.33, 0.12), { d: 28 });
    // Stones round its mouth, set one against the other.
    F.put(STONE, F.many(7, (i) => { const a = (i / 6) * PI, big = i % 2 ? 0.085 : 0.1; return F.ball(-Math.cos(a) * 0.29, 0.07 + sin(a) * 0.36, 0.25 - sin(a) * 0.03, big, big * 1.05, 0.085); }), { k: 0.012, d: 40 });
  }),
  one('way-arch', (F) => {
    const post = (s) => F.rows(F.box(s * 0.29, 0.25, 0, 0.095, 0.26, 0.12, 0.03), 0.09, 0.12, { h: 0.17, w: 3, edge: 0.03, deep: 0.022, from: 0.005 }); F.put(STONE, [F.both((s) => [post(s), F.box(s * 0.29, 0.035, 0, 0.13, 0.05, 0.16, 0.03)]), F.box(0, 0.58, 0, 0.46, 0.085, 0.15, 0.035)], { k: 0.01, d: 42 });
    F.put(DARK, F.box(0, 0.26, -0.04, 0.22, 0.27, 0.04, 0.02), { d: 30 }); F.put(0xe0a83a, F.thumbs(F.ball(0, 0.59, 0.155, 0.062, 0.062, 0.032), [[0, 0.59, 0.19, 0.04, 0.014]]), { d: 60, shine: 0.55 }); F.put(STONE, F.at(F.box(0, 0, 0, 0.09, 0.06, 0.08, 0.03), [0.55, 0.05, 0.12], { y: 0.5 }), { d: 42 }); F.put(MOSS, [F.ball(-0.32, 0.67, 0, 0.14, 0.05, 0.13), F.string([[-0.4, 0.66, 0.1, 0.05], [-0.43, 0.56, 0.12, 0.045], [-0.42, 0.47, 0.12, 0.025]])], { k: 0.05, d: 42 });
  }),
  // Bark drawn down with the fingers, and its rings on top.
  one('way-stump', (F) => {
    F.put(WOOD, F.cut(F.melt(0.08, F.drawn(F.cone(0, 0, 0, 0.43, 0.33, 0.55, 0.05), 15, 0.03, { over: (y) => (y < 0.5 ? 1 : 0) }), ...F.round(5, (c, s) => F.rod([c * 0.3, 0.1, s * 0.3], [c * 0.58, 0.01, s * 0.55], 0.1, 0.05), 0.65)), F.ball(0, 0.12, 0.36, 0.19, 0.29, 0.24), 0.03), { d: 32 });
    F.put(DARK, F.ball(0, 0.13, 0.2, 0.18, 0.27, 0.08), { d: 30 }); F.put(0xf0d9a8, F.scored(F.disc(0, 0.56, 0, 0.28, 0.025, 0.015), (x, y, z) => hypot(x, z), 0.09, 0.02, 0.22), { d: 46 }); F.put(0xd8564a, [F.ball(0.36, 0.33, 0.12, 0.11, 0.04, 0.11), F.ball(0.4, 0.21, 0.1, 0.09, 0.035, 0.09)], { d: 46, shine: 0.4 });
  }),
  one('way-steps', (F) => {
    F.put(STONE, F.cut(F.box(0, 0.05, 0, 0.46, 0.11, 0.42, 0.05), F.box(0, 0.12, 0.06, 0.29, 0.2, 0.42, 0.03), 0.02), { d: 34 }); F.put(DARK, F.box(0, 0.015, 0.02, 0.3, 0.025, 0.36, 0.01), { d: 34 }); F.put(0xd8ccc4, [F.thumbs(F.box(0, 0.075, 0.33, 0.27, 0.035, 0.065, 0.025), [[0, 0.115, 0.34, 0.12, 0.015]]), F.thumbs(F.box(0, 0.045, 0.17, 0.27, 0.03, 0.055, 0.025), [[0, 0.08, 0.18, 0.11, 0.013]])], { d: 42 });
    F.put(WOOD, [F.both((s) => F.rod([s * 0.38, 0.1, -0.32], [s * 0.38, 0.62, -0.32], 0.045)), F.rod([-0.47, 0.6, -0.32], [0.47, 0.62, -0.32], 0.045)], { k: 0.02, d: 36 }); F.put(0xf3cd4b, F.ball(0, 0.46, -0.32, 0.08, 0.09, 0.08), { d: 46, shine: 0.6 }); F.put(DARK, [F.rod([0, 0.52, -0.32], [0, 0.6, -0.32], 0.026), F.ring(0, 0.46, -0.32, 0.075, 0.018)], { d: 46 });
  }),
];
