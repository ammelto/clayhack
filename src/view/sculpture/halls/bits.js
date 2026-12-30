// What several of the buildings have: what is left of a wall, windows, teeth, roofs. Everything stands on something or leans on it, and is as thick as clay has to be to be fired.
import { ball, board, boxed, cl, drum, fuse, gate, less, mix, noise3, rod, slab, times, twice, within } from '../../../models/form/solid.js';

const { abs, floor, max, min } = Math;
// Two colours mixed, as they are written.
export const tint = (a, b, t) => [16, 8, 0].reduce((v, k) => v | (Math.round(mix((a >> k) & 255, (b >> k) & 255, t)) << k), 0);
export const LIT = 0xf6c863, DARK = 0x3a3036, BONE = 0xe9dcc0, WOOD = 0x86603f, LEAF = 0x5f8a48, GOLD = 0xd9a83c, SNOW = 0xeef3f6;
// What is left of a wall after its top came down: high(x, z) says how high, and it broke along its courses.
export const broken = (form, high, course = 0.3) => { const f = within(0.08, form, (x, y, z) => { const h = high(x, z); return (y - (course ? mix(h, floor(h / course) * course, 0.75) : h)) * 0.55; }); return boxed(f, form.box); };
// How high a ruin is: it is highest in one corner at the back, and comes down from there to the front.
export const slope = (T, tall, seed = 1) => (x, z) => T * cl(tall - 0.32 * abs(x * 0.22 + 0.55) - 0.16 * (z + 1.4) + 0.2 * noise3(x * 0.9, seed, z * 0.9, seed), 0.12, 1);
export const rubble = (list, G, r = 0.24) => fuse(0.03, list.map(([x, z, k = 1], i) => { const q = r * k, a = i * 1.7; return drum(x, z, [[q * 1.05, G - 0.1], [q, G + q * 0.75], [q * 0.7, G + q * 1.15]], { sides: 4 + (i % 3), turn: a, r: 0.05 }); }));
// Windows with a lamp behind them: [[x, y, half as wide, high], ...], z: how far to the front the wall there is.
export const lights = (list, z, top = 'round') => fuse(0.01, list.map(([x, y, w = 0.12, h = 0.4, at = z]) => board(gate(x, y, w, h, top), at - 0.3, at + 0.025, { r: 0.02 })));
export const sills = (list, z) => fuse(0.01, list.map(([x, y, w = 0.12, , at = z]) => slab(x - w - 0.07, x + w + 0.07, y - 0.1, y + 0.01, at - 0.2, at + 0.09, { r: 0.03 })));
// Teeth along a wall, from x0 to x1, and round a tower.
export const teeth = (x0, x1, y, z0, z1, { w = 0.3, h = 0.32 } = {}) => { const n = max(2, Math.round((x1 - x0) / (w * 1.9))), step = (x1 - x0 - w) / (n - 1); return fuse(0.02, times(n, (i) => slab(x0 + i * step, x0 + i * step + w, y - 0.08, y + h, z0, z1, { r: 0.05 }))); };
export const crown = (x, z, r, y, { n = 8, h = 0.32, thick = 0.2 } = {}) => fuse(0.02, less(0.03, drum(x, z, [[r, y - 0.05], [r, y + h]]), drum(x, z, [[r - thick, y + 0.02], [r - thick, y + h + 0.3]]), times(n, (i) => { const t = (i * Math.PI * 2) / n, w = (r * Math.PI) / n / 2.1; return board([[-w, y + 0.09], [w, y + 0.09], [w, y + h + 0.3], [-w, y + h + 0.3]], r - thick * 1.6, r + 0.2, { r: 0.02 }); }).map((f, i) => { const t = (i * Math.PI * 2) / n, c = Math.cos(t), s = Math.sin(t); return boxed((a, b, d) => { const u = a - x, v = d - z; return f(u * c - v * s, b, u * s + v * c); }, [x - r - 0.3, y, z - r - 0.3, x + r + 0.3, y + h + 0.4, z + r + 0.3]); })));
// A pointed roof on a round tower, whose tip may hang over.
export const cone = (x, y, z, r, h, { bend = 0, eave = 0.12 } = {}) => fuse(0.12, drum(x, z, [[r * 0.8, y - 0.06], [r + eave, y - 0.02], [r + eave, y + 0.08], [r * 0.72, y + h * 0.28], [r * 0.4, y + h * 0.58], [r * 0.16, y + h * (bend ? 0.74 : 1)]], { r: 0.04 }), bend && rod([[x, y + h * 0.5, z, r * 0.42], [x + bend * 0.15, y + h * 0.75, z, r * 0.25], [x + bend * 0.6, y + h * 0.98, z + 0.03, r * 0.14], [x + bend * 1.2, y + h * 0.94, z + 0.08, max(0.07, r * 0.08)]]));
// Two slopes that meet in a ridge, along x or z. sag: how far the slopes hang in.
export const pitched = (x0, x1, z0, z1, y0, y1, { along = 'x', sag = 0, over = 0.14, thick = 0.16 } = {}) => { const [u0, u1, a, b] = along === 'x' ? [z0 - over, z1 + over, x0 - over, x1 + over] : [x0 - over, x1 + over, z0 - over, z1 + over], m = (u0 + u1) / 2, q = [0, 0.25, 0.5, 0.75, 1], line = (s, d) => q.map((t) => [mix(s < 0 ? u0 : u1, m, t), mix(y0, y1, t) - sag * 4 * t * (1 - t) - d]); return board([...line(-1, 0), ...line(1, 0).reverse(), [u1, y0 - thick], ...line(1, thick).slice(1).slice(0, 0), [m + (u1 - m) * 0.86, y0 - thick], [m - (m - u0) * 0.86, y0 - thick], [u0, y0 - thick]], a, b, { along, r: 0.05 }); };
export const flag = (x, y, z, h, w, side = 1) => [rod([[x, y - 0.1, z, 0.045], [x, y + h, z, 0.04]]), board([[x, y + h * 0.98], [x + side * w, y + h * 0.86], [x + side * w * 0.72, y + h * 0.72], [x + side * w * 1.05, y + h * 0.56], [x, y + h * 0.5]], z - 0.04, z + 0.04, { r: 0.03 })];

// A round of places, from one angle to another. An angle of 0 is the front, and it goes to the right. It can rise on its way.
export const arc = (x, z, r, y, t0, t1, y1 = y, flat = 1) => { const n = Math.max(6, Math.round(abs(t1 - t0) * 9)); return Array.from({ length: n + 1 }, (_, i) => { const t = mix(t0, t1, i / n); return [x + Math.sin(t) * r, mix(y, y1, i / n), z + Math.cos(t) * r * flat]; }); };
// A wall or a bench that goes round, from r1 out to r. front: it is cut off where z is more than that.
export const ringed = (x, z, r, r1, y0, y1, { front = null, back = null, r: edge = 0.04 } = {}) => less(0.03, drum(x, z, [[r, y0], [r, y1]], { r: edge }), drum(x, z, [[r1, y0 - 0.5], [r1, y1 + 0.5]]), front !== null && slab(x - r - 1, x + r + 1, y0 - 1, y1 + 1, front, z + r + 2), back !== null && slab(x - r - 1, x + r + 1, y0 - 1, y1 + 1, z - r - 2, back));
// Steps that wind round a tower, r wide at the foot and so much less for each unit up: they stick out by w and lean on the wall below. t0: where they start, pitch: how far they go up in one round (less
// than nothing: the other way round). Their line, for whoever stands on them, is `line`.
export function winding(x, z, r, w, y0, y1, { t0 = 0, pitch = 2.6, taper = 0, every = 0.26 } = {}) {
  const dir = Math.sign(pitch), P = abs(pitch), T = Math.PI * 2, end = ((y1 - y0) / P) * T, R = (y) => r - taper * y, f = (a, b, c) => { const q = Math.hypot(a - x, c - z) - R(b), t = (((Math.atan2(a - x, c - z) - t0) * dir) % T + T) % T, k = Math.round((b - y0 - (t / T) * P + P * 0.2) / P); let d = 9; for (const j of [k - 1, k, k + 1]) { const u = t + j * T, e = Math.floor(u / every) * every; if (u < 0 || u > end) { const o = (u < 0 ? -u : u - end) * r; if (o < d) d = Math.max(o * 0.8, q - w, 0.02); continue; } const top = y0 + ((e + every) / T) * P, low = top - 0.2 - Math.max(0, w - q) * 0.75; d = min(d, max(q - w, (b - top) * 0.9, (low - b) * 0.75, -q - 0.25)); } return d * 0.7; };
  return { form: boxed(f, [x - r - w, y0 - 0.4, z - r - w, x + r + w, y1 + 0.2, z + r + w]), line: Array.from({ length: Math.ceil(end * 6) + 1 }, (_, i) => { const u = min(end, i / 6), y = y0 + ((u + every * 0.5) / T) * P, t = t0 + dir * u; return [x + Math.sin(t) * (R(y) + w * 0.56), y, z + Math.cos(t) * (R(y) + w * 0.56)]; }) };
}
export { ball, twice };
