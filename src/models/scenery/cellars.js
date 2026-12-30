// The first cellars, of loaves patted into rows and barrels of ale, and the gardens under them, where everybody lives in what grows there.
import { IRON } from '../form/ornament.js';
import { at, ball, bit, disc, hoop, lathe, less, many, pair, point, put, rod, round, slab, string } from '../form/bits.js';
import { DARK, LIT, PALE, SHADE, TILE, arch, door, drawn, footed, leaves, luck, one, pane, plain, rows, spire, wall } from '../form/house.js';
import { PI, abs, atan2, cos, hypot, line, max, saw, sin, sm, smax } from '../form/shapes.js';

const LOAF = { h: 0.15, edge: 0.06, deep: 0.03 }, MOUTH = 0xf0702a;
// Staves, swelling in the middle, held by two hoops. It lies on its side.
const barrel = (x, y, z, r, L, turn = 0) => ({ wood: at(drawn(lathe([[-L, r * 0.8], [0, r], [L, r * 0.8]], { k: 0.02 }), 9, 0.013), [x, y, z], { x: PI / 2, y: turn }), hoops: pair((s) => at(hoop(0, s * L * 0.58, 0, r * 0.925, 0.022), [x, y, z], { x: PI / 2, y: turn })), tap: at(rod([0, 0, 0], [0, 0, 0.05], 0.028), [x + sin(turn) * L, y - r * 0.42, z + cos(turn) * L], { y: turn }) });
const cask = (P, all) => { put(P, 0xa8683c, all.map((b) => b.wood), { k: 0.004, detail: 46 }); P.trim(DARK, all.map((b) => b.hoops)); P.trim(LIT, all.map((b) => b.tap), { shine: 0.5 }); };

// The cap of a toadstool: r wide, h high, hollow underneath.
const cap = (r, h, y) => bit((x, u, z) => { const q = hypot(x, z) / r, v = u - y; return 0.7 * smax(r * (hypot(q, max(0, v) / h) - 1), -v - 0.1 + 0.16 * q * q, 0.04); }, -r, y - 0.12, -r, r, y + h, r);
const spots = (r, h, y, list) => list.map(([a, up, s]) => at(ball(0, 0, 0, s, s * 0.45, s), [sin(a) * cos(up) * r * 0.98, y + sin(up) * h * 0.98, cos(a) * cos(up) * r * 0.98], { x: PI / 2 - up, y: a }));

export default [
  // ---- the cellars ----
  // An oven of a house: loaves laid over a round arch, open in front, with barrels put away in it.
  one('vault', (P) => {
    const R = 0.37, body = bit((x, y, z) => { const r = y > 0.27 ? hypot(x, y - 0.27) : abs(x); return 0.85 * (smax(max(r - R, -y - 0.02), abs(z) - 0.4, 0.05) + rows(z + 9, y > 0.27 ? 1.27 + atan2(abs(x), y - 0.27) * -R + R * 1.57 - 0.6 : y, { h: 0.135, w: 0.27, edge: 0.055, deep: 0.028 })); }, -R, -0.02, -0.4, R, 0.64, 0.4);
    put(P, PALE, [less(0.03, body, at(arch(0.225, 0.25, 0.34), [0, 0, 0.16])), ...many(7, (i) => { const a = ((i + 0.5) / 7 - 0.5) * PI; return at(slab(0, 0, 0, 0.068, 0.058, 0.055, 0.035), [sin(a) * 0.3, 0.27 + cos(a) * 0.3, 0.4], { z: -a }); }), ...pair((s) => [slab(s * 0.3, 0.045, 0.4, 0.062, 0.062, 0.055, 0.035), slab(s * 0.3, 0.17, 0.4, 0.06, 0.062, 0.055, 0.035)])], { k: 0.012, detail: 40, melt: 0.03 });
    cask(P, [barrel(-0.1, 0.105, 0.1, 0.105, 0.13), barrel(0.11, 0.1, 0.12, 0.1, 0.13)]);
  }),
  // A round tower. Its floor above stands out over the wall, on a row of pressed corbels: what comes next is set on that.
  one('turret', (P) => {
    put(P, PALE, [wall(lathe([[-0.02, 0.285], [0.07, 0.262], [0.3, 0.238], [0.48, 0.238]], { k: 0.02 }), 0.25, 6, { h: 0.132, edge: 0.05, deep: 0.027, from: -0.02 }), disc(0, 0.55, 0, 0.295, 0.05, 0.035), ...round(9, (c, s) => ball(c * 0.25, 0.495, s * 0.25, 0.047, 0.05, 0.047), 0.2)], { k: 0.012, detail: 44, melt: 0.03 });
    P.trim(DARK, [0.3, 2.4, 4.5].map((a) => at(at(arch(0.036, 0.07, 0.02), [0, 0.26, 0.235]), [0, 0, 0], { y: a })));
  }),
  one('roof-cone', (P) => { put(P, TILE, spire(0.335, 0.47, { h: 0.125, n: 10, bend: 0.92 }), { detail: 46, melt: 0.03 }); P.trim(LIT, [ball(0, 0.475, 0, 0.044), point([0, 0.49, 0], [0, 0.575, 0], 0.03)], { shine: 0.5 }); }, plain),
  one('barrels', (P) => cask(P, [barrel(-0.17, 0.16, 0, 0.165, 0.2, 0.06), barrel(0.17, 0.16, 0.02, 0.165, 0.2, -0.05), barrel(0, 0.44, 0.01, 0.16, 0.19, 0.03)]), plain),
  // What is left of a corner of somewhere: whole loaves, stepping down to where they fell.
  one('wall-ruin', (P) => {
    const list = []; const row = (n, y, x0, z0, dx, dz, turn) => { for (let i = 0; i < n; i++) list.push([x0 + dx * i, y, z0 + dz * i, turn]); };
    row(5, 0.085, -0.5, 0, 0.27, 0, 0); row(4, 0.235, -0.36, 0, 0.27, 0, 0); row(2, 0.385, -0.49, 0, 0.27, 0, 0); row(1, 0.52, -0.38, 0, 0, 0, 0); row(2, 0.085, -0.57, 0.24, 0, 0.27, PI / 2); row(1, 0.235, -0.57, 0.14, 0, 0, PI / 2); list.push([0.42, 0.08, 0.32, 0.7], [0.05, 0.075, 0.42, -0.4]);
    put(P, PALE, list.map(([x, y, z, t], i) => at(slab(0, 0, 0, 0.132, 0.079, 0.095, 0.055), [x, y, z], { y: t + (luck(i) - 0.5) * 0.12, z: (luck(i, 2) - 0.5) * 0.06 })), { k: 0.01, detail: 42 });
  }),
  // A small humped bridge, its sides laid up a hand higher than the way over it.
  one('bridge', (P) => put(P, PALE, bit((x, y, z) => { const hump = 0.29 * cos((x / 0.6) * 1.25), v = abs(z), top = hump + 0.095 * sm(0.095, 0.115, v) - 0.03 - 0.022 * line(saw((x + 0.075) / 0.15) - 0.5, 0.2) * sm(0.09, 0.11, v), under = hypot(x, (y + 0.02) * 1.35) - 0.27; return 0.72 * smax(smax(max(y - top, -y - 0.02), max(v - 0.17, abs(x) - 0.6), 0.03), -under, 0.02); }, -0.6, -0.02, -0.17, 0.6, 0.38, 0.17), { detail: 44 })),
  // The great copper of a brewhouse, with its neck bent over into a coil and down into a tub.
  one('brewhouse', (P) => {
    put(P, PALE, less(0.03, wall(lathe([[-0.02, 0.43], [0.12, 0.42], [0.32, 0.385]], { k: 0.05 }), 0.41, 8, { ...LOAF, h: 0.17, from: -0.02 }), at(arch(0.095, 0.07, 0.12), [0, 0, 0.4])), { detail: 40, melt: 0.03 });
    put(P, 0xc8743a, [lathe([[0.29, 0.36], [0.4, 0.42], [0.53, 0.4], [0.67, 0.26], [0.78, 0.125]], { k: 0.04 }), string([[0, 0.72, 0, 0.125], [0, 0.98, 0, 0.085], [0.07, 1.17, 0, 0.075], [0.25, 1.21, 0.01, 0.068], [0.42, 1.06, 0.02, 0.058], [0.47, 0.78, 0.03, 0.05], [0.46, 0.2, 0.04, 0.05]], 30), hoop(0, 0.47, 0, 0.415, 0.026), hoop(0, 0.79, 0, 0.115, 0.03)], { k: 0.03, detail: 40, shine: 0.8, melt: 0.03 });
    put(P, 0x8a5a3c, less(0.012, drawn(lathe([[-0.02, 0.1], [0.19, 0.118]], { x: 0.45, z: 0.05 }), 8, 0.01, { x: 0.45, z: 0.05 }), disc(0.45, 0.2, 0.05, 0.078, 0.07)), { detail: 46 }); P.trim(MOUTH, ball(0, 0.075, 0.35, 0.085, 0.085, 0.05)); P.trim(IRON, hoop(0.45, 0.115, 0.05, 0.114, 0.02));
  }),

  // ---- the gardens ----
  // Somebody lives in the stalk, and the cap is set on it for a roof.
  one('toad-house', (P) => {
    put(P, PALE, [drawn(footed(lathe([[-0.04, 0.25], [0.04, 0.31], [0.2, 0.29], [0.4, 0.22], [0.62, 0.185]], { k: 0.05 })), 8, 0.02), bit((x, y, z) => { const r = hypot(x, z); return 0.7 * (abs(y - 0.5 + 0.55 * (r - 0.2) + 0.012 * cos(atan2(x, z) * 9)) - 0.03 + max(0, r - 0.285) * 2); }, -0.3, 0.4, -0.3, 0.3, 0.56, 0.3)], { k: 0.04, detail: 42, melt: 0.03 });
    door(P, [0, 0, 0.285], 0.085, 0.12); pane(P, [[0.17, 0.35, 0.18, 0.76], [-0.17, 0.35, 0.18, -0.76]], 0.05); P.trim(SHADE, slab(0, 0.015, 0.36, 0.12, 0.022, 0.06, 0.02));
  }),
  one('toad-cap', (P) => { put(P, 0xd8402f, cap(0.52, 0.42, 0.02), { detail: 36, melt: 0.03, shine: 0.4 }); put(P, 0xfff4e4, spots(0.52, 0.42, 0.02, [[0.35, 0.62, 0.095], [2.3, 0.75, 0.085], [4.2, 0.6, 0.095], [5.4, 0.45, 0.07], [1.35, 0.35, 0.075], [3.2, 0.3, 0.07], [0.2, 1.35, 0.08], [6.05, 0.2, 0.06]]), { detail: 44, melt: 0.012 }); P.trim(SHADE, [rod([0.23, 0.3, -0.14], [0.27, 0.54, -0.17], 0.052), hoop(0.27, 0.54, -0.17, 0.05, 0.025)]); }, plain),
  // An old tree with a palace in it: its roots grip the slab, its trunk is wrung like a cloth, and there are lights in it right up into the crown.
  one('great-tree', (P) => {
    const trunk = drawn(lathe([[-0.04, 0.33], [0.1, 0.25], [0.4, 0.2], [0.75, 0.21], [1.0, 0.26]], { k: 0.05 }), 7, 0.035, { twist: 1.1 });
    put(P, 0x8a6242, [trunk, ...round(5, (c, s, i) => string([[c * 0.17, 0.24, s * 0.17, 0.12], [c * 0.32, 0.09, s * 0.32, 0.1], [c * (0.44 + 0.07 * luck(i)), 0.05, s * (0.44 + 0.07 * luck(i)), 0.066]], 8), 0.62), string([[0.06, 0.62, 0.04, 0.09], [0.24, 0.82, 0.1, 0.075], [0.35, 1.0, 0.1, 0.06]], 8), string([[-0.06, 0.58, 0.04, 0.09], [-0.26, 0.76, 0.1, 0.075], [-0.37, 0.96, 0.08, 0.06]], 8)], { k: 0.06, detail: 36, melt: 0.03 });
    put(P, 0x5c9a3c, leaves([[0, 1.16, -0.04, 0.38], [0.37, 1.05, 0.04, 0.245], [-0.38, 1.03, 0.03, 0.25], [0.07, 1.33, 0, 0.23], [-0.03, 1.02, 0.25, 0.225], [0.05, 1.0, -0.3, 0.22]]), { k: 0.03, detail: 34, own: true }); door(P, [0, 0.01, 0.26], 0.082, 0.13, { frame: 0x6a4630 }); pane(P, [[-0.1, 0.45, 0.185, -0.45], [0.1, 0.67, 0.185, 0.45]], 0.048);
    P.trim(0xd8402f, [[-0.3, 1.0, 0.24], [0.1, 1.1, 0.41], [0.42, 1.0, 0.25], [-0.18, 1.32, 0.24], [0.2, 1.34, 0.17]].map((p) => ball(...p, 0.05)), { shine: 0.5 });
  }, plain),
  // Pots, stacked upside down to dry, as whoever threw them left them.
  one('pots', (P) => {
    const pot = (x, y, z, r, lean) => at(lathe([[0, r * 1.12], [0.055, r * 1.12], [0.066, r * 0.97], [0.21, r * 0.74]], { k: 0.018 }), [x, y, z], { z: lean });
    put(P, PALE, [pot(-0.045, 0, -0.03, 0.225, 0), pot(-0.03, 0.27, -0.03, 0.17, -0.05)], { detail: 46 }); put(P, TILE, [pot(-0.045, 0.135, -0.03, 0.2, 0.06), at(lathe([[0, 0.055], [0.12, 0.088], [0.125, 0.1], [0.16, 0.1]], { k: 0.012 }), [0.19, 0, 0.17])], { detail: 48 });
    P.trim(0x6a9a48, [point([0.19, 0.13, 0.17], [0.12, 0.25, 0.19], 0.034), point([0.19, 0.13, 0.17], [0.25, 0.29, 0.16], 0.036)]);
  }),
  one('lilies', (P) => {
    const pad = (x, z, r, a) => less(0.012, at(bit((p, q, s) => 0.8 * smax(hypot(p, s) - r, abs(q - 0.03 * (hypot(p, s) / r) ** 3) - 0.02, 0.016), -r, -0.03, -r, r, 0.06, r), [x, 0.03, z]), at(point([0, 0.03, 0], [sin(a) * r * 1.25, 0.03, cos(a) * r * 1.25], 0.012, { tip: 12 }), [x, 0, z]));
    put(P, 0x5f9a48, [pad(-0.27, -0.12, 0.27, 2.2), pad(0.38, 0.33, 0.22, 4.2), pad(0.22, -0.23, 0.15, 0.4)], { detail: 38 }); put(P, 0xf0a8c0, [...round(7, (c, s) => point([-0.3 + c * 0.03, 0.06, -0.14 + s * 0.03], [-0.3 + c * 0.13, 0.13, -0.14 + s * 0.13], 0.042, { flat: 0.6, tip: 0.35 }))], { k: 0.004, detail: 52 }); P.trim(LIT, ball(-0.3, 0.095, -0.14, 0.04));
  }, plain),
  one('reeds', (P) => { const list = [[-0.16, 0.02, 0.34, -0.03], [0.0, -0.04, 0.44, 0.03], [0.14, 0.03, 0.37, 0.05]]; put(P, 0x5f8f42, [...list.map(([x, z, h, l]) => rod([x, 0, z], [x + l, h, z], 0.024, 0.02)), point([-0.07, 0, 0.05], [-0.13, 0.27, 0.07], 0.034), point([0.07, 0, 0.05], [0.12, 0.31, 0.08], 0.034), point([0.2, 0, -0.01], [0.27, 0.22, 0], 0.03)], { detail: 48 }); P.trim(0x8a5230, list.map(([x, z, h, l]) => string([[x + l * 0.85, h - 0.05, z, 0.032], [x + l, h, z, 0.04], [x + l * 1.1, h + 0.05, z, 0.03]], 6))); }, plain),
];
