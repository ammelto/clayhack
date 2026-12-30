// What hangs on a wall. The wall is at z = 0 and its top is at about y = 0.75; the room is towards +z.
import { flame } from '../form/flame.js';
import { also, ring, strokes, thumb } from '../form/marks.js';
import { TAU, abs, ball, both, cl, cos, hypot, join, keep, limb, line, max, minus, moved, press, pull, roll, side, sin, smax, turned } from '../form/shapes.js';
import { BONE, GOLD, IRON, WOOD, box, one } from '../form/ornament.js';

// A stake pushed into a pat of clay on the wall, its head bound with a coil.
const torch = (lit) => (P) => {
  P.add(IRON, [-0.1, 0.2, -0.1, 0.1, 0.42, 0.09], press([0, 0.31, -0.01], [0, 0, 1], 0.085, 0.08, { long: 1.1 }), { fine: () => thumb(press([0, 0.31, 0.01], [0, 0, 1], 0.085, 0.05, { long: 1.1 }), [0, 0.25, 0.4], [0, 0, -1], 0.04) });
  P.add(WOOD, [-0.08, 0.16, -0.02, 0.08, 0.54, 0.25], roll([[0, 0.2, 0.05, 0.034], [0, 0.34, 0.1, 0.042], [0, 0.52, 0.17, 0.054]]));
  P.add(0xc9a276, [-0.1, 0.42, 0.05, 0.1, 0.58, 0.28], join(0.012, ...[0, 1].map((i) => limb(Array.from({ length: 9 }, (_, k) => { const a = (k / 8) * TAU; return [0.056 * sin(a), 0.47 + i * 0.045 + 0.02 * cos(a), 0.155 + i * 0.016 + 0.056 * cos(a), 0.024]; })))));
  if (lit) flame(P, 0.6, 0.19, 1.15); else P.add(0x2c2630, [-0.09, 0.5, 0.09, 0.09, 0.66, 0.28], join(0.03, ball(0, 0.56, 0.185, 0.06, 0.05, 0.06), ball(0.025, 0.6, 0.175, 0.03)));
};
// A globe of clay in a cage of four straps, under a hood with a rolled edge.
const lantern = (lit) => (P) => {
  const z = 0.2, straps = (x, y, q) => { const u = abs(x), v = abs(q - z), a = max(abs(u - v) * 0.707 - 0.017, abs(hypot(u, v) - (0.1 + 0.018 * cos((y - 0.37) * 11))) - 0.015); return max(a, abs(y - 0.37) - 0.13); };
  P.add(IRON, [-0.17, 0.2, -0.11, 0.17, 0.72, 0.38], join(0.02, limb([[0, 0.55, -0.09, 0.032], [0, 0.58, -0.01, 0.032], [0, 0.66, 0.05, 0.026], [0, 0.68, 0.16, 0.024], [0, 0.62, z, 0.022], [0, 0.56, z, 0.022]]), turned([[0.47, 0.13], [0.485, 0.145], [0.51, 0.13], [0.55, 0.06], [0.58, 0.03]], { z }), turned([[0.215, 0.09], [0.23, 0.115], [0.255, 0.105]], { z }), straps));
  P.add(lit ? 0xffcf62 : 0x6a6670, [-0.11, 0.24, 0.09, 0.11, 0.5, 0.31], ball(0, 0.365, z, 0.088, 0.115, 0.088), { own: true, shine: 0.9, melt: 0 });
};
const cloth = (half, hem) => (x, y, z) => { const fold = 0.016 * sin(x * 19 + 0.6) * cl((0.62 - y) / 0.4), d = abs(z - 0.055 - fold) - 0.019; return 0.8 * smax(smax(d, abs(x) - half(y), 0.02), max(hem(x) - y, y - 0.66), 0.02); };

export default [
  one('torch', torch(true)), one('torch-out', torch(false)),
  one('lantern', lantern(true), { glow: [1] }), one('lantern-out', lantern(false)),
  // A sheet of clay hung over a rod, its two tails weighted with a roll of it.
  one('banner', (P) => {
    const f = cloth((y) => 0.2 + 0.012 * (0.62 - y), (x) => 0.24 - 0.13 * (1 - abs(abs(x) - 0.1) / 0.1));
    P.add(0xf4f0ea, [-0.24, 0.07, 0, 0.24, 0.69, 0.11], f, { fine: () => strokes(f, [-0.1, 0.1].map((x) => [[[x, 0.56, 0.4], [0, 0, -1]], [[x * 1.05, 0.4, 0.4], [0, 0, -1]], [[x * 1.1, 0.24, 0.4], [0, 0, -1]]]), 0.024, 0.35) });
    P.add(GOLD, [-0.32, 0.58, -0.01, 0.32, 0.71, 0.13], join(0.012, roll([[-0.27, 0.645, 0.05, 0.026], [0.27, 0.645, 0.05, 0.026]]), both(ball(0.28, 0.645, 0.05, 0.04))));
    P.add(GOLD, [-0.08, 0.34, 0.04, 0.08, 0.5, 0.115], (x, y, z) => max((abs(x) + abs(y - 0.42) - 0.075) * 0.7, abs(z - 0.075) - 0.024) - 0.006);
  }, { tint: true }),
  // A shield with its edge rolled over, and a cross of two coils pressed on to it.
  one('crest', (P) => {
    const out = (x, y) => { const v = y - 0.42; return (v > 0 ? max(abs(x) - 0.165, v - 0.17 - 0.02 * cos(x * 19)) : hypot(max(0, abs(x) + 0.11), v) - 0.275); }, plate = (x, y, z) => 0.8 * smax(out(x, y), abs(z - 0.04) - 0.024 - 0.05 * max(0, 0.03 - x * x), 0.02), rim = (x, y, z) => 0.8 * (hypot(out(x, y) + 0.01, z - 0.062) - 0.021);
    P.add(0xf4f0ea, [-0.21, 0.12, -0.01, 0.21, 0.64, 0.12], join(0.014, plate, rim));
    P.add(GOLD, [-0.13, 0.24, 0.04, 0.13, 0.58, 0.13], join(0.012, limb([[0, 0.28, 0.075, 0.02], [0, 0.42, 0.082, 0.026], [0, 0.55, 0.075, 0.022]]), limb([[-0.11, 0.455, 0.07, 0.02], [0, 0.455, 0.082, 0.026], [0.11, 0.455, 0.07, 0.02]])));
  }, { tint: true }),
  // Coils that hang over the edge, and leaves pinched on to them two by two.
  one('vines', (P) => {
    const stems = [[-0.25, 0.2], [-0.04, 0.05], [0.19, 0.27]], leaf = (x, y, s, r) => press([x + s * 0.05, y, 0.075], [s * 0.35, 0.3, 1], r, 0.02, { long: 1.45, up: [s, 0.7, 0] });
    P.add(0x4f7f3c, [-0.32, 0.01, -0.06, 0.28, 0.82, 0.11], join(0.012, ...stems.map(([x, y], i) => roll([[x - 0.02, 0.77, -0.02, 0.026], [x + 0.02, 0.68, 0.05, 0.026], [x - 0.02, (0.66 + y) / 2, 0.05, 0.023], [x + 0.012 * i, y, 0.045, 0.014]], { seed: i }))));
    const leaves = stems.flatMap(([x, y]) => Array.from({ length: Math.round((0.72 - y) / 0.17) }, (_, j) => [x, 0.67 - j * 0.17, j % 2 ? 1 : -1, 0.056 - 0.004 * j]));
    P.add(0x7cb24e, [-0.4, 0.08, 0.02, 0.36, 0.76, 0.13], (x, y, z) => { let d = 9; for (const l of LEAVES(leaves, leaf)) d = Math.min(d, l(x, y, z)); return d; }, { melt: 0.02 });
    P.add(0xf2c4d8, [-0.12, 0, 0.02, 0.28, 0.32, 0.13], join(0.006, press([-0.035, 0.06, 0.07], [0, 0.2, 1], 0.045, 0.028), press([0.21, 0.27, 0.07], [0, 0.2, 1], 0.04, 0.028)), { melt: 0.02 });
  }),
  // Two props and a tie: split logs, each with its bark drawn down it with a finger.
  one('beam', (P) => {
    const grain = (v, u) => 0.011 * line(cos(v * 38 + 1.2 * sin(u * 7)) * 0.5 + 0.5, 0.55), post = (s) => (x, y, z) => box(s * 0.36, 0.36, 0.05, 0.075 - 0.02 * y, 0.42, 0.075, 0.035)(x, y, z);
    P.add(0x9a6a3e, [-0.47, -0.03, -0.05, 0.47, 0.7, 0.15], (x, y, z) => Math.min(post(-1)(x, y, z), post(1)(x, y, z)), { fine: () => (x, y) => grain(x, y) });
    const tie = (x, y, z) => box(0, 0.69 - 0.02 * cos(x * 3), 0.07, 0.505, 0.08, 0.09, 0.04)(x, y, z); P.add(0xb07c48, [-0.52, 0.56, -0.05, 0.52, 0.81, 0.19], tie, { fine: () => (x, y) => grain(y * 0.9, x) });
    P.add(IRON, [-0.41, 0.62, 0.1, 0.41, 0.74, 0.21], both(press([0.36, 0.68, 0.155], [0, 0, 1], 0.036, 0.03)), { melt: 0.02 });
  }),
  // The skull of an ox. Its brow was pinched out between two fingers, and there is a ring for every year of its horns.
  one('skull', (P) => {
    const holes = both(ball(0.068, 0.475, 0.155, 0.04, 0.034, 0.05)), nose = both(ball(0.024, 0.285, 0.16, 0.015, 0.025, 0.03)), f = minus(0.018, join(0.05, ball(0, 0.52, 0.06, 0.125, 0.085, 0.085), ball(0, 0.41, 0.075, 0.085, 0.12, 0.075), ball(0, 0.3, 0.085, 0.062, 0.05, 0.06), both(ball(0.1, 0.505, 0.095, 0.045, 0.03, 0.035))), holes, nose);
    P.add(BONE, [-0.17, 0.23, -0.04, 0.17, 0.62, 0.18], f);
    const horn = limb([[0.1, 0.56, 0.05, 0.046], [0.22, 0.575, 0.07, 0.042], [0.31, 0.64, 0.09, 0.03], [0.32, 0.76, 0.1, 0.008]]); P.add(0x6a4438, [-0.37, 0.5, -0.01, 0.37, 0.79, 0.14], both(horn), { fine: () => (x, y, z) => 0.012 * line((horn.where(abs(x), y, z).t * 6) % 1 - 0.5, 0.3) });
    P.add(0x2a1a20, [-0.11, 0.26, 0.05, 0.11, 0.52, 0.15], join(0.002, both(ball(0.066, 0.475, 0.115, 0.038, 0.032, 0.024)), both(ball(0.024, 0.287, 0.118, 0.016, 0.022, 0.018))), { melt: 0 });
  }),
  // Links of a coil each, joined with a thumb.
  one('chains', (P) => {
    const link = (x, y, turn) => (a, b, c) => { const p = turn ? c - 0.055 : a - x, q = turn ? a - x : c - 0.055, v = max(0, abs(b - y) - 0.03); return hypot(hypot(p, v) - 0.036, q) - 0.018; }, row = (x, n) => Array.from({ length: n }, (_, i) => link(x, 0.67 - i * 0.092, i % 2));
    const all = [...row(-0.18, 6), ...row(0.18, 4)]; P.add(0x6a6270, [-0.25, 0.12, -0.01, 0.25, 0.76, 0.13], (x, y, z) => { let d = 9; for (const f of all) d = Math.min(d, f(x, y, z)); return d; }, { shine: 0.7, detail: 48 });
    P.add(IRON, [-0.24, 0.66, -0.1, 0.24, 0.78, 0.09], both(press([0.18, 0.72, -0.01], [0, 0, 1], 0.045, 0.07)));
  }),
  // Shelves of fungus, one over the other, each drawn out thin at its edge.
  one('shelves', (P) => {
    const shelf = (x, y, r) => (a, b, c) => { const q = hypot(a - x, c * 1.15); return 0.8 * smax(smax(q - r, abs(b - y - 0.16 * (r - q)) - 0.02 - 0.18 * max(0, r - q), 0.025), -c - 0.1, 0.02); }, at = [[-0.14, 0.52, 0.15], [0.12, 0.42, 0.18], [-0.06, 0.28, 0.12]];
    P.add(0xe0a878, [-0.32, 0.2, -0.11, 0.33, 0.62, 0.2], (x, y, z) => { let d = 9; for (const [a, b, r] of at) d = Math.min(d, shelf(a, b, r)(x, y, z)); return d; }, { paint: (x, y, z) => { let e = 9; for (const [a, b, r] of at) if (abs(y - b) < 0.075) e = Math.min(e, abs(r - hypot(x - a, z * 1.15))); return e < 0.03 ? 0xf6e2c4 : e > 0.07 && e < 0.095 ? 0xb87850 : 0xe0a878; }, detail: 46 });
  }),
  // Stone that ran down the wall and set, drop by drop.
  one('drips', (P) => {
    const at = [[-0.36, 0.3, 0.06], [-0.2, 0.46, 0.05], [-0.04, 0.16, 0.075], [0.14, 0.38, 0.055], [0.3, 0.24, 0.065]], f = join(0.05, ...at.map(([x, y, r]) => limb([[x, 0.74, -0.01, r], [x + 0.01, (0.7 + y) / 2, 0.02, r * 0.8], [x, y + 0.04, 0.035, r * 0.42], [x, y, 0.035, r * 0.5]])), roll([[-0.42, 0.74, 0, 0.05], [0, 0.75, 0.01, 0.055], [0.38, 0.74, 0, 0.05]]));
    P.add(0xb6d6d2, [-0.49, 0.06, -0.08, 0.45, 0.83, 0.12], f, { shine: 0.6 });
  }),
  // A string of little flags, for a place where everything is a game.
  one('pennants', (P) => {
    const sag = (x) => 0.64 - 0.13 * (1 - (2 * x) ** 2), flag = (x, y, z) => { const i = cl(Math.round((x + 0.36) / 0.18), 0, 4), c = -0.36 + i * 0.18, top = sag(c), t = top - y; return 0.8 * smax(max(abs(x - c) - 0.072 * (1 - cl(t / 0.19)) - 0.006, -t - 0.005), abs(z - 0.065 - 0.012 * sin(t * 22 + i)) - 0.017, 0.016); };
    const COLOURS = [0xe0a83a, 0xf4ecd8, 0xd8604c, 0x6aa85a, 0xf4ecd8]; P.add(0xf4ecd8, [-0.46, 0.27, 0.01, 0.46, 0.66, 0.11], flag, { paint: (x) => COLOURS[cl(Math.round((x + 0.36) / 0.18), 0, 4)], melt: 0.02, detail: 48 });
    P.add(0x5a4636, [-0.53, 0.46, 0.01, 0.53, 0.72, 0.12], join(0.01, roll(Array.from({ length: 7 }, (_, i) => { const x = -0.49 + i * 0.163; return [x, sag(x), 0.06, 0.02]; })), both(press([0.47, 0.64, 0.05], [0, 0, 1], 0.045, 0.04))), { melt: 0.02 });
  }),
];
// Worked out once for each set of leaves, not for each point.
const kept = new WeakMap(), LEAVES = (list, leaf) => { if (!kept.has(list)) kept.set(list, list.map((l) => leaf(...l))); return kept.get(list); };
