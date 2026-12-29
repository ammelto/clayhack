// The feet of the pillars that will carry the next floor of the sculpture, in the three ways each part of the dungeon is built in (STYLES in view/diorama.js).
// Each is made in two courses, one set on the other. The top of a course is scored and has slip on it, ready for what comes next: so the last one looks unfinished, and is.
// `r(t, a)` is how far out the clay goes at a height t of the foot (0 to 1) and a way round it, in squares. `laid` is for those that are laid in courses instead.
import { bench } from '../bodies/tools.js';

const PI = Math.PI, HIGH = 0.84, CUT = 0.42, PALE = 0xf4ebde, WET = 0xb3a294, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), fr = (v) => v - Math.floor(v), sm = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const hs = (a, b = 0, s = 0) => fr(Math.sin(a * 127.1 + b * 311.7 + s * 74.7) * 43758.5453), half = (f) => Math.sqrt(Math.max(0, 1 - (2 * f - 1) ** 2)), poly = (n, a, tw = 0) => { const w = (2 * PI) / n; return Math.cos(PI / n) / Math.cos((((a + tw) % w) + w) % w - PI / n); };
const foot = (t, out, up = 0.3) => out * Math.pow(cl((up - t) / up), 1.7);
// Blocks laid round: n to a course, h high.
const ring = (n, h, wide, wild = 0.03) => ({ h, blocks: (k) => Array.from({ length: n }, (_, i) => { const a = ((i + (k % 2) / 2) / n) * 2 * PI, out = wide * 0.52, w = (PI * out) / n * 0.95; return [Math.cos(a) * out, Math.sin(a) * out, wide * 0.42, w, -a + (hs(i, k, 3) - 0.5) * wild * 5, wild * (hs(i, k) - 0.5)]; }) });
const stack = (h, wide, turn) => ({ h, blocks: (k) => [[0, 0, wide, wide, turn(k), 0]] });
const bars = (h, wide) => ({ h, blocks: (k) => [-1, 1].map((s) => [k % 2 ? s * wide * 0.62 : 0, k % 2 ? 0 : s * wide * 0.62, k % 2 ? wide * 0.32 : wide, k % 2 ? wide : wide * 0.32, (hs(k, s + 2) - 0.5) * 0.14, 0]) });
const HOW = {
  cellar: [{ laid: ring(5, 0.14, 0.66) }, { laid: ring(4, 0.21, 0.72, 0.09) }, { r: (t, a) => 0.52 * Math.pow(poly(4, a, 0.785), 0.85) + foot(t, 0.2) + (t < 0.14 ? 0.08 : 0) + 0.05 * Math.pow(Math.abs(Math.cos(2 * a)), 8) }],
  garden: [{ r: (t, a) => (0.42 + foot(t, 0.42, 0.7)) * (1 + 0.24 * Math.cos(5 * a + 4 * t)) }, { r: (t) => (t < 0.5 ? 0.3 + 0.2 * Math.pow(1 - t / 0.5, 2) : t < 0.55 ? 0.3 + 0.52 * ((t - 0.5) / 0.05) : 0.82 * Math.sqrt(1 - Math.pow((t - 0.55) / 0.56, 2))), bare: true }, { r: (t) => { const f = fr(t * 2 - 1e-4); return 0.4 + 0.24 * (1 - f) + (f < 0.24 ? 0.09 : 0); } }],
  crypt: [{ r: (t) => 0.44 + (t < 0.14 ? 0.3 : t < 0.32 ? 0.12 + 0.12 * half((t - 0.14) / 0.18) : t < 0.38 ? 0.05 : 0) }, { r: (t, a) => (0.42 + foot(t, 0.24, 0.4)) * (1 + 0.2 * Math.abs(Math.cos(4 * a))) + (t > 0.62 && t < 0.72 ? 0.07 : 0) }, { r: (t, a) => 0.52 * poly(4, a, 0.785) + (t < 0.16 ? 0.17 : t < 0.27 ? 0.08 : 0) - 0.07 * sm(0.36, 0.4, t) * sm(0.96, 0.92, t) * sm(0.36, 0.3, Math.abs(Math.sin(2 * a))) }],
  warren: [{ r: (t, a) => 0.44 + 0.13 * half(fr(t * 6 + a / (2 * PI))) + foot(t, 0.2, 0.5) }, { r: (t, a) => (0.76 - 0.32 * Math.pow(t, 0.7)) * (1 + 0.15 * Math.cos(7 * a + 1.5 * Math.sin(3 * t))) }, { r: (t, a) => 0.52 * poly(6, a) + (fr(t * 2.5) < 0.18 ? 0.11 : 0) }],
  deep: [{ r: (t, a) => 0.34 + 0.42 * Math.pow(1 - t, 1.7) + 0.04 * Math.cos(3 * a + 5 * t) }, { r: (t, a) => 0.3 + 0.44 * Math.pow(1 - t, 1.4) + 0.09 * half(fr(t * 3)) + 0.04 * Math.cos(4 * a) }, { r: (t, a) => 0.56 * poly(6, a) * (t < 0.3 ? 1.28 : t < 0.42 ? 1.12 : 1) }],
  mines: [{ r: (t, a) => (0.5 + 0.22 * Math.pow(1 - t, 2)) * Math.pow(poly(4, a, 0.785), 0.75) * (1 + 0.16 * (hs(Math.floor(t * 5), Math.floor(((a + PI) / (2 * PI)) * 7)) - 0.5)) }, { laid: bars(0.14, 0.62) }, { r: (t, a) => (0.42 + 0.12 * Math.floor(cl((0.75 - t) / 0.75) * 2.99)) * Math.pow(poly(4, a, 0.785), 0.8) }],
  sokoban: [{ laid: stack(0.42, 0.5, (k) => (k ? 0.22 : -0.06)) }, { laid: stack(0.105, 0.52, (k) => k * 0.13) }, { r: (t, a) => { const k = Math.floor(t * 4 - 1e-4) % 2; return 0.5 * poly(4, a, k ? 0.785 : 0) * (k ? 1 : 1.12); } }],
  ludios: [{ laid: stack(0.21, 0.52, () => 0) }, { r: (t, a) => 0.48 * poly(8, a) + (fr(t * 2 - 1e-4) < 0.2 ? 0.1 : 0) + foot(t, 0.14, 0.2) }, { r: (t) => 0.58 + (t < 0.12 ? 0.13 : 0) - (Math.abs(t - 0.5) < 0.035 || Math.abs(t - 0.8) < 0.03 ? 0.06 : 0) }],
  gehennom: [{ r: (t, a) => 0.32 + 0.3 * Math.pow(1 - t, 1.8) + 0.24 * Math.pow(Math.max(0, Math.cos(5 * a + Math.floor(t * 4) * 0.63)), 4) * (1 - fr(t * 4)) }, { r: (t, a) => { const f = fr(t * 3 - 1e-4); return 0.34 + 0.2 * half(f) + 0.18 * Math.pow(Math.max(0, Math.cos(2 * a)), 6) * half(f); } }, { r: (t, a) => 0.36 + 0.36 * Math.pow(1 - t, 2) + 0.07 * Math.sin(3 * a + 4 * t) * Math.cos(5 * a) }],
  quest: [{ r: (t, a) => 0.5 * poly(8, a, 0.39) + (t < 0.18 ? 0.24 : t < 0.36 ? 0.12 : 0) }, { r: (t) => 0.42 + 0.1 * Math.cos(t * 2 * PI) + (Math.abs(t - 0.5) < 0.05 ? 0.12 : 0) + (t < 0.12 ? 0.14 : 0) }, { r: (t, a) => 0.3 + 0.34 * Math.pow(Math.sin(PI * cl(t * 0.92 + 0.04)), 0.8) + 0.018 * Math.cos(26 * a) }],
  'Astral Plane': [{ r: (t, a) => 0.42 * (1 - 0.1 * Math.abs(Math.cos(6 * a))) + (t < 0.14 ? 0.26 : t < 0.26 ? 0.14 : 0) }, { r: (t, a) => (0.36 + foot(t, 0.38, 0.9)) * (1 + 0.13 * Math.cos(12 * a)) }, { r: (t, a) => { const row = t * 3, u = Math.abs(fr((a / (2 * PI)) * 7 + Math.floor(row) * 0.5) - 0.5) * 2; return 0.4 + 0.17 * (1 - fr(row)) * sm(1, 0.4, u); } }],
  Fire: [{ r: (t, a) => (0.42 + foot(t, 0.28, 0.5)) * (1 + 0.22 * Math.cos(3 * a + 5 * t)) }, { r: (t, a) => 0.5 + 0.1 * sm(0.04, 0.2, Math.min(fr(t * 3 + 0.4 * hs(Math.floor(a * 1.3))), fr((a / (2 * PI)) * 6 + 0.3 * Math.floor(t * 3)))) }, { laid: ring(5, 0.105, 0.66) }],
  Earth: [{ r: (t, a) => 0.48 + 0.075 * Math.sin(t * 20 + 2 * Math.sin(a)) + foot(t, 0.24, 0.5) }, { laid: ring(3, 0.28, 0.74, 0.1) }, { r: (t, a) => (0.66 - 0.14 * t) * Math.pow(poly(4, a, 0.785), 0.85) - (fr(t * 4) < 0.14 ? 0.04 : 0) }],
};
// Scratched crosswise, as deep as a fork goes.
const scored = (x, z) => { const g = (v) => Math.pow(Math.max(0, Math.cos(v * 40)), 3); return 0.022 * Math.max(g(x * 0.8 + z * 0.6), g(x * 0.6 - z * 0.8)); };
function course(F, how, n) {
  const y0 = n * CUT, y1 = y0 + CUT, top = how.bare && n ? () => 0 : scored; let f, wide = 0;
  if (how.laid) {
    const { h, blocks } = how.laid, list = []; for (let k = 0; k * h < HIGH - 0.02; k++) if ((k + 0.5) * h > y0 && (k + 0.5) * h < y1) for (const [x, z, a, b, turn, up] of blocks(k)) { list.push(F.at(F.box(0, 0, 0, a, h * 0.5 - 0.008, b, 0.035), [x, (k + 0.5) * h - y0 + up * (k * h + h < y1 - 0.01 ? 0.3 : 0), z], { y: turn })); wide = Math.max(wide, Math.hypot(x, z) + Math.hypot(a, b)); }
    f = (x, y, z) => { let d = 9; for (const s of list) d = Math.min(d, s.f(x, y, z)); return y > CUT - 0.06 ? d + top(x, z) : d; };
  } else {
    for (let t = 0; t <= 1; t += 0.02) for (let a = 0; a < 6.28; a += 0.1) if (t * HIGH >= y0 - 0.02 && t * HIGH <= y1 + 0.02) wide = Math.max(wide, how.r(t, a));
    f = (x, y, z) => { const out = (Math.hypot(x, z) - how.r(cl((y + y0) / HIGH), Math.atan2(z, x))) * 0.7, up = Math.abs(y - CUT / 2) - CUT / 2 + (y > CUT / 2 ? top(x, z) : 0), k = 0.03, a = out + k, b = up + k; return Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) - k; };
  }
  const b = wide + 0.04; F.put(PALE, [{ f, b: [-b, 0, -b, b, CUT + 0.02, b] }], { d: 40, lumps: 0.8, paint: (x, y, z) => (y > CUT - 0.05 && (!how.bare || !n) && Math.hypot(x, z) < wide - 0.05 ? WET : PALE) });
}
export default Object.entries(HOW).flatMap(([kind, styles]) => styles.flatMap((how, i) => [0, 1].map((n) => ({ name: `pillar-${kind}-${i}-${n}`, tint: true, make(K) { const F = bench(K); course(F, how, n); return F.g; } }))));
