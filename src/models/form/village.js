// What the villages of the thirteen classes are put together from, besides what every building has (house.js): roofs with a ridge, teeth on a wall, pillars, flags and rows of lit windows. Where a class has taken a place in the
// dungeon (view/claim.js), what stands there is one of these. Each class builds in its own colours, those of its great building in the finished sculpture (view/sculpture/halls), and has one thing nobody else has.
//
// A building is made in one go and stands by itself, for it is squeezed out of the one that was there before. So it has a flat foot at y = 0, no part that is set on later, and it takes no colour from the level.
import { as1, at, ball, bit, lathe, many, pair, point, put, rod, slab } from './bits.js';
import { LIT, one, plain, shingles } from './house.js';
import { TAU, abs, cl, cos, hypot, max, min, sin, smax } from './shapes.js';

export const STONE = 0xa7a296, GOLD = 0xd9a83c, LEAF = 0x5f8a48, BONE = 0xe9dcc0, SNOW = 0xeef3f6, FIRE = 0xe8752c, INK = 0x3a3036;
export const own = (name, make, more) => one(name, make, { ...plain, ...more });
// A roof with a ridge, w long to each side and d deep, whose eaves are at y. It is solid: it lies on the walls. flip: the ridge goes from front to back. tile: how high and wide a shingle is, and how thick, or null.
export function gable(w, y, h, d, { x = 0, z = 0, t = 0.05, tile = [0.12, 0.17, 0.024], sag = 0, flip = false } = {}) {
  const steep = 1 / hypot(1, h / d), X = flip ? d : w, Z = flip ? w : d;
  return bit((a, b, c) => { const u = flip ? c - z : a - x, v = abs(flip ? a - x : c - z), top = y + h * (1 - v / d) - sag * (1 - (u / w) ** 2) + (tile ? shingles(v / steep + 0.02, u, ...tile) * min(1, v / 0.05) : 0); return 0.86 * steep * smax(max(b - top, y - t - sag * max(0, 1 - (u / w) ** 2) * min(1, 1 - v / d) - b), max(abs(u) - w, v - d), 0.02); }, x - X, y - t - sag, z - Z, x + X, y + h + 0.03, z + Z);
}
// One that comes down on all four sides, and curls up at its corners.
export function hip(w, y, h, d, { x = 0, z = 0, t = 0.04, lift = 0.07, bend = 1.35, tile = [0.11, 0.15, 0.02] } = {}) {
  const run = min(w, d), steep = 1 / hypot(1, (h * bend) / run + 0.3);
  return bit((a, b, c) => { const p = w - abs(a - x), q = d - abs(c - z), e = min(p, q), s = cl(e / run), up = lift * cl(1 - max(p, q) / (run * 0.75)) ** 2, top = y + up + h * s ** bend + (tile ? shingles((run - e) * 1.2, p < q ? c : a, ...tile) * min(1, s * 9) * min(1, (1 - s) * 6) : 0); return 0.92 * steep * smax(max(b - top, y + up - t - b), -e, 0.02); }, x - w, y - t, z - d, x + w, y + h + lift + 0.03, z + d);
}
// Teeth along the top of a square wall, n to a side.
export const teeth = (w, d, y, n = 3, s = 0.045, h = 0.05) => [...many(n, (i, t) => pair((k) => slab((t * 2 - 1) * (w - s), y + h, k * (d - s), s, h, s, 0.018))), ...many(n - 2, (i) => pair((k) => slab(k * (w - s), y + h, (((i + 1) / (n - 1)) * 2 - 1) * (d - s), s, h, s, 0.018)))];
// The same round a tower.
export const ringed = (n, x, z, r, y, s = 0.04, h = 0.045) => many(n, (i) => { const a = (i / n) * Math.PI * 2 + 0.3; return at(slab(0, y + h, 0, s, h, s * 0.8, 0.016), [x + Math.sin(a) * r, 0, z + Math.cos(a) * r], { y: a }); });
export const pillar = (x, z, y0, y1, r = 0.05) => lathe([[y0, r * 1.4], [y0 + 0.05, r * 1.35], [y0 + 0.08, r], [(y0 + y1) / 2, r * 0.98], [y1 - 0.07, r * 0.88], [y1 - 0.04, r * 1.35], [y1, r * 1.4]], { x, z, k: 0.012 });
// A cloth that somebody pinched to a point, blown to one side for good.
export const pennant = (x, y, z, long = 0.2, r = 0.055, fall = 0.03) => point([x, y, z], [x + long, y - fall, z + 0.01], r, { flat: 0.42, side: [0, 0, 1] });
export const flag = (P, x, y0, y1, z, color, long = 0.2, { pole = 0x6b5140, r = 0.055 } = {}) => { P.trim(pole, [rod([x, y0, z], [x, y1, z], 0.021), ball(x, y1, z, 0.032)]); P.trim(color, pennant(x, y1 - r - 0.02, z, long, r)); };
// Many small things that do not touch, as one: only those that are close to a place are asked about it.
export const near = (list) => { const all = as1(0.001, list); return bit((x, y, z) => { let d = 9; for (const { f, b } of list) { const o = hypot(max(b[0] - x, 0, x - b[3]), max(b[1] - y, 0, y - b[4]), max(b[2] - z, 0, z - b[5])); if (o < d) d = min(d, o > 0.03 ? o : f(x, y, z)); } return d; }, ...all.b); };
// Bulbs along the edge of something. Each row is a piece of its own, for so small a thing is lost in a large one.
export const bulbs = (P, list, r = 0.026) => put(P, LIT, near(list.map((p) => ball(...p, r))), { detail: 62, melt: 0.006, shine: 0.5 });
// A star that is seen from the front.
export const star = (x, y, z, r, turn = 0) => at(as1(0.006, many(5, (i) => { const a = (i / 5) * TAU; return point([0, 0, 0], [sin(a) * r, cos(a) * r, 0], r * 0.42, { flat: 0.6, side: [0, 0, 1] }); })), [x, y, z], { y: turn });
// Lit windows pressed on in rows: [x, y, z, which way].
export const lights = (P, list, w = 0.036, h = 0.046, color = LIT) => P.trim(color, near(list.map(([x, y, z, turn = 0]) => at(slab(0, 0, 0, w, h, 0.016, 0.012), [x, y, z], { y: turn }))));
// All round a square block, n to a side and one row to each height.
export const storeys = (w, d, ys, n, m = n) => ys.flatMap((y) => [...many(n, (i) => pair((k) => [[(((i + 0.5) / n) * 2 - 1) * w, y, k * d, k < 0 ? Math.PI : 0]])), ...many(m, (i) => pair((k) => [[k * w, y, (((i + 0.5) / m) * 2 - 1) * d, (k * Math.PI) / 2]]))]);
// What a shop has over its front: cloth in two colours, stripe by stripe.
export const awning = (P, x, y, z, w, d, a, b, n = 6) => [a, b].forEach((color, q) => put(P, color, many(n, (i) => (i % 2 === q ? [at(slab(0, 0, 0, w / n + 0.003, 0.022, d, 0.012), [x + ((i + 0.5) / n * 2 - 1) * w, y, z], { x: 0.45 }), ball(x + ((i + 0.5) / n * 2 - 1) * w, y - d * 0.45, z + d * 0.88, w / n, 0.032, 0.022)] : [])), { detail: 50, melt: 0.012 }));
// Logs that stand side by side, each sharpened: [x, z, how high, which way it leans].
export const stakes = (list, r = 0.045) => list.map(([x, z, h, lx = 0, lz = 0]) => [rod([x, 0, z], [x + lx * 0.8, h * 0.8, z + lz * 0.8], r, r * 0.95), point([x + lx * 0.76, h * 0.76, z + lz * 0.76], [x + lx, h, z + lz], r * 1.08, { flat: 1 })]);
export { LIT };
