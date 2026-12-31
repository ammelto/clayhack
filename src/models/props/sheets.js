// What the page itself is made of (src/ui/clay.js draws a picture of each, and stretches it behind a list, a button or a caption): a slab of the same clay as the tablet, rolled out and cut round the corners, pats of clay to press,
// a card and a tag of stiff paper, as the class writes on. They lie flat, facing us, with their middle at 0. cols, rows: how big. The edges are cut by hand, so they are nowhere quite straight.
import { luck, sized } from '../form/prop.js';
const { PI, atan2, cos, sin, min } = Math, one = sized(2.4);
// Where the corner broke off, as parts of half the slab, from below to the right.
const BREAK = [[0.04, -1], [0.1, -0.7], [0.24, -0.6], [0.33, -0.34], [0.55, -0.3], [0.7, -0.08], [1, -0.02]];
export const HOLE = 0.78;      // how far the hole of a tag is from both edges
const CLAY = 0xd2aa82, PALE = 0xe6c9a4, RUST = 0xd9762f, CARD = 0xf6eddb, KRAFT = 0xdcb67e, DARK = 0x8a4a2a;
// Round the corners by r, and out of true by `off`.
function cut(w, h, r, off, seed = 0) {
  const at = [], R = min(r, w / 2, h / 2), wave = (x, y) => off * (sin(x * 1.9 + y * 1.3 + seed) + 0.6 * sin(x * 4.3 - y * 3.1 + seed * 2)); for (const [sx, sy, from] of [[1, 1, 0], [-1, 1, PI / 2], [-1, -1, PI], [1, -1, 1.5 * PI]]) for (let i = 0; i <= 5; i++) { const a = from + (i / 5) * (PI / 2); at.push([sx * (w / 2 - R) + cos(a) * R, sy * (h / 2 - R) + sin(a) * R]); }
  const out = []; at.forEach((p, i) => { const q = at[(i + 1) % at.length], n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.8)); for (let j = 0; j < n; j++) { const x = p[0] + ((q[0] - p[0]) * j) / n, y = p[1] + ((q[1] - p[1]) * j) / n, l = Math.hypot(x, y) || 1, d = wave(x, y); out.push([x + (x / l) * d, y + (y / l) * d]); } }); return out;
}
const rolled = (F, a, deep = 0.07) => F.worn(a, (x, y) => deep / 2 + (deep / 2) * sin(x * 1.7 + 1.2 * sin(y * 0.9)) * sin(y * 1.9 + 0.7), deep);
const pat = (colour) => (F, { cols = 5, rows = 1.4 }) => F.put(colour, rolled(F, F.sheet(cut(cols, rows, 0.5, 0.025, 2), { t: 0.17, rim: 0.05, bevel: 0.3, soft: 0.1 }), 0.05), { d: 16, shine: 0.15 });
export default [
  one('sheet-slab', (F, { cols = 12, rows = 9 }) => F.put(CLAY, rolled(F, F.sheet(cut(cols, rows, 0.55, 0.035), { t: 0.22, rim: 0.12, bevel: 0.24, soft: 0.1 })), { d: 9, shine: 0.15 }), { hung: true }),
  one('sheet-pat', pat(PALE), { hung: true }), one('sheet-main', pat(RUST), { hung: true }),
  one('sheet-card', (F, { cols = 7, rows = 3 }) => F.put(CARD, F.sheet(cut(cols, rows, 0.16, 0.02, luck(3)), { t: 0.07, rim: 0.05, bevel: 0.07 }), { d: 14 }), { hung: true }),
  // A tag that hangs by one corner, which is cut off, with a hole for the string.
  one('sheet-tag', (F, { cols = 8, rows = 7 }) => {
    const w = cols / 2, h = rows / 2, c = 0.85, x = -w + HOLE, y = h - HOLE; F.put(KRAFT, F.cut(F.sheet([[-w + 0.1, -h], [w - 0.1, -h + 0.03], [w, -h + 0.13], [w - 0.03, h - 0.12], [w - 0.12, h], [-w + c, h - 0.02], [-w, h - c], [-w + 0.02, -h + 0.1]], { t: 0.07, rim: 0.05, bevel: 0.07 }), F.coin(x, y, 0, 0.17, 0.5)), { d: 14 }); F.put(DARK, F.hoop(x, y, 0.05, 0.23, 0.055), { d: 26 });
  }, { hung: true }),
  // A slab that dried too fast: a crack runs through it, and one corner has come off, which lies beside it. Not to be stretched much.
  one('sheet-crack', (F, { cols = 12, rows = 8 }) => {
    const w = cols / 2, h = rows / 2, crack = [[-w * 0.2, h + 0.3], [-w * 0.1, h * 0.72], [w * 0.12, h * 0.6], [w * 0.2, h * 0.36], [w * 0.5, h * 0.3], [w * 0.62, h * 0.05], [w + 0.3, h * 0.2]].map(([x, y]) => [x, y, 0.3]), thin = [[w * 0.2, h * 0.36, 0.3], [w * 0.08, h * 0.16, 0.3], [w * 0.13, -h * 0.02, 0.3]];
    F.put(CLAY, F.cut(rolled(F, F.sheet([...cut(cols, rows, 0.55, 0.04, 7).filter(([x, y]) => x < w * 0.02 || y > -h * 0.02), ...BREAK.map(([x, y]) => [x * w, y * h])].sort((a, b) => atan2(a[1], a[0]) - atan2(b[1], b[0])), { t: 0.22, rim: 0.12, bevel: 0.24, soft: 0.1 })), F.melt(0.02, F.string(crack.map((p, i) => [...p, 0.3 - i * 0.015])), F.string(thin.map((p, i) => [...p, 0.2 - i * 0.05]))), 0.02), { d: 11, shine: 0.15 });
  }, { hung: true }),
  one('sheet-shard', (F, { cols = 6.4, rows = 4.2 }) => { const w = 6, h = 4; F.put(CLAY, rolled(F, F.sheet([...BREAK.map(([x, y]) => [x * w, y * h]), [w - 0.1, -h + 0.5], [w - 0.55, -h + 0.03], [w * 0.5, -h]].map(([x, y]) => [x - w + cols / 2 - 0.2, y + h - rows / 2 + 0.1]).reverse(), { t: 0.22, rim: 0.12, bevel: 0.24, soft: 0.1 })), { d: 11, shine: 0.15 }); }, { hung: true }),
  // A lump that is being kneaded: pushed flat and folded up again, one pose after the other.
  ...[[1.05, 0.95, 0], [1.3, 0.72, 0.18], [1.5, 0.55, 0.3], [1.2, 0.8, -0.12]].map(([w, h, lean], i) => one(`sheet-lump-${i}`, (F) => F.put(CLAY, F.cut(F.melt(0.3, F.ball(0, h - 1, 0, w, h, 0.8), F.ball(lean * 1.6, h * 1.5 - 1, 0.1, w * 0.62, h * 0.55, 0.6)), F.ball(-lean * 2 - 0.1, h * 2.1 - 1, 0.62, 0.42, 0.34, 0.34), 0.14), { d: 15, shine: 0.15 }), { hung: true })),
  // What is earned, on a ribbon: it stands on the edge of the bench for a moment.
  one('sheet-medal', (F) => {
    const at = (r, a, y) => [sin(a) * r, y + cos(a) * r]; for (const d of [-1, 1]) F.put(d < 0 ? 0xb5382a : 0xc8452f, F.sheet([[d * 0.06, 0.1], [d * 0.55, 1.12], [d * 0.08, 1.12], [-d * 0.3, 0.1]].map(([x, y]) => [x, y]), { z: d * 0.05 - 0.06, t: 0.07, rim: 0.05, bevel: 0.07 }), { d: 18 });
    F.put(0xf0bc3c, [F.coin(0, -0.42, 0.06, 0.74, 0.2, 0.08), F.hoop(0, -0.42, 0.16, 0.64, 0.07)], { k: 0.04, d: 18, shine: 0.3 }); F.put(0xffe08a, F.sheet(Array.from({ length: 10 }, (_, i) => at(i % 2 ? 0.2 : 0.44, (i * PI) / 5, -0.42)), { z: 0.2, t: 0.09, rim: 0.05, bevel: 0.1 }), { d: 24, shine: 0.3 });
  }, { hung: true }),
];
