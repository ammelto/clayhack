// The shapes a pair of hands makes of clay, as the maths of a form: f(x, y, z) is how far a point is outside it. Everything new is put together from these (figure.js).
// None of the kit's own eyes, animals, lumps or dents: only its sums for a ball, a box and a turn.
//
// Nothing is smaller than a fingertip: about 0.04 of a square, which is 4 dots at play size.
import { noise3, op, sd } from 'claymation/kit';
export { noise3, op, sd };

// Math.hypot is many times slower than this, and a model asks for a length millions of times.
export const PI = Math.PI, TAU = PI * 2, { abs, atan2, cos, exp, floor, max, min, sin, sqrt } = Math, hypot = (a, b, c = 0) => sqrt(a * a + b * b + c * c);
export const cl = (v, a = 0, b = 1) => max(a, min(b, v)), mix = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
export const smax = (a, b, k) => -smin(-a, -b, k);
const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = hypot(...a) || 1; return a.map((v) => v / l); };
export { cross, dot, sub, unit };

// A form may say which ball it lies in: `within`, [x, y, z, radius]. Where that ball is too far off to matter, its sum is left out: nobody asks how far a thing is once it is FAR.
// Whoever asks may say so of a shorter way: f(x, y, z, far).
const FAR = 0.12;
const inside = (f, x, y, z, r) => { f.within = [x, y, z, r]; return f; };
const round2 = (list) => { if (!list.every((f) => f.within)) return null; const b = [0, 1, 2].map((k) => [min(...list.map((f) => f.within[k] - f.within[3])), max(...list.map((f) => f.within[k] + f.within[3]))]), c = b.map(([a, z]) => (a + z) / 2); return [...c, max(...list.map((f) => hypot(f.within[0] - c[0], f.within[1] - c[1], f.within[2] - c[2]) + f.within[3]))]; };
// Pressed together, and the join rubbed over with a thumb. k: how wide the rub is.
export function join(k, ...parts) {
  const all = parts.flat(2).filter(Boolean), n = all.length, W = new Float64Array(n * 4).fill(Infinity); all.forEach((f, i) => { if (f.within) W.set(f.within, i * 4); });
  const f = (x, y, z, most = FAR) => { let d = 9, left = false; for (let i = 0; i < n; i++) { const j = i * 4, r = W[j + 3]; if (r !== Infinity) { const a = x - W[j], b = y - W[j + 1], c = z - W[j + 2], far = min(d + k, most) + r; if (far <= 0 || a * a + b * b + c * c >= far * far) { left = true; continue; } } const e = all[i](x, y, z, min(d + k, most)), h = max(k - abs(d - e), 0) / k; d = min(d, e) - h * h * k * 0.25; } return left && d > most ? most : d; };
  f.within = round2(all); return f;
}
export const both = (f) => { const g = (x, y, z, most) => f(abs(x), y, z, most), w = f.within; return w ? inside(g, 0, w[1], w[2], abs(w[0]) + w[3]) : g; };
export const minus = (k, a, ...b) => b.flat().reduce((f, g) => (x, y, z) => smax(f(x, y, z), -g(x, y, z), k), a);
export const keep = (k, a, b) => (x, y, z) => smax(a(x, y, z), b(x, y, z), k);
export const ball = (x, y, z, rx, ry = rx, rz = rx) => inside(rx === ry && ry === rz ? (a, b, c) => hypot(a - x, b - y, c - z) - rx : (a, b, c) => { const p = (a - x) / rx, q = (b - y) / ry, s = (c - z) / rz, k = hypot(p, q, s), l = hypot(p / rx, q / ry, s / rz); return l < 1e-6 ? -min(rx, ry, rz) : (k * (k - 1)) / l; }, x, y, z, max(rx, ry, rz));
export const moved = (f, [x, y, z], { x: a = 0, y: b = 0, z: c = 0 } = {}) => { let g = f; if (a) g = op.rotateX(g, a); if (b) g = op.rotateY(g, b); if (c) g = op.rotateZ(g, c); return op.move(g, x, y, z); };
// The half of space on one side of a plane through a point, to cut or keep with.
export const side = (at, way) => { const n = unit(way), d = dot(n, at); return (x, y, z) => n[0] * x + n[1] * y + n[2] * z - d; };

const spline = (p, t) => { const n = p.length - 1, i = min(n - 1, floor(t * n)), f = t * n - i, [a, b, c, d] = [p[max(0, i - 1)], p[i], p[i + 1], p[min(n, i + 2)]]; return b.map((_, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f)); };
// A smooth limb through [x, y, z, radius] points. where(x, y, z) says how far along it that is, and which way round.
export function limb(points, steps = points.length * 3) {
  // Looked at in two goes: first roughly, and near its surface again four times finer, or every joint would show as a ring.
  const FINE = 4, n = steps * FINE, X = new Float64Array(n + 1), Y = new Float64Array(n + 1), Z = new Float64Array(n + 1), R = new Float64Array(n + 1); for (let i = 0; i <= n; i++) { const q = spline(points, i / n); X[i] = q[0]; Y[i] = q[1]; Z[i] = q[2]; R[i] = max(0.001, q[3]); }
  const mid = [X, Y, Z].map((a) => (min(...a) + max(...a)) / 2), all = max(...X.map((_, i) => hypot(X[i] - mid[0], Y[i] - mid[1], Z[i] - mid[2]) + R[i])); let at = 0;
  const length = (x, y, z, i, j) => { const u = X[j] - X[i], v = Y[j] - Y[i], w = Z[j] - Z[i], p = x - X[i], q = y - Y[i], s = z - Z[i], h = max(0, min(1, (p * u + q * v + s * w) / (u * u + v * v + w * w + 1e-12))), a = p - u * h, b = q - v * h, c = s - w * h; at = i + (j - i) * h; return sqrt(a * a + b * b + c * c) - R[i] - (R[j] - R[i]) * h; };
  // Every length, rough ones and fine ones, as numbers in a row: where it starts, which way it goes, 1 / its length squared, how thick it is there and how much that changes.
  const row = (step) => { const S = new Float64Array((n / step) * 9); for (let i = 0; i < n / step; i++) { const j = i * step, k = j + step, u = X[k] - X[j], v = Y[k] - Y[j], w = Z[k] - Z[j]; S.set([X[j], Y[j], Z[j], u, v, w, 1 / (u * u + v * v + w * w + 1e-12), R[j], R[k] - R[j]], i * 9); } return S; }, rough = row(FINE), fine = row(1), [MX, MY, MZ] = mid; let seen = 0;
  const nearest = (S, i, e, d, x, y, z) => { for (; i < e; i++) { const j = i * 9, p = x - S[j], q = y - S[j + 1], s = z - S[j + 2], u = S[j + 3], v = S[j + 4], w = S[j + 5]; let h = (p * u + q * v + s * w) * S[j + 6]; h = h < 0 ? 0 : h > 1 ? 1 : h; const a = p - u * h, b = q - v * h, c = s - w * h, l = a * a + b * b + c * c, r = S[j + 7] + S[j + 8] * h, t = d + r; if (t > 0 && l < t * t) { d = sqrt(l) - r; seen = i + h; } } return d; };
  const f = (x, y, z, most = FAR) => { const a = x - MX, b = y - MY, c = z - MZ, l = sqrt(a * a + b * b + c * c) - all; if (l > most) return l; const d = nearest(rough, 0, steps, most, x, y, z); if (d > 0.05 || d < -0.05 || d === most) return d; const i = floor(seen * FINE) - 3; return nearest(fine, max(0, i), min(n, i + 7), 9, x, y, z); };
  // Which way is `up` across it, carried along from one length to the next so that it never jumps.
  const P = (i) => [X[i * FINE], Y[i * FINE], Z[i * FINE]], W = Array.from({ length: steps }, (_, i) => unit(sub(P(i + 1), P(i)))), U = [unit(cross(abs(W[0][1]) > 0.9 ? [0, 0, 1] : [0, 1, 0], W[0]))]; for (let i = 1; i <= steps; i++) { const w = W[min(i, steps - 1)], u = U[i - 1], k = dot(u, w); U.push(unit(u.map((v, q) => v - w[q] * k))); }
  // How far along is taken from all the lengths near by, or a crease that goes round a bend would break off at every joint.
  const D = new Float64Array(steps), A = new Float64Array(steps);
  f.where = (x, y, z) => { let d = 9; for (let i = 0; i < steps; i++) { const e = length(x, y, z, i * FINE, i * FINE + FINE); D[i] = e; A[i] = at / n; d = min(d, e); } let sum = 0, all = 0; for (let i = 0; i < steps; i++) { const w = exp((d - D[i]) / 0.005); sum += w * A[i]; all += w; } const t = sum / all, i = min(steps - 1, floor(t * steps)), h = t * steps - i, u = unit(U[i].map((v, k) => mix(v, U[i + 1][k], h))), v = cross(W[i], u), a = P(i), b = P(i + 1), q = [x, y, z].map((c, k) => c - mix(a[k], b[k], h)); return { d, t, r: mix(R[i * FINE], R[(i + 1) * FINE], h), turn: atan2(dot(q, v), dot(q, u)) }; };
  f.at = (t) => spline(points, t); return inside(f, ...mid, all);
}
// Turned on y through [y, radius] points. swell(turn, y) is added to the radius.
export function turned(points, { sx = 1, sz = 1, x: cx = 0, z: cz = 0, swell = null, k = 0.02, safe = 0.75 } = {}) {
  const y0 = points[0][0], y1 = points.at(-1)[0], n = 60, R = Array.from({ length: n + 1 }, (_, i) => { const y = mix(y0, y1, i / n); let j = 0; while (j < points.length - 2 && y > points[j + 1][0]) j++; const f = (y - points[j][0]) / (points[j + 1][0] - points[j][0]), g = (i) => points[cl(i, 0, points.length - 1)][1], [a, b, c, d] = [g(j - 1), g(j), g(j + 1), g(j + 2)]; return max(0.002, 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f * f * f)); }), m = min(sx, sz);
  const f = (x, y, z) => { const u = (x - cx) / sx, v = (z - cz) / sz, q = cl((y - y0) / (y1 - y0)) * n, i = min(n - 1, floor(q)), r = mix(R[i], R[i + 1], q - i) + (swell ? swell(atan2(u, v), y) : 0); return smax((hypot(u, v) - r) * m * safe, max(y0 - y, y - y1), k); }; f.r = (y) => { const q = cl((y - y0) / (y1 - y0)) * n, i = min(n - 1, floor(q)); return mix(R[i], R[i + 1], q - i); }; return f;
}
// A flat bit of clay between three points, t to each side.
export function tri(a, b, c, t) {
  const ba = sub(b, a), cb = sub(c, b), ac = sub(a, c), n = cross(ba, ac), e = [[a, ba, cross(ba, n)], [b, cb, cross(cb, n)], [c, ac, cross(ac, n)]], nn = dot(n, n);
  const m = [0, 1, 2].map((k) => (a[k] + b[k] + c[k]) / 3), R = max(...[a, b, c].map((p) => hypot(...sub(p, m)))) + t;
  return inside((x, y, z) => { let s = 0, best = 99; for (const [o, d, w] of e) { const p = [x - o[0], y - o[1], z - o[2]]; if (dot(w, p) >= 0) s++; const h = cl(dot(d, p) / dot(d, d)), q = [p[0] - d[0] * h, p[1] - d[1] * h, p[2] - d[2] * h]; best = min(best, dot(q, q)); } if (s === 3 || s === 0) { const h = n[0] * (x - a[0]) + n[1] * (y - a[1]) + n[2] * (z - a[2]); best = min(best, (h * h) / nn); } return sqrt(best) - t; }, ...m, R);
}

const wob = (i, seed) => sin(i * 2.4 + seed * 1.7) * 0.6 + sin(i * 5.3 + seed * 3.1) * 0.4;
// Rolled under the palm: a little thicker here and thinner there.
export function roll(points, { uneven = 0.07, seed = 1, steps = points.length * 3 } = {}) { const n = points.length * 2; return limb(Array.from({ length: n + 1 }, (_, i) => { const [x, y, z, r] = spline(points, i / n); return [x, y, z, r * (1 + uneven * wob(i, seed))]; }), max(steps, n)); }
// A ball of clay pressed on: at, which way it faces, how wide, how thick; long: how much longer it is along `up`.
export function press(at, way, r, t, { long = 1, up = [0, 1, 0] } = {}) {
  const n = unit(way), u = unit(cross(abs(dot(n, unit(up))) > 0.95 ? [1, 0, 0.1] : up, n)), v = cross(n, u), R = max(r * long, r, t);
  const [X, Y, Z] = at, [n0, n1, n2] = n, [u0, u1, u2] = u, [v0, v1, v2] = v, L = r * long;
  return inside((x, y, z, most = FAR) => {
    const p = x - X, q = y - Y, s = z - Z, l = sqrt(p * p + q * q + s * s) - R; if (l > most) return l;
    const a = (p * u0 + q * u1 + s * u2) / r, b = (p * v0 + q * v1 + s * v2) / L, c = (p * n0 + q * n1 + s * n2) / t, k = sqrt(a * a + b * b + c * c), m = sqrt((a / r) ** 2 + (b / L) ** 2 + (c / t) ** 2); return m < 1e-6 ? -min(r, t) : (k * (k - 1)) / m;
  }, ...at, R);
}
// Where a line that comes from outside first touches a shape, and which way the shape faces there.
export function land(f, from, way) {
  const w = unit(way); let p = [...from]; for (let i = 0; i < 90; i++) { const d = f(...p); if (d < 0.0008) break; p = p.map((v, k) => v + w[k] * max(0.0008, d * 0.6)); }
  const e = 0.006, n = unit([f(p[0] + e, p[1], p[2]) - f(p[0] - e, p[1], p[2]), f(p[0], p[1] + e, p[2]) - f(p[0], p[1] - e, p[2]), f(p[0], p[1], p[2] + e) - f(p[0], p[1], p[2] - e)]); return { at: p, way: n };
}
export const stuck = (f, from, way, r, t, o) => { const q = land(f, from, way); return press(q.at.map((v, i) => v + q.way[i] * t * 0.35), q.way, r, t, o); };
export const saw = (v) => v - floor(v);
// How thick a wrapped sheet has got after going s of the way round; the edge itself is rounded off with a thumb.
export const lap = (v) => { const s = saw(v); return s < 0.94 ? s / 0.94 : 1 - sm(0, 1, (s - 0.94) / 0.06); };
// A sheet rolled round a limb: it gets thicker all the way round, so its edge shows once, running up it.
export const sheet = (f, thick = 0.016, { off = 0, twist = 0.25, ends = 1 } = {}) => { const g = (x, y, z) => { const d = f(x, y, z); if (abs(d) > 0.06) return d; const w = f.where(x, y, z); return d - thick * lap(w.turn / TAU + off + w.t * twist) * sm(ends, ends - 0.12, w.t); }; g.where = f.where; g.at = f.at; return g; };
// Pulled out between finger and thumb: a point with a flat on each side.
export const pull = (a, b, r, { flat = 0.55, side: s = [1, 0, 0], tip = 0.1 } = {}) => { const w = unit(sub(b, a)), L = hypot(...sub(b, a)), u = unit(cross(cross(w, s), w)), v = cross(w, u), R = max(L, r); const m = a.map((q, i) => (q + b[i]) / 2); return inside((x, y, z) => { const far = hypot(x - m[0], y - m[1], z - m[2]) - R; if (far > 0.07) return far; const p = [x - a[0], y - a[1], z - a[2]], t = cl(dot(p, w) / L, 0, 1), q = p.map((c, i) => c - w[i] * t * L), k = r * mix(1, tip, t ** 0.8), A = dot(q, u) / flat, B = dot(q, v), C = dot(q, w); return (hypot(A, B, C) - k) * flat; }, ...m, R + r); };
// A broad line drawn with a wooden tool: 1 in the middle of it.
export const line = (v, w) => { const q = max(0, 1 - (v / w) * (v / w)); return q * q; };
export const rows = (v, w) => line(saw(v + 0.5) - 0.5, w);
