// Patterns worked into a floor tile itself: pressed in with a tool, or mixed into its clay. Nothing is ever laid on top of a tile,
// so whatever does lie on a floor is really there.
//
// Those with `press` are how clay is really worked: by thumbs, combs, cord and wiped fingers. press(x, z, v) is how far down the clay was
// pushed there, 0 to 1 of `deep`, always sloping: a mesh this coarse gives a hard edge teeth wherever it runs aslant. tint(x, z, v) is how
// much of the other clay shows. `v` is which copy of the tile it is, since no hand does the same thing twice.
// None may look like something real: no ring, star or frame in the middle of a tile (traps), and no few wavy lines or rows of dashes (writing).
//
// The rest have d(x, z), how far a point is from the pattern's edge (less than 0 is inside), how it is made (`cut`: pressed in,
// `line`: only its outline is, neither: other clay mixed in), and `mix`, how much of its colour there is. No colour means the floor's own, darker.
import { wayOf } from '../form/ways.js';
const seg = (x, z, [ax, az], [bx, bz], w) => { const ux = bx - ax, uz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz))); return Math.hypot(x - ax - ux * t, z - az - uz * t) - w; };
const path = (x, z, pts, w) => Math.min(...pts.slice(1).map((p, i) => seg(x, z, pts[i], p, w))), box = (x, z, hx, hz) => Math.max(Math.abs(x) - hx, Math.abs(z) - hz);
const crack = (x, z) => Math.min(path(x, z, [[-0.5, -0.1], [-0.22, 0.05], [0.02, -0.04], [0.2, 0.14], [0.5, 0.08]], 0.017), path(x, z, [[0.02, -0.04], [0.1, -0.22], [0.05, -0.5]], 0.014), path(x, z, [[-0.22, 0.05], [-0.26, 0.26]], 0.011));
const { PI, abs, cos, sin, floor, hypot, max, min } = Math, rnd = (i, j, v) => { const n = sin(i * 127.1 + j * 311.7 + v * 74.7) * 43758.5453; return n - floor(n); };
const ease = (a, b, t) => { const u = max(0, min(1, (t - a) / (b - a))); return u * u * (3 - 2 * u); }, bowl = (r) => (abs(r) < 1 ? (1 - r * r) ** 2 : 0), groove = (t) => 0.5 + 0.5 * cos(2 * PI * t);
const PRESSED = {
  // Thumbs side by side all round the edge, which is how a tile is seated in its bed.
  thumbs: { press: (x, z, v) => { const a = abs(x), b = abs(z), [u, w] = a > b ? [z, a] : [x, b], i = max(-1, min(1, Math.round(u / 0.27))); return bowl(hypot((u - i * 0.27 - 0.012 * (rnd(i, a > b ? 1 : 2, v) - 0.5)) / 0.125, (w - 0.345) / 0.13)); }, deep: 0.05 },
  // A toothed rib, pulled a little way and then across, like a basket's weave.
  combed: { press: (x, z, v) => { const w = 0.3, i = Math.round(x / w), j = Math.round(z / w), a = x - i * w, b = z - j * w, [u, t] = (i + j + v) % 2 ? [a, b] : [b, a]; return abs(i) > 1 || abs(j) > 1 ? 0 : groove(u / 0.1) * ease(0.15, 0.115, abs(u)) * ease(0.148, 0.09, abs(t)); }, deep: 0.04, detail: 46 },
  // A paddle wound with twisted cord, beaten all over it.
  cord: { press: (x, z, v) => { const w = 0.165, j = Math.round(z / w), dz = z - j * w, way = (j + v) % 2 ? 1 : -1; return abs(j) > 2 ? 0 : bowl(dz / 0.082) * groove((x + dz * 0.8 * way + j * 0.03 + v * 0.02) / 0.12); }, deep: 0.045, detail: 46 },
  // A springy blade that skips as the clay turns under it: rows of little nicks, each deep where the blade landed.
  chatter: { press: (x, z, v) => { const X = x + 0.75, Z = z + 0.7 + v * 0.08, r = hypot(X, Z), k = Math.round(r / 0.125), R = k * 0.125, t = (Math.atan2(Z, X) * R) / 0.115 + k * 0.37, f = t - floor(t); return bowl((r - R) / 0.062) * ease(0, 0.34, f) * ease(1, 0.34, f); }, deep: 0.045, detail: 48 },
  // Rolled out in noodles, and half smeared together.
  coils: { press: (x, z, v) => { const u = (z + 0.02 * sin(x * 6 + v * 2)) / 0.19 + 0.5, f = abs(2 * (u - floor(u)) - 1); return f ** 3 * ease(0.34, -0.12, x * [1, -1, 0.8][v] + z * [0.3, 0.4, -0.5][v]); }, deep: 0.05, detail: 40 },
  // Fingers wiped right across while it was wet, pressing less as they went.
  swept: { press: (x, z, v) => { const s = [1, -1, 1][v], r = hypot(x * s - 0.35, z + 1.05 - v * 0.05), k = (r - 1.1) / 0.19; return groove(k) * ease(1.95, 1.55, abs(k)) * (0.25 + 0.75 * ease(0.5, -0.35, x * s + 0.12 * sin(Math.round(k) * 2 + v))); }, deep: 0.045, detail: 36 },
  // Two clays, half kneaded together and sliced.
  marbled: { tint: (x, z, v) => { const w = x * 0.55 + z + 0.1 * sin(x * 6 + v * 2) + 0.06 * sin(z * 9 + x * 5 + v); return ease(-0.55, 0.65, sin(w * 15 + v)); }, mix: 0.65, accent: true, detail: 44 },
  // Hollows stamped in the corners and filled with another clay, scraped level.
  inlaid: { press: (x, z, v, off = hypot) => bowl((off(abs(abs(x) - 0.48), abs(abs(z) - 0.48)) - 0.34) / 0.045), tint: (x, z, v, off = hypot, blur = 1) => ease(0.335 + 0.02 * blur, 0.335 - 0.02 * blur, off(abs(abs(x) - 0.48), abs(abs(z) - 0.48))), deep: 0.02, mix: 0.7, accent: true, corner: true, detail: 52 },
};
export const MARKS = {
  ...PRESSED,
  cracks: { d: crack, runs: true, cut: true, mix: 0.45 },
  embers: { d: (x, z) => crack(x, z) - 0.016, runs: true, cut: true, mix: 1, color: 0xff6a24 },
  moss: { d: (x, z) => 0.14 - 0.2 * (Math.sin(x * 7 + 1.2 * Math.sin(z * 6)) + Math.sin(z * 8 + 1.6 * Math.sin(x * 5 + 1))), mix: 0.6, soft: 0.12, color: 0x7fa658 },
  ripple: { d: (x, z) => { const r = Math.hypot(x + 0.45, z + 0.45); return Math.min(...[0.24, 0.45, 0.66, 0.87].map((R) => Math.abs(r - R))) - 0.02; }, cut: true, mix: 0.25 },
  flower: { d: (x, z) => { let d = Math.hypot(x, z) - 0.05; for (let i = 0; i < 5; i++) { const a = 0.3 + i * Math.PI * 0.4; d = Math.min(d, Math.hypot(x - Math.cos(a) * 0.19, z - Math.sin(a) * 0.19) - 0.088); } return d; }, cut: true, mix: 0.45, accent: true },
  corners: { d: (x, z) => { const a = Math.abs(x) - 0.27, b = Math.abs(z) - 0.27; return Math.max(Math.min(box(a, b - 0.09, 0.12, 0.03), box(a - 0.09, b, 0.03, 0.12)), -0.5); }, line: true, mix: 0.6, accent: true },
  checker: { d: () => -1, mix: 0.4, accent: true },
};
// The tile `f`, of clay coloured `base`, with a pattern in it: what to carve, and what to paint. form: the floor it is of. The hand that laid it (models/form/ways.js) made the pattern too: what came of itself and `runs` goes all the way
// that its joints go, and what was pressed in or mixed in only a little, or it would be another pattern.
const LITTLE = 0.45;
export function marked({ THREE }, f, base, name, accent, v = 0, form = '') {
  const W = wayOf(form), M = MARKS[name], at = M.runs ? (x, z) => W.bend(x, z, v, 0.75) : W.trace ? (x, z) => (M.corner ? [x, z, 1] : W.trace(x, z, v)) : (x, z) => W.bend(x, z, v, LITTLE), how = (g, far) => g && (W.own ? (x, z) => g(x, z, v, W.off, 1) : (x, z) => { const [a, b, s] = at(x, z), n = g(a, b, v, W.off, W.blur); return far ? n / s : n; });
  const m = { ...M, press: how(M.press), tint: how(M.tint), d: how(M.d, true), mix: (M.mix ?? 0) * W.mix, ...(M.runs && !W.own && { detail: 46 }) }, plain = new THREE.Color(base), other = new THREE.Color(m.accent ? accent : m.color ?? 0x3a2a2a), c = new THREE.Color(), soft = (m.soft || 0.02) * W.blur;
  if (m.press || m.tint) return {
    detail: m.detail || 30, f: m.press ? (x, y, z) => f(x, y + (y < 0.1 ? 0 : m.deep * m.press(x, z) * ease(0.1, 0.2, y)), z) : f,
    paint: (x, y, z) => c.copy(plain).lerp(other, y < 0.12 ? 0 : m.tint ? m.mix * m.tint(x, z) : 0.22 * m.press(x, z)).getHex(),
  };
  // Pressed in along a line, with a finger or the end of a stick: its sides slope, so that it is as smooth as the rest of the tile.
  const press = m.line ? (x, z) => ease(0.036, 0.004, abs(m.d(x, z))) : m.cut ? (x, z) => ease(0.026, -0.016, m.d(x, z)) : null;
  return { detail: m.detail || (press ? 40 : 30), f: press ? (x, y, z) => f(x, y + (y < 0.1 ? 0 : 0.042 * press(x, z) * ease(0.1, 0.2, y)), z) : f, paint: (x, y, z) => c.copy(plain).lerp(other, m.mix * (y < 0.12 ? 0 : press ? press(x, z) : ease(soft, -soft, m.d(x, z)))).getHex() };
}
