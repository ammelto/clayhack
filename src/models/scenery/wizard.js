// The Wizard's heath. Their one thing is the hat: every roof is one, too tall and bent at the tip. What stands under it was round when they began.
import { IRON, WOOD } from '../form/ornament.js';
import { as1, at, ball, bit, disc, hoop, lathe, less, many, pair, point, put, rock, rod, round, slab, string } from '../form/bits.js';
import { DARK, arch, door, drawn, footed, hat, laid, leaves, luck, pane, wall, worn } from '../form/house.js';
import { GOLD, LIT, own, star } from '../form/village.js';
import { PI, TAU, abs, atan2, cos, hypot, max, min, saw, sin, sm, smax } from '../form/shapes.js';

const WALL = 0x918aa6, PALE = 0xd6cddd, ROOF = 0x5f4c94, DEEP = 0x433a6c, INK = 0x4b4468, GLOW = 0x9fd8e8, WAX = 0xf2e8d0;
const BLOCK = { h: 0.13, edge: 0.036, deep: 0.02 };
const tower = (r, h, n, o = {}) => laid(lathe([[-0.02, r * 1.2], [0.08, r * 1.06], [h * 0.5, r], [h - 0.1, r * 0.98], [h - 0.04, r * 1.16], [h, r * 1.16]], { k: 0.016, ...o }), (x, z) => atan2(x - (o.x || 0), z - (o.z || 0)) * r, { ...BLOCK, w: (TAU * r) / n });
const moon = (x, y, z, r, turn = 0) => at(less(0.008, at(disc(0, 0, 0, r, r * 0.26, 0.014), [0, 0, 0], { x: PI / 2 }), at(disc(0, 0, 0, r * 0.86, r, 0.01), [r * 0.52, r * 0.18, 0], { x: PI / 2 })), [x, y, z], { y: turn });
const brimmed = (r, h, to, y, x = 0, z = 0, o = {}) => at(hat(r, h, to, 0, { brim: 0.045, fat: 0.6, ...o }), [x, y, z]);
export default [
  // A fat little house under a hat with stars on it.
  own('mage-hut', (P) => {
    put(P, PALE, footed(lathe([[-0.02, 0.36], [0.08, 0.38], [0.2, 0.36], [0.32, 0.31]], { k: 0.03 })), { detail: 40, melt: 0.03 }); put(P, ROOF, brimmed(0.34, 0.62, [0.16, 0.05], 0.3), { detail: 40, melt: 0.03 }); P.trim(GOLD, [star(-0.09, 0.52, 0.265, 0.07, -0.25), star(0.15, 0.62, 0.21, 0.052, 0.35)], { shine: 0.6 });
    door(P, [0, 0, 0.365], 0.085, 0.12, { color: DEEP, frame: WALL }); pane(P, [[0.27, 0.16, 0.245, 0.82], [-0.27, 0.16, 0.245, -0.82]], 0.05, { frame: WALL }); P.trim(WALL, [rod([-0.24, 0.32, -0.16], [-0.3, 0.6, -0.18], 0.046), hoop(-0.3, 0.61, -0.18, 0.046, 0.022)]);
  }),
  // A turret with a moon on it. It is the right one, if you look up at the right time.
  own('mage-turret', (P) => {
    put(P, WALL, tower(0.225, 0.64, 7), { detail: 42, melt: 0.03 }); put(P, ROOF, brimmed(0.27, 0.42, [0.07, 0.02], 0.62, 0, 0, { fat: 0.55 }), { detail: 42, melt: 0.03 }); put(P, GOLD, [moon(0.13, 1.1, 0.03, 0.1), rod([0.085, 0.98, 0.028], [0.1, 1.04, 0.03], 0.022)], { k: 0.01, detail: 56, shine: 0.6 }); door(P, [0, 0, 0.24], 0.075, 0.14, { color: DEEP, frame: PALE }); pane(P, [[0, 0.43, 0.222], [0.2, 0.33, 0.1, 1.1]], 0.05, { frame: PALE });
  }),
  // The planets, on arms of brass.
  own('mage-orrery', (P) => {
    put(P, WALL, lathe([[0, 0.2], [0.06, 0.19], [0.09, 0.09], [0.24, 0.07], [0.28, 0.14], [0.32, 0.14]], { k: 0.014 }), { detail: 46 }); put(P, GOLD, [rod([0, 0.3, 0], [0, 0.6, 0], 0.024), at(hoop(0, 0, 0, 0.27, 0.021), [0, 0.6, 0], { x: 0.35, z: 0.2 }), at(hoop(0, 0, 0, 0.175, 0.019), [0, 0.6, 0], { x: -0.35, z: 0.35 }), rod([0, 0.6, 0], [0.265, 0.545, 0.0], 0.017), rod([0, 0.6, 0], [-0.165, 0.54, 0], 0.017)], { k: 0.01, detail: 50, shine: 0.6 });
    P.trim(LIT, ball(0, 0.6, 0, 0.092), { shine: 0.5 }); P.trim(0xc2554a, ball(0.27, 0.54, 0.0, 0.052)); P.trim(GLOW, ball(-0.165, 0.535, 0.0, 0.045)); P.trim(0x5f9a6a, ball(0.0, 0.7, -0.255, 0.05)); P.trim(GOLD, [star(0, 0.18, 0.09, 0.05)]);
  }),
  // A star on the ground, with a candle to each point. Something has been here, and it is not there any more.
  own('mage-circle', (P) => {
    put(P, INK, disc(0, 0.024, 0, 0.56, 0.034, 0.02), { detail: 30 }); const tip = (i, r = 0.47) => [sin((i / 5) * TAU) * r, cos((i / 5) * TAU + PI) * r]; put(P, GLOW, [hoop(0, 0.055, 0, 0.5, 0.021), ...many(5, (i) => { const [a, b] = tip(i), [c, d] = tip(i + 2); return [rod([a, 0.056, b], [c, 0.056, d], 0.02)]; })], { k: 0.008, detail: 42, shine: 0.7 });
    P.trim(WAX, many(5, (i) => { const [x, z] = tip(i, 0.5); return [lathe([[0.05, 0.05], [0.14 + 0.05 * luck(i, 3), 0.042]], { x, z, k: 0.012 })]; })); P.trim(0xe8752c, many(5, (i) => { const [x, z] = tip(i, 0.5), y = 0.14 + 0.05 * luck(i, 3); return [point([x, y - 0.01, z], [x, y + 0.085, z], 0.026, { flat: 1 })]; })); P.trim(ROOF, [brimmed(0.075, 0.17, [0.035, 0.01], 0.05, 0.03, 0.03, { brim: 0.02 })]);
  }),
  // The house with the eye: it looks at the stars, and now and then at the neighbours.
  own('mage-observatory', (P) => {
    put(P, WALL, tower(0.37, 0.5, 11), { detail: 35, melt: 0.03 }); put(P, ROOF, less(0.02, bit((x, y, z) => { const t = 2 * saw((atan2(x, z) / TAU) * 12) - 1; return 0.85 * smax(hypot(x, y - 0.5, z) - 0.385 + 0.014 * abs(t) ** 6, 0.49 - y, 0.02); }, -0.39, 0.48, -0.39, 0.39, 0.89, 0.39), at(slab(0, 0.2, 0.3, 0.085, 0.34, 0.3, 0.02), [0.06, 0.5, 0], { y: 0.35 })), { detail: 36, melt: 0.02 }); put(P, DEEP, ball(0, 0.5, 0, 0.3, 0.33, 0.3), { detail: 34 });
    put(P, GOLD, [rod([0.03, 0.62, 0.09], [0.21, 0.92, 0.5], 0.062, 0.076), at(hoop(0, 0, 0, 0.076, 0.022), [0.21, 0.92, 0.5], { x: 0.94, y: 0.41 }), at(hoop(0, 0, 0, 0.07, 0.018), [0.13, 0.785, 0.315], { x: 0.94, y: 0.41 })], { k: 0.01, detail: 46, shine: 0.6 }); P.trim(GLOW, ball(0.215, 0.93, 0.512, 0.055)); door(P, [-0.08, 0, 0.385], 0.09, 0.16, { color: DEEP, frame: PALE }); pane(P, [[0.27, 0.27, 0.26, 0.8], [-0.31, 0.27, 0.2, -1.0]], 0.052, { frame: PALE }); P.trim(GOLD, [star(-0.22, 0.72, 0.21, 0.06, -0.8)]);
    put(P, WALL, tower(0.115, 0.74, 5, { x: -0.4, z: -0.12 }), { detail: 42 }); put(P, ROOF, brimmed(0.135, 0.3, [-0.05, 0.02], 0.73, -0.4, -0.12, { brim: 0.03 }), { detail: 44 }); pane(P, [[-0.4, 0.5, -0.008]], 0.036, { frame: PALE });
  }),
  // The tower: far too high, with its steps on the outside, a smaller one that has grown out of its side, and the greatest hat of all.
  own('mage-tower', (P) => {
    const bend = (y) => 0.06 * sin(y * 2.6), body = laid(bit((x, y, z) => { const r = 0.25 - 0.07 * sm(0, 1.05, y) + 0.05 * sm(0.12, 0, y) + 0.05 * sm(0.98, 1.04, y); return 0.9 * smax(hypot(x - bend(y), z) - r, max(-y - 0.02, y - 1.08), 0.016); }, -0.32, -0.02, -0.31, 0.32, 1.08, 0.31), (x, z) => atan2(x, z) * 0.21, { ...BLOCK, w: (TAU * 0.21) / 6 }); put(P, WALL, [body, tower(0.1, 0.3, 5, { x: 0, z: 0 })].map((b, i) => (i ? at(b, [-0.29, 0.52, 0.03]) : b)).concat(at(bit((x, y, z) => 0.8 * smax(hypot(x, z) - 0.02 - 0.42 * y, max(-y, y - 0.24), 0.02), -0.13, 0, -0.13, 0.13, 0.24, 0.13), [-0.29, 0.3, 0.03]), rod([-0.12, 0.3, 0.02], [-0.29, 0.5, 0.03], 0.06)), { k: 0.02, detail: 33, melt: 0.03 });
    put(P, PALE, many(13, (i, t) => { const a = -0.5 + t * 5.2, y = 0.06 + t * 0.8, r = 0.25 - 0.07 * sm(0, 1.05, y) + 0.055; return [at(slab(0, 0, 0, 0.055, 0.03, 0.075, 0.016), [bend(y) + sin(a) * r, y, cos(a) * r], { y: a })]; }), { detail: 40 }); put(P, ROOF, [brimmed(0.26, 0.55, [0.17, 0.05], 1.05, bend(1.05), 0), brimmed(0.13, 0.26, [-0.06, 0.02], 0.81, -0.29, 0.03, { brim: 0.03 })], { detail: 38, melt: 0.03 }); door(P, [0.01, 0, 0.29], 0.08, 0.13, { color: DEEP, frame: PALE }); pane(P, [[bend(0.42) - 0.03, 0.42, 0.225], [bend(0.66) + 0.05, 0.66, 0.2, 0.25], [bend(0.9), 0.9, 0.185], [-0.29, 0.69, 0.135]], 0.045, { frame: PALE }); P.trim(GOLD, [star(bend(1.2) - 0.02, 1.24, 0.215, 0.06), star(0.17, 1.33, 0.13, 0.045, 0.7), ball(0.29, 1.52, 0.07, 0.042)], { shine: 0.6 });
  }),
  // A tree whose leaves are the wrong colour, and know it.
  own('mage-tree', (P) => { put(P, 0x7a62a8, leaves([[0, 0.66, 0, 0.22], [0.2, 0.56, 0.05, 0.15], [-0.19, 0.55, 0.06, 0.16], [0.03, 0.82, -0.02, 0.14]]), { detail: 40, own: true }); put(P, INK, [footed(string([[0, -0.02, 0, 0.11], [0.04, 0.14, 0, 0.066], [-0.03, 0.32, 0, 0.056], [0.01, 0.56, 0, 0.042]], 11)), rod([-0.02, 0.33, 0], [0.17, 0.5, 0.04], 0.034), rod([-0.02, 0.3, 0], [-0.17, 0.48, 0.05], 0.034)], { k: 0.026, detail: 44 }); P.trim(GLOW, [[0.12, 0.5, 0.22], [-0.13, 0.46, 0.22], [0.0, 0.58, 0.24]].map((p) => ball(...p, 0.034)), { shine: 0.6 }); }),
  own('mage-crystal', (P) => { put(P, 0x9a86d6, [[0, 0, 0.11, 0.52, 0.04, 0], [0.15, 0.05, 0.08, 0.34, 0.1, 0.05], [-0.15, 0.04, 0.085, 0.3, -0.1, 0.04], [0.02, 0.15, 0.062, 0.2, 0.01, 0.09]].map(([x, z, r, h, a, b]) => footed(point([x, -0.01, z], [x + a, h, z + b], r, { flat: 0.9 }), -0.02)), { k: 0.012, detail: 50, shine: 0.8 }); put(P, INK, round(6, (c, s, i) => footed(rock(c * 0.19, 0.03, 0.04 + s * 0.15, 0.066, i))), { k: 0.012, detail: 46 }); P.trim(GLOW, [ball(0.03, 0.2, 0.1, 0.028)]); }),
];
