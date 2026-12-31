// A ware board (ui/board.js): the plank that finished pieces are carried on, with a batten nailed over each end, and what lies on it: strips of clay, one for each thing there is to choose. They face us, with their middle at 0. cols,
// rows: how big. The strips lie on the board, whose face is at z = 0, and slide under the battens. And a clipboard (ui/clipboard.js), for whatever is only to be read.
import { sized } from '../form/prop.js';
const { max, sin } = Math, made = sized(2.4), one = (name, make) => made(`ware-${name}`, make, { hung: true }), OAK = 0xc08a50, DARK = 0x9a6636, PALE = 0xe2c29c, RUST = 0xd9762f, STEEL = 0x8d97a3, PAPER = 0xfffaf0;
const grain = (F, a, along, deep = 0.035) => F.worn(a, (x, y, z) => { const [u, v] = along ? [x, y] : [y, x]; return z < 0 ? 0 : deep * max(0, sin(v * 5.2 + 0.5 * sin(u * 0.55 + v) + 0.25 * sin(u * 1.7))) ** 6; }, deep);
// A strip that was rolled and cut by eye. on: a thumb has been pressed into the end of it.
const strip = (F, w, on) => {
  const n = Math.max(2, Math.round(w)), h = 0.43, x = w / 2, y = (i, s) => s * (h + 0.018 * sin(i * 1.9 + s) + 0.012 * sin(i * 4.1)), side = (s) => Array.from({ length: n + 1 }, (_, i) => [-x + 0.13 + (i / n) * (w - 0.26), y(i, s)]), a = F.sheet([...side(-1), [x - 0.01, -h + 0.15], [x + 0.015, 0], [x - 0.02, h - 0.14], ...side(1).reverse(), [-x + 0.02, h - 0.15], [-x - 0.015, 0.02], [-x + 0.01, -h + 0.14]], { z: 0.14, t: 0.13, rim: 0.06, bevel: 0.16, soft: 0.06 });
  return on ? F.thumbs(a, [[-x + 0.55, 0, 0.28, 0.44, 0.14]]) : a;
};
export default [
  one('board', (F, { cols = 16, rows = 10 }) => { F.put(OAK, grain(F, F.box(0, 0, -0.22, cols / 2, rows / 2, 0.22, 0.12), false), { d: 8, shine: 0.1 }); }),
  one('batten', (F, { cols = 16, rows = 1.2 }) => {
    F.put(DARK, grain(F, F.box(0, 0, 0.3, cols / 2 + 0.12, rows / 2, 0.3, 0.11), true, 0.03), { d: 9, shine: 0.1 }); F.put(STEEL, F.both((s) => F.coin(s * (cols / 2 - 0.3), 0, 0.6, 0.12, 0.08, 0.03)), { d: 26, shine: 0.35 });
  }),
  one('strip', (F, { cols = 14 }) => F.put(PALE, strip(F, cols), { d: 11, shine: 0.12 })), one('strip-on', (F, { cols = 14 }) => F.put(RUST, strip(F, cols, true), { d: 11, shine: 0.15 })),
  // A short piece to press, which lies on the batten.
  one('bit', (F, { cols = 2 }) => F.put(PALE, strip(F, cols), { d: 14, shine: 0.12 })), one('bit-main', (F, { cols = 2 }) => F.put(RUST, strip(F, cols), { d: 14, shine: 0.15 })),
  // The board, the sheets of paper on it, and the clip that holds them.
  one('clipboard', (F, { cols = 14, rows = 16 }) => {
    const w = cols / 2, h = rows / 2; F.put(0x9c6a3e, F.box(0, 0, -0.16, w, h, 0.16, 0.12), { d: 8, shine: 0.15 }); F.put(0xe6d8bd, F.sheet([[-w + 0.6, -h + 0.36], [w - 0.4, -h + 0.42], [w - 0.46, h - 0.5], [-w + 0.55, h - 0.5]], { z: 0.06, t: 0.11, rim: 0.04, bevel: 0.05 }), { d: 9, shine: 0.05 }); F.put(PAPER, F.sheet([[-w + 0.42, -h + 0.56], [w - 0.58, -h + 0.5], [w - 0.52, h - 0.5], [-w + 0.46, h - 0.5]], { z: 0.16, t: 0.11, rim: 0.04, bevel: 0.05 }), { d: 9, shine: 0.05 });
  }),
  one('clip', (F) => { F.put(STEEL, F.cut(F.melt(0.14, F.box(0, 0, 0.36, 1.9, 0.34, 0.2, 0.12), F.box(0, 0.5, 0.36, 0.95, 0.42, 0.16, 0.14)), F.coin(0, 0.62, 0.4, 0.2, 0.7), 0.03), { d: 14, shine: 0.4 }); F.put(0x5d6672, F.rod([-1.5, 0.12, 0.5], [1.5, 0.12, 0.5], 0.13), { d: 18, shine: 0.4 }); }),
  // A pencil, to write one's name with.
  one('pencil', (F) => { F.put(0xf2c230, F.rod([-1.5, 0, 0.24], [1.3, 0, 0.24], 0.15), { d: 18, shine: 0.25 }); F.put(0xe8c9a0, F.rod([1.3, 0, 0.24], [1.75, 0, 0.24], 0.14, 0.04), { d: 22 }); F.put(0x3a3340, F.rod([1.72, 0, 0.24], [1.9, 0, 0.24], 0.055, 0.03), { d: 30 }); F.put(0xd9756a, F.rod([-1.85, 0, 0.24], [-1.6, 0, 0.24], 0.15), { d: 20 }); F.put(STEEL, F.rod([-1.62, 0, 0.24], [-1.46, 0, 0.24], 0.165), { d: 22, shine: 0.4 }); }),
];

