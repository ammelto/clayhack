// The Priest's holy ground. Their one thing is the round window of coloured glass: every front has one, and at night they all burn.
import { WOOD } from '../form/ornament.js';
import { as1, at, ball, bit, disc, hoop, lathe, less, many, pair, point, put, rock, rod, round, slab, string } from '../form/bits.js';
import { DARK, arch, door, footed, glazed, laid, luck, spire, square, surround, worn } from '../form/house.js';
import { FIRE, GOLD, LIT, gable, own, pillar } from '../form/village.js';
import { PI, TAU, abs, atan2, cos, hypot, max, min, saw, sin, sm, smax } from '../form/shapes.js';

const ASH = 0xcfc3ae, PALE = 0xe6dcc8, LEAD = 0x6d7a8c, GLASS = [0x4f7ab0, 0xc2554a, 0xe0b04a, 0x5f9a6a, 0x8a5fa8, 0xd9823a], WAX = 0xf2e8d0, BLOCK = { h: 0.14, w: 0.2, edge: 0.034, deep: 0.018 };
// The rose: a petal of each colour round a golden eye, in a ring of stone.
const rose = (P, x, y, z, r) => { GLASS.forEach((color, i) => P.trim(color, [at(ball(0, 0, 0, r * 0.32, r * 0.34, 0.03), [x + sin((i / 6) * TAU) * r * 0.56, y + cos((i / 6) * TAU) * r * 0.56, z])], { shine: 0.5 })); P.trim(LIT, ball(x, y, z + 0.008, r * 0.25, r * 0.25, 0.034)); P.trim(PALE, at(hoop(0, 0, 0, r, 0.024), [x, y, z], { x: PI / 2 })); };
const lancet = (P, list, w = 0.036, h = 0.08) => list.forEach(([x, y, z, turn = 0], i) => P.trim(GLASS[i % 6], at(arch(w, h, 0.018, { point: 0.8 }), [x, y, z], { y: turn }), { shine: 0.5 }));
const finial = (x, y, z, k = 1) => [rod([x, y - 0.03, z], [x, y + 0.13 * k, z], 0.018), rod([x - 0.045 * k, y + 0.075 * k, z], [x + 0.045 * k, y + 0.075 * k, z], 0.017)];
export default [
  // Narrow, steep and all in a line towards the sky.
  own('grace-house', (P) => {
    put(P, ASH, [laid(slab(0, 0.27, 0, 0.24, 0.29, 0.29, 0.02), square(0.24, 0.29), BLOCK), bit((x, y, z) => 0.55 * smax(max(y - 0.92 + abs(x) * 1.62, 0.5 - y), abs(z - 0.255) - 0.04, 0.015), -0.27, 0.48, 0.2, 0.27, 0.93, 0.3), ...pair((s) => slab(s * 0.27, 0.19, 0.2, 0.045, 0.2, 0.055, 0.02))], { k: 0.014, detail: 40, melt: 0.03 }); put(P, LEAD, gable(0.29, 0.54, 0.42, 0.29, { flip: true, z: -0.05, t: 0.03 }), { detail: 40, melt: 0.02 });
    rose(P, 0, 0.55, 0.3, 0.105); door(P, [0, 0, 0.29], 0.075, 0.13, { frame: PALE, knob: 0 }); lancet(P, [[0.24, 0.2, 0.02, PI / 2], [-0.24, 0.2, 0.02, -PI / 2]]); P.trim(GOLD, finial(0, 0.95, 0.25));
  }),
  // The almshouse, with two arches to sit under when it rains.
  own('grace-almshouse', (P) => {
    put(P, ASH, [less(0.015, slab(0, 0.18, 0, 0.44, 0.2, 0.27, 0.025), ...pair((s) => at(arch(0.115, 0.13, 0.1, { point: 0.4 }), [s * 0.2, 0, 0.27])))], { detail: 40, melt: 0.03 }); put(P, DARK, pair((s) => slab(s * 0.2, 0.13, 0.17, 0.12, 0.13, 0.02)), { detail: 40 }); put(P, LEAD, gable(0.49, 0.38, 0.3, 0.34), { detail: 40, melt: 0.03 });
    put(P, PALE, [pillar(0, 0.275, 0, 0.25, 0.034), ...pair((s) => at(surround(0.12, 0.13, 0.02), [s * 0.2, 0, 0.275]))], { detail: 46 }); P.trim(GLASS[2], ball(-0.2, 0.1, 0.19, 0.045)); put(P, ASH, bit((x, y, z) => 0.66 * smax(max(y - 0.66 + abs(x) * 1.0, 0.36 - y), abs(z - 0.26) - 0.06, 0.015), -0.24, 0.34, 0.19, 0.24, 0.67, 0.33), { detail: 42 }); rose(P, 0, 0.47, 0.33, 0.08);
  }),
  // Candles as tall as a house. Somebody is always praying for you.
  own('grace-candles', (P) => {
    const candle = (x, z, r, h, seed) => [lathe([[0.04, r], [h - 0.03, r], [h, r * 0.8]], { x, z, k: 0.03 }), ...round(5, (c, d, i) => { const l = h * (0.25 + 0.35 * luck(i, seed)); return string([[x + c * r * 0.8, h - 0.03, z + d * r * 0.8, 0.026], [x + c * r * 1.02, h - l * 0.5, z + d * r * 1.02, 0.024], [x + c * r * 1.02, h - l, z + d * r * 1.02, 0.03]], 6); }, seed)]; put(P, WAX, [candle(0, -0.05, 0.095, 0.66, 1), candle(-0.17, 0.05, 0.078, 0.44, 2), candle(0.17, 0.07, 0.07, 0.32, 3)], { k: 0.02, detail: 48 });
    put(P, GOLD, [disc(0, 0.035, 0, 0.3, 0.036), hoop(0, 0.07, 0, 0.29, 0.024)], { k: 0.012, detail: 42, shine: 0.6 }); P.trim(FIRE, [[0, -0.05, 0.66], [-0.17, 0.05, 0.44], [0.17, 0.07, 0.32]].map(([x, z, y]) => point([x, y - 0.01, z], [x, y + 0.15, z], 0.038, { flat: 1 }))); P.trim(LIT, [[0, -0.05, 0.66], [-0.17, 0.05, 0.44], [0.17, 0.07, 0.32]].map(([x, z, y]) => ball(x, y + 0.035, z, 0.042, 0.034, 0.042)));
  }),
  // A yard with a walk round it and a bowl of water in the middle.
  glazed(own('grace-cloister', (P) => {
    put(P, 0x8fa868, slab(0, 0.03, 0, 0.5, 0.036, 0.42, 0.015), { detail: 30 }); put(P, PALE, [slab(0, 0.045, 0, 0.055, 0.036, 0.42, 0.014), slab(0, 0.045, 0, 0.5, 0.036, 0.055, 0.014), lathe([[0.03, 0.14], [0.09, 0.13], [0.12, 0.15], [0.16, 0.15]], { k: 0.012 })], { k: 0.01, detail: 40 }); put(P, ASH, [...pair((s) => slab(0, 0.07, s * 0.44, 0.56, 0.08, 0.04, 0.018)), ...pair((s) => slab(s * 0.52, 0.07, 0, 0.04, 0.08, 0.46, 0.018)), ...pair((s) => pair((t) => slab(s * 0.52, 0.11, t * 0.44, 0.065, 0.13, 0.065, 0.02)))], { k: 0.01, detail: 38 });
    put(P, 0x6f9fc0, disc(0, 0.16, 0, 0.115, 0.014), { detail: 44, shine: 1 }); GLASS.slice(0, 4).forEach((color, i) => { const s = i & 1 ? 1 : -1, t = i & 2 ? 1 : -1; P.trim(color, many(3, (j) => ball(s * (0.2 + j * 0.1), 0.085, t * (0.24 + 0.045 * (j % 2)), 0.036))); }); P.trim(GOLD, pair((s) => pair((t) => ball(s * 0.52, 0.255, t * 0.44, 0.036))));
  }), 3),
  // The church: a long roof, arms that hold up its walls, and the great window.
  own('grace-church', (P) => {
    put(P, ASH, [laid(slab(0, 0.36, -0.06, 0.27, 0.38, 0.46, 0.02), square(0.27, 0.46), BLOCK), bit((x, y, z) => 0.6 * smax(max(y - 1.1 + abs(x) * 1.25, 0.7 - y), abs(z - 0.37) - 0.05, 0.015), -0.31, 0.68, 0.3, 0.31, 1.11, 0.43), ...pair((s) => many(3, (i) => [slab(s * 0.44, 0.2, -0.38 + i * 0.3, 0.05, 0.22, 0.045, 0.02), rod([s * 0.44, 0.38, -0.38 + i * 0.3], [s * 0.26, 0.62, -0.38 + i * 0.3], 0.036)]))], { k: 0.014, detail: 33, melt: 0.03 });
    put(P, LEAD, gable(0.45, 0.74, 0.34, 0.34, { flip: true, z: -0.1, t: 0.03 }), { detail: 34, melt: 0.02 }); rose(P, 0, 0.7, 0.42, 0.145); door(P, [0, 0, 0.4], 0.1, 0.18, { frame: PALE, knob: 0 }); put(P, PALE, pair((s) => [lathe([[0, 0.075], [0.8, 0.06], [0.84, 0.08], [0.88, 0.07]], { x: s * 0.27, z: 0.38, k: 0.012 }), point([s * 0.27, 0.86, 0.38], [s * 0.27, 1.12, 0.38], 0.07, { flat: 1 })]), { k: 0.01, detail: 40 });
    lancet(P, pair((s) => many(3, (i) => [[s * 0.27, 0.3, -0.24 + i * 0.3 - 0.15, (s * PI) / 2]])), 0.04, 0.12); P.trim(GOLD, finial(0, 1.12, 0.37));
  }),
  // The cathedral: two towers that never seem to end, and the rose between them.
  own('grace-cathedral', (P) => {
    put(P, ASH, [laid(slab(0, 0.38, -0.14, 0.24, 0.4, 0.42, 0.02), square(0.24, 0.42), BLOCK), ...pair((s) => laid(bit((x, y, z) => { const t = 0.145 - 0.02 * Math.floor(y / 0.4); return 0.9 * smax(max(abs(x - s * 0.27) - t, abs(z - 0.22) - t), max(-y - 0.02, y - 0.98), 0.016); }, s * 0.27 - 0.15, -0.02, 0.07, s * 0.27 + 0.15, 0.98, 0.37), (x, z) => x + z, BLOCK)), slab(0, 0.46, 0.24, 0.15, 0.48, 0.09, 0.02), ...pair((s) => many(3, (i) => rod([s * 0.42, 0.02 + i * 0.02, -0.45 + i * 0.18], [s * 0.22, 0.6, -0.45 + i * 0.18], 0.045, 0.034)))], { k: 0.012, detail: 31, melt: 0.03 });
    put(P, LEAD, [gable(0.42, 0.77, 0.27, 0.29, { flip: true, z: -0.18, t: 0.03 }), ...pair((s) => spire(0.155, 0.5, { x: s * 0.27, y: 0.97, z: 0.22, n: 6, h: 0.11 }))], { detail: 36, melt: 0.02 }); put(P, PALE, [...pair((s) => pair((a) => pair((b) => ball(s * 0.27 + a * 0.115, 0.985, 0.22 + b * 0.115, 0.036)))), slab(0, 0.95, 0.27, 0.16, 0.024, 0.07, 0.012), ...many(4, (i) => slab(-0.105 + i * 0.07, 0.98, 0.3, 0.018, 0.045, 0.018, 0.01))], { k: 0.008, detail: 42 });
    rose(P, 0, 0.67, 0.335, 0.125); door(P, [0, 0, 0.33], 0.09, 0.17, { frame: PALE, knob: 0 }); lancet(P, [...pair((s) => [[s * 0.27, 0.12, 0.365], [s * 0.27, 0.48, 0.345], [s * 0.27, 0.8, 0.325]]), ...pair((s) => [[s * 0.4, 0.5, 0.22, (s * PI) / 2]])], 0.042, 0.1); P.trim(GOLD, pair((s) => finial(s * 0.27, 1.4, 0.22, 0.9)));
  }),
  own('grace-stone', (P) => { put(P, PALE, [slab(0, 0.03, 0, 0.17, 0.04, 0.12, 0.02), less(0.012, slab(0, 0.28, 0, 0.055, 0.26, 0.042, 0.02)), slab(0, 0.4, 0, 0.145, 0.05, 0.04, 0.02), at(hoop(0, 0, 0, 0.115, 0.028), [0, 0.4, 0], { x: PI / 2 })], { k: 0.014, detail: 50 }); P.trim(GLASS[1], ball(0, 0.4, 0.045, 0.036)); P.trim(0x7f9a5a, [footed(ball(0.13, 0.02, 0.09, 0.07, 0.05, 0.05)), footed(ball(-0.14, 0.02, 0.08, 0.06, 0.045, 0.05))]); }),
  // A lamp for the dead: a little house on a post.
  own('grace-lantern', (P) => { put(P, ASH, [lathe([[0, 0.12], [0.05, 0.11], [0.08, 0.05], [0.4, 0.042], [0.44, 0.1], [0.47, 0.1]], { k: 0.014 }), ...pair((s) => pair((t) => rod([s * 0.07, 0.45, t * 0.07], [s * 0.07, 0.6, t * 0.07], 0.02)))], { k: 0.01, detail: 50 }); put(P, LEAD, spire(0.13, 0.2, { y: 0.59, n: 5, h: 0.085 }), { detail: 48 }); P.trim(LIT, ball(0, 0.52, 0, 0.066)); P.trim(GOLD, ball(0, 0.8, 0, 0.03)); }),
];
