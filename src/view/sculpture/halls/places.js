// Where things go in the building of a class (index.js): its floors for the treasure, and a place for each of the slain and each prize. The building says along which lines they stand; here it is looked
// at whether somebody could: there has to be clay under their feet, room for them, and nothing between them and whoever looks from the front. So nothing is hidden, whatever the building is like.
import { boxed, noise3 } from '../../../models/form/solid.js';
import { gapOf, topOf } from './raise.js';

const { abs, cos, floor, hypot, max, min, sin } = Math, TILT = 0.34, STEP = 0.35;
// How far a place is from the edge of a court, on the inside of it.
export const insideOf = (c) => {
  const wob = c.wob ? (x, z) => c.wob * noise3(x * 0.75, 3, z * 0.75, 4) : () => 0; if (c.r) { const k = c.flat || 1; return (x, z) => (c.r - hypot(x - c.x, (z - c.z) / k)) * min(1, k) - wob(x, z); }
  const R = c.corner ?? 0.5, mx = (c.x0 + c.x1) / 2, mz = (c.z0 + c.z1) / 2, w = (c.x1 - c.x0) / 2, d = (c.z1 - c.z0) / 2; return (x, z) => { const u = abs(x - mx) - w + R, v = abs(z - mz) - d + R; return R - hypot(max(u, 0), max(v, 0)) - min(0, max(u, v)) - wob(x, z); };
};
export const extent = (c) => (c.r ? [c.x - c.r, c.z - c.r * (c.flat || 1), c.x + c.r, c.z + c.r * (c.flat || 1)] : [c.x0, c.z0, c.x1, c.z1]);
// What a court stands on: a slab in its shape, `out` wider than it is.
export const padOf = (c, y0, y1, out = 0) => { const f = insideOf(c), [a, b, d, e] = extent(c), w = out + (c.wob || 0) + 0.02; return boxed((x, y, z) => { const u = -f(x, z) - out + 0.05, v = max(y0 - y, y - y1) + 0.05; return (hypot(max(u, 0), max(v, 0)) + min(0, max(u, v)) - 0.05) * 0.8; }, [a - w, y0, b - w, d + w, y1, e + w]); };

const clear = (all, x, y, z, turn = 0) => { const u = sin(turn) * cos(TILT), v = sin(TILT), w = cos(turn) * cos(TILT); for (let t = 0.12; t < 14;) { const d = gapOf(all, x + u * t, y + v * t, z + w * t); if (d < 0.015) return false; t += max(0.06, d * 0.9); } return true; };
// Whether something as high as that can stand there: it gives how high the clay is, or null.
export function standing(all, x, y, z, high = 0.32, wide = 0.1) {
  const at = topOf(all, x, z, y + 0.3, y - 0.45); if (at === null || at > y + 0.27) return null; for (const [u, w] of [[wide, 0], [-wide, 0], [0, wide], [0, -wide * 0.6]]) { const e = topOf(all, x + u, z + w, at + 0.16, at - 0.14); if (e === null) return null; }
  for (const k of [0.45, 0.95]) if (gapOf(all, x, at + high * k, z) < wide * 0.7) return null; return clear(all, x, at + high * 0.55, z) ? at : null;
}
// Along a line, a place every so often.
const along = (line, step) => { const out = []; let left = step / 2; for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]], l = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); while (left <= l) { const t = left / l; out.push([0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t)); left += step; } left -= l; } return line.length === 1 ? [line[0]] : out; };
export function placesOf(all, lines, { step = STEP, high = 0.32, taken = [] } = {}) {
  const has = [...taken]; return lines.map((line) => along(line, step).flatMap(([x, y, z]) => { const at = standing(all, x, y, z, high, min(0.1, step * 0.3)); if (at === null || has.some((p) => hypot(p[0] - x, (p[1] - at) * 0.8, p[2] - z) < step * 0.84)) return []; const p = [x, at, z]; has.push(p); return [p]; }));
}
// So many of them, shared out over the lines and spread evenly on each.
export function pick(groups, need) {
  const got = groups.map(() => 0), all = groups.reduce((s, g) => s + g.length, 0); let left = min(need, all); while (left > 0) { let best = -1, low = 9; groups.forEach((g, i) => { if (got[i] >= g.length) return; const v = (got[i] + 0.5) / g.length + i * 0.001; if (v < low) { low = v; best = i; } }); got[best]++; left--; }
  return groups.flatMap((g, i) => Array.from({ length: got[i] }, (_, k) => g[floor(((k + 0.5) * g.length) / got[i])]));
}
// Places along the edge of a court, `out` from it (on the inside if that is less than 0), from the back of it round both sides to the front: [x, y, z]. floor: how high the clay or the ground is there.
export function aroundOf(all, c, out, { floor, step = STEP, high = 0.32, wide = 0.12, from = 0, to = Math.PI, shift = 0 }) {
  const f = insideOf(c), [x0, z0, x1, z1] = extent(c), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, at = (t) => { let a = 0, b = 12; for (let i = 0; i < 22; i++) { const r = (a + b) / 2; if (f(mx + sin(t) * r, mz - cos(t) * r) > -out) a = r; else b = r; } return [mx + sin(t) * a, mz - cos(t) * a]; };
  const row = []; for (const s of [-1, 1]) { let [x, z] = at(s * from), left = step * (0.5 + shift); for (let t = from; t < to;) { t += 0.012; const [u, w] = at(s * t), l = hypot(u - x, w - z); left -= l; [x, z] = [u, w]; if (left > 0) continue; left = step; if (gapOf(all, x, floor + wide + 0.03, z) < wide || gapOf(all, x, floor + high, z) < wide * 0.7 || !clear(all, x, floor + high * 0.6, z)) continue; row.push([x, floor, z]); } } return row;
}
