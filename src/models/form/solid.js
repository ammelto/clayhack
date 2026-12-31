// The shapes a building is put together from: slabs, drums, boards cut to an outline, roofs. They are forms like those in shapes.js, f(x, y, z), how far a point is outside, and each knows the box it
// lies in (`box`, [x0, y0, z0, x1, y1, z1]), so that a building of a hundred pieces asks only the few that are near. In units of the finished diorama: a level is 1.5 high.
import { noise3 } from 'claymation/kit';
import { hypot, limb } from './shapes.js';

const { PI, abs, atan2, cos, floor, max, min, sin, sqrt } = Math, TAU = PI * 2, cl = (v, a = 0, b = 1) => max(a, min(b, v)), mix = (a, b, t) => a + (b - a) * t;
export const boxed = (f, box) => { f.box = box; return f; };
const off = (b, x, y, z) => hypot(max(b[0] - x, 0, x - b[3]), max(b[1] - y, 0, y - b[4]), max(b[2] - z, 0, z - b[5]));
const around = (list) => [0, 1, 2, 3, 4, 5].map((i) => (i < 3 ? min : max)(...list.map((f) => f.box[i])));
const smax = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return max(a, b) + h * h * k * 0.25; };

// Pressed together into one piece, the joins rubbed over. k: how wide the rub is.
export function fuse(k, ...parts) {
  const all = parts.flat(3).filter(Boolean), n = all.length; if (n === 1) return all[0];
  return boxed((x, y, z) => { let d = 9, out = 9; for (let i = 0; i < n; i++) { const o = off(all[i].box, x, y, z); if (o >= d + k || o > 0.8) { if (o < out) out = o; continue; } const e = all[i](x, y, z), h = max(k - abs(d - e), 0) / k; d = min(d, e) - h * h * k * 0.25; } return min(d, max(out, 0.02)); }, around(all));
}
export const less = (k, a, ...cuts) => { const all = cuts.flat(3).filter(Boolean); return all.length ? boxed((x, y, z) => { let d = a(x, y, z); if (d > 0.5) return d; for (let i = 0; i < all.length; i++) if (off(all[i].box, x, y, z) < k + 0.01) d = smax(d, -all[i](x, y, z), k); return d; }, a.box) : a; };
export const within = (k, a, b) => boxed((x, y, z) => smax(a(x, y, z), b(x, y, z), k), a.box);
// Moved, and turned about its own foot: about the upright, and leaning to the side (z) or to the front (x).
export function set(f, [x, y, z], { turn = 0, lean = 0, tip = 0, big = 1 } = {}) {
  const [c, s, cl1, sl, ct, st] = [cos(turn), sin(turn), cos(lean), sin(lean), cos(tip), sin(tip)], out = (p) => { let [a, b, d] = p.map((v) => v * big); [a, b] = [a * cl1 - b * sl, a * sl + b * cl1]; [b, d] = [b * ct - d * st, b * st + d * ct]; [a, d] = [a * c + d * s, -a * s + d * c]; return [a + x, b + y, d + z]; };
  const b = f.box, corners = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => out([b[i & 1 ? 3 : 0], b[i & 2 ? 4 : 1], b[i & 4 ? 5 : 2]]));
  return boxed((X, Y, Z) => { let a = X - x, b1 = Y - y, d = Z - z; const a1 = a * c - d * s, d1 = a * s + d * c, b2 = b1 * ct + d1 * st, d2 = -b1 * st + d1 * ct, a2 = a1 * cl1 + b2 * sl, b3 = -a1 * sl + b2 * cl1; return f(a2 / big, b3 / big, d2 / big) * big; }, [0, 1, 2, 3, 4, 5].map((i) => (i < 3 ? min : max)(...corners.map((p) => p[i % 3]))));
}
export const twice = (make) => [make(-1), make(1)];
export const times = (n, make) => Array.from({ length: max(0, Math.round(n)) }, (_, i) => make(i, n)).filter(Boolean);
export const round = (n, r, make, from = 0, to = TAU) => times(n, (i) => { const t = from + ((to - from) * i) / (to - from > TAU - 0.01 ? n : max(1, n - 1)); return make(sin(t) * r, cos(t) * r, t, i); });

// A slab with its edges patted round. top: how wide and how deep it still is at the top, for a wall that leans in.
export function slab(x0, x1, y0, y1, z0, z1, { r = 0.07, top = [1, 1] } = {}) {
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2, w = (x1 - x0) / 2, h = (y1 - y0) / 2, d = (z1 - z0) / 2, R = min(r, w * 0.9, h * 0.9, d * 0.9), wide = [max(1, top[0]), max(1, top[1])];
  return boxed((x, y, z) => { const t = cl((y - y0) / (y1 - y0)), a = abs(x - cx) - w * mix(1, top[0], t) + R, b = abs(y - cy) - h + R, c = abs(z - cz) - d * mix(1, top[1], t) + R; return (hypot(max(a, 0), max(b, 0), max(c, 0)) + min(0, max(a, b, c)) - R) * 0.96; }, [cx - w * wide[0], y0, cz - d * wide[1], cx + w * wide[0], y1, cz + d * wide[1]]);
}
export function ball(x, y, z, rx, ry = rx, rz = rx) { return boxed((a, b, c) => { const p = (a - x) / rx, q = (b - y) / ry, s = (c - z) / rz, k = hypot(p, q, s), l = hypot(p / rx, q / ry, s / rz); return l < 1e-6 ? -min(rx, ry, rz) : (k * (k - 1)) / l; }, [x - rx, y - ry, z - rz, x + rx, y + ry, z + rz]); }

// How far a point is outside an outline: a closed row of [u, v].
export function outline(points) {
  const n = points.length, U = new Float64Array(n), V = new Float64Array(n), A = new Float64Array(n), B = new Float64Array(n), L = new Float64Array(n); for (let i = 0; i < n; i++) { const p = points[i], q = points[(i + 1) % n]; U[i] = p[0]; V[i] = p[1]; A[i] = q[0] - p[0]; B[i] = q[1] - p[1]; L[i] = 1 / (A[i] ** 2 + B[i] ** 2 || 1e-9); }
  return (u, v) => { let best = 1e9, inside = false; for (let i = 0; i < n; i++) { const p = u - U[i], q = v - V[i], h = cl((p * A[i] + q * B[i]) * L[i]), a = p - A[i] * h, b = q - B[i] * h, d = a * a + b * b; if (d < best) best = d; const v1 = V[i] + B[i]; if ((V[i] > v) !== (v1 > v) && u < U[i] + (A[i] * (v - V[i])) / B[i]) inside = !inside; } return inside ? -sqrt(best) : sqrt(best); };
}
const span = (points, k) => [min(...points.map((p) => p[k])), max(...points.map((p) => p[k]))];
// A board cut to an outline, from z0 to z1; or with `along: 'x'`, from x0 to x1, and the outline is [z, y].
export function board(points, from, to, { r = 0.06, along = 'z' } = {}) {
  const f = outline(points), mid = (from + to) / 2, half = (to - from) / 2, R = min(r, half * 0.8), [u0, u1] = span(points, 0), [v0, v1] = span(points, 1), at = (u, v, w) => { const a = f(u, v) + R, b = abs(w - mid) - half + R; return hypot(max(a, 0), max(b, 0)) + min(0, max(a, b)) - R; };
  return along === 'x' ? boxed((x, y, z) => at(z, y, x), [from, v0, u0, to, v1, u1]) : boxed((x, y, z) => at(x, y, z), [u0, v0, from, u1, v1, to]);
}
// A band round an outline, on the outside of it.
export function band(points, wide, from, to, { r = 0.05 } = {}) { const f = outline(points), mid = (from + to) / 2, half = (to - from) / 2, R = min(r, half * 0.8, wide * 0.4), [u0, u1] = span(points, 0), [v0, v1] = span(points, 1); return boxed((x, y, z) => { const a = abs(f(x, y) - wide / 2) - wide / 2 + R, b = abs(z - mid) - half + R; return hypot(max(a, 0), max(b, 0)) + min(0, max(a, b)) - R; }, [u0 - wide, v0 - wide, from, u1 + wide, v1 + wide, to]); }
// Turned on a wheel, and cut afterwards if it is not round. line: [[radius, y]] from the foot to the top. flat: how deep it is for its width. sides: cut to so many. long: pulled out to each side by so
// much, and then it has square ends (`square`) or round ones. lift: how far the corners of a square one are pinched up.
export function drum(x, z, line, { flat = 1, sides = 0, turn = 0, long = 0, square = false, lift = 0, soft = 0.12, r = 0.03 } = {}) {
  const pts = [[-0.001, line[0][1]], ...line, [-0.001, line.at(-1)[1]]], f = outline([...pts, [-9, line.at(-1)[1]], [-9, line[0][1]]]), R = max(...line.map((p) => p[0])), c = cos(turn), s = sin(turn), wide = sides ? R / cos(PI / sides) : R, X = square ? hypot(R + long, R * flat) : long + wide, inn = cos(PI / (sides || 9));
  const at = (a, y, b) => { const u = max(0, abs(a) - long), w = abs(b) / flat; let q, h = y; if (square) { const e = abs(a) - long; q = e > 0 || w > 0 ? smax(max(e, 0), w, soft) : 0; q = max(q, 0); if (lift) { const k = cl(min(max(e, 0), w) / R); h -= lift * k * k * k; } } else if (sides) { const t = atan2(a, b / flat) - turn, m = TAU / sides, e = t - floor(t / m) * m - m / 2; q = hypot(u, w) * mix(1, cos(e) / inn, 1) * inn; } else q = hypot(u, w); return f(q + r, h) * min(1, flat) * 0.92 - 0; };
  return boxed(square ? (px, y, pz) => { const a = px - x, b = pz - z; return at(a * c - b * s, y, a * s + b * c); } : (px, y, pz) => at(px - x, y, pz - z), square ? [x - (turn ? X : R + long), line[0][1], z - (turn ? X : R * flat), x + (turn ? X : R + long), line.at(-1)[1] + lift, z + (turn ? X : R * flat)] : [x - long - wide, line[0][1], z - wide * flat, x + long + wide, line.at(-1)[1], z + wide * flat]);
}
// Rolled under the palm and bent: [[x, y, z, r], ...]. Clay thinner than this breaks in the kiln, and cannot be seen from a few steps away.
const THIN = 0.065;
export function rod(line, steps) { const points = line.map(([x, y, z, r]) => [x, y, z, max(THIN, r)]), f = limb(points, steps), [x0, x1, y0, y1, z0, z1] = [0, 1, 2].flatMap((k) => [min(...points.map((p) => p[k] - p[3])) - 0.08, max(...points.map((p) => p[k] + p[3])) + 0.08]); return boxed((x, y, z) => f(x, y, z, 1), [x0, y0, z0, x1, y1, z1]); }
export const post = (x, z, y0, y1, r, r1 = r) => drum(x, z, [[r, y0], [r1, y1]], { r: 0.02 });
// Torn or weathered: how far the noise goes in and out, and how fine it is.
export const torn = (f, much, fine = 1, seed = 1) => { const b = f.box; return boxed((x, y, z) => { const d = f(x, y, z); return d > much * 2.5 ? d - much : (d + much * noise3(x * fine, y * fine, z * fine, seed)) * 0.85; }, [b[0] - much, b[1], b[2] - much, b[3] + much, b[4] + much, b[5] + much]); };

// ---- outlines ----
export const curve = (from, to, n, f) => Array.from({ length: n + 1 }, (_, i) => f(mix(from, to, i / n)));
export const star = (n, r, inner, x = 0, y = 0, turn = 0) => curve(0, 2 * n - 1, 2 * n - 1, (i) => { const q = i % 2 > 0.5 ? inner : r, t = turn + (i * PI) / n; return [x + sin(t) * q, y + cos(t) * q]; });
export const disc = (r, x = 0, y = 0, n = 28, k = 1) => curve(0, TAU * (1 - 1 / n), n - 1, (t) => [x + sin(t) * r, y + cos(t) * r * k]);
// An opening: its top is round, pointed, or flat.
export const gate = (x, y, w, h, top = 'round') => (top === 'flat' ? [[x - w, y], [x + w, y], [x + w, y + h], [x - w, y + h]] : top === 'point' ? [[x - w, y], [x + w, y], ...curve(0, 1, 8, (t) => [x + w * cos((t * PI) / 2) ** 0.8, y + h - w * 1.5 + w * 1.5 * sin((t * PI) / 2) ** 1.15]), ...curve(1, 0, 8, (t) => [x - w * cos((t * PI) / 2) ** 0.8, y + h - w * 1.5 + w * 1.5 * sin((t * PI) / 2) ** 1.15])] : [[x - w, y], [x + w, y], ...curve(0, PI, 14, (t) => [x + w * cos(t), y + h - w + w * sin(t)])]);

// ---- what is carved in: how deep it is at a place ----
const fr = (v) => v - floor(v), groove = (v, w) => { const q = 1 - (v / w) ** 2; return q > 0 ? q * q : 0; }, joint = (v, every, w) => groove(min(fr(v / every), 1 - fr(v / every)) * every, w);
// Along a wall that faces the front or a side, or round a drum: how far along it a place is.
const run = (o) => (o ? (x, z) => atan2(x - o[0], z - o[1]) * o[2] : (x, z) => x + z);
export const stones = (h = 0.34, w = 0.62, { round: o = null, deep = 0.045, cut = 0.045 } = {}) => { const u = run(o), cut_ = (x, y, z) => { const k = floor(y / h), a = u(x, z) + (k % 2 ? w / 2 : 0); return deep * max(joint(y, h, cut), joint(a, w, cut)); }; cut_.laid = h; return cut_; };
export const boards = (w = 0.3, { round: o = null, deep = 0.045, flat = false } = {}) => { const u = run(o); return flat ? (x, y) => deep * joint(y, w, 0.045) : (x, y, z) => deep * joint(u(x, z), w, 0.045); };
// Rows that lap over the ones below them.
export const lapped = (h = 0.26, w = 0.3, { round: o = null, deep = 0.06 } = {}) => { const u = run(o); return (x, y, z) => { const k = floor(y / h), t = y / h - k, a = u(x, z) + (k % 2 ? w / 2 : 0); return deep * max(t * 0.85, 0.7 * joint(a, w, 0.04)); }; };
export const strokes = (w = 0.22, { round: o = null, deep = 0.05, wander = 0.12 } = {}) => { const u = run(o); return (x, y, z) => { const v = (u(x, z) + wander * noise3(x * 0.9, y * 0.9, z * 0.9, 3)) / w, q = 2 * abs(fr(v) - 0.5); return deep * q * q; }; };
export const both = (...f) => (x, y, z) => { let d = 0; for (const g of f) d = max(d, g(x, y, z)); return d; };
export { noise3, mix, cl };
