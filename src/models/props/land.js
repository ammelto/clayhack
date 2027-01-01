// The piece of land under a small diorama of a finished game (view/kept.js): a slab of the clay of one class, torn off at its edges, with what grows there pressed on top. There are two shapes of it for each class.
// It stands at y = 0, and its top is flat where something is going to stand.
import { LAND, LANDS } from '../../view/kept.js';
import { sized } from '../form/prop.js';

const { abs, atan2, hypot, max, min, sin } = Math, W = LAND.w / 2, D = LAND.d / 2, H = LAND.high, small = sized(2);
// Where its edge is, as a share of the way out: 1 is the middle of the edge. It is wider than round, and no two sides of it are torn alike.
const edge = (x, z, seed) => { const a = atan2(z / D, x / W); return (abs(x / W) ** 3.4 + abs(z / D) ** 3.4) ** (1 / 3.4) / (0.965 + 0.022 * sin(a * 3 + seed) + 0.018 * sin(a * 7 + seed * 2.3)); };
export default Object.entries(LANDS).flatMap(([who, [rock, top]]) => Array.from({ length: LAND.shapes }, (_, n) => small(`land-${who}-${n + 1}`, (F) => {
  const seed = 1.7 + n * 2.9, body = (x, y, z, out, lo, hi, r) => { const e = (edge(x, z, seed) - out) * D * 0.82, v = max(lo - y, y - hi); return (hypot(max(e + r, 0), max(v + r, 0)) + min(max(e + r, v + r), 0) - r) * 0.8; };
  F.put(rock, F.form((x, y, z) => body(x, y, z, 1 - 0.025 * sin(y * 46 + 3 * sin(atan2(z, x) * 2 + seed)), 0, H - 0.03, 0.035), -W - 0.03, 0, -D - 0.03, W + 0.03, H, D + 0.03), { d: 17, shine: 0.05 });
  F.put(top, F.form((x, y, z) => { const a = atan2(z / D, x / W); return body(x, y, z, 0.985 + 0.02 * sin(a * 11 + seed), H - 0.085 - 0.03 * sin(a * 9 + seed * 3) - 0.02 * sin(a * 17), H + 0.008 * sin(x * 7 + seed) * sin(z * 8), 0.04); }, -W - 0.03, H - 0.16, -D - 0.03, W + 0.03, H + 0.03, D + 0.03), { d: 17, shine: 0.05 });
})));
