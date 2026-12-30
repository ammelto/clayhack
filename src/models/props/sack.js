// The hero's sack: burlap, gathered at the neck with a rope, with the front cut open to show the lining. One unit is
// one square of the sack. The top of the cloth is y = 0 and the lining is at z = 0. Its size follows game/pack.js.
import { HERO_ROWS, shape } from '../../game/pack.js';
import { sized } from '../form/prop.js';
const { cos, max } = Math, BURLAP = 0xc48f55, LINING = 0x744c40, ROPE = 0xf3e2b8, one = sized(2.6), hung = { hung: true };
const fingers = (v) => { const t = (((v % 1) + 1) % 1) * 2 - 1; return 1 - t * t; };      // how deep one finger after the other is drawn, side by side
// Big stitches: one roll of clay, its ends pressed in, copied.
export const stitches = (F, places, color = ROPE) => F.copies(color, F.coil([[-0.13, 0, -0.03], [0, 0, 0.02], [0.13, 0, -0.03]], 0.062), places);
export const seams = (x, tall, top, z = 0.38) => [-1, 1].flatMap((d) => Array.from({ length: Math.round(tall / 0.56) }, (_, i, l) => [d * x, -top - ((i + 0.5) * tall) / Math.round(tall / 0.56), z, Math.PI / 2]));
// A dip pressed into one square of the lining.
export const pocket = (name, color) => one(name, (F) => F.put(color, F.cut(F.box(0, 0, 0.02, 0.475, 0.475, 0.09, 0.09), F.ball(0, 0, 0.2, 0.42, 0.42, 0.15), 0.08), { d: 26 }), hung);

export default [
  one('sack', (F, { cols, rows }) => {
    const s = shape(cols, rows), W = s.width / 2, H = s.height, z = -0.45, holes = [[s.hero, HERO_ROWS], [s.grid, rows]], cut = holes.map(([top, tall]) => F.box(0, -top - tall / 2, 1, cols / 2 + 0.14, tall / 2 + 0.14, 1.02, 0.12)), in_ = (x, y) => Math.abs(x) < cols / 2 + 0.16 && holes.some(([top, tall]) => Math.abs(y + top + tall / 2) < tall / 2 + 0.16);
    const cloth = F.melt(0.7, F.box(0, -H / 2, z, W, H / 2, 0.8, 0.62), F.ball(0, -H + 1.7, z, W + 0.4, 2, 0.95), F.lathe([[-0.7, W * 0.66], [0.8, 0.95]], { z, sz: 0.5, k: 0.2 }));
    // The cloth is drawn together with the fingers, from the shoulders up to the rope.
    const drawn = F.worn(cloth, (x, y) => 0.1 * fingers((x / (1 + max(0, 0.6 - y) * 0.75)) * 2.6) * max(0, 1 - ((y - 0.7) / 1.5) ** 2));
    F.put(BURLAP, cut.reduce((f, h) => F.cut(f, h, 0.12), drawn), { d: 9, shine: 0.12, paint: (x, y, q) => (q < 0.22 && in_(x, y) ? LINING : BURLAP) });
    const ruffle = F.melt(0.2, F.lathe([[0.55, 0.85], [1.35, 1.4]], { z, sz: 0.45, k: 0.15 }), F.many(9, (i) => { const a = (i - 4) / 4; return F.rod([a * 0.8, 0.72, z + 0.36 * cos(a * 1.4)], [a * 1.5, 1.32 + 0.1 * cos(i * 2.6), z + 0.62 * cos(a * 1.4)], 0.13, 0.25); }));
    F.put(BURLAP, ruffle, { d: 13, shine: 0.12 });
    const tail = (d) => F.coil([[d * 0.05, 0.74, 0.3], [d * 0.35, 0.62, 0.42], [d * 0.62, 0.3, 0.52], [d * 0.74, 0, 0.56]], 0.09, 0.15), loop = (d) => F.coil([[0, 0.76, 0.3], [d * 0.42, 1, 0.42], [d * 0.76, 0.88, 0.42], [d * 0.55, 0.66, 0.42], [0, 0.74, 0.3]], 0.095);
    F.put(ROPE, [F.scored(F.form((x, y, q) => Math.hypot(Math.hypot(x, (q - z) / 0.52) - 0.98, y - 0.76) * 0.7 - 0.1, -1.2, 0.55, z - 0.75, 1.2, 0.97, z + 0.75), (x, y) => x + y, 0.22, 0.04, 0.2), loop(-1), loop(1), tail(-1), tail(1), F.ball(0, 0.75, 0.34, 0.19, 0.17, 0.16)], { k: 0.04, d: 18 });
    stitches(F, [...holes.flatMap(([top, tall]) => seams(cols / 2 + 0.36, tall, top)), ...F.many(Math.round(cols / 0.56), (i, t) => [[(t - 0.5) * (cols - 0.5), -s.grid + 0.25, 0.38]])]);
  }, hung),
  // One square of the lining.
  pocket('pocket', 0xb08268),
];
