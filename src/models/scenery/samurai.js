// The Samurai's valley. Their one thing is the roof that curls up at its corners. There are never enough of them on one house.
import { as1, at, ball, bit, disc, hoop, lathe, less, many, pair, point, put, rock, rod, round, slab, string } from '../form/bits.js';
import { DARK, arch, footed, glazed, laid, leaves, luck, square, worn } from '../form/house.js';
import { GOLD, LIT, hip, own } from '../form/village.js';
import { PI, TAU, abs, atan2, cos, hypot, max, min, saw, sin, sm, smax } from '../form/shapes.js';

const WHITE = 0xf0ebdf, TIMBER = 0x4e3a34, TILE = 0x54687a, STONE = 0x9b948a, RED = 0xc0432f, WATER = 0x5f9aa8, PINK = 0xeba8bc, PAPER = 0xf6dfa0;
// Paper in a frame of dark wood, lit from inside.
const screens = (P, list, w = 0.075, h = 0.09) => { P.trim(PAPER, list.map(([x, y, z, turn = 0]) => at(slab(0, 0, 0, w, h, 0.014, 0.008), [x, y, z], { y: turn }))); P.trim(TIMBER, list.map(([x, y, z, turn = 0]) => at(as1(0.004, ...[-1, 0, 1].map((s) => slab(s * w, 0, 0.008, 0.012, h + 0.01, 0.016, 0.006)), slab(0, h, 0.008, w + 0.01, 0.013, 0.016, 0.006), slab(0, 0, 0.008, w, 0.01, 0.014, 0.006)), [x, y, z], { y: turn }))); };
const posts = (w, d, y0, y1, r = 0.024) => pair((s) => pair((t) => rod([s * w, y0, t * d], [s * w, y1, t * d], r)));
// A foot of fitted stones that gets steeper the higher it goes.
const foot = (w, d, y1, flare = 0.09) => laid(bit((x, y, z) => { const t = max(0, 1 - y / y1), o = flare * t * t; return 0.85 * smax(max(abs(x) - w - o, abs(z) - d - o), max(-y - 0.02, y - y1), 0.03); }, -w - flare, -0.02, -d - flare, w + flare, y1, d + flare), square(w, d), { h: 0.1, w: 0.17, edge: 0.032, deep: 0.02 });
export default [
  own('dojo-house', (P) => {
    put(P, STONE, slab(0, 0.03, 0, 0.42, 0.045, 0.32, 0.02), { detail: 36 }); put(P, WHITE, slab(0, 0.2, 0, 0.35, 0.16, 0.25, 0.014), { detail: 38 }); put(P, TILE, hip(0.48, 0.38, 0.25, 0.38, { lift: 0.075 }), { detail: 40, melt: 0.02 }); put(P, TIMBER, [...posts(0.35, 0.25, 0.05, 0.36), slab(0, 0.075, 0.3, 0.38, 0.02, 0.055, 0.01), rod([-0.12, 0.66, 0], [0.12, 0.66, 0], 0.03)], { detail: 44 });
    screens(P, [[-0.19, 0.19, 0.25], [0.0, 0.19, 0.25], [0.19, 0.19, 0.25], [0.35, 0.19, 0, PI / 2]], 0.08, 0.105); P.trim(LIT, ball(0.39, 0.27, 0.36, 0.046)); P.trim(RED, [disc(0.39, 0.32, 0.36, 0.036, 0.016), disc(0.39, 0.22, 0.36, 0.036, 0.016)]); P.trim(TIMBER, [rod([0.39, 0.32, 0.36], [0.39, 0.38, 0.34], 0.014), rod([0.39, 0, 0.36], [0.39, 0.22, 0.36], 0.018)]);
  }),
  // Two floors, two roofs, and a drum at the top of the stairs.
  own('dojo-turret', (P) => {
    put(P, STONE, foot(0.24, 0.22, 0.2, 0.07), { detail: 42 }); put(P, WHITE, [slab(0, 0.31, 0, 0.225, 0.13, 0.205, 0.014), slab(0, 0.64, 0, 0.165, 0.12, 0.15, 0.014)], { detail: 42 }); put(P, TILE, [hip(0.34, 0.44, 0.12, 0.32, { lift: 0.07 }), hip(0.29, 0.77, 0.19, 0.27, { lift: 0.075 })], { detail: 42, melt: 0.02 }); put(P, TIMBER, [...posts(0.225, 0.205, 0.19, 0.42), ...posts(0.165, 0.15, 0.53, 0.75)], { detail: 46 });
    screens(P, [[0, 0.32, 0.205], [0, 0.65, 0.15]], 0.08, 0.075); P.trim(GOLD, [...pair((s) => point([s * 0.05, 0.97, 0], [s * 0.1, 1.08, 0], 0.034)), rod([-0.06, 0.97, 0], [0.06, 0.97, 0], 0.03)]);
  }),
  // The red gate that has no wall to it. You go through all the same.
  own('dojo-torii', (P) => {
    put(P, RED, [...pair((s) => rod([s * 0.27, 0.03, 0], [s * 0.225, 0.66, 0], 0.046, 0.04)), slab(0, 0.52, 0, 0.32, 0.028, 0.032, 0.012), string([[-0.42, 0.74, 0, 0.046], [-0.2, 0.69, 0, 0.044], [0, 0.68, 0, 0.044], [0.2, 0.69, 0, 0.044], [0.42, 0.74, 0, 0.046]], 14)], { k: 0.014, detail: 44 }); put(P, TIMBER, [string([[-0.44, 0.8, 0, 0.034], [-0.2, 0.74, 0, 0.034], [0, 0.73, 0, 0.034], [0.2, 0.74, 0, 0.034], [0.44, 0.8, 0, 0.034]], 14), ...pair((s) => lathe([[0, 0.075], [0.08, 0.066]], { x: s * 0.27, k: 0.012 }))], { detail: 44 }); P.trim(GOLD, slab(0, 0.6, 0.02, 0.05, 0.05, 0.024, 0.01)); P.trim(WHITE, [string([[-0.2, 0.5, 0.045, 0.021], [0, 0.44, 0.05, 0.026], [0.2, 0.5, 0.045, 0.021]], 9), ...[-0.1, 0.1].map((x) => point([x, 0.47, 0.05], [x, 0.36, 0.055], 0.03))]);
  }),
  // A pond with a red bridge and three fish that are older than the house.
  glazed(own('dojo-pond', (P) => {
    const out = (x, z) => hypot(x / 1.25, z) - 0.42 - 0.03 * sin(atan2(x, z) * 3 + 1); put(P, WATER, bit((x, y, z) => 0.7 * smax(out(x, z), max(y - 0.05, -y), 0.01), -0.6, 0, -0.47, 0.6, 0.055, 0.47), { detail: 30, own: true, shine: 1 }); put(P, STONE, round(17, (c, s, i, a) => { const k = 0.42 + 0.03 * sin(a * -3 + 5.7); return footed(rock(c * k * 1.27, 0.045, s * k * 1.02, 0.08 + 0.02 * luck(i), i)); }), { k: 0.008, detail: 34 });
    put(P, RED, [...pair((s) => string([[-0.02 + s * 0.085, 0.09, 0.47, 0.03], [s * 0.085, 0.24, 0.2, 0.026], [s * 0.085, 0.27, 0, 0.026], [s * 0.085, 0.24, -0.2, 0.026], [-0.02 + s * 0.085, 0.09, -0.47, 0.03]], 16)), ...many(9, (i) => { const t = i / 4 - 1; return [slab(0, 0.055 + 0.145 * (1 - t * t), t * 0.44, 0.1, 0.018, 0.048, 0.01)]; }), ...pair((s) => many(3, (i) => rod([s * 0.085, 0.1, (i - 1) * 0.23], [s * 0.085, 0.25, (i - 1) * 0.22], 0.018)))], { k: 0.012, detail: 38 }); P.trim(0xe8752c, [[0.3, 0.12, 0.6], [-0.28, 0.16, -0.5], [-0.33, -0.12, 2.2]].map(([x, z, a]) => at(as1(0.014, ball(0, 0, 0, 0.032, 0.022, 0.065), point([0, 0, -0.05], [0, 0, -0.12], 0.034)), [x, 0.058, z], { y: a })));
  }), 0),
  // Three storeys in red, with a needle on top for the lightning.
  own('dojo-pagoda', (P) => {
    put(P, STONE, slab(0, 0.045, 0, 0.44, 0.06, 0.44, 0.025), { detail: 34 }); put(P, RED, [slab(0, 0.2, 0, 0.27, 0.14, 0.27, 0.014), slab(0, 0.51, 0, 0.215, 0.12, 0.215, 0.014), slab(0, 0.79, 0, 0.165, 0.11, 0.165, 0.014)], { detail: 36 }); put(P, TILE, [hip(0.46, 0.34, 0.12, 0.46, { lift: 0.09 }), hip(0.39, 0.64, 0.11, 0.39, { lift: 0.085 }), hip(0.32, 0.9, 0.17, 0.32, { lift: 0.08 })], { detail: 36, melt: 0.02 });
    put(P, GOLD, [rod([0, 1.03, 0], [0, 1.36, 0], 0.026, 0.016), ...many(4, (i) => disc(0, 1.12 + i * 0.05, 0, 0.056 - i * 0.008, 0.013, 0.01)), ball(0, 1.36, 0, 0.034), ...[[0.42, 0.33], [0.35, 0.63], [0.28, 0.89]].flatMap(([w, y]) => pair((s) => ball(s * w, y + 0.015, w, 0.026)))], { k: 0.01, detail: 48, shine: 0.6 }); put(P, TIMBER, [...posts(0.27, 0.27, 0.06, 0.33), ...posts(0.215, 0.215, 0.42, 0.62), ...posts(0.165, 0.165, 0.71, 0.89)], { detail: 42 }); screens(P, [[0, 0.2, 0.27], [0, 0.52, 0.215], [0, 0.8, 0.165], [0.27, 0.2, 0, PI / 2]], 0.09, 0.08);
  }),
  // The castle: a foot of stone out of the water, white walls, five roofs, and a golden fish at each end of the last.
  own('dojo-castle', (P) => {
    put(P, STONE, foot(0.46, 0.4, 0.34, 0.12), { detail: 27, melt: 0.03 }); put(P, WHITE, [slab(0, 0.42, 0, 0.41, 0.11, 0.35, 0.014), slab(0, 0.67, 0, 0.32, 0.12, 0.27, 0.014), slab(0, 0.93, 0, 0.24, 0.11, 0.2, 0.014), slab(0, 1.15, 0, 0.17, 0.09, 0.14, 0.014)], { detail: 28 });
    put(P, TILE, [hip(0.53, 0.52, 0.12, 0.47, { lift: 0.085 }), hip(0.44, 0.79, 0.11, 0.39, { lift: 0.08 }), hip(0.35, 1.03, 0.1, 0.31, { lift: 0.075 }), hip(0.29, 1.24, 0.19, 0.25, { lift: 0.075 }), gable(0.13, 0.56, 0.16, 0.16, 0.42)], { detail: 29, melt: 0.02 }); put(P, WHITE, bit((x, y, z) => 0.6 * smax(max(y - 0.67 + abs(x) * 0.95, 0.55 - y), abs(z - 0.44) - 0.055, 0.012), -0.13, 0.54, 0.38, 0.13, 0.68, 0.5), { detail: 44 });
    put(P, GOLD, pair((s) => string([[s * 0.05, 1.42, 0, 0.03], [s * 0.1, 1.44, 0, 0.034], [s * 0.13, 1.51, 0, 0.026], [s * 0.1, 1.58, 0, 0.018]], 9)), { detail: 54, shine: 0.6 }); put(P, TIMBER, [slab(0, 0.33, 0, 0.42, 0.018, 0.36, 0.01), slab(0, 0.57, 0, 0.33, 0.018, 0.28, 0.01), rod([-0.09, 1.42, 0], [0.09, 1.42, 0], 0.026)], { detail: 38 }); screens(P, [[-0.24, 0.43, 0.35], [0.0, 0.43, 0.35], [0.24, 0.43, 0.35], [0, 0.69, 0.27], [0, 0.94, 0.2], [0, 1.15, 0.14]], 0.07, 0.056); P.trim(DARK, at(arch(0.09, 0.1, 0.03), [0, 0, 0.485])); P.trim(RED, at(arch(0.065, 0.08, 0.03), [0, 0, 0.495]));
  }),
  // A cherry in flower. It is always that week.
  own('dojo-cherry', (P) => { put(P, PINK, leaves([[0.13, 0.72, 0, 0.22], [-0.17, 0.62, 0.03, 0.2], [-0.02, 0.8, -0.05, 0.19], [0.24, 0.55, 0.09, 0.13]]), { detail: 38, own: true }); put(P, TIMBER, [footed(string([[0.02, -0.02, 0, 0.1], [-0.03, 0.17, 0, 0.066], [0.05, 0.38, 0, 0.055], [0.1, 0.62, 0, 0.036]], 11)), rod([0, 0.27, 0], [-0.17, 0.52, 0.03], 0.045, 0.03), rod([0.05, 0.36, 0], [0.22, 0.5, 0.08], 0.036, 0.026)], { k: 0.03, detail: 44 }); P.trim(PINK, [[0.15, 0.012, 0.18], [-0.13, 0.012, 0.16], [0.02, 0.012, 0.24], [0.24, 0.012, 0.02]].map(([x, y, z]) => disc(x, y, z, 0.04, 0.014))); }),
  own('dojo-lantern', (P) => { put(P, STONE, [lathe([[0, 0.14], [0.05, 0.13], [0.08, 0.055], [0.27, 0.05], [0.31, 0.12], [0.35, 0.12]], { k: 0.014 }), ...pair((s) => pair((t) => slab(s * 0.07, 0.41, t * 0.07, 0.025, 0.07, 0.025, 0.01))), hip(0.19, 0.49, 0.1, 0.19, { tile: null, lift: 0.045 }), ball(0, 0.62, 0, 0.042)], { k: 0.012, detail: 50 }); P.trim(LIT, ball(0, 0.41, 0, 0.07, 0.06, 0.07)); }),
];
// A little gable that looks out of a roof.
function gable(w, y, h, d, z) { return bit((a, b, c) => 0.6 * smax(max(b - y - h + abs(a) * (h / w) * 0.92, y - b), abs(c - z + d * 0.4) - d * 0.5, 0.015), -w - 0.02, y, z - d, w + 0.02, y + h, z + d); }
