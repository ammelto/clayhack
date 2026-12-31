// The Archeologist's dig. Their one thing is the stair of the sun: whatever comes out of the ground there has steps, or a face as big as a house.
import { IRON, WOOD } from '../form/ornament.js';
import { as1, at, ball, bit, disc, hoop, lathe, less, many, pair, point, put, rock, rod, round, slab, string } from '../form/bits.js';
import { DARK, arch, door, footed, laid, leaves, pane, rows, square, worn } from '../form/house.js';
import { GOLD, LIT, flag, gable, own } from '../form/village.js';
import { PI, abs, cos, hypot, max, min, sin, smax } from '../form/shapes.js';

const SAND = 0xcfae72, PALE = 0xe6d3a3, EARTH = 0x9a6a44, JADE = 0x4f9a82, CANVAS = 0xe8dcc0;
const tier = (y, w, h) => laid(slab(0, y + h / 2, 0, w, h / 2 + 0.01, w, 0.025), square(w), { h, w: 0.2, edge: 0.045, deep: 0.02, from: y });
const stair = (n, y0, w0, h, in_, wide) => many(n * 2, (i) => { const y = y0 + (i + 0.5) * h * 0.5, z = w0 - (i * in_) / 2; return slab(0, y / 2, z, wide, y / 2 + 0.012, in_ * 0.42 + 0.03, 0.014); });
const sun = (y, z, r) => [at(disc(0, 0, 0, r, 0.045, 0.03), [0, y, z], { x: PI / 2 }), ...round(10, (c, s) => point([c * r * 0.8, y + s * r * 0.8, z], [c * r * 1.5, y + s * r * 1.5, z], r * 0.3, { flat: 0.9, side: [0, 0, 1] }))];
export default [
  // A ridge tent of the expedition, pegged out, with one flap tied back.
  own('dig-tent', (P) => {
    put(P, CANVAS, less(0.02, gable(0.42, 0.06, 0.44, 0.36, { t: 0.08, tile: null, sag: 0.05, flip: true }), at(arch(0.1, 0.12, 0.2, { point: 0.8 }), [0, 0, 0.4])), { k: 0.02, detail: 42, melt: 0.03 }); put(P, EARTH, [slab(0, 0.02, 0, 0.44, 0.03, 0.47, 0.02), slab(0, 0.13, 0.2, 0.13, 0.14, 0.05)], { detail: 40 });
    P.trim(WOOD, [rod([0, 0.02, 0.44], [0, 0.56, 0.44], 0.026), rod([0, 0.02, -0.44], [0, 0.56, -0.44], 0.026), ball(0, 0.57, 0.44, 0.036)]); P.trim(LIT, ball(0.17, 0.12, 0.46, 0.05)); P.trim(IRON, [disc(0.17, 0.06, 0.46, 0.05, 0.02), disc(0.17, 0.18, 0.46, 0.045, 0.02)]);
  }),
  // Mud brick, a room on a room, with the ends of its beams coming through, and a ladder up to the roof.
  own('dig-house', (P) => {
    put(P, SAND, [slab(0, 0.24, 0, 0.36, 0.26, 0.31, 0.05), slab(-0.08, 0.65, -0.05, 0.24, 0.2, 0.21, 0.045), slab(0, 0.5, 0, 0.375, 0.035, 0.325, 0.02), slab(-0.08, 0.85, -0.05, 0.255, 0.035, 0.225, 0.02)], { k: 0.03, detail: 40, melt: 0.03 });
    P.trim(WOOD, [...many(4, (i) => rod([-0.25 + i * 0.165, 0.42, 0.28], [-0.25 + i * 0.165, 0.42, 0.37], 0.027)), ...pair((s) => rod([0.24 + s * 0.055, 0.02, 0.42], [0.24 + s * 0.05, 0.62, 0.3], 0.02)), ...many(5, (i) => rod([0.185, 0.1 + i * 0.105, 0.405 - i * 0.021], [0.295, 0.1 + i * 0.105, 0.405 - i * 0.021], 0.017))]);
    door(P, [-0.12, 0, 0.31], 0.075, 0.15, { color: JADE, frame: PALE }); pane(P, [[-0.08, 0.67, 0.16], [0.36, 0.27, 0, PI / 2]], 0.05);
  }),
  // A stone with somebody's face on it, up to its neck in the ground still.
  own('dig-stele', (P) => {
    put(P, SAND, [worn(slab(0, 0.32, 0, 0.2, 0.36, 0.115, 0.05), (x, y, z) => (z > 0.05 ? 0.022 * max(0, 1 - abs(max(abs(x), abs(y - 0.34) * 0.62) - 0.165) / 0.022) : 0)), ball(0, 0.32, 0.115, 0.03, 0.065, 0.045), rod([-0.12, 0.43, 0.115], [0.12, 0.43, 0.115], 0.024), at(ball(0, 0, 0, 0.09, 0.024, 0.03), [0, 0.2, 0.115])], { k: 0.02, detail: 50 }); put(P, JADE, pair((s) => ball(s * 0.08, 0.37, 0.118, 0.034, 0.026, 0.024)), { detail: 56, shine: 0.5 });
    put(P, EARTH, footed(as1(0.05, ball(0, 0, 0, 0.34, 0.11, 0.26), ball(0.24, 0.02, 0.12, 0.13, 0.1, 0.12))), { detail: 42 }); P.trim(WOOD, rod([0.27, 0.06, 0.16], [0.36, 0.42, 0.14], 0.021)); P.trim(IRON, at(slab(0, 0, 0, 0.055, 0.075, 0.018), [0.262, 0.11, 0.165], { z: -0.24 }));
  }),
  // A trench, cut square, with a string round it and what they have found at the bottom.
  own('dig-trench', (P) => {
    put(P, EARTH, less(0.02, slab(0, 0.055, 0, 0.62, 0.075, 0.46, 0.03), slab(-0.09, 0.12, 0.03, 0.42, 0.085, 0.3, 0.02), slab(0.36, 0.13, 0.03, 0.1, 0.05, 0.16, 0.02)), { detail: 34, melt: 0.03 }); put(P, SAND, [slab(-0.24, 0.05, -0.12, 0.15, 0.05, 0.1), slab(-0.31, 0.11, -0.16, 0.08, 0.045, 0.06)], { detail: 44 });
    P.trim(0xb8694a, [lathe([[0.02, 0.05], [0.09, 0.085], [0.14, 0.05], [0.17, 0.062]], { x: 0.1, z: 0.1 })]); P.trim(0xe9dcc0, [ball(-0.2, 0.07, 0.16, 0.055, 0.045, 0.05), rod([-0.1, 0.06, 0.2], [-0.02, 0.06, 0.24], 0.02)]);
    P.trim(WOOD, pair((s) => pair((t) => rod([s * 0.55, 0.1, t * 0.4], [s * 0.55, 0.23, t * 0.4], 0.024)))); P.trim(0xf4ebde, [...pair((t) => rod([-0.55, 0.2, t * 0.4], [0.55, 0.2, t * 0.4], 0.013)), ...pair((s) => rod([s * 0.55, 0.2, -0.4], [s * 0.55, 0.2, 0.4], 0.013))]);
  }),
  // A head of stone, as big as a house.
  own('dig-head', (P) => {
    put(P, SAND, [ball(0, 0.4, 0, 0.44, 0.46, 0.4), ball(0, 0.38, 0.4, 0.1, 0.12, 0.09), ...pair((s) => [ball(s * 0.075, 0.33, 0.395, 0.06, 0.05, 0.06), ball(s * 0.44, 0.38, 0.03, 0.055, 0.14, 0.09)]), rod([-0.27, 0.56, 0.33], [0.27, 0.56, 0.33], 0.05), at(hoop(0, 0, 0, 0.12, 0.045), [0, 0.175, 0.33], { x: PI / 2 + 0.2 })].map((b, i) => (i === 0 ? footed(b) : b)), { k: 0.045, detail: 34, melt: 0.03 });
    put(P, DARK, pair((s) => ball(s * 0.165, 0.46, 0.345, 0.07, 0.035, 0.03)), { detail: 50 }); put(P, PALE, [bit((x, y, z) => 0.8 * smax(hypot(x / 1.08, (y - 0.4) / 1.12, z / 1.0) - 0.44, max(0.64 - y, -(hypot(x / 1.08, (y - 0.4) / 1.12, z) - 0.36)), 0.02), -0.49, 0.62, -0.46, 0.49, 0.9, 0.46), ...pair((s) => slab(s * 0.42, 0.62, 0.04, 0.05, 0.14, 0.07, 0.03))], { k: 0.02, detail: 36, melt: 0.03 });
    put(P, JADE, [at(disc(0, 0, 0, 0.085, 0.035), [0, 0.71, 0.37], { x: PI / 2 - 0.4 })], { detail: 50, shine: 0.5 }); put(P, EARTH, footed(ball(0, 0, 0, 0.58, 0.075, 0.52)), { detail: 32 });
  }),
  // The pyramid of the sun, with a stair straight up the front of it.
  own('dig-pyramid', (P) => {
    put(P, SAND, many(5, (i) => tier(i * 0.19, 0.6 - i * 0.095, 0.19)), { k: 0.012, detail: 32, melt: 0.03 }); put(P, PALE, [stair(5, 0, 0.665, 0.19, 0.095, 0.12), pair((s) => many(5, (i) => slab(s * 0.155, i * 0.19 + 0.12, 0.61 - i * 0.095, 0.036, 0.13, 0.05, 0.02)))], { k: 0.01, detail: 38 });
    put(P, SAND, less(0.015, slab(0, 1.06, -0.02, 0.19, 0.13, 0.155, 0.025), at(arch(0.07, 0.09, 0.1), [0, 0.95, 0.14])), { detail: 42 }); put(P, JADE, slab(0, 1.2, -0.02, 0.22, 0.035, 0.185, 0.02), { detail: 44, shine: 0.4 }); put(P, GOLD, sun(1.4, -0.02, 0.135), { k: 0.012, detail: 46, shine: 0.6 }); P.trim(DARK, slab(0, 1.03, 0.06, 0.06, 0.075, 0.02));
  }),
  own('palm', (P) => {
    put(P, 0x9a7448, worn(string([[0, -0.02, 0, 0.08], [0.03, 0.2, 0, 0.055], [0.1, 0.46, 0.01, 0.045], [0.12, 0.66, 0.01, 0.045]], 12), (x, y, z) => 0.012 * (0.5 + 0.5 * cos(y * 78))), { detail: 46 });
    put(P, 0x6f9a4a, round(7, (c, s, i) => string([[0.12, 0.67, 0.01, 0.045], [0.12 + c * 0.16, 0.77 + 0.02 * (i % 2), 0.01 + s * 0.16, 0.05], [0.12 + c * 0.3, 0.7, 0.01 + s * 0.3, 0.042], [0.12 + c * 0.37, 0.57 - 0.03 * (i % 2), 0.01 + s * 0.37, 0.022]], 9)), { k: 0.012, detail: 42, own: true }); P.trim(0x8a5a3c, round(3, (c, s) => ball(0.12 + c * 0.055, 0.63, 0.01 + s * 0.055, 0.045)));
  }),
  // A heap of what was dug out, with the spade left in it and a flag so that they find it again.
  own('dig-heap', (P) => { put(P, EARTH, footed(as1(0.06, ball(0, 0, 0, 0.25, 0.17, 0.22), ball(0.17, 0, 0.09, 0.15, 0.1, 0.13), rock(-0.16, 0.05, 0.12, 0.08, 3))), { detail: 44 }); flag(P, -0.06, 0.1, 0.5, -0.02, 0xc8503c, 0.17); P.trim(WOOD, rod([0.1, 0.09, 0.05], [0.19, 0.4, 0.08], 0.021)); P.trim(IRON, at(slab(0, 0, 0, 0.05, 0.06, 0.018), [0.092, 0.11, 0.05], { z: -0.28 })); }),
];

