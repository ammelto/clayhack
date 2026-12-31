// The Caveman's valley. Their one thing is the red hand on the rock: they were here. The mammoths they lived on are in all they build.
import { as1, at, ball, bit, disc, hoop, less, many, pair, point, put, rock, rod, round, slab, string } from '../form/bits.js';
import { DARK, arch, footed, luck, worn } from '../form/house.js';
import { BONE, FIRE, own } from '../form/village.js';
import { PI, TAU, abs, atan2, cos, hypot, max, min, saw, sin, sm, smax } from '../form/shapes.js';

const ROCK = 0xa08262, DEEP = 0x7f644c, HIDE = 0xb98a58, RED = 0xa8472e, WOOD = 0x7d5a3c;
// A hand, pressed flat on the rock with the paint still on it.
const hand = (x, y, z, turn = 0, k = 1, tilt = 0) => at(as1(0.01, ball(0, 0, 0, 0.056 * k, 0.058 * k, 0.034), ...many(4, (i) => { const a = (i - 1.5) * 0.36; return rod([sin(a) * 0.05 * k, 0.035 * k, 0], [sin(a) * 0.125 * k, cos(a) * 0.125 * k, 0], 0.021 * k); }), rod([0.03 * k, -0.01, 0], [0.105 * k, 0.03 * k, 0], 0.021 * k)), [x, y, z], { y: turn, x: tilt });
const tusk = (s, x, z, k = 1, y = 0) => string([[s * x, y, z, 0.05 * k], [s * (x + 0.08 * k), y + 0.17 * k, z + 0.03 * k, 0.047 * k], [s * (x + 0.02 * k), y + 0.36 * k, z + 0.04 * k, 0.036 * k], [s * (x - 0.12 * k), y + 0.45 * k, z + 0.03 * k, 0.018 * k]], 10);
// A hill of rock that lies in ledges.
const hill = (list, step = 0.17) => { const all = list.map(([x, y, z, r, k = 1]) => ball(x, y, z, r, r * k, r)), form = as1(0.09, ...all); return footed(worn(form, (x, y, z) => { const t = saw(y / step + 0.12 * sin(x * 5 + z * 3)); return 0.034 * sm(0.0, 0.12, t) * sm(0.5, 0.14, t) + 0.016 * max(0, 1 - abs(sin(atan2(x, z) * 3.5 + y * 2)) * 6); })); };
export default [
  // Hides over a mammoth's ribs, with its tusks for a door.
  own('cave-hut', (P) => {
    put(P, HIDE, footed(worn(ball(0, 0.02, -0.02, 0.42, 0.52, 0.4), (x, y, z) => { const t = 2 * saw((atan2(x, z) / TAU) * 9 + 0.5) - 1; return 0.026 * (1 - t * t) * sm(0.52, 0.3, y); })), { detail: 40, melt: 0.03 }); put(P, DARK, at(arch(0.1, 0.16, 0.05, { point: 0.4 }), [0, 0, 0.36], { x: -0.12 }), { detail: 44 });
    put(P, BONE, [...pair((s) => tusk(s, 0.13, 0.4, 0.86)), ...pair((s) => rod([s * 0.1, 0.5, -0.02], [s * -0.05, 0.64, -0.02], 0.026))], { k: 0.01, detail: 46 }); P.trim(ROCK, round(11, (c, s, i) => footed(rock(c * 0.43, 0.03, -0.02 + s * 0.41, 0.07, i)), 0.3).filter((_, i) => i !== 2 && i !== 3));
  }),
  // A cave of one's own, high and narrow, with smoke coming out at the top once.
  own('cave-home', (P) => {
    put(P, ROCK, less(0.03, hill([[0, 0.12, -0.02, 0.36, 1.1], [0.05, 0.48, -0.06, 0.25, 1.1], [-0.02, 0.74, -0.07, 0.17, 1.1]]), at(arch(0.115, 0.17, 0.2, { point: 0.3 }), [-0.03, 0, 0.36])), { detail: 38, melt: 0.03 }); put(P, DARK, slab(-0.03, 0.15, 0.13, 0.13, 0.16, 0.03), { detail: 40 });
    P.trim(RED, [hand(0.05, 0.47, 0.192, 0.1, 1, -0.15), hand(-0.18, 0.36, 0.28, -0.55, 0.85, -0.2)]); P.trim(FIRE, ball(-0.03, 0.05, 0.22, 0.05, 0.05, 0.03));
  }),
  // Everybody who was ever here has put a hand on this one.
  own('cave-stone', (P) => { put(P, ROCK, footed(as1(0.03, rock(0, 0.28, 0, 0.25, 3, 1.5), rock(0.2, 0.06, 0.1, 0.12, 6), rock(-0.2, 0.05, 0.08, 0.1, 9))), { detail: 44, melt: 0.03 }); put(P, RED, [hand(0, 0.43, 0.21, 0, 1.15, -0.1), hand(-0.11, 0.25, 0.225, -0.2, 0.95), hand(0.12, 0.27, 0.215, 0.25, 0.85)], { detail: 56 }); }),
  // Fire, and beside it the first wheel.
  own('cave-fire', (P) => {
    put(P, ROCK, round(9, (c, s, i) => footed(rock(-0.13 + c * 0.32, 0.05, s * 0.32, 0.105, i))), { k: 0.01, detail: 38 }); put(P, 0x4a3c36, disc(-0.13, 0.015, 0, 0.32, 0.026), { detail: 36 }); P.trim(WOOD, round(4, (c, s) => rod([-0.13 + c * 0.2, 0.045, s * 0.2], [-0.13 - c * 0.03, 0.1, -s * 0.03], 0.04))); P.trim(FIRE, [[0, 0, 0.085, 0.28], [0.08, 0.04, 0.06, 0.18], [-0.08, 0, 0.06, 0.2]].map(([x, z, r, h]) => point([x - 0.13, 0.07, z], [x - 0.13, h, z], r, { flat: 1 })));
    put(P, DEEP, less(0.02, at(as1(0.01, disc(0, 0, 0, 0.2, 0.052, 0.03)), [0.44, 0.17, 0.02], { x: 0.25, z: PI / 2 - 0.35 }), at(rod([0, -0.1, 0], [0, 0.1, 0], 0.045), [0.44, 0.17, 0.02], { x: 0.25, z: PI / 2 - 0.35 })), { detail: 44 });
  }),
  // The greatest of the mammoths: they moved in under its skull.
  own('cave-skull', (P) => {
    put(P, BONE, [less(0.03, as1(0.08, ball(0, 0.55, -0.02, 0.36, 0.34, 0.34), ball(0, 0.28, 0.12, 0.23, 0.26, 0.2), ...pair((s) => ball(s * 0.2, 0.25, 0.14, 0.12, 0.16, 0.13))), at(arch(0.11, 0.18, 0.16), [0, 0, 0.3]), ...pair((s) => ball(s * 0.19, 0.55, 0.31, 0.105, 0.09, 0.12)), ball(0, 0.7, 0.33, 0.06, 0.07, 0.08))].map((b) => footed(b)), { detail: 36, melt: 0.03 });
    put(P, BONE, pair((s) => string([[s * 0.2, 0.26, 0.2, 0.075], [s * 0.36, 0.14, 0.36, 0.068], [s * 0.45, 0.22, 0.52, 0.055], [s * 0.34, 0.42, 0.56, 0.038], [s * 0.22, 0.5, 0.53, 0.02]], 14)), { detail: 38 }); put(P, DARK, [slab(0, 0.15, 0.12, 0.12, 0.16, 0.03), ...pair((s) => ball(s * 0.19, 0.55, 0.235, 0.07, 0.062, 0.03))], { detail: 40 });
    put(P, DEEP, footed(as1(0.03, ...round(10, (c, s, i) => rock(c * 0.44, 0.03, -0.06 + s * 0.38, 0.12, i), 0.2).filter((_, i) => i < 1 || i > 4), ball(0, 0, -0.04, 0.42, 0.07, 0.36))), { detail: 34 }); P.trim(RED, hand(0, 0.8, 0.235, 0, 0.95, -0.75));
  }),
  // The cave where all of them lived: ledge over ledge, a mouth with tusks in it, and a fire on top that can be seen from everywhere.
  own('cave-hill', (P) => {
    put(P, ROCK, less(0.03, hill([[0, 0.1, -0.06, 0.55, 0.95], [-0.28, 0.12, 0.1, 0.3, 1.1], [0.32, 0.1, 0.06, 0.28, 1.2], [0.06, 0.55, -0.12, 0.38, 1.05], [0.0, 0.9, -0.14, 0.27, 1.05], [0.02, 1.12, -0.14, 0.2, 0.7]], 0.2), at(arch(0.2, 0.2, 0.3), [0, 0, 0.5]), at(arch(0.085, 0.1, 0.16), [0.13, 0.56, 0.24]), at(arch(0.07, 0.08, 0.14), [-0.1, 0.85, 0.12])), { detail: 30, melt: 0.03 });
    put(P, DARK, [slab(0, 0.2, 0.22, 0.21, 0.21, 0.03), slab(0.13, 0.63, 0.12, 0.09, 0.1, 0.03), slab(-0.1, 0.9, 0.02, 0.075, 0.08, 0.03)], { detail: 34 }); put(P, BONE, [...pair((s) => tusk(s, 0.21, 0.5, 0.95)), ball(0, 0.49, 0.455, 0.09, 0.075, 0.06)], { detail: 42 }); P.trim(DARK, pair((s) => ball(s * 0.035, 0.5, 0.505, 0.02)));
    P.trim(RED, [hand(-0.3, 0.38, 0.335, -0.35, 1.05, -0.35), hand(0.33, 0.35, 0.29, 0.35, 0.95, -0.35), hand(-0.14, 0.66, 0.2, -0.3, 0.9, -0.2)]); P.trim(WOOD, [rod([-0.08, 1.25, -0.14], [0.12, 1.28, -0.14], 0.04), rod([0.02, 1.25, -0.24], [0.02, 1.28, -0.04], 0.04)]); P.trim(FIRE, [[0.02, 0.085, 1.5], [0.09, 0.055, 1.4], [-0.05, 0.055, 1.42]].map(([x, r, h]) => point([x, 1.25, -0.14], [x, h, -0.14], r, { flat: 1 })));
  }),
  // Two ribs that nobody has found a use for yet.
  own('cave-ribs', (P) => { put(P, BONE, [...many(3, (i) => pair((s) => string([[s * 0.05, 0.02, -0.2 + i * 0.19, 0.036], [s * 0.2, 0.09, -0.2 + i * 0.19, 0.036], [s * 0.21, 0.27 - i * 0.02, -0.2 + i * 0.19, 0.031], [s * 0.09, 0.4 - i * 0.03, -0.2 + i * 0.19, 0.018]], 9))), rod([0, 0.03, -0.3], [0, 0.03, 0.3], 0.042)], { k: 0.018, detail: 44 }); }),
  // Stones that were rolled on top of each other, to say that somebody could.
  own('cave-cairn', (P) => { put(P, ROCK, [footed(rock(0, 0.09, 0, 0.21, 2, 0.7)), rock(0.02, 0.27, 0.01, 0.16, 5, 0.7), rock(-0.02, 0.41, 0, 0.115, 8, 0.75), rock(0.01, 0.52, 0, 0.075, 3, 0.8)], { k: 0.012, detail: 48 }); P.trim(RED, hand(0.02, 0.265, 0.158, 0, 0.75)); }),
];
