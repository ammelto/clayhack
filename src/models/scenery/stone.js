// What was carved from stone: the tombs of the crypts, with blind arches in their walls, the shrines of the Quest, laid in courses between piers, and what stands on the clouds of the Astral Plane.
import { as1, at, ball, bit, disc, hoop, lathe, less, many, pair, put, round, rod, sheet, slab, string } from '../form/bits.js';
import { DARK, LIT, PALE, SHADE, arch, drawn, footed, laid, one, plain, shingles, square, worn } from '../form/house.js';
import { PI, TAU, abs, atan2, cos, floor, hypot, line, max, min, mix, saw, sin, sm, smax, sqrt } from '../form/shapes.js';

const BLUE = 0x4f8f96, SHINY = { shine: 0.6 };
// A column, r thick: a foot, a shaft with flutes drawn down it that swells a little, and a cushion on top.
const column = (x, z, y0, y1, r, n = 7) => [drawn(lathe([[y0, r], [mix(y0, y1, 0.4), r * 1.03], [y1, r * 0.86]], { x, z, k: 0.01 }), n, r * 0.2, { x, z }), lathe([[y0, r * 1.45], [y0 + r * 0.55, r * 1.3]], { x, z, k: 0.014 }), lathe([[y1 - r * 0.6, r * 1.02], [y1, r * 1.5]], { x, z, k: 0.014 })];
// Panels sunk into the four sides of something square, each with an arch at the top. n: how many to a side.
const panels = (W, D, { y0, y1, n = 3, m = 1, in: deep = 0.022, gap = 0.035, point: p = 0.6 }) => (x, y, z) => { const side = abs(x) * D > abs(z) * W, w = ((side ? D : W) * 2) / (side ? m : n), u = abs(saw((side ? z : x) / w + ((side ? m : n) % 2 ? 0.5 : 0)) - 0.5) * w, half = w / 2 - gap, r = half * (1 + p), h = y1 - sqrt(r * r - (half * p) ** 2), d = y > h ? hypot(u + half * p, y - h) - r : u - half; return deep * sm(0.012, -0.012, max(d, y0 - y)); };
// A headstone, round at the top, or a cross; each has sunk a little, its own way.
const stone = (x, z, h, w, turn, lean, cross) => at(cross ? as1(0.02, slab(0, h * 0.5, 0, 0.045, h * 0.56, 0.038, 0.03), slab(0, h * 0.72, 0, 0.115, 0.045, 0.038, 0.03)) : arch(w, h - w, 0.04, { soft: 0.035 }), [x, -0.01, z], { y: turn, z: lean });
const sq = (x, z) => max(abs(x), abs(z));

export default [
  // ---- the crypts ----
  // Each with a mound before it that was patted down with a palm.
  one('graves', (P) => { const list = [[-0.23, -0.12, 0.26, 0.095, 0.14, 0.07], [0.05, -0.19, 0.31, 0, -0.08, -0.04, true], [0.29, -0.07, 0.24, 0.09, -0.16, -0.1], [-0.02, 0.1, 0.22, 0.09, 0.1, 0.06]]; put(P, PALE, [...list.map((a) => stone(...a)), ...list.map(([x, z]) => footed(ball(x, -0.02, z + 0.17, 0.08, 0.065, 0.14)))], { k: 0.024, detail: 46 }); }),
  // Whoever lies in it lies on it too, with folded hands.
  one('sarcophagus', (P) => {
    put(P, PALE, [worn(slab(0, 0.125, 0, 0.3, 0.13, 0.17, 0.02), panels(0.3, 0.17, { y0: 0.075, y1: 0.215, n: 4, m: 2, gap: 0.022, in: 0.024 })), slab(0, 0.022, 0, 0.35, 0.035, 0.215, 0.022), slab(0, 0.262, 0, 0.335, 0.034, 0.2, 0.022)], { k: 0.01, detail: 46 });
    put(P, SHADE, [ball(-0.205, 0.345, 0, 0.066), slab(-0.215, 0.3, 0, 0.085, 0.03, 0.1, 0.028), string([[-0.13, 0.325, 0, 0.072], [0.02, 0.32, 0, 0.074], [0.17, 0.315, 0, 0.058], [0.245, 0.33, 0, 0.055]], 12)], { k: 0.024, detail: 48 }); P.trim(LIT, [rod([-0.07, 0.4, 0], [0.11, 0.385, 0], 0.02), rod([-0.02, 0.395, -0.05], [-0.02, 0.395, 0.05], 0.02)], SHINY);
  }),
  // One long needle. Three signs are pressed into each side of it, and its point is gold.
  one('obelisk', (P) => {
    const wide = (y) => 0.145 - 0.05 * (y - 0.12), drawnIn = (d) => line(min(1, abs(d) / 0.026), 1), sign = (u, v) => max(drawnIn(hypot(u, v - 0.9) - 0.038), drawnIn(max(u - 0.012, abs(v - 0.67) - 0.07)), drawnIn(u + abs(v - 0.42) - 0.06));
    put(P, PALE, [slab(0, 0.03, 0, 0.26, 0.045, 0.26, 0.03), slab(0, 0.11, 0, 0.2, 0.045, 0.2, 0.03), worn(bit((x, y, z) => 0.95 * smax(sq(x, z) - wide(y), max(0.1 - y, y - 1.09), 0.018), -0.146, 0.1, -0.146, 0.146, 1.09, 0.146), (x, y, z) => 0.018 * sign(min(abs(x), abs(z)), y))], { k: 0.008, detail: 48 });
    put(P, LIT, bit((x, y, z) => 0.8 * smax(sq(x, z) - max(0, 1.27 - y) * 0.52, 1.08 - y, 0.012), -0.1, 1.08, -0.1, 0.1, 1.25, 0.1), { detail: 48, shine: 0.8 });
  }),
  // Three arches in a row. Something is set on them, or they stand for themselves.
  one('arches', (P) => {
    const w = 0.225, X = [-0.62, 0, 0.62], body = bit((x, y, z) => { let hole = 9; for (const c of X) { const u = abs(x - c); hole = min(hole, max(y > 0.36 ? hypot(u + w * 0.35, y - 0.36) - w * 1.35 : u - w, abs(z) - 1)); } return smax(max(abs(x) - 0.93, abs(z) - 0.115, -y - 0.02, y - 0.72), -hole, 0.03); }, -0.93, -0.02, -0.115, 0.93, 0.72, 0.115), piers = [-0.93, -0.31, 0.31, 0.93];
    put(P, PALE, [body, slab(0, 0.71, 0, 0.96, 0.034, 0.16, 0.025), ...piers.flatMap((x) => [slab(x * 0.955, 0.045, 0, 0.11, 0.06, 0.16, 0.03), slab(x * 0.955, 0.36, 0, 0.096, 0.03, 0.14, 0.022)])], { k: 0.014, detail: 38, melt: 0.03 }); put(P, SHADE, pair((s) => X.map((x) => at(string([[-w - 0.02, 0.38, 0, 0.026], [-w * 0.72, 0.55, 0, 0.026], [0, 0.645, 0, 0.026], [w * 0.72, 0.55, 0, 0.026], [w + 0.02, 0.38, 0, 0.026]], 16), [x, 0, s * 0.115]))), { detail: 42 });
  }),
  one('pediment', (P) => {
    put(P, PALE, [slab(0, 0.045, 0, 0.93, 0.05, 0.17, 0.03), less(0.012, bit((x, y, z) => 0.85 * smax(y - 0.45 + 0.42 * abs(x), max(0.06 - y, abs(z) - 0.12), 0.02), -0.84, 0.06, -0.12, 0.84, 0.46, 0.12), bit((x, y, z) => max(y - 0.37 + 0.42 * abs(x), 0.145 - y, 0.085 - z), -0.6, 0.14, 0.08, 0.6, 0.38, 0.2)), ...pair((s) => rod([s * 0.88, 0.115, 0], [0, 0.485, 0], 0.045))], { k: 0.02, detail: 38, melt: 0.03 });
    put(P, LIT, [ball(0, 0.235, 0.09, 0.062, 0.062, 0.045), ...many(7, (i) => { const a = (i / 6) * PI; return rod([cos(a) * 0.08, 0.215 + sin(a) * 0.075, 0.095], [cos(a) * (0.14 + 0.13 * abs(cos(a))), 0.205 + sin(a) * 0.115, 0.095], 0.021); })], { k: 0.01, detail: 48, shine: 0.6 }); P.trim(PALE, [ball(0, 0.535, 0, 0.055, 0.065, 0.055), ...pair((s) => ball(s * 0.86, 0.17, 0, 0.06, 0.07, 0.06))]);
  }),
  // What is left of an older temple: one drum that still stands, and two that rolled.
  one('fallen-column', (P) => { const drum = (h) => drawn(lathe([[-h, 0.155], [0, 0.165], [h, 0.152]], { k: 0.02 }), 8, 0.026); put(P, PALE, [slab(-0.42, 0.03, -0.1, 0.21, 0.045, 0.21, 0.03), at(drum(0.24), [-0.42, 0.28, -0.1]), at(drum(0.23), [0.12, 0.155, 0.08], { z: PI / 2, y: 0.4 }), at(drum(0.14), [0.56, 0.155, -0.14], { z: PI / 2, y: -0.5 }), at(slab(0, 0, 0, 0.08, 0.055, 0.07, 0.04), [0.27, 0.045, 0.37], { y: 0.5 })], { k: 0.012, detail: 38 }); }),

  // ---- the Quest ----
  one('shrine', (P) => {
    const W = 0.325, D = 0.25, body = less(0.016, laid(slab(0, 0.4, 0, W, 0.27, D, 0.02), square(W, D), { h: 0.13, w: 0.288, edge: 0.03, deep: 0.018, from: 0.14 }), arch(0.085, 0.38, 0.4));
    put(P, PALE, [slab(0, 0.035, 0, 0.55, 0.05, 0.48, 0.03), slab(0, 0.11, 0, 0.46, 0.045, 0.39, 0.03), body, slab(0, 0.675, 0, 0.42, 0.036, 0.35, 0.025), ...pair((s) => pair((t) => column(s * 0.365, t * 0.29, 0.14, 0.66, 0.05, 6)))], { k: 0.008, detail: 40, melt: 0.026 });
    put(P, BLUE, pair((s) => [0.29, 0.42, 0.55].map((y) => slab(s * 0.205, y, D, 0.062, 0.05, 0.022, 0.018))), { detail: 48, shine: 0.6 }); P.trim(DARK, slab(0, 0.32, -0.05, 0.1, 0.17, 0.02)); P.trim(LIT, ball(0, 0.545, D, 0.045, 0.045, 0.03), SHINY);
  }),
  // Two roofs, one on the other, with their corners turned up.
  one('roof-tiers', (P) => {
    const tier = (y0, R, H) => bit((x, y, z) => { const v = sq(x, z), t = min(1.2, v / R), q = min(abs(x), abs(z)) / R, up = 0.085 * (t * q) ** 3, top = y0 + 0.05 + H * max(0, 1 - t) ** 1.45 + up + shingles(v * 1.12 + 0.05, abs(x) > abs(z) ? z : x, 0.1, 0.13, 0.022) * min(1, v / 0.05); return 0.62 * smax(max(y - top, top - 0.075 - H * max(0, 1 - t) ** 1.45 * 0.99 - y), v - R, 0.02); }, -R, y0 - 0.03, -R, R, y0 + H + 0.08, R), core = (y, h, r) => slab(0, y, 0, r, h, r, 0.02);
    put(P, BLUE, [tier(0, 0.52, 0.22), core(0.12, 0.1, 0.16), tier(0.27, 0.35, 0.3), core(0.36, 0.13, 0.09), core(0.24, 0.07, 0.2)], { k: 0.006, detail: 44, melt: 0.03, shine: 0.4 }); put(P, LIT, [lathe([[0.55, 0.035], [0.6, 0.06], [0.645, 0.035], [0.68, 0.042], [0.75, 0.012]], { k: 0.01 })], { detail: 50, shine: 0.6 });
  }, plain),
  one('jar', (P) => { const pot = lathe([[-0.02, 0.12], [0.08, 0.19], [0.24, 0.225], [0.36, 0.17], [0.42, 0.095], [0.47, 0.115]], { k: 0.02 }); put(P, PALE, [worn(pot, (x, y) => 0.016 * max(line((y - 0.32) / 0.022, 1), line((y - 0.14) / 0.022, 1))), ...pair((s) => string([[s * 0.1, 0.43, 0, 0.026], [s * 0.2, 0.44, 0, 0.026], [s * 0.225, 0.36, 0, 0.026], [s * 0.19, 0.3, 0, 0.026]], 12))], { k: 0.014, detail: 46 }); put(P, 0xb0533a, [lathe([[0.45, 0.13], [0.49, 0.125], [0.53, 0.05]], { k: 0.012 }), ball(0, 0.545, 0, 0.036)], { k: 0.01, detail: 48 }); }),
  // Great stones, dragged there and left to lean on each other.
  one('dolmen', (P) => { const boulder = (w, h, d, s) => worn(slab(0, 0, 0, w, h, d, min(w, h, d) * 0.72), (x, y, z) => 0.018 * (1 + sin(x * 7 + s) * sin(y * 8 + s * 2) * cos(z * 6 + s)), 0); put(P, PALE, [at(boulder(0.175, 0.31, 0.25, 1), [-0.41, 0.28, 0], { z: 0.08 }), at(boulder(0.165, 0.31, 0.24, 3), [0.41, 0.28, 0.02], { z: -0.07 }), at(boulder(0.73, 0.125, 0.33, 5), [0, 0.64, 0], { z: 0.035 })], { k: 0.018, detail: 36, melt: 0.03 }); }),
  // A stair up the front of a hill of steps, to a small house for a god.
  one('ziggurat', (P) => {
    const step = (i) => { const r = 0.66 - i * 0.135; return worn(slab(0, 0.105 + i * 0.2, 0, r, 0.115, r, 0.024), (x, y, z) => { const u = abs(x) > abs(z) ? z : x, w = (2 * r) / (7 - i), c = max(abs(saw(u / w + ((7 - i) % 2 ? 0.5 : 0)) - 0.5) * w - w * 0.3, abs(y - 0.095 - i * 0.2) - 0.055); return 0.02 * sm(0.01, -0.01, c) * sm(r * 0.75, r * 0.9, sq(x, z)); }); };
    put(P, PALE, [...many(4, step), bit((x, y, z) => { const t = (0.79 - z) / 0.135, n = t * 1.5, tread = (floor(n) + min(1, saw(n) / 0.12)) / 1.5; return 0.7 * smax(max(y - min(0.81, tread * 0.2 + (abs(x) > 0.1 ? 0.075 : 0)), -y - 0.01), max(abs(x) - 0.155, z - 0.8, 0.1 - z), 0.012); }, -0.155, -0.01, 0.1, 0.155, 0.9, 0.8)], { k: 0.006, detail: 38, melt: 0.024 });
    put(P, BLUE, [less(0.012, slab(0, 0.93, 0, 0.17, 0.13, 0.15, 0.02), at(arch(0.058, 0.09, 0.1), [0, 0.82, 0.12])), bit((x, y, z) => 0.8 * smax(y - 1.25 + 0.75 * abs(x), max(1.04 - y, abs(z) - 0.19, abs(x) - 0.225), 0.018), -0.225, 1.04, -0.19, 0.225, 1.25, 0.19)], { detail: 44, shine: 0.5 }); P.trim(LIT, ball(0, 1.255, 0, 0.05), SHINY); P.trim(DARK, slab(0, 0.89, 0.05, 0.07, 0.09, 0.02));
  }),

  // ---- the Astral Plane ----
  one('rotunda', (P) => { put(P, PALE, [disc(0, 0.03, 0, 0.61, 0.045, 0.025), disc(0, 0.095, 0, 0.53, 0.035, 0.022), disc(0, 0.575, 0, 0.53, 0.05, 0.03), ...round(8, (c, s) => column(c * 0.43, s * 0.43, 0.12, 0.54, 0.055, 6), PI / 8)], { k: 0.008, detail: 40, melt: 0.026 }); put(P, LIT, [lathe([[0.12, 0.13], [0.17, 0.06], [0.24, 0.05], [0.31, 0.11], [0.36, 0.115]], { k: 0.012 }), ball(0, 0.4, 0, 0.07)], { detail: 44, shine: 0.6 }); }),
  one('dome', (P) => { put(P, PALE, [worn(bit((x, y, z) => 0.85 * smax(hypot(x, y * 1.12, z) - 0.5, -y - 0.01, 0.02), -0.5, -0.01, -0.5, 0.5, 0.46, 0.5), (x, y, z) => { const t = 2 * saw((atan2(x, z) / TAU) * 10) - 1; return 0.03 * (1 - t * t) * sm(0.42, 0.2, y) * sm(0.06, 0.1, y); }), hoop(0, 0.03, 0, 0.5, 0.042)], { k: 0.014, detail: 38, melt: 0.03 }); put(P, LIT, lathe([[0.42, 0.1], [0.46, 0.09], [0.485, 0.04], [0.53, 0.062], [0.575, 0.03], [0.65, 0.01]], { k: 0.01 }), { detail: 48, shine: 0.6 }); }),
  // Drawn out into a fan, with a pearl laid in it.
  one('shell', (P) => {
    put(P, PALE, [bit((x, y, z) => { const v = y + 0.03, r = hypot(x, v), a = atan2(x, v), k = r / 0.68, wave = abs(cos(a * 5.5)), R = 0.61 + 0.075 * wave, lean = z + 0.1 + 0.3 * k * k - 0.26 * k - 0.05 * wave * k; return 0.62 * smax(max(r - R, (abs(a) - 1.42) * r), max(abs(lean) - 0.045, -y - 0.01), 0.026); }, -0.7, -0.01, -0.24, 0.7, 0.68, 0.06), footed(ball(0, 0.02, -0.06, 0.25, 0.09, 0.12))], { k: 0.04, detail: 40, melt: 0.03 }); put(P, 0xfff2f6, ball(0, 0.16, 0.05, 0.088), { detail: 46, shine: 0.9 });
  }),
  // Cut out of a rolled sheet, with its barbs drawn slantwise, and stuck upright in a lump.
  one('feather', (P) => {
    const wide = (y) => 0.19 * sin(min(1, max(0, (y - 0.1) / 0.68)) ** 0.72 * PI) ** 0.7, vane = bit((x, y, z) => { const u = x - 0.05 * sin(y * 3), w = max(0.004, wide(y)); return 0.75 * smax(max(abs(u) - w, 0.1 - y, y - 0.78), abs(z + 0.3 * y * y) - 0.036 + 0.012 * line(saw((y - abs(u) * 1.1) / 0.135) - 0.5, 0.2) * sm(0.02, 0.05, abs(u)), 0.018); }, -0.16, 0.1, -0.23, 0.25, 0.78, 0.04);
    put(P, 0xf6f2fb, vane, { detail: 46 }); put(P, 0xe8c878, [string([[0, 0, 0.0, 0.034], [0.028, 0.2, 0.012, 0.03], [0.047, 0.42, -0.028, 0.025], [0.045, 0.68, -0.115, 0.016]], 14), footed(ball(0, 0.005, 0, 0.1, 0.055, 0.1))], { k: 0.03, detail: 46 });
  }, plain),
  one('star-column', (P) => { put(P, PALE, [disc(0, 0.025, 0, 0.16, 0.04, 0.025), ...column(0, 0, 0.055, 0.82, 0.08, 7)], { k: 0.014, detail: 48 }); const pts = many(10, (i) => { const a = (i / 10) * TAU + PI / 2, r = i % 2 ? 0.092 : 0.2; return [[cos(a) * r, -sin(a) * r]]; }); put(P, LIT, at(sheet(pts, { y: 0, t: 0.055, rim: 0.022, bevel: 0.09, soft: 0.016 }), [0, 1.0, 0], { x: PI / 2 }), { detail: 48, shine: 0.7 }); }),
];
