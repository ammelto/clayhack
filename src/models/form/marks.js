// What fingers leave on a piece of clay. Every mark does something: it seats one piece on another, gathers an edge, or draws the form along the way it runs. Nothing is strewn about.
// A mark goes into the form and never out of it, so the outline is the same with and without: how deep it is at a point, 0 where there is none.
import { TAU, abs, cl, cos, cross, dot, hypot, land, max, min, sin, sm, sub, unit } from './shapes.js';

const deepest = (all) => { const n = all.length; return (x, y, z) => { let d = 0; for (let i = 0; i < n; i++) d = max(d, all[i](x, y, z)); return d; }; };
export const also = (...f) => deepest(f.filter(Boolean));
// One press of a thumb on a form, looked for from a point outside it going `way`. size: half as wide as the thumb. turn: which way the tip points. It is deeper at the tip.
export function thumb(form, from, way, size, { turn = 0, deep = 1 } = {}) {
  const { at, way: n } = land(form, from, way), a = unit(cross(abs(n[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0], n)), b = cross(n, a), c = cos(turn), s = sin(turn), u = a.map((v, i) => v * c + b[i] * s), v = a.map((q, i) => -q * s + b[i] * c), reach = size * 1.5;
  const [X, Y, Z] = at, [n0, n1, n2] = n, [u0, u1, u2] = u, [v0, v1, v2] = v;
  return (x, y, z) => { const a = x - X, b = y - Y, c = z - Z; if (abs(a) > reach || abs(b) > reach || abs(c) > reach) return 0; const p = (a * u0 + b * u1 + c * u2) / size, q = (a * v0 + b * v1 + c * v2) / size; return deep * size * 0.3 * (1 - sm(0.35, 1.12, hypot(p, q / 1.3))) * (1 + 0.45 * q) * (1 - sm(size * 0.9, size * 1.5, abs(a * n0 + b * n1 + c * n2))); };
}
export const thumbs = (form, list) => deepest(list.map(([from, way, size, o]) => thumb(form, from, way, size, o)));
// Thumbs side by side all the way round a join or an edge, each pressing across it. y may follow the edge: it is looked for between y - give and y + give, where the shape is widest.
export function ring(form, n, y, size, { x = 0, z = 0, from = 0, to = TAU, turn = 0, deep = 1, give = 0 } = {}) {
  const whole = to - from > TAU - 0.01;
  return deepest(Array.from({ length: n }, (_, i) => {
    const a = from + ((to - from) * i) / (whole ? n : n - 1), out = [sin(a), 0, cos(a)], way = [-out[0], 0, -out[2]], start = (h) => [x + out[0] * 0.8, h, z + out[2] * 0.8]; let best = y, wide = -1;
    if (give) for (let j = -4; j <= 4; j++) { const h = y + (give * j) / 4, q = land(form, start(h), way).at, w = hypot(q[0] - x, q[2] - z); if (w > wide && w < 0.79) [best, wide] = [h, w]; }
    return thumb(form, start(best), way, size, { turn, deep });
  }));
}
// Fingers drawn along the form: each stroke is a line of places on it, [from outside, which way in], pressed firmly where it starts and running out where it ends. w: how wide a finger.
export const strokes = (f, list, w = 0.02, deep = 0.4) => deepest(list.map((line) => {
  const p = line.map(([from, way]) => land(f, from, way).at), n = p.length * 5, all = Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * (p.length - 1), j = min(p.length - 2, Math.floor(t)), h = t - j, g = (k) => p[max(0, min(p.length - 1, k))]; return [0, 1, 2].map((k) => { const [a, b, c, d] = [g(j - 1)[k], g(j)[k], g(j + 1)[k], g(j + 2)[k]]; return 0.5 * (2 * b + (c - a) * h + (2 * a - 5 * b + 4 * c - d) * h * h + (3 * b - a - 3 * c + d) * h * h * h); }); }), mid = [0, 1, 2].map((k) => (min(...all.map((q) => q[k])) + max(...all.map((q) => q[k]))) / 2), R = max(...all.map((q) => hypot(q[0] - mid[0], q[1] - mid[1], q[2] - mid[2]))) + w;
  const S = new Float64Array(n * 7); for (let i = 0; i < n; i++) { const a = all[i], u = sub(all[i + 1], a); S.set([...a, ...u, 1 / (dot(u, u) + 1e-12)], i * 7); }
  return (x, y, z) => { if (hypot(x - mid[0], y - mid[1], z - mid[2]) > R) return 0; let best = w * w, at = -1; for (let i = 0; i < n; i++) { const j = i * 7, a = x - S[j], b = y - S[j + 1], c = z - S[j + 2], u = S[j + 3], v = S[j + 4], q = S[j + 5], h = cl((a * u + b * v + c * q) * S[j + 6]), l = (a - u * h) ** 2 + (b - v * h) ** 2 + (c - q * h) ** 2; if (l < best) { best = l; at = (i + h) / n; } } return at < 0 ? 0 : deep * w * (1 - sm(0.25, 1, Math.sqrt(best) / w)) * (1 - 0.75 * sm(0.45, 1, at)); };
}));
// Places round an upright shape for a stroke: [[how far round, how high], ...].
export const round = (list, x = 0, z = 0) => list.map(([a, y]) => [[x + sin(a) * 0.8, y, z + cos(a) * 0.8], [-sin(a), 0, -cos(a)]]);
// Set lower down, or higher up: a form, or what is carved into it.
export const sunk = (f, dy) => { const g = (x, y, z) => f(x, y + dy, z); if (f.within) g.within = [f.within[0], f.within[1] - dy, f.within[2], f.within[3]]; return g; };

// What a suit is made of, pressed in row by row: `u` runs round the body and `v` along it, in squares. Nothing in it is smaller than a fingertip.
const part = (x) => x - Math.floor(x), groove = (t, w) => { const d = Math.min(t, 1 - t) / w; return d < 1 ? (1 - d * d) ** 2 : 0; }, dent = (u, v, w, h, r) => { const row = Math.floor(v / h), x = (part(u / w + (row % 2 ? 0.5 : 0)) - 0.5) * w, y = (part(v / h) - 0.5) * h; return hypot(x, y) / r; };
export const WEAVE = {
  bands: (u, v) => 0.012 * groove(part(v / 0.085), 0.2), strips: (u) => 0.012 * groove(part(u / 0.1), 0.18), wraps: (u, v) => 0.012 * groove(part((v + u * 0.16) / 0.075), 0.22),
  // Each row hangs over the one below it, with a groove drawn round its lower edge.
  scales: (u, v) => { const w = 0.112, h = 0.072; let deep = 0; for (const up of [1, 0]) { const row = Math.floor(v / h) + up, x = (part(u / w + (row & 1 ? 0.5 : 0)) - 0.5) * 2, y = max(0, ((row + 1) * h - v) / h - 0.55) / 1.05, q = hypot(x, y), t = abs(q - 1) / 0.36; if (t < 1) deep = max(deep, (1 - t * t) ** 2); if (q < 1) break; } return 0.013 * deep; },
  links: (u, v) => { const d = dent(u, v, 0.062, 0.05, 0.026); return d < 1 ? 0.012 * (1 - d * d) : 0; },
};
