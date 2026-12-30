// What was cut with a wire and fits together to the hair: the puzzles of Sokoban. And what was built to be left alone: the towers and walls of Fort Ludios.
import { GOLD, IRON, WOOD } from '../form/ornament.js';
import { at, ball, bit, disc, lathe, less, many, pair, point, put, rod, round, slab, string } from '../form/bits.js';
import { DARK, LIT, PALE, SHADE, arch, door, footed, luck, one, plain, square, laid, wall, worn } from '../form/house.js';
import { TAU, abs, atan2, cos, hypot, max, saw, sin, sm, smax } from '../form/shapes.js';

// Slabs from one block, each turned a little on the one under it. Every other one is of a darker clay.
const cut = (P, n, w, d, h, detail = 28) => { const all = many(n, (i) => at(slab(0, 0, 0, w * (1 - i * 0.045), h - 0.004, d * (1 - i * 0.045), 0.02), [0.03 * sin(i * 2.1), h + i * h * 2, 0.03 * cos(i * 1.7)], { y: 0.15 * i - 0.1 })); put(P, PALE, all.filter((_, i) => i % 2 === 0), { detail }); put(P, SHADE, all.filter((_, i) => i % 2), { detail }); };
// Boards nailed round a box, with one across.
const crate = ([x, y, z, s, turn]) => at(worn(slab(0, 0, 0, s, s, s, 0.02), (a, b, c) => { const p = abs(a), q = abs(b), r = abs(c), [u, v] = r >= p && r >= q ? [a, b] : p >= q ? [c, b] : [a, c]; return 0.022 * sm(0.012, -0.012, max(abs(u), abs(v)) - s + 0.066) * sm(0.026, 0.056, abs(u - v) * 0.707); }), [x, y + s, z], { y: turn });
const FORT = { h: 0.155, edge: 0.036, deep: 0.022 };
// Teeth along the top of a wall.
const teeth = (n, r, y, w = 0.055) => round(n, (c, s, _, a) => at(slab(0, y, 0, 0.034, 0.055, w, 0.022), [c * r, 0, s * r], { y: -a }), 0.3);

export default [
  // ---- Sokoban ----
  one('cut-slabs', (P) => cut(P, 5, 0.72, 0.56, 0.0475)),
  one('cut-small', (P) => cut(P, 4, 0.37, 0.28, 0.0425, 40)),
  // Six bars locked into each other. No two of them come out before the third.
  one('burr', (P) => { const u = 0.106, L = 0.455, bar = (w, d) => pair((s) => at(slab(0, 0, 0, ...w, 0.026), [d[0] * s * u, 0.46 + d[1] * s * u, d[2] * s * u])); put(P, PALE, bar([L, u - 0.005, u - 0.002], [0, 1, 0]), { detail: 40 }); put(P, 0xc08a58, bar([u - 0.002, L, u - 0.005], [0, 0, 1]), { detail: 40 }); put(P, 0x7f8f9e, bar([u - 0.005, u - 0.002, L], [1, 0, 0]), { detail: 40 }); }),
  // A way in, and only one way: walls a hand high, laid on a square of slab.
  one('key', (P) => {
    const r = 0.61, s = 0.235, way = [[-r, -r], [r, -r], [r, r], [-r, r], [-r, -r + 2 * s - 0.05], [r - s, -r + 2 * s - 0.05], [r - s, r - s], [-r + s, r - s], [-r + s, 0.08], [0.1, 0.08]];
    put(P, PALE, [slab(0, 0.025, 0, 0.68, 0.04, 0.68, 0.025), ...many(way.length - 1, (i) => { const [a, b] = way[i], [c, d] = way[i + 1]; return slab((a + c) / 2, 0.085, (b + d) / 2, abs(a - c) / 2 + 0.045, 0.062, abs(b - d) / 2 + 0.045, 0.028); })], { k: 0.012, detail: 38 }); put(P, 0xd8402f, ball(-0.12, 0.09, 0.225, 0.07), { detail: 46, shine: 0.6 });
  }),
  one('crate-tower', (P) => {
    const list = [[-0.24, 0, -0.17, 0.205, 0.06], [0.22, 0, -0.18, 0.2, -0.08], [-0.21, 0, 0.27, 0.195, -0.1], [0.23, 0, 0.25, 0.19, 0.14], [-0.13, 0.405, -0.04, 0.205, 0.2], [0.27, 0.395, -0.05, 0.17, -0.12], [0.0, 0.81, -0.03, 0.18, -0.16], [0.02, 1.165, -0.02, 0.15, 0.3]].map((b, i) => [crate(b), i % 3]);
    [0xb98550, 0x9c6a3e, 0xcf9f66].forEach((color, k) => put(P, color, list.filter((b) => b[1] === k).map((b) => b[0]), { detail: 40, k: 0.004 }));
  }, plain),

  // ---- Fort Ludios ----
  one('tower', (P) => {
    put(P, PALE, [wall(lathe([[-0.02, 0.27], [0.08, 0.245], [0.52, 0.23]], { k: 0.02 }), 0.235, 6, { ...FORT, from: -0.02 }), less(0.02, disc(0, 0.6, 0, 0.285, 0.075, 0.03), disc(0, 0.69, 0, 0.2, 0.08, 0.02)), ...round(8, (c, s) => ball(c * 0.24, 0.525, s * 0.24, 0.045, 0.05, 0.045)), ...teeth(7, 0.243, 0.71)], { k: 0.012, detail: 42, melt: 0.03 });
    door(P, [0, 0, 0.235], 0.075, 0.12); P.trim(DARK, [2.1, 4.1].map((a) => at(slab(0, 0.35, 0.23, 0.024, 0.075, 0.02, 0.018), [0, 0, 0], { y: a })));
  }),
  one('rampart', (P) => put(P, PALE, [laid(slab(0, 0.175, 0, 0.35, 0.2, 0.08, 0.025), (x, z) => (z > 0 ? x : 1.4 - x), { ...FORT, h: 0.125, w: 0.233, from: 0 }), slab(0, 0.375, 0, 0.365, 0.03, 0.105, 0.022), ...[-0.27, 0, 0.27].map((x) => slab(x, 0.44, 0, 0.08, 0.06, 0.07, 0.025))], { k: 0.01, detail: 46 })),
  // Four corner towers and a gate with bars. What is set on it stands between them.
  one('keep', (P) => {
    const R = 0.31, body = laid(slab(0, 0.38, 0, R, 0.41, R, 0.03), square(R), { ...FORT, w: 0.31, from: -0.03 }), corner = pair((s) => pair((t) => [wall(lathe([[-0.02, 0.142], [0.08, 0.125], [0.8, 0.115]], { x: s * 0.3, z: t * 0.3, k: 0.02 }), 0.12, 3, { ...FORT, from: -0.02 }), less(0.014, disc(s * 0.3, 0.85, t * 0.3, 0.138, 0.055, 0.024), disc(s * 0.3, 0.92, t * 0.3, 0.075, 0.06, 0.02))]));
    put(P, PALE, [less(0.02, body, at(arch(0.12, 0.2, 0.05), [0, 0, 0.31])), slab(0, 0.785, 0, 0.33, 0.03, 0.33, 0.02), ...corner], { k: 0.012, detail: 38, melt: 0.028 }); put(P, SHADE, at(string([[-0.135, 0, 0, 0.034], [-0.135, 0.2, 0, 0.034], [-0.09, 0.3, 0, 0.034], [0, 0.337, 0, 0.034], [0.09, 0.3, 0, 0.034], [0.135, 0.2, 0, 0.034], [0.135, 0, 0, 0.034]], 24), [0, 0, 0.315]), { detail: 44 });
    P.trim(DARK, slab(0, 0.15, 0.255, 0.11, 0.17, 0.015)); P.trim(IRON, [...[-0.066, 0, 0.066].map((x) => rod([x, 0, 0.29], [x, 0.3, 0.29], 0.018)), rod([-0.11, 0.17, 0.29], [0.11, 0.17, 0.29], 0.018)], { shine: 0.5 }); P.trim(DARK, pair((s) => slab(s * 0.3, 0.52, 0.41, 0.022, 0.07, 0.02, 0.018)));
  }),
  // Coins, each pressed out with a thumb, poured out in a heap.
  one('gold-heap', (P) => {
    const heap = (x, z) => 0.25 * max(0, 1 - (hypot(x, z) / 0.36) ** 1.3), coins = many(17, (i) => { const a = i * 2.4, q = 0.325 * Math.sqrt((i + 0.4) / 17), x = cos(a) * q, z = sin(a) * q; return at(worn(disc(0, 0, 0, 0.082, 0.02, 0.014), (p, y, r) => 0.008 * sm(0.058, 0.044, hypot(p, r))), [x, max(0.02, heap(x, z) + 0.012), z], { x: 0.75 * (z / 0.36) + (luck(i) - 0.5) * 0.4, z: -0.75 * (x / 0.36) + (luck(i, 4) - 0.5) * 0.4 }); });
    put(P, 0xd09a30, footed(ball(0, 0, 0, 0.33, 0.235, 0.31)), { detail: 40, shine: 0.8 }); put(P, LIT, coins, { detail: 48, k: 0.003, shine: 0.9, melt: 0.008 });
  }, plain),
  // Stripes of two clays, rolled out and hung over a pole.
  one('tent', (P) => {
    const N = 6, cloth = (k) => bit((x, y, z) => { const a = atan2(x, z), r = hypot(x, z), v = max(0, y / 0.9), out = 0.42 * max(0, 1 - v) ** 0.82 + 0.018 - 0.026 * (1 - v) * abs(cos((a * N) / 2)), mine = (abs(saw((a / TAU) * (N / 2) + 0.5 * k + 0.25) - 0.5) - 0.25) * r * (TAU / (N / 2)); return 0.62 * smax(smax(max(r - out, -y - 0.01, y - 0.93), mine, 0.01), -max(abs(x) - 0.12 * (1 - y / 0.42), y - 0.42, 0.18 - z), 0.012); }, -0.44, -0.01, -0.44, 0.44, 0.93, 0.44);
    put(P, 0xc8483a, cloth(0), { detail: 40, melt: 0.01 }); put(P, 0xfff2e0, cloth(1), { detail: 40, melt: 0.01 }); P.trim(DARK, footed(ball(0, 0, 0.17, 0.12, 0.36, 0.04))); P.trim(WOOD, rod([0, 0.86, 0], [0, 0.98, 0], 0.024)); P.trim(GOLD, ball(0, 0.985, 0, 0.042), { shine: 0.6 });
    P.trim(WOOD, pair((s) => [point([s * 0.42, 0, 0.18], [s * 0.45, 0.09, 0.19], 0.026, { flat: 1, tip: 0.6 })]));
  }, plain),
];
