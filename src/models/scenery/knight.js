// The Knight's meadows. Their one thing is the blue pennant on a pointed roof: there is one on all they have, down to the stable.
import { IRON, WOOD } from '../form/ornament.js';
import { as1, at, ball, bit, disc, hoop, lathe, less, many, pair, point, put, rock, rod, round, slab, string } from '../form/bits.js';
import { DARK, SHADE, arch, door, footed, laid, leaves, pane, spire, square, wall, worn } from '../form/house.js';
import { GOLD, LIT, STONE, flag, gable, own, ringed, teeth } from '../form/village.js';
import { PI, TAU, abs, atan2, cos, hypot, max, min, saw, sin, sm, smax } from '../form/shapes.js';

const PALE = 0xcdc6b4, BLUE = 0x4a6a9a, RED = 0xb0443c, HAY = 0xd9b45a, BLOCK = { h: 0.13, edge: 0.034, deep: 0.02 };
const tower = (x, z, r, h, n = 8) => laid(lathe([[-0.02, r * 1.18], [0.07, r * 1.1], [0.14, r], [h - 0.12, r], [h - 0.06, r * 1.17], [h, r * 1.17]], { x, z, k: 0.014 }), (a, c) => atan2(a - x, c - z) * r, { ...BLOCK, w: (TAU * r) / n });
const shield = (x, y, z, turn, k = 1) => [at(bit((a, b, c) => 0.8 * smax(max(abs(a) - 0.085 * k, b - 0.09 * k, hypot(a, (b - 0.0) * 0.72) - 0.095 * k), abs(c) - 0.022, 0.016), -0.09 * k, -0.14 * k, -0.03, 0.09 * k, 0.1 * k, 0.03), [x, y, z], { y: turn })];
export default [
  own('realm-tower', (P) => {
    put(P, STONE, tower(0, 0, 0.27, 0.62), { detail: 42, melt: 0.03 }); put(P, BLUE, spire(0.36, 0.42, { y: 0.61, n: 13, h: 0.11 }), { detail: 42, melt: 0.02 }); door(P, [0, 0, 0.28], 0.08, 0.15); pane(P, [[0, 0.44, 0.262]], 0.048); flag(P, 0, 0.98, 1.2, 0, RED, 0.17); P.trim(RED, shield(0.21, 0.27, 0.185, 0.85, 0.75));
  }),
  // A stable with hay under its roof, and a shield over the door so that nobody takes the wrong horse.
  own('realm-stable', (P) => {
    put(P, PALE, laid(slab(0, 0.18, 0, 0.42, 0.2, 0.28, 0.03), square(0.42, 0.28), { ...BLOCK, w: 0.23 }), { detail: 40, melt: 0.03 }); put(P, BLUE, gable(0.48, 0.37, 0.29, 0.38), { detail: 40, melt: 0.03 }); put(P, DARK, slab(-0.13, 0.15, 0.275, 0.13, 0.15, 0.02), { detail: 42 });
    P.trim(WOOD, [rod([-0.28, 0, 0.29], [-0.28, 0.31, 0.29], 0.03), rod([0.02, 0, 0.29], [0.02, 0.31, 0.29], 0.03), rod([-0.31, 0.31, 0.29], [0.05, 0.31, 0.29], 0.032), slab(-0.13, 0.13, 0.31, 0.14, 0.026, 0.018)]); P.trim(HAY, [ball(-0.13, 0.05, 0.31, 0.11, 0.06, 0.05), ball(0.31, 0.07, 0.36, 0.12, 0.085, 0.08)]); P.trim(RED, shield(0.22, 0.24, 0.3, 0)); P.trim(GOLD, rod([0.22, 0.17, 0.325], [0.22, 0.31, 0.325], 0.014)); flag(P, 0.4, 0.62, 0.86, 0, RED, 0.16);
  }),
  // The one everybody has to hit: a man of straw with a shield, who turns round and hits back.
  own('realm-quintain', (P) => {
    put(P, WOOD, [rod([0, 0, 0], [0, 0.62, 0], 0.042), rod([-0.27, 0.5, 0], [0.27, 0.5, 0], 0.03), ...round(4, (c, s) => rod([c * 0.24, 0.02, s * 0.24], [0, 0.2, 0], 0.03), PI / 4)], { k: 0.018, detail: 46 }); put(P, HAY, [ball(0, 0.47, 0.01, 0.11, 0.16, 0.1), ball(0, 0.7, 0, 0.085)], { k: 0.03, detail: 48 }); P.trim(IRON, [lathe([[0.7, 0.1], [0.76, 0.088], [0.81, 0.03]]), hoop(0, 0.7, 0, 0.095, 0.02)]);
    P.trim(BLUE, shield(-0.26, 0.47, 0.05, 0, 1.15)); P.trim(GOLD, ball(-0.26, 0.47, 0.075, 0.03)); P.trim(IRON, ball(0.27, 0.36, 0, 0.055)); P.trim(SHADE, rod([0.27, 0.5, 0], [0.27, 0.36, 0], 0.016));
  }),
  // The lists: two run at each other with this fence between them.
  own('realm-lists', (P) => {
    put(P, HAY, bit((x, y, z) => 0.8 * smax(hypot(x / 0.66, z / 0.36) * 0.36 - 0.36, max(y - 0.035, -y - 0.01), 0.02), -0.66, -0.01, -0.36, 0.66, 0.04, 0.36), { detail: 30 }); put(P, WOOD, [...many(5, (i) => rod([-0.48 + i * 0.24, 0, 0], [-0.48 + i * 0.24, 0.2, 0], 0.028)), rod([-0.54, 0.17, 0], [0.54, 0.17, 0], 0.024)], { k: 0.012, detail: 42 });
    [BLUE, PALE].forEach((color, q) => P.trim(color, many(8, (i) => (i % 2 === q ? [slab(-0.42 + i * 0.12, 0.115, 0, 0.061, 0.055, 0.02, 0.01)] : [])))); P.trim(RED, [rod([-0.5, 0.055, 0.2], [0.2, 0.07, 0.25], 0.021)]); P.trim(PALE, [rod([-0.2, 0.055, -0.2], [0.5, 0.07, -0.24], 0.021)]); flag(P, -0.56, 0, 0.36, -0.08, RED, 0.15, { r: 0.05 }); flag(P, 0.5, 0, 0.36, -0.02, BLUE, 0.13, { r: 0.05 });
  }),
  // The way in to the king: two towers, a gate with iron teeth, and somebody's arms over it.
  own('realm-gate', (P) => {
    put(P, STONE, [tower(-0.38, 0, 0.18, 0.76, 6), tower(0.38, 0, 0.18, 0.76, 6), less(0.02, laid(slab(0, 0.33, 0, 0.27, 0.35, 0.13, 0.02), square(0.27, 0.13), { ...BLOCK, w: 0.2 }), arch(0.15, 0.2, 0.3)), ...many(3, (i) => slab(-0.15 + i * 0.15, 0.72, 0, 0.048, 0.055, 0.115, 0.02))], { k: 0.014, detail: 36, melt: 0.03 });
    put(P, BLUE, pair((s) => spire(0.255, 0.36, { x: s * 0.38, y: 0.75, n: 9, h: 0.1 })), { detail: 40, melt: 0.02 }); P.trim(IRON, [...many(3, (i) => rod([-0.09 + i * 0.09, 0.13, 0], [-0.09 + i * 0.09, 0.36, 0], 0.018)), rod([-0.15, 0.22, 0], [0.15, 0.22, 0], 0.018)]); P.trim(RED, shield(0, 0.52, 0.145, 0, 1.15)); P.trim(GOLD, [rod([0, 0.43, 0.17], [0, 0.6, 0.17], 0.016), rod([-0.07, 0.54, 0.17], [0.07, 0.54, 0.17], 0.016)]); flag(P, -0.38, 1.08, 1.27, 0, RED, 0.16); flag(P, 0.38, 1.08, 1.27, 0, RED, 0.16); pane(P, [[-0.38, 0.45, 0.175], [0.38, 0.45, 0.175]], 0.042);
  }),
  own('realm-castle', (P) => {
    put(P, STONE, [...pair((s) => [tower(s * 0.42, 0.26, 0.145, 0.52, 6), tower(s * 0.4, -0.3, 0.145, 0.66, 6)]), laid(less(0.02, slab(0, 0.18, 0, 0.42, 0.2, 0.32, 0.02), slab(0, 0.42, 0.02, 0.3, 0.2, 0.2), at(arch(0.095, 0.13, 0.12), [0, 0, 0.3])), square(0.42, 0.32), { ...BLOCK, w: 0.2 }), ...teeth(0.42, 0.32, 0.36, 7, 0.034, 0.036)], { k: 0.012, detail: 31, melt: 0.03 });
    put(P, PALE, [laid(slab(0, 0.5, -0.14, 0.2, 0.52, 0.18, 0.025), square(0.2, 0.18), { ...BLOCK, w: 0.19 }), slab(0, 1.0, -0.14, 0.23, 0.035, 0.21, 0.016), ...teeth(0.23, 0.21, 1.02, 4, 0.036, 0.036).map((b) => at(b, [0, 0, -0.14]))], { k: 0.012, detail: 36, melt: 0.03 });
    put(P, BLUE, [...pair((s) => [spire(0.2, 0.28, { x: s * 0.42, y: 0.51, z: 0.26, n: 8, h: 0.095 }), spire(0.2, 0.3, { x: s * 0.4, y: 0.65, z: -0.3, n: 8, h: 0.095 })]), spire(0.175, 0.32, { y: 1.05, z: -0.14, n: 8, h: 0.095 })], { detail: 38, melt: 0.02 }); door(P, [0, 0, 0.25], 0.085, 0.12); pane(P, [[0, 0.56, 0.05], [0, 0.83, 0.05], [-0.42, 0.33, 0.41], [0.42, 0.33, 0.41]], 0.042); flag(P, 0, 1.34, 1.52, -0.14, RED, 0.18); flag(P, -0.42, 0.76, 0.93, 0.26, RED, 0.13, { r: 0.045 }); flag(P, 0.42, 0.76, 0.93, 0.26, RED, 0.13, { r: 0.045 });
  }),
  // A tree that somebody cuts every week.
  own('realm-tree', (P) => { put(P, 0x5f8f45, [leaves([[0, 0.52, 0, 0.25]]), leaves([[0, 0.8, 0, 0.14]])], { k: 0.01, detail: 42, own: true }); put(P, 0x8a6242, [footed(rod([0, -0.02, 0], [0, 0.72, 0], 0.052, 0.036))], { detail: 44 }); put(P, PALE, [slab(0, 0.05, 0, 0.13, 0.06, 0.13, 0.025)], { detail: 46 }); }),
  // Two lances and a banner, stuck in the ground by a tent that has gone already.
  own('realm-lances', (P) => { put(P, PALE, [rod([-0.15, 0, 0.03], [0.06, 0.78, 0], 0.024), rod([0.15, 0, 0.03], [-0.06, 0.78, 0], 0.024)], { k: 0.012, detail: 50 }); P.trim(IRON, [point([0.055, 0.76, 0], [0.095, 0.9, 0], 0.036), point([-0.055, 0.76, 0], [-0.095, 0.9, 0], 0.036)]); P.trim(BLUE, shield(0, 0.36, 0.06, 0, 1.35)); P.trim(GOLD, [ball(0, 0.38, 0.088, 0.034)]); P.trim(RED, [pair((s) => point([s * 0.05, 0.7, 0.02], [s * 0.22, 0.64, 0.02], 0.045, { flat: 0.42, side: [0, 0, 1] }))]); P.trim(STONE, round(6, (c, s, i) => footed(rock(c * 0.16, 0.03, 0.03 + s * 0.07, 0.055, i)))); }),
];
