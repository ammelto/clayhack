// The land between the towns: rocks and hills, trees, clouds, and ponds of glaze.
import { as1, at, ball, bit, many, point, put, rock, rod, round, slab, string } from '../form/bits.js';
import { LIT, PALE, footed, glazed, leaves, luck, one, plain, worn } from '../form/house.js';
import { PI, TAU, abs, atan2, cos, floor, hypot, max, min, saw, sin, sm, smax } from '../form/shapes.js';

// A rock cut from the block with a wire, six cuts leaning in and one over the top, with ledges pressed round it.
const cliff = ([x, z, r, h, seed, slant = 0.22]) => { const sides = many(6, (i) => { const a = (i / 6) * TAU + seed + (luck(i, seed) - 0.5) * 0.5; return [[cos(a), sin(a), r * (0.84 + 0.24 * luck(i, seed + 1))]]; }), lean = slant * r; return footed(bit((p, y, q) => { let d = -9; const u = p - x, v = q - z, k = max(0, y / h), in_ = lean * k * 2.2 + 0.05 * r * (floor(k * 3) + sm(0, 0.18, saw(k * 3))); for (const [c, s, o] of sides) d = smax(d, u * c + v * s - o + in_, 0.02); return 0.8 * smax(d, y - h - 0.28 * u + 0.16 * v, 0.03); }, x - r * 1.25, -0.02, z - r * 1.25, x + r * 1.25, h + r * 0.35, z + r * 1.25)); };
const stones = (list) => list.map(([x, y, z, r], i) => footed(rock(x, y, z, r, i * 1.7 + r * 9), 0));
const puffs = (list) => as1(0.05, ...list.map(([x, y, z, r]) => ball(x, y, z, r, r * 0.86, r)));
// Where the edge of a pond is, all round.
const shore = (a, square) => { const k = square ? 0.86 / max(abs(cos(a)), abs(sin(a)), (abs(cos(a)) + abs(sin(a))) * 0.76) : 1.02 * (1 + 0.05 * sin(3 * a + 0.6) + 0.03 * sin(5 * a)); return [cos(a) * k, sin(a) * k]; };
// Glaze poured into a ring of clay. It stands a little higher at the edge, as glaze does.
const pond = (name, glaze, { square = false, brick = false, glow = 0 } = {}) => glazed(one(name, (P) => {
  if (brick) put(P, PALE, round(12, (c, s, i, a) => at(slab(0, 0, 0, 0.115, 0.082, 0.235, 0.055), [c * 1.02, 0.08, s * 1.02], { y: -a + (luck(i) - 0.5) * 0.06 })), { k: 0.012, detail: 32 });
  else put(P, PALE, footed(worn(string(many(square ? 33 : 25, (i, t) => { const [x, z] = shore(t * TAU + PI / 4, square); return [[x, 0.055, z, 0.115]]; }), 96), (x, y, z) => { const t = 2 * saw((atan2(x, z) / TAU) * 22) - 1; return 0.022 * (1 - t * t) * sm(0.05, 0.12, y); })), { detail: 30 });
  put(P, glaze, bit((x, y, z) => { const [p, q] = shore(atan2(z, x), square), out = hypot(x, z) - hypot(p, q); return 0.8 * max(out, y - 0.07 - 0.022 * sm(-0.2, -0.06, out), -y); }, -1.09, 0, -1.09, 1.09, 0.1, 1.09), { detail: 22, own: true, shine: 1, melt: 0 });
}), 1, glow);
const bloom = (P, list) => list.forEach(([x, y, z, color, turn]) => { P.trim(color, round(5, (c, s) => at(ball(c * 0.043, 0, s * 0.043, 0.036, 0.02, 0.036), [x, y, z], { x: 0.3, y: turn }), turn)); P.trim(color === LIT ? 0xb86a30 : LIT, ball(x, y + 0.018, z + 0.004, 0.03, 0.025, 0.03)); });

export default [
  // ---- rocks and hills ----
  one('crag', (P) => put(P, PALE, [[-0.12, -0.1, 0.56, 1.04, 1], [0.44, 0.14, 0.38, 0.62, 2.3], [-0.5, 0.34, 0.3, 0.4, 3.1], [0.12, 0.56, 0.22, 0.22, 4.6]].map(cliff), { k: 0.02, detail: 30, melt: 0.03 })),
  one('needles', (P) => put(P, PALE, [[-0.2, -0.08, 0.19, 0.98, 1.1, 0.27], [0.2, 0.0, 0.17, 0.7, 2.2, 0.27], [-0.02, 0.27, 0.15, 0.44, 0.4, 0.26], [-0.44, 0.17, 0.13, 0.34, 3.4, 0.24], [0.42, 0.3, 0.11, 0.24, 4.2, 0.24]].map(cliff), { k: 0.014, detail: 36, melt: 0.03 })),
  one('boulders', (P) => put(P, PALE, stones([[-0.2, 0.17, -0.12, 0.33], [0.36, 0.12, 0.06, 0.25], [-0.02, 0.09, 0.4, 0.19], [-0.5, 0.06, 0.24, 0.13]]), { k: 0.014, detail: 34, melt: 0.03 })),
  one('scree', (P) => put(P, PALE, stones([[-0.18, 0.04, -0.1, 0.12], [0.13, 0.04, -0.14, 0.1], [0.02, 0.03, 0.14, 0.11], [0.25, 0.025, 0.11, 0.075], [-0.24, 0.025, 0.17, 0.07]]), { k: 0.004, detail: 44 })),
  // A hill, with a path pressed round it by one thumb, up to the top.
  one('knoll', (P) => put(P, PALE, bit((x, y, z) => { const a = atan2(x, z), q = hypot(x, z) * (1 + 0.05 * sin(a * 3 + 1)), r = min(1, q / 0.8), top = 0.41 * (1 - r * r) ** 1.5, turn = saw(top / 0.145 - a / TAU), step = 0.032 * sm(0, 0.14, turn) * sm(0.5, 0.36, turn) * sm(0.05, 0.12, top) * sm(0.1, 0.16, q); return 0.66 * smax(smax(y - top - 0.02 + step, q - 0.81, 0.03), -y - 0.02, 0.01); }, -0.86, -0.02, -0.86, 0.86, 0.45, 0.86), { detail: 34 })),

  // ---- what grows ----
  one('tree', (P) => { put(P, 0x5f9a40, leaves([[0, 0.7, -0.02, 0.28], [0.19, 0.6, 0.08, 0.2], [-0.19, 0.61, 0.07, 0.21]]), { detail: 34, own: true }); put(P, 0x8a6242, [footed(string([[0.01, -0.02, 0, 0.13], [0.0, 0.1, 0, 0.082], [0.025, 0.34, 0, 0.066], [0, 0.58, 0, 0.06]], 10)), rod([0.02, 0.36, 0.02], [0.15, 0.52, 0.07], 0.042)], { k: 0.03, detail: 40 }); }, plain),
  one('fir', (P) => { const skirt = (y, r, h) => bit((x, u, z) => { const t = 2 * saw((atan2(x, z) / TAU) * 7 + y * 3) - 1, q = hypot(x, z), v = (u - y) / h; return 0.66 * smax(q - r * max(0, 1 - v) ** 1.15 - 0.02 + 0.045 * (1 - t * t) * (1 - v), y - u - 0.05 * (1 - t * t) * 0.6 - 0.02 + 0.16 * max(0, r * 0.6 - q), 0.02); }, -r - 0.03, y - 0.05, -r - 0.03, r + 0.03, y + h, r + 0.03); put(P, 0x3f7a58, [skirt(0.17, 0.3, 0.46), skirt(0.41, 0.235, 0.4), skirt(0.63, 0.17, 0.38)], { k: 0.012, detail: 36, own: true }); put(P, 0x7a5236, footed(rod([0, -0.02, 0], [0, 0.3, 0], 0.085, 0.07)), { detail: 40 }); }, plain),
  one('bush', (P) => { put(P, 0x6fa648, footed(leaves([[0, 0.13, 0, 0.2], [0.18, 0.09, 0.07, 0.14], [-0.17, 0.1, 0.08, 0.15]])), { detail: 40, own: true }); P.trim(0xe86a7a, [[-0.2, 0.17, 0.2], [-0.03, 0.22, 0.17], [0.12, 0.15, 0.2], [0.21, 0.19, 0.08]].map((p) => ball(...p, 0.038)), { shine: 0.5 }); }, plain),
  one('flowers', (P) => { const all = [[-0.17, 0.16, -0.05, 0xf6f0e4, 0.2], [0.03, 0.2, -0.1, LIT, 0.9], [0.19, 0.14, 0.03, 0xe86a7a, 0.4], [-0.07, 0.12, 0.14, 0xe86a7a, 1.1], [0.1, 0.1, 0.19, 0xf6f0e4, 0.6]]; put(P, 0x5f8f45, [...all.map(([x, y, z]) => rod([x * 0.8, 0, z * 0.8], [x, y, z], 0.024)), ...all.slice(0, 4).map(([x, , z], i) => point([x * 0.8, 0, z * 0.8], [x * 0.8 + (i % 2 ? 0.08 : -0.08), 0.1, z * 0.8 + 0.03], 0.032))], { detail: 44, own: true }); bloom(P, all); }, plain),
  one('cloud', (P) => put(P, 0xffffff, footed(puffs([[0, 0.21, 0, 0.29], [0.34, 0.13, 0.04, 0.22], [-0.36, 0.15, 0.03, 0.235], [0.16, 0.1, 0.24, 0.18], [-0.17, 0.11, 0.24, 0.19], [0.61, 0.06, 0.06, 0.13], [-0.63, 0.07, 0.04, 0.14]]), 0, 0.05), { detail: 26 }), plain),
  one('puff', (P) => put(P, 0xffffff, footed(puffs([[0, 0.13, 0, 0.2], [0.21, 0.08, 0.04, 0.14], [-0.21, 0.085, 0.03, 0.145], [0.02, 0.07, 0.16, 0.12]]), 0, 0.04), { detail: 34 }), plain),
  // The crust has dried and torn, and it is still liquid underneath.
  one('lava', (P) => {
    const wide = (a) => 0.72 + 0.08 * sin(a * 3 + 1) + 0.04 * sin(a * 5), at_ = many(8, (i) => { const q = 0.6 * Math.sqrt((i + 0.3) / 8); return [[cos(i * 2.4) * q, sin(i * 2.4) * q]]; }), cell = (x, z) => { let a = 9, b = 9; for (const [p, q] of at_) { const d = hypot(x - p, z - q); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return b - a; };
    put(P, 0x6a4038, bit((x, y, z) => { const e = max(0.085 - cell(x, z), hypot(x, z) - wide(atan2(z, x))) * 0.62; return 0.8 * smax(smax(e, y - 0.095 - 0.03 * sm(-0.12, -0.02, e), 0.026), -y, 0.004); }, -0.86, 0, -0.86, 0.86, 0.14, 0.86), { detail: 32 });
    put(P, 0xf06a1e, bit((x, y, z) => 0.7 * smax(hypot(x, z) - wide(atan2(z, x)) + 0.05, max(y - 0.058, -y), 0.02), -0.82, 0, -0.82, 0.82, 0.06, 0.82), { detail: 26, own: true, shine: 1, melt: 0 });
  }, plain),

  // ---- ponds ----
  pond('pond-brick', 0x3f8fc0, { brick: true }), pond('pond-green', 0x3fa58c), pond('pond-square', 0x6f86c8, { square: true }), pond('pond-blue', 0x35b4c4), pond('pond-slag', 0xe0561e, { glow: 0x9c2a08 }),
].map((d) => (d.name === 'lava' ? glazed(d, 1, 0x9c2a08) : d));
