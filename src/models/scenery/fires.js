// Gehennom, where everything was somebody's bone or claw, and the Plane of Fire, where the kilns are.
import { BONE, IRON } from '../form/ornament.js';
import { as1, at, ball, bit, disc, hoop, lathe, less, many, pair, put, round, slab, string } from '../form/bits.js';
import { DARK, LIT, PALE, SHADE, arch, drawn, footed, glazed, one, plain, rows, wall, worn } from '../form/house.js';
import { TAU, abs, atan2, cos, hypot, max, mix, saw, sin, smax } from '../form/shapes.js';

const HOT = 0xf0601e, EMBER = 0xb8402a, BRICK = { h: 0.092, edge: 0.03, deep: 0.02 };
// Knuckles: a ridge round it at every step.
const knuckled = (a, step, deep = 0.014) => worn(a, (x, y) => deep * (0.5 + 0.5 * cos((y / step) * TAU)));
const skull = (x, y, z, r) => [less(0.02, as1(0.04, ball(x, y, z, r, r * 0.92, r * 0.95), slab(x, y - r * 0.78, z + r * 0.35, r * 0.52, r * 0.42, r * 0.5, r * 0.25)), pair((s) => ball(x + s * r * 0.4, y - r * 0.08, z + r * 0.98, r * 0.3, r * 0.34, r * 0.4)), pair((s) => slab(x + s * r * 0.17, y - r * 1.16, z + r * 0.85, 0.008, r * 0.2, r * 0.2, 0.004)))];
// Fire: licks drawn up between two fingers, each bent over at the tip.
const lick = ([x, z, r, h, lean]) => string([[x, 0.02, z, r * 0.8], [x + lean * 0.3, h * 0.22, z, r], [x + lean, h * 0.52, z, r * 0.62], [x - lean * 0.2, h * 0.8, z, r * 0.28], [x + lean * 0.8, h, z, 0.02]], 18);
const fire = (P, list, y0 = 0) => list.forEach(([color, ...all]) => put(P, color, footed(as1(0.02, ...all.map(lick)), y0), { detail: 44, shine: 0.5, melt: 0.014 }));

export default [
  // ---- Gehennom ----
  // Something that lay down here once.
  one('ribs', (P) => put(P, BONE, [string([[-0.86, 0.05, 0, 0.05], [-0.5, 0.1, 0.01, 0.062], [0, 0.11, 0.02, 0.066], [0.45, 0.1, 0.01, 0.06], [0.86, 0.045, 0, 0.035]], 24), ...many(8, (i) => { const x = -0.7 + i * 0.19; return ball(x, 0.115, 0.01, 0.055, 0.085 - 0.004 * i, 0.075 - 0.003 * i); }), ...many(4, (i) => pair((s) => { const x = -0.54 + i * 0.33, h = 0.7 - 0.09 * abs(i - 1.2), w = 0.41 - 0.035 * abs(i - 1.2); return string([[x, 0.1, s * 0.05, 0.055], [x - 0.02, 0.13, s * w * 0.75, 0.05], [x - 0.02, h * 0.52, s * w, 0.047], [x + 0.04, h * 0.9, s * w * 0.7, 0.04], [x + 0.1, h, s * w * 0.25, 0.024]], 20); }))], { k: 0.024, detail: 40, melt: 0.03 }), plain),
  // A hand that comes up out of the slab, and holds a fire.
  one('claws', (P) => {
    put(P, PALE, [...round(5, (c, s, i) => knuckled(string([[c * 0.36, 0.0, s * 0.36, 0.125], [c * 0.5, 0.22, s * 0.5, 0.108], [c * 0.5, 0.46, s * 0.5, 0.092], [c * 0.43, 0.62, s * 0.43, 0.07]], 14), 0.21, 0.02), 0.3), footed(hoop(0, 0.03, 0, 0.36, 0.1))], { k: 0.04, detail: 36, melt: 0.03 });
    put(P, DARK, round(5, (c, s) => string([[c * 0.43, 0.63, s * 0.43, 0.092], [c * 0.34, 0.79, s * 0.34, 0.066], [c * 0.18, 0.93, s * 0.18, 0.018]], 12), 0.3), { detail: 42, shine: 0.6 }); fire(P, [[HOT, [0, 0, 0.17, 0.52, 0.05], [0.1, 0.05, 0.1, 0.34, 0.04], [-0.1, 0.04, 0.1, 0.38, -0.04]], [LIT, [0.02, 0.13, 0.085, 0.28, -0.03]]]);
  }),
  // Two tusks for posts, and whoever they belonged to looks down from the top.
  one('bone-gate', (P) => {
    put(P, BONE, [...pair((s) => [string([[s * 0.36, 0.0, 0, 0.09], [s * 0.45, 0.26, 0, 0.085], [s * 0.42, 0.55, 0, 0.075], [s * 0.25, 0.8, 0, 0.062], [s * 0.05, 0.9, 0, 0.05]], 20), footed(ball(s * 0.36, 0.02, 0, 0.13, 0.085, 0.115)), ...many(2, (i) => string([[s * (0.45 - i * 0.035), 0.34 + i * 0.22, 0, 0.045], [s * (0.53 - i * 0.05), 0.38 + i * 0.22, 0.01, 0.034], [s * (0.55 - i * 0.05), 0.47 + i * 0.22, 0.01, 0.014]], 10))]), ...skull(0, 0.9, 0.02, 0.15)], { k: 0.026, detail: 46, melt: 0.026 });
    P.trim(DARK, pair((s) => ball(s * 0.06, 0.887, 0.115, 0.042, 0.046, 0.026))); put(P, DARK, pair((s) => string([[s * 0.11, 0.96, 0.01, 0.045], [s * 0.21, 1.0, 0, 0.036], [s * 0.26, 1.07, 0, 0.014]], 10)), { detail: 46, shine: 0.5 });
  }, plain),
  // A tower wrung out of one piece, holding up an eye of fire between its horns.
  one('dark-spire', (P) => {
    const body = drawn(lathe([[-0.02, 0.3], [0.12, 0.245], [0.45, 0.2], [0.85, 0.165], [0.98, 0.21], [1.03, 0.23]], { k: 0.03 }), 6, 0.036, { twist: 1.3 });
    put(P, 0x4a3436, [less(0.016, body, at(arch(0.075, 0.12, 0.09, { point: 0.6 }), [0, 0, 0.27]), at(arch(0.036, 0.09, 0.09, { point: 0.6 }), [0, 0.52, 0.18])), ...round(5, (c, s) => string([[c * 0.17, 0.97, s * 0.17, 0.066], [c * 0.29, 1.12, s * 0.29, 0.055], [c * 0.28, 1.28, s * 0.28, 0.038], [c * 0.19, 1.42, s * 0.19, 0.014]], 14), 0.31), ...round(5, (c, s) => string([[c * 0.2, 0.17, s * 0.2, 0.09], [c * 0.31, 0.06, s * 0.31, 0.07], [c * 0.4, 0.03, s * 0.4, 0.034]], 10), 0.94)], { k: 0.034, detail: 40, melt: 0.03 });
    put(P, HOT, [ball(0, 1.2, 0, 0.135), at(arch(0.066, 0.12, 0.02, { point: 0.6 }), [0, 0, 0.185]), at(arch(0.036, 0.09, 0.02, { point: 0.6 }), [0, 0.52, 0.11])], { detail: 46, shine: 1, melt: 0.008 }); P.trim(DARK, ball(0, 1.2, 0.105, 0.034, 0.085, 0.045), { shine: 0.8 });
  }, plain),

  // ---- the Plane of Fire ----
  // A kiln like the one in class: brick, a round roof, and a door that glows round the edges.
  one('kiln', (P) => {
    const W = 0.5, D = 0.37, body = bit((x, y, z) => { const r = y > 0.24 ? hypot(z, (y - 0.24) * 1.18) : abs(z); return 0.82 * (smax(smax(r - D, -y - 0.02, 0.02), abs(x) - W, 0.03) + rows(abs(z) > D * 0.8 || y > 0.3 ? x : z + 0.09, y > 0.24 ? 0.24 + atan2(y - 0.24, abs(z)) * D : y, { ...BRICK, h: 0.094, w: 0.2 })); }, -W, -0.02, -D, W, 0.56, D);
    put(P, PALE, [less(0.02, body, at(arch(0.135, 0.17, 0.09), [0, 0, D])), slab(0, 0.012, 0, 0.58, 0.032, 0.44, 0.02), slab(0.3, 0.5, -0.05, 0.08, 0.15, 0.08, 0.025), slab(0.3, 0.63, -0.05, 0.105, 0.04, 0.105, 0.025)], { k: 0.012, detail: 42, melt: 0.026 });
    put(P, SHADE, at(string([[-0.165, 0.03, 0, 0.036], [-0.165, 0.17, 0, 0.036], [-0.115, 0.29, 0, 0.036], [0, 0.337, 0, 0.036], [0.115, 0.29, 0, 0.036], [0.165, 0.17, 0, 0.036], [0.165, 0.03, 0, 0.036]], 24), [0, 0, D + 0.01]), { detail: 44 }); P.trim(HOT, footed(ball(0, 0.03, D - 0.06, 0.13, 0.24, 0.05)), { shine: 0.8 }); P.trim(LIT, footed(ball(0, 0.03, D - 0.02, 0.07, 0.12, 0.03)), { shine: 0.8 });
  }),
  // The old kind, as tall as a house, and round as a bottle.
  one('bottle-kiln', (P) => {
    const body = wall(lathe([[-0.02, 0.4], [0.2, 0.405], [0.42, 0.36], [0.66, 0.23], [0.82, 0.15], [1.02, 0.135], [1.08, 0.165]], { k: 0.03 }), 0.36, 10, { ...BRICK, h: 0.105, from: -0.02 });
    put(P, PALE, less(0.018, body, at(arch(0.11, 0.15, 0.1), [0, 0, 0.39]), disc(0, 1.1, 0, 0.09, 0.12)), { detail: 40, melt: 0.026 }); put(P, SHADE, at(string([[-0.14, 0.0, 0, 0.034], [-0.14, 0.15, 0, 0.034], [-0.1, 0.25, -0.005, 0.034], [0, 0.29, -0.015, 0.034], [0.1, 0.25, -0.005, 0.034], [0.14, 0.15, 0, 0.034], [0.14, 0.0, 0, 0.034]], 24), [0, 0, 0.395]), { detail: 44 });
    P.trim(IRON, [hoop(0, 0.4, 0, 0.365, 0.024), hoop(0, 0.7, 0, 0.215, 0.024)], { shine: 0.5 }); P.trim(HOT, footed(ball(0, 0.02, 0.325, 0.105, 0.23, 0.045)), { shine: 0.8 }); P.trim(LIT, footed(ball(0, 0.02, 0.36, 0.055, 0.12, 0.03)), { shine: 0.8 }); P.trim(DARK, disc(0, 1.0, 0, 0.1, 0.02));
  }),
  one('tongue', (P) => fire(P, [[EMBER, [0, -0.04, 0.2, 0.73, 0.07], [0.15, -0.05, 0.1, 0.42, 0.05], [-0.15, -0.03, 0.11, 0.5, -0.05]], [0xf08a30, [0.03, 0.12, 0.125, 0.46, -0.05], [-0.11, 0.1, 0.075, 0.3, -0.02]], [LIT, [0.0, 0.22, 0.075, 0.27, 0.035]]]), plain),
  // It has boiled over, more than once.
  glazed(one('volcano', (P) => {
    const R = (y) => 0.66 * max(0, 1 - y / 1.32) ** 1.4 + 0.11, body = bit((x, y, z) => { const a = atan2(x, z), t = 2 * saw((a / TAU) * 9 + 0.12 * sin(y * 6)) - 1; return 0.6 * smax(hypot(x, z) - R(y) + 0.05 * (1 - t * t) * (1 - y * 0.75) - 0.02, max(-y - 0.02, y - 0.93), 0.03); }, -0.8, -0.02, -0.8, 0.8, 0.93, 0.8);
    put(P, 0x7a4638, less(0.03, body, ball(0, 0.97, 0, 0.17, 0.17, 0.17)), { detail: 36, melt: 0.03 }); const run = (a, end, r) => string(many(6, (i) => { const y = mix(0.95, end, i / 5), b = a + 0.1 * sin(i * 1.5 + a), q = R(max(0, y)) - 0.012 - (i ? 0 : 0.05); return [[sin(b) * q, y, cos(b) * q, r + 0.007 * i]]; }), 24);
    put(P, HOT, [disc(0, 0.875, 0, 0.16, 0.035, 0.02), run(0.35, 0.05, 0.05), run(1.75, 0.34, 0.042), run(-0.95, 0.2, 0.046), run(3.2, 0.12, 0.046)], { k: 0.02, detail: 42, shine: 1, melt: 0.01 }); put(P, LIT, ball(0, 0.9, 0, 0.09, 0.045, 0.09), { detail: 46, shine: 1 });
  }, plain), 1),
];
