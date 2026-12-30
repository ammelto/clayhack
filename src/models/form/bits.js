// Bits of clay, each with the room it takes up, so that a piece is only a colour and a list of them: put(P, RED, [ball(0, 0.1, 0, 0.1), rod([0, 0.2, 0], [0, 0.4, 0], 0.03)]).
// The traps and all the objects are made with these. What a bit is, as a form, is in shapes.js.
import { box } from './ornament.js';
import { TAU, abs, cl, hypot, join, keep, limb, line, max, min, minus, moved, pull, saw, side, sin, sm, smax, sqrt, turned, ball as egg } from './shapes.js';

const cos = Math.cos;
export const bit = (f, ...b) => ({ f, b });
export const ball = (x, y, z, a, b = a, c = a) => bit(egg(x, y, z, a, b, c), x - a, y - b, z - c, x + a, y + b, z + c);
export const slab = (x, y, z, w, h, d, r = 0.02) => bit(box(x, y, z, w, h, d, min(r, w, h, d)), x - w, y - h, z - d, x + w, y + h, z + d);
export const disc = (x, y, z, r, h, soft = 0.02) => bit((a, b, c) => 0.9 * smax(hypot(a - x, c - z) - r, abs(b - y) - h, soft), x - r, y - h, z - r, x + r, y + h, z + r);
export const hoop = (x, y, z, R, r) => bit((a, b, c) => hypot(hypot(a - x, c - z) - R, b - y) - r, x - R - r, y - r, z - R - r, x + R + r, y + r, z + R + r);
export const string = (list, steps) => bit(limb(list, steps), ...[0, 1, 2].map((k) => min(...list.map((p) => p[k] - p[3])) - 0.01), ...[0, 1, 2].map((k) => max(...list.map((p) => p[k] + p[3])) + 0.01));
export const rod = (a, b, r, q = r) => string([[...a, r], [...a.map((v, i) => (v + b[i]) / 2), (r + q) / 2], [...b, q]], 4);
export const many = (n, f) => Array.from({ length: n }, (_, i) => f(i, n > 1 ? i / (n - 1) : 0)).flat(), round = (n, f, from = 0) => many(n, (i) => { const a = from + (i / n) * TAU; return f(cos(a), sin(a), i, a); }), pair = (f) => [f(-1), f(1)].flat();
// A stone with a few flats knocked off it.
export const rock = (x, y, z, r, seed = 1, flat = 0.86) => { const cuts = many(8, (i) => { const a = i * 2.4 + seed, u = sin(i * 1.7 + seed * 2) * 0.9, l = hypot(cos(a), u, sin(a)), w = [cos(a) / l, u / l, sin(a) / l]; return [side([x + w[0] * r * 0.76, y + w[1] * r * flat * 0.76, z + w[2] * r * 0.76], w)]; }), e = egg(x, y, z, r, r * flat, r); return bit((a, b, c) => { let d = e(a, b, c); for (const f of cuts) d = smax(d, f(a, b, c), 0.12 * r); return 0.9 * d; }, x - r, y - r, z - r, x + r, y + r, z + r); };
// Presses some bits together into one piece. k: how far the seams between them are rubbed.
export const put = (P, color, list, { k = 0.008, ...o } = {}) => { const all = [list].flat(9).filter(Boolean); P.add(color, [0, 1, 2, 3, 4, 5].map((i) => (i < 3 ? min : max)(...all.map((q) => q.b[i])) + (i < 3 ? -0.012 : 0.012)), all.length > 1 ? join(k, ...all.map((q) => q.f)) : all[0].f, { detail: 46, melt: 0.016, ...o }); };

// Pulled to a point between finger and thumb, with a flat on each side: from a to b.
export const point = (a, b, r, o) => bit(pull(a, b, r, o), ...a.map((v, i) => min(v, b[i]) - r), ...a.map((v, i) => max(v, b[i]) + r));
// Turned on a wheel, through [y, radius] points.
export const lathe = (points, { x = 0, z = 0, ...o } = {}) => { const r = max(...points.map((p) => p[1])) + (o.swell ? 0.03 : 0.004); return bit(turned(points, { x, z, ...o }), x - r, points[0][0], z - r, x + r, points.at(-1)[0], z + r); };
// Cut out of a rolled sheet with a knife, lying flat at height y: [x, z] points round it. It is t thick to each side in the middle, and pressed down to `rim` along its edge, `bevel` wide.
export function sheet(pts, { y = 0.06, t = 0.026, rim = t, bevel = 0.05, soft = 0.012 } = {}) {
  const n = pts.length, X = pts.map((p) => p[0]), Z = pts.map((p) => p[1]), b = [min(...X) - soft, y - t, min(...Z) - soft, max(...X) + soft, y + t, max(...Z) + soft];
  return bit((x, h, z) => {
    if (x < b[0] - 0.1 || x > b[3] + 0.1 || z < b[2] - 0.1 || z > b[5] + 0.1) return max(b[0] - x, x - b[3], b[2] - z, z - b[5]);
    let best = 9, in_ = false; for (let i = 0, j = n - 1; i < n; j = i++) { const ax = X[i], az = Z[i], ex = X[j] - ax, ez = Z[j] - az, p = x - ax, q = z - az, k = cl((p * ex + q * ez) / (ex * ex + ez * ez + 1e-12)), u = p - ex * k, v = q - ez * k; best = min(best, u * u + v * v); if (az > z !== Z[j] > z && x < (ex * q) / ez + ax) in_ = !in_; }
    const d = (in_ ? -1 : 1) * sqrt(best) - soft; return 0.88 * smax(d, abs(h - y) - rim - (t - rim) * sm(0, bevel, -d), min(0.014, rim));
  }, ...b);
}
// The outline of something long: at(t) is [middle, how far along, half as wide], or with a fourth number for the other side, from one end to the other.
export const outline = (at, n = 12) => { const l = Array.from({ length: n + 1 }, (_, i) => at(i / n)); return [...l.map(([x, z, r]) => [x + r, z]), ...l.map(([x, z, r, q = r]) => [x - q, z]).reverse()]; };
// A smooth line through some points and back to the first.
export const curved = (pts, n = 4) => pts.flatMap((_, i) => { const g = (k) => pts[(i + k + pts.length) % pts.length], [a, b, c, d] = [g(-1), g(0), g(1), g(2)]; return Array.from({ length: n }, (_, j) => { const t = j / n; return [0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)); }); });

export const less = (k, a, ...cuts) => bit(minus(k, a.f, ...cuts.flat(9).map((c) => c.f)), ...a.b), only = (k, a, b) => bit(keep(k, a.f, b.f ?? b), ...a.b);
// Several as one, to be cut or turned together.
export const as1 = (k, ...list) => { const all = list.flat(9).filter(Boolean); return bit(join(k, ...all.map((q) => q.f)), ...[0, 1, 2, 3, 4, 5].map((i) => (i < 3 ? min : max)(...all.map((q) => q.b[i])))); };
// Turned about the middle of the world, first over x, then y, then z, and set down at `to`.
export function at(a, to, { x = 0, y = 0, z = 0 } = {}) {
  const [cx, sx, cy, sy, cz, sz] = [cos(x), sin(x), cos(y), sin(y), cos(z), sin(z)], all = Array.from({ length: 8 }, (_, i) => { let [p, q, r] = [a.b[i & 1 ? 3 : 0], a.b[i & 2 ? 4 : 1], a.b[i & 4 ? 5 : 2]]; [q, r] = [q * cx - r * sx, q * sx + r * cx]; [p, r] = [p * cy + r * sy, r * cy - p * sy]; [p, q] = [p * cz - q * sz, p * sz + q * cz]; return [p + to[0], q + to[1], r + to[2]]; });
  return bit(moved(a.f, to, { x, y, z }), ...[0, 1, 2].map((k) => min(...all.map((p) => p[k]))), ...[0, 1, 2].map((k) => max(...all.map((p) => p[k]))));
}
// Drawn into it with a wooden tool: a groove wherever along(x, y, z) is a whole number of steps, only where `where` is above 0.
export const wound = (a, along, step, deep = 0.01, w = 0.24, where = () => 1) => bit((x, y, z) => { const d = a.f(x, y, z); return d > 0.03 || d < -0.04 ? d : d + deep * line(saw(along(x, y, z) / step) - 0.5, w) * where(x, y, z); }, ...a.b);
