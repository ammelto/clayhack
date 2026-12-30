// What the deep places are made of by themselves, or by what crawls there: coils laid round and round in the warrens, columns and crystals under them, and on the Plane of Earth stones that nobody could lift.
import { WOOD } from '../form/ornament.js';
import { as1, at, ball, bit, hoop, lathe, less, many, pair, point, put, rock, round, slab, string } from '../form/bits.js';
import { DARK, LIT, PALE, SHADE, coiled, footed, luck, one, plain, worn } from '../form/house.js';
import { PI, TAU, abs, atan2, cos, floor, hypot, line, max, min, saw, sin, sm, smax, sqrt } from '../form/shapes.js';

const HONEY = 0xf0a030, ICE = 0x8fd6e8;
// One long coil, going up round (x, z) and getting narrower: R wide at the foot, h high, made of rolls t thick.
const winding = (x, z, R, h, t, { top = 0.12, belly = 0 } = {}) => { const wide = (y) => { const v = y / h; return R * (1 - v ** 1.7 * (1 - top)) * (1 + belly * sin(min(1, v) * PI)); }; return bit((a, y, c) => { const p = a - x, q = c - z, turn = atan2(p, q) / TAU, s = 2 * saw(y / t - turn) - 1; return 0.72 * smax(hypot(p, q) - wide(max(0, y)) - 0.036 * sqrt(max(0, 1 - 0.97 * s * s)) + 0.018, max(-y - 0.02, y - h), 0.03); }, x - R * (1 + belly) - 0.03, -0.02, z - R * (1 + belly) - 0.03, x + R * (1 + belly) + 0.03, h, z + R * (1 + belly) + 0.03); };
const hole = (x, y, z, r, turn = 0) => at(ball(0, 0, 0, r, r * 1.15, r * 1.9), [x, y, z], { y: turn });
const six = (x, z) => max(abs(x) * 0.866 + abs(z) * 0.5, abs(z));
// Six-sided columns, broken off at a slant. list: [x, z, how high]
const columns = (list, r) => bit((x, y, z) => { let d = 9; for (let i = 0; i < list.length; i++) { const [a, b, h] = list[i], u = x - a, v = z - b; if (abs(u) > r * 1.6 + 0.1 || abs(v) > r * 1.6 + 0.1) { d = min(d, max(abs(u), abs(v)) - r * 1.2); continue; } d = min(d, 0.95 * smax(six(u, v) - r, max(y - h - (luck(i, 2) - 0.5) * 0.5 * u - (luck(i, 5) - 0.5) * 0.5 * v, -y - 0.02), 0.022)); } return d; }, ...[0, 1].flatMap((k) => { const s = k ? 1 : -1, f = k ? max : min; return [f(...list.map((l) => l[0] + s * r * 1.2)), k ? max(...list.map((l) => l[2])) + 0.05 : -0.02, f(...list.map((l) => l[1] + s * r * 1.2))]; }));
// A crystal, cut to six sides and a point, from a to b.
const crystal = (a, b, r) => { const w = b.map((v, i) => v - a[i]), L = hypot(...w), n = w.map((v) => v / L), k = hypot(n[0], n[2]) || 1, u = k > 0.02 ? [n[2] / k, 0, -n[0] / k] : [1, 0, 0], v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]]; return bit((x, y, z) => { const p = [x - a[0], y - a[1], z - a[2]], t = p[0] * n[0] + p[1] * n[1] + p[2] * n[2], q = six(p[0] * u[0] + p[1] * u[1] + p[2] * u[2], p[0] * v[0] + p[1] * v[1] + p[2] * v[2]); return 0.85 * smax(q - min(r * (0.86 + 0.14 * min(1, t / (L * 0.4))), (L - t) * 0.62), -t, 0.008); }, ...a.map((c, i) => min(c, b[i]) - r), ...a.map((c, i) => max(c, b[i]) + r)); };
const pile = (list, o) => list.map(([x, y, z, r], i) => rock(x, y, z, r, i + (o || 0)));

export default [
  // ---- the warrens ----
  one('mound', (P) => put(P, PALE, less(0.03, as1(0.03, winding(0, 0, 0.29, 0.69, 0.115), winding(0.21, 0.09, 0.15, 0.36, 0.1), winding(-0.21, 0.08, 0.14, 0.27, 0.1)), hole(0, 0.08, 0.3, 0.075), hole(0.13, 0.36, 0.17, 0.045, 0.6)), { detail: 42 })),
  one('coilpot', (P) => put(P, PALE, less(0.02, coiled(lathe([[-0.02, 0.21], [0.1, 0.29], [0.26, 0.31], [0.4, 0.24], [0.5, 0.22]], { k: 0.03 }), 0.104, 0.034), at(lathe([[0, 0.2], [0.18, 0.22], [0.4, 0.155]]), [0, 0.12, 0])), { detail: 42 })),
  // Cells pinched up between finger and thumb. In some there is honey.
  one('comb', (P) => {
    const all = []; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const x = (i + (j & 1 ? 0.5 : 0)) * 0.4, z = j * 0.346; if (hypot(x, z) < 0.84) all.push([x, z, 0.13 + 0.15 * luck(i, j) * (1.2 - hypot(x, z)) + 0.06, luck(i + 3, j) > 0.6]); }
    const cells = bit((x, y, z) => { let d = 9; for (const [a, b, h] of all) { const q = six(x - a, z - b); if (q > 0.36) { d = min(d, q - 0.2); continue; } d = min(d, 0.9 * smax(smax(q - 0.195, max(y - h, -y - 0.01), 0.03), -max(q - 0.14, 0.055 - y), 0.02)); } return d; }, -0.95, -0.01, -0.92, 0.95, 0.35, 0.92);
    put(P, PALE, cells, { detail: 34 }); put(P, HONEY, all.filter((c) => c[3]).map(([x, z, h]) => ball(x, h - 0.02, z, 0.145, 0.055, 0.145)), { detail: 36, shine: 1, melt: 0.01 });
  }),
  one('spires', (P) => put(P, PALE, less(0.03, as1(0.04, winding(0, -0.02, 0.27, 1.1, 0.125, { top: 0.13 }), winding(0.31, 0.06, 0.17, 0.68, 0.11), winding(-0.3, 0.04, 0.18, 0.8, 0.115), winding(0.12, 0.3, 0.13, 0.4, 0.1), winding(-0.14, 0.28, 0.12, 0.26, 0.1), winding(0.08, -0.31, 0.14, 0.52, 0.1)), hole(-0.02, 0.1, 0.25, 0.085), hole(-0.31, 0.3, 0.17, 0.05), hole(0.31, 0.27, 0.19, 0.05), hole(0.03, 0.52, 0.2, 0.05)), { detail: 38, melt: 0.03 })),
  // The hall of the queen, wound out of one coil. Honey runs out of its windows.
  one('great-hive', (P) => {
    put(P, 0xe0b060, less(0.03, as1(0.03, winding(0, 0, 0.44, 1.2, 0.15, { top: 0.16, belly: 0.12 })), hole(0, 0.1, 0.44, 0.13), hole(0.3, 0.5, 0.33, 0.07, 0.75), hole(-0.24, 0.66, 0.35, 0.065, -0.6)), { detail: 38, melt: 0.03 });
    P.trim(DARK, [ball(0, 0.09, 0.33, 0.12, 0.13, 0.05)]); put(P, HONEY, [string([[0.31, 0.45, 0.36, 0.05], [0.33, 0.33, 0.38, 0.04], [0.33, 0.21, 0.375, 0.055]], 8), string([[-0.25, 0.61, 0.38, 0.05], [-0.27, 0.5, 0.41, 0.036], [-0.28, 0.41, 0.42, 0.05]], 8), hoop(0, 1.17, 0, 0.055, 0.035)], { k: 0.02, detail: 44, shine: 1 });
  }, plain),

  // ---- the deep ----
  one('basalt', (P) => { const list = []; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const x = (i + (j & 1 ? 0.5 : 0)) * 0.275, z = j * 0.238, q = hypot(x, z * 1.1); if (q < 0.83) list.push([x, z, 0.13 + 0.62 * max(0, 1 - q / 0.95) ** 0.7 * (0.66 + 0.34 * luck(i, j + 9)) * (q < 0.1 ? 1.12 : 1)]); } put(P, PALE, columns(list, 0.128), { detail: 34 }); }),
  one('basalt-small', (P) => put(P, PALE, columns([[0, 0, 0.66], [0.27, 0.01, 0.44], [-0.27, 0.0, 0.5], [0.135, 0.236, 0.3], [-0.135, 0.236, 0.21], [0.135, -0.236, 0.54], [-0.135, -0.236, 0.4]], 0.127), { detail: 42 })),
  // The mouth of a cave with teeth above and below, pulled down with wet fingers.
  one('grotto', (P) => {
    const arc = string([[-0.66, 0.02, 0, 0.23], [-0.6, 0.34, -0.02, 0.2], [-0.36, 0.67, 0, 0.175], [0, 0.79, 0, 0.17], [0.36, 0.66, 0.01, 0.17], [0.62, 0.33, 0, 0.19], [0.69, 0.02, 0.02, 0.23]], 30);
    put(P, PALE, [footed(worn(arc, (x, y, z) => { const t = 2 * saw(atan2(x, y + 0.2) * 2.3 + z * 1.2) - 1; return 0.028 * (1 - t * t); })), ...[[-0.33, 0.6, 0.26, 0.075], [-0.1, 0.68, 0.34, 0.08], [0.15, 0.68, 0.22, 0.07], [0.34, 0.58, 0.18, 0.06]].map(([x, y, h, r]) => point([x, y, 0.02], [x, y - h, 0.03], r, { flat: 0.9, tip: 0.2 })), ...[[-0.24, 0.2, 0.08], [0.04, 0.15, 0.085], [0.29, 0.24, 0.085]].map(([x, h, r]) => point([x, 0, 0.03], [x, h, 0.02], r, { flat: 0.9, tip: 0.2 }))], { k: 0.04, detail: 36, melt: 0.03 });
  }),
  // A cathedral that nobody built.
  one('crystal-spire', (P) => {
    const tall = [[0, 0, 0.02, 1.29, 0, 0.145], [0.18, 0.05, 0.27, 0.9, 0.08, 0.115], [-0.19, 0.03, -0.31, 0.99, 0.04, 0.115], [0.06, 0.19, 0.1, 0.62, 0.32, 0.1], [-0.05, -0.18, -0.09, 0.78, -0.28, 0.1], [0.28, -0.1, 0.43, 0.5, -0.16, 0.085], [-0.24, 0.17, -0.42, 0.45, 0.29, 0.08]];
    put(P, ICE, tall.map(([x, z, X, Y, Z, r]) => crystal([x, -0.02, z], [X, Y, Z], r)), { k: 0.004, detail: 44, shine: 1, paint: (x, y) => (y > 0.8 ? 0xd8f4fa : y > 0.35 ? ICE : 0x5fa8c8) }); put(P, 0x7d8a86, pile(round(8, (c, s, i) => [[c * 0.32, 0.04, s * 0.3, 0.115 + 0.03 * luck(i)]])), { k: 0.03, detail: 38, melt: 0.03 });
  }, plain),

  // ---- the Plane of Earth ----
  // One slab folded on another, and all of it bent up in the middle.
  one('folds', (P) => { const top = (x, z) => 0.1 + 0.44 * sm(1, 0, hypot(x * 1.1 + 0.3 * z, z * 1.15) / 0.95), LAYER = 0.115; put(P, PALE, bit((x, y, z) => { const h = top(x, z), fold = y + 0.075 * sin(x * 4 + z * 1.5), k = saw(fold / LAYER), t = 2 * k - 1, q = hypot(x / 0.9, z / 0.8); return 0.55 * smax(max(y - h, (q - 1 + 0.05 * sin(atan2(x, z) * 5)) * 0.8) + 0.035 * t * t, -y - 0.01, 0.02); }, -0.95, -0.01, -0.85, 0.95, 0.56, 0.85), { detail: 34, paint: (x, y, z) => (floor((y + 0.075 * sin(x * 4 + z * 1.5)) / LAYER) & 1 ? 0xc89a70 : PALE) }); }),
  one('menhirs', (P) => {
    const n = 7, spot = (i) => { const a = ((i % n) / n) * TAU + 0.2; return [sin(a) * 0.4, cos(a) * 0.4, a]; };
    put(P, PALE, [...many(n, (i) => { const [x, z, a] = spot(i), h = [0, 1, 4, 5].includes(i) ? 0.42 : 0.3 + 0.12 * luck(i); return at(slab(0, h / 2, 0, 0.088, h / 2 + 0.03, 0.062, 0.05), [x, 0, z], { y: a, z: (luck(i, 2) - 0.5) * 0.12 }); }), ...[0, 4].map((i) => { const [x, z] = spot(i), [X, Z] = spot(i + 1); return at(slab(0, 0.455, 0, 0.235, 0.055, 0.075, 0.045), [(x + X) / 2, 0, (z + Z) / 2], { y: -atan2(Z - z, X - x) }); }), footed(ball(0, 0, 0, 0.14, 0.09, 0.1))], { k: 0.012, detail: 42 });
  }),
  // Great stones, each cut to fit the ones it lies on, in a wall that bends round.
  one('giants', (P) => {
    const cell = (u, y) => { let a = 9, b = 9; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const p = floor(u / 0.34) + i, q = floor(y / 0.29) + j, d = hypot(u - (p + 0.25 + 0.5 * luck(p, q)) * 0.34, y - (q + 0.25 + 0.5 * luck(p + 7, q)) * 0.29); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return b - a; };
    put(P, PALE, bit((x, y, z) => { const r = hypot(x, z + 0.75), u = atan2(x, z + 0.75) * 0.95, top = 0.71 - 0.13 * (sm(0.2, 0.25, abs(u)) + sm(0.46, 0.51, abs(u)) + sm(0.7, 0.75, abs(u))), gap = max(0, 1 - cell(u, y) / 0.075); return 0.72 * smax(max(abs(r - 0.93) - 0.15 + 0.045 * gap * gap, abs(u) - 0.88), max(y - top, -y - 0.01), 0.045); }, -0.9, -0.01, -0.29, 0.9, 0.73, 0.34), { detail: 40, melt: 0.03 });
  }),
  // A mountain with a hall in it. The door is as high as whoever made it.
  one('mountain-hall', (P) => {
    const peak = (x, z, r, h, s) => bit((a, y, c) => { const p = a - x, q = c - z, t = atan2(p, q), v = max(0, y / h), out = r * max(0, 1 - v) ** 0.9 * (0.9 + 0.13 * abs(cos(t * 2.5 + s))) + 0.025; return 0.6 * smax(hypot(p, q) - out, max(-y - 0.02, y - h), 0.03); }, x - r - 0.05, -0.02, z - r - 0.05, x + r + 0.05, h, z + r + 0.05);
    put(P, PALE, less(0.02, as1(0.07, peak(0, -0.06, 0.62, 1.2, 0.4), peak(-0.43, 0.02, 0.36, 0.7, 1.3), peak(0.44, 0, 0.35, 0.58, 2.2)), slab(0, 0.17, 0.52, 0.15, 0.22, 0.2, 0.02)), { detail: 34, melt: 0.03, paint: (x, y) => (y > 0.84 + 0.05 * sin(x * 16) ? 0xffffff : PALE) });
    put(P, SHADE, [...pair((s) => [slab(s * 0.18, 0.2, 0.47, 0.055, 0.22, 0.06, 0.025), slab(s * 0.18, 0.4, 0.47, 0.072, 0.03, 0.075, 0.02)]), slab(0, 0.45, 0.47, 0.265, 0.045, 0.07, 0.03), slab(0, 0.02, 0.55, 0.25, 0.034, 0.115, 0.022)], { k: 0.01, detail: 44 }); P.trim(WOOD, at(worn(slab(0, 0, 0, 0.14, 0.2, 0.025, 0.012), (x) => 0.02 * line(x / 0.016, 1)), [0, 0.21, 0.385])); P.trim(LIT, pair((s) => ball(s * 0.045, 0.2, 0.42, 0.024)));
  }),
];
