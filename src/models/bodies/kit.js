// What somebody has on over whatever they wear, in the new shapes: straps, bags, beads, badges. `B` is what person.js says of the body: B.on(a, y, out) is a place on it, `a` round from the front and `y` up,
// and B.out how thick the armour is there. So all of this lies on the cloth or on the plates, whichever it is. B.plates: they put on armour that has its own shoulders. B.zip: a jacket with a wide collar.
import { PI, TAU, abs, ball, both, cos, join, keep, limb, max, min, minus, moved, press, pull, roll, sd, sin, sqrt } from '../form/shapes.js';
import { clayColor } from '../palette.js';

const around = (B, y0, y1, out = 0.07) => [-0.3 * B.W - out, y0, -0.28 * B.W - out, 0.3 * B.W + out, y1, 0.3 * B.W + out];
// Over one shoulder and across the chest, and over a jacket's collar. way: 1 or -1, which shoulder.
export const strap = (P, B, color, way = 1, r = 0.0175) => P.add(color, around(B, 0.2, 0.53), limb([[0.95, 0.478], [0.35, 0.44], [-0.1, 0.375], [-0.6, 0.31], [-1.2, 0.26]].map(([a, y]) => [...B.on(a * way, y, B.out + (B.zip && y > 0.4 ? 0.026 : 0.004)), r])), { detail: 52, melt: 0.02 });
// A bag that hangs at `a`, with its flap pressed down over it.
export function pouch(P, B, color, a, y = 0.21, size = 1) {
  const [x, u, z] = B.on(a, y, B.out + 0.026), q = 0.11 * size; P.add(color, [x - q, u - q, z - q, x + q, u + q, z + q], moved(join(0.01, sd.box(0, 0, 0, 0.055 * size, 0.05 * size, 0.03, 0.026), press([0, 0.018, 0.028], [0, 0, 1], 0.045 * size, 0.02, { long: 0.7 })), [x, u, z], { y: a }), { detail: 54, melt: 0.02 });
}
// Something round pressed on, like a badge or a buckle. On the chest an amulet takes its place, or a zip. out: how far off the cloth, for what is on a belt.
export function boss(P, B, color, a, y, r = 0.045, t = 0.03, o = {}) { if ((B.gem || B.zip) && abs(a) < 0.3 && y > 0.34) return; const at = B.on(a, y, max(B.out, o.out || 0) + t * 0.3), q = r * (o.long || 1) + 0.03; P.add(color, [at[0] - q, at[1] - q, at[2] - q, at[0] + q, at[1] + q, at[2] + q], press(at, [sin(a), 0.12, cos(a)], r, t, o), { detail: 58, melt: 0.014, shine: o.shine ?? 0.4 }); }
// What a healer listens with: round the neck and down one side.
export const tube = (B, out) => limb([[0.42, 0.335], [0.5, 0.385], [0.62, 0.435], [1.05, 0.482], [2, 0.488], [3.14, 0.488], [4.28, 0.488], [5.23, 0.482], [5.66, 0.435], [5.8, 0.38], [5.9, 0.35]].map(([a, y]) => [...B.on(a, y, out), 0.0175]));
// The two ends of a belt that is tied, not buckled.
export const ends = (P, B, color) => P.add(color, around(B, 0.1, 0.35), join(0.012, press(B.on(0.35, 0.29, B.out + 0.03), [0.35, 0, 1], 0.034, 0.034), pull(B.on(0.33, 0.285, B.out + 0.03), B.on(0.22, 0.15, B.out + 0.026), 0.031, { flat: 0.6, tip: 0.8 }), pull(B.on(0.37, 0.285, B.out + 0.03), B.on(0.52, 0.17, B.out + 0.026), 0.031, { flat: 0.6, tip: 0.8 })), { detail: 52, melt: 0.02 });
// Round the neck, hanging down in front: `n` beads, in turn of one colour and the other. An amulet takes their place. over: how thick a strap is that they lie on.
export function beads(P, B, colors, { n = 16, r = 0.034, drop = 0.088, y = 0.494, over = 0 } = {}) {
  if (B.gem) return; const out = B.out + (B.zip ? 0.034 : 0.026) + over, bead = (i) => { const a = (i / n) * TAU; return press(B.on(a, y - drop * max(0, cos(a)) ** 1.4, out), [sin(a), 0.5, cos(a)], r, r * 0.9); };
  colors.forEach((c, k) => P.add(c, around(B, y - drop - 0.07, 0.56, 0), join(0.002, Array.from({ length: n }, (_, i) => i).filter((i) => i % colors.length === k).map(bead)), { detail: 54, melt: 0.014 }));
}
// Teeth on a string: each a drop pulled to a point.
export function teeth(P, B, color, cord, n = 5) {
  if (B.gem) return; const at = (i) => { const a = (i - (n - 1) / 2) * 0.3; return B.on(a, 0.452 - 0.028 * cos(a * 1.4), B.out + 0.022); };
  P.add(cord, around(B, 0.38, 0.56, 0), limb([[-2.6, 0.49], [-1.5, 0.485], [-0.7, 0.463], [0, 0.44], [0.7, 0.463], [1.5, 0.485], [2.6, 0.49]].map(([a, y]) => [...B.on(a, y, B.out + 0.008), 0.0175])), { detail: 52, melt: 0.014 });
  P.add(color, around(B, 0.32, 0.5, 0), join(0.001, Array.from({ length: n }, (_, i) => { const [x, y, z] = at(i); return pull([x, y + 0.005, z], [x * 1.05, y - 0.062, z + 0.012], 0.026, { flat: 0.8, tip: 0.35 }); })), { detail: 56, melt: 0.014 });
}
// A lump over each shoulder, or over one. Armour they put on has shoulders of its own, which take its place.
export const shoulder = (P, B, color, { only = 0, r = 0.082, t = 0.036, shine } = {}) => B.plates || P.add(color, [only > 0 ? 0 : -0.36 * B.W, 0.36, -0.13, only < 0 ? 0 : 0.36 * B.W, 0.62, 0.13], (only ? (f) => (x, y, z) => f(x * only, y, z) : both)(B.cap(r, t)), { detail: 50, ...(shine && { shine }) });
// Fur, over one shoulder, and over any armour there: a flat bit of it, with its edge pulled down in tufts. way: 1 or -1.
export const fur = (P, B, color, way, lie = B.plates ? 0.026 : 0) => P.add(color, [Math.min(0, way * (0.33 * B.W + lie)), 0.32, -0.14, max(0, way * (0.33 * B.W + lie)), 0.6, 0.14], ((f) => (x, y, z) => f(x * way, y, z))(join(0.014, B.cap(0.09, 0.036, lie), [-1, -0.5, 0, 0.5, 1].map((t) => pull([0.19 * B.W + lie - 0.02 * abs(t), 0.462 + lie, t * 0.055], [0.268 * B.W + lie - 0.05 * abs(t), 0.385 + 0.012 * abs(t), t * 0.095], 0.038, { side: [0, 0, 1], flat: 0.7, tip: 0.35 })))), { detail: 52, melt: 0.02 });
// A cord laid round the hem at a height, straight or in waves.
export const hem = (P, B, color, y, { waves = 0, high = 0.02, out = 0.008, r = 0.021 } = {}) => { const n = waves ? waves * 4 : 20; P.add(color, around(B, y - high - 0.06, y + high + 0.06), limb(Array.from({ length: n + 1 }, (_, i) => [...B.on((i / n) * TAU, y + (waves ? high * sin((i / 4) * TAU) : 0), out), r])), { detail: 50, melt: 0.02 }); };
// Short laces down the edge of it, side by side.
export const laces = (P, B, color, y, n = 12, out = 0.045) => P.add(color, around(B, y - 0.08, y + 0.08), join(0.001, Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU + PI / n; return press(B.on(a, y, out), [sin(a), 0, cos(a)], 0.0185, 0.018, { long: 1.9 }); })), { detail: 54, melt: 0.014 });
// Cloth wound round the chest.
export const wrap = (P, B, color, y = 0.392, h = 0.045) => P.add(color, around(B, y - h - 0.03, y + h + 0.03), keep(0.014, (x, u, z) => B.trunk(x, u, z) - 0.018, (x, u) => abs(u - y) - h), { detail: 50, melt: 0.02 });
// Whose side they are on (kin.js): a strip of cloth that hangs from the belt, in the colour of the altars of their god. The lawful's is cut straight and has a ring on it, the neutral's is round with a disc,
// and the chaotic's has two points and a spark. f(low, high, out): the front of all they have on, so far out. low: how far down it comes.
const CREEDS = {
  lawful: [15, 0xe0ac3a, (x, w, y) => y, (at) => minus(0.006, press(at, [0, 0, 1], 0.041, 0.022), ball(at[0], at[1], at[2] + 0.02, 0.018, 0.018, 0.024))],
  neutral: [7, 0xf6eedd, (x, w, y) => y + 0.8 * (w - sqrt(max(0, w * w - x * x))), (at) => press(at, [0, 0, 1], 0.037, 0.024)],
  chaotic: [0, 0xe0563a, (x, w, y) => y + 0.075 * (1 - min(1, abs(x) / w)), (at) => join(0.006, [0, 1, 2, 3].map((i) => { const a = (i / 4) * TAU, d = [sin(a), cos(a), 0]; return pull(at, at.map((v, k) => v + d[k] * (i % 2 ? 0.036 : 0.05)), 0.026, { side: [d[1], -d[0], 0], flat: 0.6, tip: 0.3 }); }))],
};
export function creed(P, B, kind, { front, low }) {
  const [c, badge, end, mark] = CREEDS[kind], W = min(1.15, B.W), w = 0.068 * W, across = (u) => (0.055 + 0.016 * min(1, max(0, (top - u) / 0.18))) * W, top = 0.283, cloth = clayColor(c), f = front(0.014), y = low + (kind === 'chaotic' ? 0.115 : 0.07); P.add(cloth, [-w - 0.03, low - 0.03, 0, w + 0.03, top + 0.03, 0.45], keep(0.012, keep(0.012, (x, u, z) => max(f(x, u, z), -0.03 - f(x, u, z)), (x, u, z) => max(end(x, w, low) - u, u - top, 0.03 - z)), (x, u) => abs(x) - across(u)), { detail: 58, melt: 0.02 });
  let z = 0.45; for (let i = 0; i < 60 && f(0, y, z) > 0.0005; i++) z -= f(0, y, z) * 0.9; P.add(badge, [-0.07, y - 0.07, z - 0.05, 0.07, y + 0.07, z + 0.05], mark([0, y, z + 0.004]), { detail: 64, melt: 0.01, shine: 0.4 });
}
// Two bands down the front, from the shoulders to below the belt.
export const stole = (P, B, color, low = 0.12) => P.add(color, around(B, low - 0.04, 0.54), both(limb([[0.95, 0.485], [0.62, 0.44], [0.5, 0.34], [0.42, 0.24], [0.4, low]].map(([a, y]) => [...B.on(a, y, B.out + 0.012), 0.026]))), { detail: 50, melt: 0.02 });
// A ruff of fur or cloth round the neck.
export const ruff = (P, B, color, n = 11, r = 0.043) => P.add(color, around(B, 0.4, 0.57, 0), join(0.008, Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU; return ball(...B.on(a, 0.485 - 0.016 * max(0, cos(a)), B.out + 0.012), r); })), { detail: 50, melt: 0.02 });
// A sheath, a scroll or a flask that is stuck in the belt: rolled out, from one place to another.
export const stick = (P, B, color, [a, y], [b, u], r = 0.026, o) => { const p = B.on(a, y, B.out + 0.03), q = B.on(b, u, B.out + 0.03), m = r + 0.02; P.add(color, [0, 1, 2].map((i) => Math.min(p[i], q[i]) - m).concat([0, 1, 2].map((i) => max(p[i], q[i]) + m)), roll([[...p, r], [...q, r]], { uneven: 0.03 }), { detail: 54, melt: 0.014, ...o }); };
