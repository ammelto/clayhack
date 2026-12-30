// The feet of the pillars that will carry the next floor of the sculpture, in the three ways each part of the dungeon is built in (STYLES in view/diorama.js).
// Each is made in two courses, one set on the other. The top of a course is scored and has slip on it, ready for what comes next: so the last one looks unfinished, and is.
// `r(t, a)` is how far out the clay goes at a height t of the foot (0 to 1) and a way round it, in squares. `laid` is for those that are laid in courses instead.
import { at, bit, put, slab } from '../form/bits.js';
import { PALE, luck, one } from '../form/house.js';
import { PI, abs, atan2, cl, cos, floor, hypot, max, min, saw as fr, sin, sm, smax, sqrt } from '../form/shapes.js';

const HIGH = 0.84, CUT = 0.42, WET = 0xb3a294, pow = Math.pow, half = (f) => sqrt(max(0, 1 - (2 * f - 1) ** 2)), poly = (n, a, tw = 0) => { const w = (2 * PI) / n; return cos(PI / n) / cos((((a + tw) % w) + w) % w - PI / n); };
const foot = (t, out, up = 0.3) => out * cl((up - t) / up) ** 1.7;
// Loaves laid round: n to a course, h high.
const ring = (n, h, wide) => ({ h, blocks: (k) => Array.from({ length: n }, (_, i) => { const a = ((i + (k % 2) / 2) / n) * 2 * PI, out = wide * 0.52; return [cos(a) * out, sin(a) * out, wide * 0.42, ((PI * out) / n) * 0.97, -a + (luck(i, k) - 0.5) * 0.1]; }) });
const stack = (h, wide, turn) => ({ h, blocks: (k) => [[0, 0, wide, wide, turn(k)]] });
const bars = (h, wide) => ({ h, blocks: (k) => [-1, 1].map((s) => [k % 2 ? s * wide * 0.62 : 0, k % 2 ? 0 : s * wide * 0.62, k % 2 ? wide * 0.32 : wide, k % 2 ? wide : wide * 0.32, (luck(k, s + 2) - 0.5) * 0.12]) });
const HOW = {
  cellar: [{ laid: ring(5, 0.14, 0.66) }, { laid: ring(4, 0.21, 0.72) }, { r: (t, a) => 0.52 * pow(poly(4, a, 0.785), 0.85) + foot(t, 0.2) + (t < 0.14 ? 0.08 : 0) + 0.05 * pow(abs(cos(2 * a)), 8) }],
  garden: [{ r: (t, a) => (0.42 + foot(t, 0.42, 0.7)) * (1 + 0.24 * cos(5 * a + 4 * t)) }, { r: (t) => (t < 0.5 ? 0.3 + 0.2 * pow(1 - t / 0.5, 2) : t < 0.55 ? 0.3 + 0.52 * ((t - 0.5) / 0.05) : 0.82 * sqrt(1 - pow((t - 0.55) / 0.56, 2))), bare: true }, { r: (t) => { const f = fr(t * 2 - 1e-4); return 0.4 + 0.24 * (1 - f) + (f < 0.24 ? 0.09 : 0); } }],
  crypt: [{ r: (t) => 0.44 + (t < 0.14 ? 0.3 : t < 0.32 ? 0.12 + 0.12 * half((t - 0.14) / 0.18) : t < 0.38 ? 0.05 : 0) }, { r: (t, a) => (0.42 + foot(t, 0.24, 0.4)) * (1 + 0.2 * abs(cos(4 * a))) + (t > 0.62 && t < 0.72 ? 0.07 : 0) }, { r: (t, a) => 0.52 * poly(4, a, 0.785) + (t < 0.16 ? 0.17 : t < 0.27 ? 0.08 : 0) - 0.07 * sm(0.36, 0.4, t) * sm(0.96, 0.92, t) * sm(0.36, 0.3, abs(sin(2 * a))) }],
  warren: [{ r: (t, a) => 0.44 + 0.13 * half(fr(t * 6 + a / (2 * PI))) + foot(t, 0.2, 0.5) }, { r: (t, a) => (0.76 - 0.32 * pow(t, 0.7)) * (1 + 0.15 * cos(7 * a + 1.5 * sin(3 * t))) }, { r: (t, a) => 0.52 * poly(6, a) + (fr(t * 2.5) < 0.18 ? 0.11 : 0) }],
  deep: [{ r: (t, a) => 0.34 + 0.42 * pow(1 - t, 1.7) + 0.04 * cos(3 * a + 5 * t) }, { r: (t, a) => 0.3 + 0.44 * pow(1 - t, 1.4) + 0.09 * half(fr(t * 3)) + 0.04 * cos(4 * a) }, { r: (t, a) => 0.56 * poly(6, a) * (t < 0.3 ? 1.28 : t < 0.42 ? 1.12 : 1) }],
  mines: [{ r: (t, a) => (0.5 + 0.22 * pow(1 - t, 2)) * pow(poly(4, a, 0.785), 0.75) * (1 + 0.16 * (luck(floor(t * 5), floor(((a + PI) / (2 * PI)) * 7)) - 0.5)) }, { laid: bars(0.14, 0.62) }, { r: (t, a) => (0.42 + 0.12 * floor(cl((0.75 - t) / 0.75) * 2.99)) * pow(poly(4, a, 0.785), 0.8) }],
  sokoban: [{ laid: stack(0.42, 0.5, (k) => (k ? 0.22 : -0.06)) }, { laid: stack(0.105, 0.52, (k) => k * 0.13) }, { r: (t, a) => { const k = floor(t * 4 - 1e-4) % 2; return 0.5 * poly(4, a, k ? 0.785 : 0) * (k ? 1 : 1.12); } }],
  ludios: [{ laid: stack(0.21, 0.52, () => 0) }, { r: (t, a) => 0.48 * poly(8, a) + (fr(t * 2 - 1e-4) < 0.2 ? 0.1 : 0) + foot(t, 0.14, 0.2) }, { r: (t) => 0.58 + (t < 0.12 ? 0.13 : 0) - (abs(t - 0.5) < 0.035 || abs(t - 0.8) < 0.03 ? 0.06 : 0) }],
  gehennom: [{ r: (t, a) => 0.32 + 0.3 * pow(1 - t, 1.8) + 0.24 * pow(max(0, cos(5 * a + floor(t * 4) * 0.63)), 4) * (1 - fr(t * 4)) }, { r: (t, a) => { const f = fr(t * 3 - 1e-4); return 0.34 + 0.2 * half(f) + 0.18 * pow(max(0, cos(2 * a)), 6) * half(f); } }, { r: (t, a) => 0.36 + 0.36 * pow(1 - t, 2) + 0.07 * sin(3 * a + 4 * t) * cos(5 * a) }],
  quest: [{ r: (t, a) => 0.5 * poly(8, a, 0.39) + (t < 0.18 ? 0.24 : t < 0.36 ? 0.12 : 0) }, { r: (t) => 0.42 + 0.1 * cos(t * 2 * PI) + (abs(t - 0.5) < 0.05 ? 0.12 : 0) + (t < 0.12 ? 0.14 : 0) }, { r: (t, a) => 0.3 + 0.34 * pow(sin(PI * cl(t * 0.92 + 0.04)), 0.8) - 0.03 * abs(cos(5 * a)) }],
  'Astral Plane': [{ r: (t, a) => 0.42 * (1 - 0.1 * abs(cos(6 * a))) + (t < 0.14 ? 0.26 : t < 0.26 ? 0.14 : 0) }, { r: (t, a) => (0.36 + foot(t, 0.38, 0.9)) * (1 + 0.13 * cos(12 * a)) }, { r: (t, a) => { const row = t * 3, u = abs(fr((a / (2 * PI)) * 7 + floor(row) * 0.5) - 0.5) * 2; return 0.4 + 0.17 * (1 - fr(row)) * sm(1, 0.4, u); } }],
  Fire: [{ r: (t, a) => (0.42 + foot(t, 0.28, 0.5)) * (1 + 0.22 * cos(3 * a + 5 * t)) }, { r: (t, a) => 0.5 + 0.1 * sm(0.04, 0.2, min(fr(t * 3 + 0.4 * luck(floor(a * 1.3))), fr((a / (2 * PI)) * 6 + 0.3 * floor(t * 3)))) }, { laid: ring(5, 0.105, 0.66) }],
  Earth: [{ r: (t, a) => 0.48 + 0.075 * sin(t * 20 + 2 * sin(a)) + foot(t, 0.24, 0.5) }, { laid: ring(3, 0.21, 0.74) }, { r: (t, a) => (0.66 - 0.14 * t) * pow(poly(4, a, 0.785), 0.85) - (fr(t * 4) < 0.14 ? 0.04 : 0) }],
};
// Scratched crosswise, as deep as a fork goes.
const scored = (x, z) => { const g = (v) => max(0, cos(v * 34)) ** 3; return 0.024 * max(g(x * 0.8 + z * 0.6), g(x * 0.6 - z * 0.8)); };
function course(P, how, n) {
  const y0 = n * CUT, bare = how.bare && n, top = bare ? () => 0 : (x, y, z) => (y > CUT - 0.07 ? scored(x, z) : 0), paint = (x, y, z) => (y > CUT - 0.045 && !bare && hypot(x, z) < wide - 0.06 ? WET : PALE); let wide = 0;
  if (how.laid) {
    const { h, blocks } = how.laid, list = []; for (let k = 0; k * h < HIGH - 0.02; k++) { const mid = (k + 0.5) * h - y0; if (mid > 0 && mid < CUT) for (const [x, z, a, b, turn] of blocks(k)) { list.push(at(slab(0, 0, 0, a, h * 0.5 - 0.004, b, min(0.05, h * 0.34)), [x, mid, z], { y: turn })); wide = max(wide, hypot(x, z) + hypot(a, b)); } }
    put(P, PALE, list.map((b) => bit((x, y, z) => b.f(x, y, z) + top(x, y, z), ...b.b)), { k: 0.01, detail: 34, paint }); return;
  }
  for (let t = 0; t <= 1; t += 0.02) for (let a = 0; a < 6.28; a += 0.1) if (t * HIGH >= y0 - 0.02 && t * HIGH <= y0 + CUT + 0.02) wide = max(wide, how.r(t, a));
  put(P, PALE, bit((x, y, z) => 0.7 * smax(hypot(x, z) - how.r(cl((y + y0) / HIGH), atan2(z, x)), max(y - CUT, -y) + top(x, y, z), 0.035), -wide, 0, -wide, wide, CUT, wide), { detail: 34, paint });
}
export default Object.entries(HOW).flatMap(([kind, styles]) => styles.flatMap((how, i) => [0, 1].map((n) => one(`pillar-${kind}-${i}-${n}`, (P) => course(P, how, n)))));
