// The counter in a shop, seen from above where the customer stands: oak round a dark speckled top, as in the shop of a clay center.
// The top edge is y = 0. Its size follows game/bill.js.
import { counterShape } from '../../game/bill.js';
import { luck, sized } from '../form/prop.js';
const { abs, floor, max, sqrt } = Math, OAK = 0xc68a4a, DARK = 0xa86f38, TOP = 0x858796, FLECK = 0xaaacb8, SPOT = 0x676978;
// Speckled clay: here and there a bit of another clay was rolled into it, light or dark.
const flecks = (w, h, y, light) => { const out = [], apart = max(0.4, sqrt((w * h) / 25)), nx = floor((w * 2) / apart), ny = floor((h * 2) / apart); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const r = luck(i, j); if (r < 0.8 && r < 0.45 === light) out.push([-w + ((i + 0.2 + 0.6 * luck(i, j, 2)) / nx) * w * 2, y - h + ((j + 0.2 + 0.6 * luck(j, i, 3)) / ny) * h * 2, -0.018, luck(i, j, 5) * 3, 0.6 + 0.6 * luck(i, j, 4)]); } return out; };
export default [sized(2.6)('shop-counter', (F, { cols, rows }) => {
  const s = counterShape(cols, rows), W = s.width / 2, H = s.height, hole = F.box(0, -H / 2, 0.5, W - 0.42, H / 2 - 0.36, 0.52, 0.16), w = W - 0.42, h = H / 2 - 0.36, bounds = [-W - 0.25, -H - 0.25, -1, W + 0.25, 0.25, 0.4];
  // Two boards along it, with the joint pressed between them, and the corners held by blocks of their own.
  F.put(OAK, F.cut(F.scored(F.box(0, -H / 2, -0.3, W, H / 2, 0.5, 0.26), (x, y) => y + H / 2, H, 0.07, 0.05 / H), hole, 0.07), { d: 11, shine: 0.35, paint: (x, y, z) => (z < 0.12 && abs(x) < w + 0.03 && abs(y + H / 2) < h + 0.03 ? TOP : OAK) });
  for (const light of [true, false]) F.copies(light ? FLECK : SPOT, F.ball(0, 0, 0, 0.055, 0.04, 0.03), flecks(w, h, -H / 2, light), { detail: 110 });
  const box = F.box(0, -H / 2, -0.3, W + 0.07, H / 2 + 0.07, 0.58, 0.28), near = F.form((x, y) => max(abs(abs(x) - W) - 0.5, abs(abs(y + H / 2) - H / 2) - 0.5), ...bounds);
  F.put(DARK, F.cut(F.keep(box, near, 0.12), hole, 0.06), { d: 14, shine: 0.35 });
}, { hung: true })];
