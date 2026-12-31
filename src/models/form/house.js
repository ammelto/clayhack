// What the buildings on the slab are made with (models/scenery): walls laid in courses, arches, doors, windows and roofs. A building is built as the walls of its place are (wall.js),
// it is told by its outline and by one thing about it, and it has nothing on it that is smaller than a fingertip.
//
// They are set down a part at a time (LOTS in view/diorama.js): each has a flat foot at y = 0, and what is set on top of another says there how high that is. Nothing here burns, and
// nothing hangs that a kiln would pull down. The first clay of a piece with `tint` takes the colour of the level, so all that is of the slab's own clay is in that one.
import { WOOD, one as made } from './ornament.js';
import { as1, at, ball, bit, hoop, put, slab, string, wound } from './bits.js';
import { PI, TAU, abs, atan2, cos, floor, hypot, lap, max, min, saw, sin, sm, smax, sqrt } from './shapes.js';

export const PALE = 0xf4ebde, SHADE = 0xcdbdac, DARK = 0x4a3830, LIT = 0xf6cf58, TILE = 0xb8684a;
// Small things of one colour that are pressed on here and there, such as the frames of doors and windows, become one piece in the end: `trim` keeps them until then.
export const one = (name, make, more) => made(name, (P) => { const kept = new Map(); P.trim = (color, list, o = {}) => { const k = `${color} ${o.shine || 0}`; if (!kept.has(k)) kept.set(k, [color, [], o]); kept.get(k)[1].push(list); }; make(P); for (const [color, list, o] of kept.values()) put(P, color, list, { detail: 50, melt: 0.012, k: 0.006, ...o }); }, { tint: true, big: 1.3, ...more }), plain = { tint: false };
export const luck = (a, b = 0) => { const n = sin(a * 127.1 + b * 311.7) * 43758.5453; return n - floor(n); };
// The same bit with something taken off its face, or put on it: how much at each place, up to `most`.
export const worn = (a, f, most = 0) => bit((x, y, z, far) => { const d = a.f(x, y, z, far); return d > 0.08 + most || d < -0.08 ? d : 0.85 * (d + f(x, y, z)); }, ...a.b.map((v, i) => (i < 3 ? v - most : v + most)));

// ---- walls ----
// How far along a wall a place is: round something round, R from its middle, or along the four sides of something W and D to each side, corner after corner.
export const round = (R, X = 0, Z = 0) => (x, z) => atan2(x - X, z - Z) * R;
export const square = (W, D = W) => (x, z) => (abs(x) * D > abs(z) * W ? (x > 0 ? W + D - z : z - W - D) : z > 0 ? x : 2 * (W + D) - x);
// How deep the joints between pieces laid in rows are. h, w: how big a piece is; edge: how far in from a joint it is patted round. Big pieces with a wide edge are loaves, small ones with a narrow edge bricks.
export const rows = (u, y, { h = 0.13, w = 0.26, edge = 0.05, deep = 0.026, from = 0 } = {}) => {
  const v = (y - from) / h, row = floor(v), b = min(v - row, 1 - v + row) * h, s = saw(u / w + (row & 1 ? 0.5 : 0) + 0.13 * luck(row, 3)), a = min(s, 1 - s) * w, p = max(0, 1 - a / edge), q = max(0, 1 - b / edge); return deep * min(1, p * p + q * q);
};
export const laid = (a, along, o) => worn(a, (x, y, z) => rows(along(x, z), y, o));
// As many pieces to a round as fit: so that the last one meets the first.
export const wall = (a, R, n, o) => laid(a, round(R), { ...o, w: (TAU * R) / n });
// Laid in coils, one on the other, h thick.
export const coiled = (a, h = 0.1, deep = 0.035, turn = 0) => worn(a, (x, y, z) => { const t = 2 * saw(y / h + (turn * atan2(x, z)) / TAU) - 1; return deep * (1 - sqrt(max(0, 1 - 0.97 * t * t))); });
// Fingers drawn over it from the top down, n to a round.
export const drawn = (a, n, deep = 0.02, { twist = 0, x: X = 0, z: Z = 0, over = () => 1 } = {}) => worn(a, (x, y, z) => { const t = 2 * saw((atan2(x - X, z - Z) / TAU) * n + twist * y) - 1; return deep * (1 - t * t) * over(y); });

// ---- openings ----
// Upright and round at the top, w to each side, straight up to h: a hole to cut, or a leaf to press on. point: how far it is drawn to a point.
export const arch = (w, h, deep, { point = 0, soft = 0.012 } = {}) => { const r = w * (1 + point), top = h + sqrt(r * r - (w * point) ** 2); return bit((x, y, z) => smax(max(y > h ? hypot(abs(x) + w * point, y - h) - r : abs(x) - w, -y - 0.02), abs(z) - deep, soft), -w, -0.02, -deep, w, top, deep); };
// The line of its edge, for a coil laid round it.
const rim = (w, h, r) => [[-w, 0], [-w, h * 0.55], [-w, h], ...[0.25, 0.5, 0.75].map((t) => [-w * cos(t * PI), h + w * sin(t * PI)]), [w, h], [w, h * 0.55], [w, 0]].map(([x, y]) => [x, y, 0, r]);
export const surround = (w, h, r) => string(rim(w, h, r), 24);
// A door of boards in a rolled frame, and a knob to it. turn: which way it faces.
export function door(P, [x, y, z], w = 0.09, h = 0.13, { turn = 0, frame = SHADE, color = WOOD, thick = 0.03, knob = 1, r = 0.034 } = {}) {
  const there = (b) => at(b, [x, y, z], { y: turn });
  P.trim(color, there(wound(arch(w, h, thick), (a) => a + 1, w * 0.72, 0.014, 0.16)));
  if (frame !== null) P.trim(frame, there(surround(w + r * 0.45, h, r)));
  if (knob) P.trim(LIT, there(ball(w * 0.5 * knob, h * 0.75, thick + 0.008, 0.021)));
}
// A lit window: a ball of clay pressed flat, in a ring.
export function pane(P, list, r = 0.06, { frame = WOOD, t = 0.026, thick = 0.02 } = {}) {
  const all = list.map(([x, y, z, turn = 0, tilt = 0]) => (b) => at(b, [x, y, z], { y: turn, x: tilt }));
  P.trim(LIT, all.map((there) => there(ball(0, 0, 0, r * 1.05, r * 1.05, 0.034))));
  if (frame !== null) P.trim(frame, all.map((there) => there(at(hoop(0, 0, 0, r, thick), [0, 0, t * 0.3], { x: PI / 2 }))));
}

// ---- roofs ----
// Shingles pressed on row over row, each with a round end that lies on those below it. t: how far down the slope, u: how far along.
export const shingles = (t, u, h = 0.12, w = 0.16, up = 0.024) => { const row = floor(t / h), s = 2 * saw(u / w + (row & 1 ? 0.5 : 0)) - 1, q = (t / h - row) / (1 - 0.34 * s * s); return q < 1 ? up * (0.25 + 0.75 * lap(q)) - 0.012 * sm(0.75, 1, abs(s)) : 0; };
// A round roof, R wide at the eaves and H high. n: how many shingles to the lowest row.
export const spire = (R, H, { x: X = 0, y: Y = 0, z: Z = 0, h = 0.12, n = 11, bend = 1.12, up = 0.024 } = {}) => { const L = hypot(R, H), out = (y) => R * max(0, 1 - y / H) ** bend; return bit((x, y, z) => { const p = x - X, q = z - Z, v = y - Y, r = hypot(p, q), t = (1 - v / H) * L; return 0.62 * smax(r - out(v) - shingles(t, (atan2(p, q) / TAU) * n, h, 1, up) * min(1, r / 0.06), max(-v, v - H), 0.012); }, X - R - 0.03, Y, Z - R - 0.03, X + R + 0.03, Y + H, Z + R + 0.03); };
// A gnome's hat, with its brim rolled up and its tip fallen over. to: where the tip ends up.
export const hat = (r, h, to = [0.12, 0], y = 0, { brim = 0.05, fat = 0.62 } = {}) => as1(0.05, string([[0, y + r * 0.1, 0, r * 0.92], [to[0] * 0.08, y + h * 0.34, to[1] * 0.08, r * fat], [to[0] * 0.3, y + h * 0.68, to[1] * 0.3, r * fat * 0.52], [to[0] * 0.75, y + h * 0.93, to[1] * 0.75, r * fat * 0.3], [to[0] * 1.35, y + h * 0.86, to[1] * 1.35, r * fat * 0.2]], 24), hoop(0, y + brim * 0.7, 0, r, brim));
// Leaves are pressed on in big balls, each scooped with a thumb from the top down.
export const leaves = (list) => worn(as1(0.03, ...list.map(([x, y, z, r]) => ball(x, y, z, r, r * 0.8, r))), (x, y, z) => { let k = 0, best = 9; list.forEach(([a, b, c, r], i) => { const d = hypot(x - a, (y - b) / 0.8, z - c) - r; if (d < best) { best = d; k = i; } }); const [a, b, c, r] = list[k], t = 2 * saw((atan2(x - a, z - c) / TAU) * 5 + k * 0.3) - 1; return 0.013 * (1 - t * t) * sm(r * 0.98, r * 0.45, y - b) * sm(-r * 0.7, 0, y - b); });
// Flat underneath, at height y.
export const footed = (a, y = 0, k = 0.02) => bit((p, q, s, far) => smax(a.f(p, q, s, far), y - q, k), a.b[0], max(a.b[1], y), ...a.b.slice(2));
export { as1, at, slab };
// Glazed, so that light runs over it as over water. The piece has to be the i-th of the model and have its material to itself (`own`). glow: it is hot, too.
export const glazed = (def, i, glow = 0) => ({ ...def, make: () => { const g = def.make(), all = []; g.traverse((o) => o.isMesh && all.push(o)); const m = all[i].material; m.roughness = 0.12; m.clearcoat = 1; m.clearcoatRoughness = 0.08; if (glow) { m.emissive.set(glow); m.emissiveIntensity = 0.5; } return g; } });
