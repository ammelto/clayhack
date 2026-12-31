// The town of the gnomes, dug and patted out of the earth as the Mines are: fat slumped walls, and roofs like the hats of those who live there. Their well, their market and their lamps are
// lent to other places too (WORLDS in view/diorama.js).
import { IRON, WOOD } from '../form/ornament.js';
import { at, ball, bit, disc, hoop, lathe, less, many, pair, point, put, rock, rod, round, slab, string } from '../form/bits.js';
import { DARK, LIT, PALE, SHADE, TILE, arch, door, drawn, footed, glazed, hat, laid, luck, one, pane, plain, shingles, square, wall } from '../form/house.js';
import { PI, TAU, abs, cos, max, min, saw, sin, sm, smax } from '../form/shapes.js';

const RED = 0xc8503c, BLUE = 0x4a78b8, YELLOW = 0xe0a83a, GREEN = 0x5f8f42;
const chimney = (x, z, y0, y1, r = 0.055) => [rod([x, y0, z], [x * 1.08, y1, z * 1.08], r, r * 1.05), hoop(x * 1.08, y1, z * 1.08, r, 0.026)];

// ---- homes ----
// A ball of clay, thumbed hollow and sat down on the slab, under a hat that is too big for it. Every one wears it another way.
const hut = (color, h, to, lean) => (P) => {
  put(P, PALE, [drawn(footed(lathe([[-0.04, 0.33], [0.05, 0.39], [0.16, 0.37], [0.28, 0.31], [0.38, 0.24]], { safe: 0.9 })), 9, 0.022), ...chimney(-0.24 * lean, -0.17, 0.3, 0.63)], { k: 0.03, detail: 42, melt: 0.03 });
  put(P, color, hat(0.31, h, to, 0.3, { brim: 0.062 }), { detail: 42, melt: 0.03 });
  door(P, [0, 0, 0.355], 0.082, 0.12, { knob: lean }); pane(P, [[0.235, 0.17, 0.285, 0.68], [-0.235, 0.17, 0.285, -0.68]], 0.055);
};
// Two storeys, the upper one leaning out over the street, with beams pressed into its front.
const house = (color, to, s) => (P) => {
  put(P, PALE, [slab(0, 0.17, 0, 0.235, 0.19, 0.2, 0.07), slab(0, 0.46, 0.02, 0.265, 0.15, 0.235, 0.07), ...chimney(-0.19 * s, -0.14, 0.55, 0.88, 0.05)], { k: 0.02, detail: 42, melt: 0.03 });
  put(P, WOOD, [slab(0, 0.335, 0.03, 0.275, 0.032, 0.235, 0.025), ...pair((k) => [rod([k * 0.215, 0.35, 0.243], [k * 0.215, 0.6, 0.243], 0.029), rod([k * 0.19, 0.37, 0.252], [k * 0.1, 0.57, 0.252], 0.022)])], { k: 0.01, detail: 48 });
  put(P, color, hat(0.29, 0.5, to, 0.575, { brim: 0.055 }), { detail: 42, melt: 0.03 });
  door(P, [-0.085 * s, 0, 0.2], 0.068, 0.115, { knob: s }); pane(P, [[0, 0.475, 0.262], [0.12 * s, 0.18, 0.2], [0.262, 0.47, 0.02, PI / 2], [-0.262, 0.47, 0.02, -PI / 2]], 0.05);
};

// ---- the hall of the gnomes: a long house with a swayback ----
const LONG = 0.66, DEEP = 0.38, ridge = (x) => 0.29 + 0.15 * (abs(x) / LONG) ** 2.6, slope = (x, v) => ridge(x) - 0.31 * (v / DEEP) ** 1.25;
const gable = (s) => bit((x, y, z) => 0.8 * smax(max(abs(x - s * 0.55) - 0.045, -y - 0.02), max(abs(z) - 0.3, y - 0.31 - slope(0.55, abs(z))), 0.03), s * 0.55 - 0.045, -0.02, -0.3, s * 0.55 + 0.045, 0.72, 0.3);
export default [
  one('hut-red', hut(RED, 0.6, [0.17, 0.02], 1)), one('hut-blue', hut(BLUE, 0.6, [-0.1, 0.1], -1)), one('hut-yellow', hut(YELLOW, 0.52, [-0.2, 0.03], -1)),
  one('townhouse-red', house(RED, [0.15, 0.04], 1)), one('townhouse-blue', house(BLUE, [-0.14, 0.05], -1)), one('townhouse-yellow', house(YELLOW, [0.1, 0.1], 1)), one('townhouse-green', house(GREEN, [-0.09, 0.11], -1)),
  one('hall', (P) => {
    put(P, PALE, [laid(slab(0, 0.18, 0, 0.58, 0.2, 0.3, 0.06), square(0.58, 0.3), { h: 0.19, w: 0.29, edge: 0.08, deep: 0.028 }), gable(1), gable(-1), slab(0, 0.03, 0, 0.62, 0.035, 0.345, 0.03)], { k: 0.03, detail: 38, melt: 0.03 });
    put(P, WOOD, [-0.52, 0.02, 0.52].map((x) => rod([x, 0.02, 0.315], [x, 0.36, 0.3], 0.036)), { detail: 46 }); door(P, [-0.25, 0.04, 0.3], 0.095, 0.13); pane(P, [[0.27, 0.21, 0.3]], 0.075); pane(P, [[0.6, 0.38, 0, PI / 2], [-0.6, 0.38, 0, -PI / 2]], 0.075);
  }),
  // Big shingles, sagging in the middle, and a beam end curled up at each gable.
  one('hall-roof', (P) => {
    put(P, RED, bit((x, y, z) => { const v = abs(z), top = slope(x, v) + 1.1 * shingles(v * 1.28 + 0.03, x, 0.13, 0.19, 0.028) * min(1, v / 0.05); return 0.66 * smax(max(y - top, top - 0.1 - y - 0.12 * sm(0.3, 0.05, v)), max(abs(x) - LONG, v - DEEP), 0.02); }, -LONG, -0.06, -DEEP, LONG, 0.47, DEEP), { detail: 40, melt: 0.03 });
    put(P, 0x8a3428, [string([[-0.79, 0.53, 0, 0.034], [-0.68, 0.475, 0, 0.05], [-0.35, 0.345, 0, 0.05], [0, 0.315, 0, 0.05], [0.35, 0.345, 0, 0.05], [0.68, 0.475, 0, 0.05], [0.79, 0.53, 0, 0.034]], 24), ball(0.785, 0.55, 0, 0.05), ball(-0.785, 0.55, 0, 0.05)], { k: 0.02, detail: 44, melt: 0.03 });
  }, plain),
  one('stack', (P) => { put(P, PALE, [laid(slab(0, 0.24, 0, 0.115, 0.26, 0.115, 0.03), square(0.115), { h: 0.12, w: 0.23, edge: 0.04, deep: 0.022 }), slab(0, 0.5, 0, 0.145, 0.032, 0.145, 0.025)], { detail: 46 }); put(P, TILE, [rod([0, 0.51, 0], [0, 0.585, 0], 0.062, 0.054), hoop(0, 0.59, 0, 0.055, 0.026)], { detail: 48 }); }),
  // What makes a city of it: everybody can see how late it is.
  one('clock-tower', (P) => {
    const w = 0.2; put(P, PALE, [laid(bit((x, y, z) => { const r = w + 0.05 * (1 - y / 0.95) ** 2; return 0.9 * smax(max(abs(x), abs(z)) - r, y - 0.98, 0.04); }, -0.26, -0.02, -0.26, 0.26, 0.98, 0.26), square(0.215), { h: 0.165, w: 0.287, edge: 0.06, deep: 0.026, from: 0.03 }), slab(0, 1.12, 0, 0.25, 0.185, 0.25, 0.05), slab(0, 0.955, 0, 0.285, 0.035, 0.285, 0.03)], { k: 0.02, detail: 38, melt: 0.03 });
    put(P, 0xfff4e4, at(disc(0, 0, 0, 0.158, 0.03, 0.02), [0, 1.135, 0.25], { x: PI / 2 }), { detail: 46 }); put(P, WOOD, at(hoop(0, 0, 0, 0.165, 0.027), [0, 1.135, 0.268], { x: PI / 2 }), { detail: 46 });
    put(P, DARK, [rod([0, 1.135, 0.285], [0.002, 1.235, 0.285], 0.017), rod([0, 1.135, 0.285], [0.075, 1.1, 0.285], 0.02)], { detail: 60, melt: 0.008 }); put(P, RED, hat(0.29, 0.56, [0.15, 0.05], 1.27, { brim: 0.055, fat: 0.6 }), { detail: 40, melt: 0.03 });
    door(P, [0, 0, 0.235], 0.075, 0.13); pane(P, [[0, 0.6, 0.212]], 0.052);
  }),

  // ---- the mine ----
  // Posts set over the shaft, and the wheel that winds up what was dug.
  one('headframe', (P) => {
    const foot = (s, t) => rod([s * 0.52, 0.02, t * 0.34], [s * 0.1, 0.87, t * 0.16], 0.052, 0.044);
    put(P, PALE, [...round(9, (c, s, i) => rock(c * 0.31, 0.06, s * 0.27, 0.115 + 0.02 * luck(i), i)), rock(-0.72, 0.09, 0.05, 0.17, 3), rock(-0.68, 0.07, 0.27, 0.12, 8), rock(0.7, 0.08, -0.12, 0.15, 5)], { k: 0.03, detail: 38, melt: 0.03 });
    put(P, WOOD, [...pair((s) => pair((t) => foot(s, t))), ...pair((t) => [rod([-0.33, 0.42, t * 0.256], [0.33, 0.42, t * 0.256], 0.036), rod([-0.13, 0.86, t * 0.165], [0.13, 0.86, t * 0.165], 0.045)]), rod([0, 0.83, -0.2], [0, 0.83, 0.2], 0.036)], { k: 0.014, detail: 42 });
    put(P, IRON, [at(hoop(0, 0, 0, 0.145, 0.03), [0, 0.83, 0], { x: PI / 2 }), ...many(3, (i) => rod([-0.13 * cos((i * PI) / 3), 0.83 - 0.13 * sin((i * PI) / 3), 0], [0.13 * cos((i * PI) / 3), 0.83 + 0.13 * sin((i * PI) / 3), 0], 0.02))], { k: 0.012, detail: 50, shine: 0.5 });
    put(P, 0x2a1f1e, disc(0, 0.05, 0, 0.26, 0.022), { detail: 36 }); put(P, SHADE, rod([0.145, 0.8, 0], [0.145, 0.33, 0], 0.021), { detail: 50, melt: 0.01 }); put(P, 0x8a5a3c, [lathe([[0.19, 0.062], [0.27, 0.088], [0.35, 0.095]], { x: 0.145 })], { detail: 50 });
  }),
  // Tipped out in a heap, with a glint in it.
  one('ore', (P) => {
    put(P, PALE, [rock(0, 0.12, 0, 0.21, 1), rock(0.245, 0.08, 0.07, 0.145, 2), rock(-0.24, 0.085, 0.06, 0.16, 3), rock(0.05, 0.07, 0.26, 0.135, 4), rock(-0.06, 0.08, -0.24, 0.15, 5)], { k: 0.016, detail: 42 });
    put(P, 0x6fd0d8, [point([0.03, 0.22, 0.02], [0.07, 0.42, 0.05], 0.066), point([-0.2, 0.15, 0.12], [-0.25, 0.31, 0.2], 0.052), point([0.24, 0.13, 0.13], [0.31, 0.27, 0.2], 0.046)], { detail: 52, shine: 0.8 });
  }),
  // The way in, held up by two posts and a beam, and rails that come out of it.
  one('cave', (P) => {
    const hill = [rock(0, 0.2, -0.2, 0.66, 21, 1.05), rock(-0.52, 0.12, 0, 0.36, 22, 1.1), rock(0.54, 0.14, -0.04, 0.35, 23, 1.2)];
    put(P, PALE, footed(less(0.03, { f: (...p) => min(hill[0].f(...p), hill[1].f(...p), hill[2].f(...p)), b: [-0.9, 0, -0.86, 0.9, 0.92, 0.46] }, at(arch(0.19, 0.24, 0.5), [0, 0, 0.35]))), { detail: 30, melt: 0.03 });
    put(P, 0x2a1f1e, slab(0, 0.2, -0.04, 0.23, 0.24, 0.06), { detail: 30, melt: 0.01 }); put(P, WOOD, [...pair((s) => rod([s * 0.225, 0, 0.42], [s * 0.21, 0.42, 0.41], 0.05, 0.046)), rod([-0.33, 0.44, 0.42], [0.33, 0.45, 0.42], 0.056), ...many(3, (i) => slab(0, 0.016, 0.2 + i * 0.17, 0.16, 0.018, 0.036))], { k: 0.01, detail: 40 });
    put(P, IRON, pair((s) => rod([s * 0.09, 0.048, 0.08], [s * 0.09, 0.048, 0.62], 0.022)), { detail: 42, shine: 0.5 }); put(P, LIT, ball(0.225, 0.31, 0.48, 0.046), { detail: 50 });
  }),
  ...[false, true].map((laden) => one(laden ? 'track-cart' : 'track', (P) => {
    put(P, WOOD, pair((s) => slab(s * 0.13, 0.018, 0, 0.046, 0.02, 0.185, 0.015)), { detail: 40 }); put(P, IRON, pair((s) => slab(0, 0.05, s * 0.1, 0.275, 0.02, 0.022, 0.012)), { detail: 42, melt: 0.01, shine: 0.5 });
    if (!laden) return;
    put(P, 0x8a5a3c, less(0.02, bit((x, y, z) => { const q = 0.06 * (y - 0.13); return 0.95 * smax(max(abs(x) - 0.19 - q, abs(z) - 0.135 - q), abs(y - 0.25) - 0.125, 0.03); }, -0.21, 0.125, -0.155, 0.21, 0.375, 0.155), slab(0, 0.37, 0, 0.16, 0.12, 0.11)), { detail: 44 });
    put(P, IRON, [...pair((s) => pair((t) => at(disc(0, 0, 0, 0.066, 0.026, 0.015), [s * 0.12, 0.125, t * 0.13], { x: PI / 2 }))), ...pair((t) => rod([-0.2, 0.37, t * 0.145], [0.2, 0.37, t * 0.145], 0.021))], { detail: 44, melt: 0.01, shine: 0.5 });
    put(P, SHADE, [rock(-0.08, 0.35, 0.01, 0.085, 2), rock(0.07, 0.36, -0.02, 0.09, 4)], { detail: 44 }); put(P, 0x6fd0d8, point([0.02, 0.37, 0.04], [0.03, 0.48, 0.07], 0.045), { detail: 54, shine: 0.8 });
  }, plain)),

  // ---- what a town has besides, here and elsewhere ----
  glazed(one('well', (P) => {
    put(P, PALE, less(0.02, wall(lathe([[-0.02, 0.215], [0.1, 0.225], [0.22, 0.21]], { k: 0.04 }), 0.21, 7, { h: 0.12, edge: 0.045, deep: 0.026, from: -0.01 }), disc(0, 0.2, 0, 0.135, 0.13)), { detail: 48 }); put(P, 0x3f7fb0, disc(0, 0.1, 0, 0.15, 0.03), { detail: 40, melt: 0.01, shine: 1 });
    put(P, WOOD, [...pair((s) => rod([s * 0.185, 0.1, 0], [s * 0.185, 0.46, 0], 0.031)), rod([-0.2, 0.37, 0], [0.2, 0.37, 0], 0.026)], { k: 0.014, detail: 48 }); put(P, 0x8a5a3c, [rod([0, 0.37, 0], [0, 0.29, 0], 0.018), lathe([[0.2, 0.04], [0.3, 0.056]], { k: 0.014 })], { detail: 54 });
    put(P, TILE, bit((x, y, z) => { const v = abs(z), t = 0.6 - 0.86 * v + shingles(v * 1.3 + 0.03, x + 0.07, 0.11, 0.14, 0.02) * min(1, v / 0.04); return 0.7 * smax(max(y - t, t - 0.075 - y), max(abs(x) - 0.26, v - 0.19), 0.015); }, -0.26, 0.38, -0.19, 0.26, 0.62, 0.19), { detail: 48 });
  }), 1),
  // A striped cloth over a counter, with its front edge hanging in tongues, and what is for sale lying out before it.
  one('market', (P) => {
    const cloth = (n) => bit((x, y, z) => { const v = z + 0.045, top = 0.455 - 0.3 * v, hang = 0.055 * cos(((x / 0.136 + 0.5) % 1) * TAU + PI) * sm(0.12, 0.19, v), mine = 0.068 - abs(saw(x / 0.272 + 0.5 * n) - 0.5) * 0.272; return 0.8 * smax(max(y - top, top - 0.05 - max(0, hang) - y), max(abs(x) - 0.34, abs(v) - 0.2, -mine), 0.014); }, -0.34, 0.3, -0.245, 0.34, 0.54, 0.155);
    put(P, PALE, [slab(0, 0.11, 0.07, 0.29, 0.125, 0.155, 0.04)], { detail: 44 }); put(P, 0xd8402f, cloth(1), { detail: 48 }); put(P, 0xfff4e4, cloth(0), { detail: 48 });
    P.trim(WOOD, pair((s) => [rod([s * 0.285, 0, -0.18], [s * 0.285, 0.46, -0.18], 0.03), rod([s * 0.285, 0, 0.09], [s * 0.285, 0.37, 0.09], 0.03)]));
    P.trim(0xe8953a, [-0.2, -0.09, 0.02].map((x, i) => ball(x, 0.265, 0.165 + 0.012 * (i % 2), 0.055))); P.trim(0x7aa840, [0.13, 0.225].map((x) => ball(x, 0.262, 0.17, 0.05)));
  }),
  // Two fat towers with hats on, and the way in between them.
  one('gate', (P) => {
    put(P, PALE, [less(0.02, laid(slab(0, 0.3, 0, 0.4, 0.32, 0.115, 0.035), square(0.4, 0.115), { h: 0.16, w: 0.258, edge: 0.055, deep: 0.026, from: -0.02 }), arch(0.165, 0.24, 0.3)), ...pair((s) => wall(lathe([[-0.02, 0.165], [0.1, 0.15], [0.4, 0.135], [0.7, 0.14]], { x: s * 0.405, k: 0.03 }), 0.14, 4, { h: 0.16, edge: 0.055, deep: 0.024, from: -0.02 })), ...many(3, (i) => slab(-0.15 + i * 0.15, 0.645, 0, 0.05, 0.055, 0.105, 0.03))], { k: 0.012, detail: 42, melt: 0.03 });
    put(P, SHADE, at(string([[-0.185, 0, 0, 0.038], [-0.185, 0.24, 0, 0.038], [-0.13, 0.37, 0, 0.038], [0, 0.425, 0, 0.038], [0.13, 0.37, 0, 0.038], [0.185, 0.24, 0, 0.038], [0.185, 0, 0, 0.038]], 20), [0, 0, 0.115]), { detail: 44 }); put(P, TILE, pair((s) => spireAt(s * 0.405)), { detail: 46, melt: 0.03 });
  }),
  // A road, pressed in stone by stone with the ball of the thumb.
  one('cobbles', (P) => put(P, PALE, [[-0.15, -0.09, 0.1], [0.06, -0.11, 0.085], [0.21, 0.01, 0.075], [-0.05, 0.08, 0.1], [0.13, 0.13, 0.066], [-0.21, 0.08, 0.05]].map(([x, z, r], i) => at(ball(0, 0, 0, r * 1.12, 0.045, r * 0.94), [x, 0.008, z], { y: i })), { k: 0.004, detail: 44 })),
  one('lamp', (P) => { put(P, SHADE, [disc(0, 0.022, 0, 0.07, 0.026), string([[0, 0.02, 0, 0.038], [0.006, 0.18, 0, 0.028], [0, 0.35, 0, 0.032]], 8), hoop(0, 0.345, 0, 0.034, 0.02)], { k: 0.02, detail: 54 }); put(P, LIT, ball(0, 0.405, 0, 0.058, 0.056, 0.058), { detail: 54, melt: 0.01, shine: 0.6 }); put(P, DARK, [lathe([[0.432, 0.076], [0.452, 0.07], [0.47, 0.034], [0.505, 0.018]], { k: 0.01 })], { detail: 56 }); }),
  // Pickets, each pinched to a point, and one long roll that holds them together.
  one('fence', (P) => { const spot = (i, n = 6) => { const a = -0.8 + (i * 1.6) / n; return [sin(a) * 0.92, cos(a) * 0.92 - 0.79]; }; put(P, PALE, [...many(7, (i) => { const [x, z] = spot(i), h = 0.19 + 0.03 * luck(i, 2); return [rod([x, 0, z], [x, h, z], 0.043, 0.04), point([x, h, z], [x, h + 0.085, z], 0.042, { flat: 0.8 })]; }), string(many(9, (i) => { const [x, z] = spot(i, 8); return [[x, 0.13, z, 0.029]]; }), 24)], { k: 0.014, detail: 46 }); }),
];
function spireAt(x) { const cap = hat(0.155, 0.31, [0.045 * Math.sign(x), 0.02], 0.68, { brim: 0.032, fat: 0.66 }); return at(cap, [x, 0, 0]); }
