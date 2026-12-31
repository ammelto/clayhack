// The Barbarian's horde. Their one thing is the sharpened log: it stands round all they have, and the greatest thing they ever drove into the ground is a sword.
import { IRON, WOOD } from '../form/ornament.js';
import { as1, at, ball, bit, disc, hoop, lathe, less, many, pair, point, put, rock, rod, round, slab, string } from '../form/bits.js';
import { DARK, SHADE, arch, footed, luck, worn } from '../form/house.js';
import { BONE, FIRE, GOLD, LIT, gable, own, stakes } from '../form/village.js';
import { PI, TAU, abs, atan2, cos, hypot, max, min, saw, sin, sm, smax } from '../form/shapes.js';

const HIDE = 0xb07a48, PATCH = 0xc99a62, FUR = 0x6e5a4a, STEEL = 0xa9b0b8, LOG = 0x8a6242, STONE = 0x94867a;
// Hides over poles: it hangs in between them.
const tent = (R, H, n = 7, x0 = 0, z0 = 0) => bit((x, y, z) => { const p = x - x0, q = z - z0, a = abs(saw((atan2(p, q) / TAU) * n + 0.5) - 0.5) * 2, r = R * max(0, 1 - y / H) ** 0.92 + 0.02 + 0.03 * a * sm(H, H * 0.3, y); return 0.8 * smax(hypot(p, q) - r, max(-y, y - H * 0.94), 0.02); }, x0 - R - 0.05, 0, z0 - R - 0.05, x0 + R + 0.05, H, z0 + R + 0.05);
const poles = (H, n, r, x = 0, z = 0) => round(n, (c, s) => rod([x + c * 0.045, H * 0.84, z + s * 0.045], [x - c * r, H * 1.12, z - s * r], 0.022, 0.018), 0.4);
const mouth = (y, z, w, h) => at(arch(w, h, 0.03, { point: 0.9 }), [0, y, z], { x: -0.42 });
const horn = (a, b, c, r) => string([[...a, r], [...b, r * 0.75], [...c, r * 0.28]], 8);
export default [
  own('horde-tent', (P) => {
    put(P, HIDE, tent(0.4, 0.95), { detail: 40, melt: 0.03 }); put(P, DARK, mouth(0.02, 0.36, 0.1, 0.16), { detail: 46 }); P.trim(WOOD, poles(0.95, 5, 0.1));
    P.trim(PATCH, [at(slab(0, 0, 0, 0.085, 0.075, 0.045), [0.18, 0.34, 0.18], { y: 0.78, x: -0.4 }), at(slab(0, 0, 0, 0.07, 0.06, 0.045), [-0.18, 0.42, 0.12], { y: -0.98, x: -0.4 })]); P.trim(STONE, round(9, (c, s, i) => rock(c * 0.42, 0.03, s * 0.42, 0.05, i), 0.5).filter((_, i) => i !== 1));
  }),
  // A long hut of logs under a hide, with a pair of horns over the way in.
  own('horde-hut', (P) => {
    put(P, LOG, [...many(3, (i) => pair((s) => rod([s * 0.27, 0.07 + i * 0.105, -0.4], [s * 0.27, 0.07 + i * 0.105, 0.4], 0.056))), ...many(3, (i) => rod([-0.35, 0.07 + i * 0.105, -0.34], [0.35, 0.07 + i * 0.105, -0.34], 0.056)), ...many(3, (i) => pair((s) => rod([s * 0.35, 0.07 + i * 0.105, 0.34], [s * 0.12, 0.07 + i * 0.105, 0.34], 0.056)))], { k: 0.012, detail: 38 });
    put(P, HIDE, gable(0.45, 0.33, 0.28, 0.4, { flip: true, tile: null, sag: 0.04, t: 0.04 }), { detail: 40, melt: 0.03 }); put(P, DARK, slab(0, 0.17, 0.3, 0.14, 0.18, 0.03), { detail: 40 });
    P.trim(BONE, [...pair((s) => horn([s * 0.03, 0.55, 0.45], [s * 0.17, 0.57, 0.46], [s * 0.21, 0.74, 0.46], 0.043)), ball(0, 0.54, 0.45, 0.062, 0.075, 0.05)]); P.trim(DARK, pair((s) => ball(s * 0.026, 0.55, 0.495, 0.016)));
  }),
  // A post with a horned skull on it, and two axes nobody has asked for yet.
  own('horde-post', (P) => {
    put(P, LOG, [rod([0, 0, 0], [0, 0.62, 0], 0.055, 0.046), rod([-0.2, 0.4, 0.02], [0.2, 0.4, 0.02], 0.03)], { k: 0.014, detail: 46 }); put(P, BONE, [ball(0, 0.68, 0.04, 0.105, 0.1, 0.1), ball(0, 0.59, 0.11, 0.055, 0.075, 0.055), ...pair((s) => horn([s * 0.08, 0.71, 0.03], [s * 0.22, 0.73, 0.03], [s * 0.26, 0.92, 0.04], 0.042))], { k: 0.025, detail: 50 }); P.trim(DARK, pair((s) => ball(s * 0.045, 0.675, 0.125, 0.026)));
    put(P, FUR, footed(as1(0.03, ...round(7, (c, s, i) => rock(c * 0.13, 0.04, s * 0.13, 0.075, i)))), { detail: 42 }); P.trim(0xc8503c, [rod([-0.14, 0.4, 0.03], [-0.15, 0.2, 0.04], 0.03, 0.018), rod([0.13, 0.4, 0.03], [0.15, 0.17, 0.04], 0.03, 0.018)]);
  }),
  // A fire with something on the spit.
  own('horde-fire', (P) => {
    put(P, STONE, round(11, (c, s, i) => footed(rock(c * 0.42, 0.055, s * 0.42, 0.105, i))), { k: 0.01, detail: 36 }); put(P, 0x4a3c36, disc(0, 0.018, 0, 0.4, 0.03), { detail: 34 }); P.trim(LOG, round(5, (c, s) => rod([c * 0.25, 0.05, s * 0.25], [-c * 0.05, 0.12, -s * 0.05], 0.042)));
    P.trim(FIRE, [[0, 0.02, 0.09, 0.3], [0.09, 0.05, 0.065, 0.2], [-0.09, -0.02, 0.07, 0.23]].map(([x, z, r, h]) => point([x, 0.08, z], [x, h, z], r, { flat: 1 }))); P.trim(WOOD, [...pair((s) => rod([s * 0.52, 0, 0], [s * 0.52, 0.34, 0], 0.03)), rod([-0.57, 0.33, 0], [0.57, 0.33, 0], 0.021)]); P.trim(0x9a5230, [ball(0, 0.33, 0, 0.16, 0.08, 0.08), ball(0.15, 0.34, 0, 0.05)]);
  }),
  // Where the warlord sleeps: two tops, and tusks to walk in between.
  own('horde-lodge', (P) => {
    put(P, HIDE, [tent(0.4, 0.95, 7, -0.2, -0.02), tent(0.36, 0.82, 6, 0.25, 0.02), footed(ball(0, 0, 0, 0.56, 0.32, 0.36))], { k: 0.09, detail: 34, melt: 0.03 }); put(P, DARK, at(arch(0.12, 0.17, 0.05, { point: 0.8 }), [0, 0, 0.34], { x: -0.3 }), { detail: 40 }); P.trim(WOOD, [...poles(0.95, 5, 0.1, -0.2, -0.02), ...poles(0.82, 4, 0.09, 0.25, 0.02)]);
    put(P, BONE, pair((s) => string([[s * 0.23, 0, 0.43, 0.055], [s * 0.27, 0.22, 0.47, 0.05], [s * 0.19, 0.42, 0.46, 0.038], [s * 0.05, 0.52, 0.44, 0.022]], 10)), { detail: 44 }); put(P, PATCH, [at(slab(0, 0, 0, 0.09, 0.08, 0.05), [-0.3, 0.44, 0.17], { x: -0.4 }), at(slab(0, 0, 0, 0.08, 0.065, 0.05), [0.32, 0.38, 0.195], { x: -0.4, y: 0.2 })], { detail: 46 });
  }),
  // The sword of the first of them all, driven into the ground up to where nobody can pull it out.
  own('horde-sword', (P) => {
    put(P, STONE, footed(as1(0.08, rock(0, 0.05, 0, 0.36, 2), rock(-0.23, 0.02, 0.12, 0.2, 5), rock(0.25, 0.02, 0.08, 0.2, 8), rock(0.03, 0.02, -0.25, 0.2, 3))), { detail: 34, melt: 0.03 });
    put(P, STEEL, bit((x, y, z) => { const w = 0.115 - 0.02 * sm(1.0, 0.2, y); return 0.85 * smax(abs(x) - w, max(abs(z) - 0.05 * (1 - 0.75 * sm(0.03, w, abs(x))) + 0.014 * sm(0.03, 0.012, abs(x)), abs(y - 0.6) - 0.5), 0.012); }, -0.13, 0.1, -0.06, 0.13, 1.1, 0.06), { detail: 44, shine: 0.7 });
    put(P, GOLD, [string([[-0.29, 1.15, 0, 0.042], [-0.14, 1.1, 0, 0.055], [0, 1.1, 0, 0.066], [0.14, 1.1, 0, 0.055], [0.29, 1.15, 0, 0.042]], 14), ball(0, 1.45, 0, 0.082)], { detail: 44, shine: 0.6 }); put(P, 0x6a3f2c, worn(rod([0, 1.12, 0], [0, 1.42, 0], 0.046), (x, y, z) => 0.012 * (0.5 + 0.5 * cos(y * 90 + atan2(x, z)))), { detail: 50 });
    put(P, LOG, stakes(many(15, (i) => { const a = ((i + 1.5) / 17) * TAU; return [[sin(a) * 0.52, cos(a) * 0.52, 0.32 + 0.07 * luck(i, 4), sin(a) * 0.05, cos(a) * 0.05]]; }), 0.055), { k: 0.012, detail: 34 });
  }),
  own('horde-stakes', (P) => put(P, LOG, [...stakes([[-0.22, 0.02, 0.5, -0.06, 0.05], [-0.09, -0.02, 0.62, -0.03, 0.06], [0.05, 0.02, 0.55, 0.02, 0.05], [0.18, -0.01, 0.6, 0.05, 0.05]], 0.056), rod([-0.27, 0.27, 0.075], [0.24, 0.29, 0.075], 0.03)], { k: 0.012, detail: 44 })),
  // A hide on a spear.
  own('horde-banner', (P) => { put(P, WOOD, rod([0, 0, 0], [0, 0.76, 0], 0.028), { detail: 50 }); put(P, 0xa8432f, bit((x, y, z) => { const t = (0.68 - y) / 0.36, tail = 0.05 * abs(saw(x / 0.13 + 0.5) - 0.5) * 2; return 0.75 * smax(abs(z - 0.03 - 0.02 * sin(x * 14 + t * 2)) - 0.019, max(abs(x - 0.01) - 0.17 + 0.02 * t, max(y - 0.68, 0.32 + tail - y)), 0.012); }, -0.17, 0.3, -0.02, 0.19, 0.69, 0.08), { detail: 48 }); P.trim(WOOD, rod([-0.18, 0.68, 0.02], [0.2, 0.68, 0.02], 0.022)); P.trim(STEEL, point([0, 0.75, 0], [0, 0.95, 0], 0.045)); P.trim(BONE, [ball(0.01, 0.52, 0.062, 0.05, 0.045, 0.02), rod([-0.06, 0.43, 0.06], [0.08, 0.45, 0.06], 0.017)]); P.trim(STONE, round(5, (c, s, i) => footed(rock(c * 0.07, 0.03, s * 0.07, 0.06, i)))); }),
];
