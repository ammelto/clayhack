// How the hero is, among the things on the bench (src/ui/bench): a heart for life and a star for power, as big as what stands beside them, and each in a hollow of its own shape. What is lost is bitten out of the
// clay from the edge inwards, the top first, and the hollow shows how much there was. The bites go round the number that is cut into it (etch.js), and that gets
// smaller and lower with what is left, so that the last there is of a heart is its tip, with a small number on it.
import { sized } from '../form/prop.js';
const { PI, abs, cos, hypot, max, min, sin } = Math, EDGE = 0xb98a62, MAT = 0x57403a, made = sized(2.4), one = (name, make) => made(name, make, { hung: true });
// STAGES: how many sizes they come in. MID: how high the number is, and FACE how far out. WIDE: how much room either takes.
export const STAGES = 16, MID = -1.32, FACE = 0.6, WIDE = 1.9;
const turn = (n, f) => Array.from({ length: n }, (_, i) => f((i / n) * 2 * PI)), BITE = 0.36, ROOMS = [[0.25, 0.25], [0.45, 0.26], [0.6, 0.26]];
// Their outlines, round the number.
export const SHAPES = {
  health: turn(40, (t) => [0.051 * 16 * sin(t) ** 3, 0.051 * (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t))]),
  power: Array.from({ length: 10 }, (_, i) => { const a = (i * PI) / 5, r = i % 2 ? 0.56 : 0.9; return [r * sin(a), r * cos(a) - 0.02]; }),
};
const inside = (pts, x, y) => { let on = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [a, b] = pts[i], [c, d] = pts[j]; if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) on = !on; } return on; };
// Which way each bite comes in from, in degrees, one after the other: first all of one side of the top, so that what is left can still be told for what it was.
const WAYS = { health: [48, 5, 132, 90, 175, 320, 220, 270], power: [90, 18, 54, 162, 126, 306, 342, 234, 198, 270] };
// The bites there are when so much is left, with room in the middle for a number of so many figures: [{ x, y, dx, dy }], where each has got to, and which way it came from.
// Where the number is when so much is left, from the middle, how big, and how hard it was to write there: { x, y, k, shaky }. It never gets so small that it cannot be read on a phone, and one figure by itself stays bigger than two. mini: the whole
// bench is small, and so the number may not get as much smaller as it does on a large one.
const SINK = { health: -0.4, power: -0.2 }, SMALL = [0.8, 0.6, 0.6], MINI = [0.88, 0.7, 0.68];
export function placeOf(id, part, figures = 2, mini = false) { const [hx, hy] = ROOMS[min(figures, 3) - 1], t = max(0, min(1, (0.62 - part) / 0.45)); return { x: 0, y: SINK[id] * t * t * (3 - 2 * t), k: max((mini ? MINI : SMALL)[min(figures, 3) - 1], min(1, Math.sqrt((part * 1.46 * 0.6) / (4 * hx * hy)))), shaky: (mini ? 0.8 : 1) * max(0, min(1, (0.5 - part) / 0.32)) }; }
export function bitesOf(id, part, figures = 2, mini = false) {
  const pts = SHAPES[id], { y: mid, k } = placeOf(id, part, figures, mini), [hx, hy] = ROOMS[min(figures, 3) - 1].map((n) => n * k), dots = [], away = (x, y) => hypot(max(0, abs(x) - hx), max(0, abs(y) - hy)); for (let x = -1.05; x <= 1.05; x += 0.03) for (let y = -1.1; y <= 1.1; y += 0.03) if (inside(pts, x, y)) dots.push([x, y]);
  let left = dots; const want = dots.length * part, out = [], gone = (b, x, y) => { const u = max(0, (x - b.x) * b.dx + (y - b.y) * b.dy); return hypot(x - b.x - u * b.dx, y - b.y - u * b.dy) < BITE + 0.42 * u; };
  for (const w of WAYS[id]) {
    if (left.length <= want) break; const dx = cos((w * PI) / 180), dy = sin((w * PI) / 180), at = (d) => ({ x: d * dx, y: mid + d * dy, dx, dy }); let near = 0; while (away(near * dx, near * dy) < BITE) near += 0.01; let a = near, b = 1.6, last = false;
    if (left.filter(([x, y]) => !gone(at(near), x, y)).length < want) { last = true; for (let i = 0; i < 14; i++) { const d = (a + b) / 2; if (left.filter(([x, y]) => !gone(at(d), x, y)).length < want) a = d; else b = d; } } else b = near;
    const bite = at(b); left = left.filter(([x, y]) => !gone(bite, x, y)); out.push(bite); if (last) break;
  }
  return { bites: out, left, of: dots.length, next: WAYS[id].slice(out.length, out.length + 2).map((w) => { const dx = cos((w * PI) / 180), dy = sin((w * PI) / 180); let d = 0; while (away(d * dx, d * dy) < BITE) d += 0.01; return [d * dx, mid + d * dy]; }) };
}
const cake = (F, id, o) => F.sheet(SHAPES[id].map(([x, y]) => [x * (o.big || 1), y * (o.big || 1) + MID]), o);
const lump = (id, color) => one(`bench-${id}`, (F, { cols = STAGES, rows = 2, by }) => {
  let clay = cake(F, id, { z: FACE - 0.26, t: 0.25, bevel: 0.2, soft: 0.07 }); if (cols < STAGES) {
    const { bites, next } = bitesOf(id, cols / STAGES, rows, by === 'mini'); clay = F.thumbs(clay, next.map(([x, y]) => [x, y + MID, FACE, 0.3, 0.13]));
    if (bites.length) clay = F.cut(clay, F.melt(0.02, ...bites.map(({ x, y, dx, dy }, i) => F.rod([x, y + MID, 0.3 + 0.05 * sin(i * 2)], [x + 1.4 * dx, y + 1.4 * dy + MID, 0.3], BITE, BITE + 0.59))), 0.11);
  }
  F.put(color, clay, { d: 20, shine: 0.2 });
});
// The hollow it lies in, in the leather, as deep as the leather is. more: how much further the leather goes on to the left, where the bench ends.
const well = (id, dark, more = 0) => one(`bench-${id}-well`, (F) => { F.put(MAT, F.cut(F.box(-more / 2, -1.5, 0, (WIDE + more) / 2, 1.5, 0.09, 0.06), cake(F, id, { z: 0, t: 0.4, bevel: 0.02, big: 1.05 }), 0.03), { d: 22, shine: 0.12 }); F.put(dark, F.box(0, -1.5, -0.12, WIDE / 2 - 0.05, 1.4, 0.06, 0.04), { d: 14, shine: 0.1 }); F.put(EDGE, F.box(-more / 2, -2.62, 0.2, WIDE / 2 + 0.08 + more / 2, 0.38, 0.2, 0.09), { d: 16, shine: 0.15 }); });
// On a phone it is a dish of its own shape instead, that hides no more than it must, pressed into a bit of the tablet's clay. FOOT: how far down that goes.
export const FOOT = 2.5, RIM = 1.2;
const dish = (id, dark) => one(`bench-${id}-dish`, (F) => { F.put(MAT, F.cut(cake(F, id, { z: 0.02, t: 0.16, bevel: 0.07, big: RIM }), cake(F, id, { z: 0.16, t: 0.3, bevel: 0.02, big: 1.05 }), 0.03), { d: 22, shine: 0.12 }); F.put(dark, cake(F, id, { z: -0.06, t: 0.06, bevel: 0.02, big: 1.08 }), { d: 14, shine: 0.1 }); F.put(EDGE, F.melt(0.16, F.box(0, -FOOT + 0.08, 0.14, 0.56, 0.12, 0.34, 0.1), F.box(0, -FOOT + 0.2, 0.2, 0.24, 0.2, 0.3, 0.12)), { d: 16, shine: 0.15 }); });
export default [
  lump('health', 0xd6493a), lump('power', 0x5a8de0), well('health', 0x43201d, 0.2), well('power', 0x232c47), dish('health', 0x43201d), dish('power', 0x232c47),
];
