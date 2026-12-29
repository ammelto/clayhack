// The spell book that stays open (src/view/spellbook.js): seen from above, its page towards us and the spine on the left. One unit is one square of
// the page. The top edge is y = 0, the left edge x = 0, and the page is at z = 0. Its size follows game/spells.js.
import { bench } from '../bodies/tools.js';
import { bookShape } from '../../game/spells.js';
const LEATHER = 0x5b3f8c, SPINE = 0x4a3175, GOLD = 0xf0b83a, PAPER = 0xf0dcb4, EDGE = 0xd9bd8a, STAR = 0xf3cd4b;
// What colour the squares are: one for each school, as NetHack calls them.
export const SCHOOLS = { attack: 0xc9483f, healing: 0x5fa553, divination: 0x4a7cc9, enchantment: 0xd873ac, clerical: 0xe0ad3a, escape: 0x3fa39c, matter: 0x9a6a41 };
const one = (name, make) => ({ name, make(K, spec) { const F = bench(K); make(F, spec); return F.g; } });
const sizes = ({ cols = 4, rows = 3 }) => bookShape(cols, rows);
const corners = (F, W, H, z, k) => F.put(GOLD, [0.2, H - 0.2].flatMap((y) => [F.box(W - 0.2 * k, -y, z, 0.3 * k, 0.3 * k, 0.09, 0.08)]), { k: 0.02, d: 17, shine: 0.9, lumps: 0.6 });
const tile = (name, color, deep = 0.13) => one(name, (F) => F.put(color, [F.cut(F.box(0, 0, 0.02, 0.46, 0.46, 0.09, 0.09), F.ball(0, 0, 0.21, 0.42, 0.42, deep), 0.06)], { d: 26, lumps: 0.6, shine: 0.12 }));

export default [
  // The back board with the pages on it, and the spine with its bands.
  one('spellbook', (F, spec) => {
    const { width: W, height: H, k, left } = sizes(spec), mid = -H / 2, page = [0.4 * k, W - 0.24];
    F.put(LEATHER, [F.box(W / 2, mid, -0.42, W / 2, H / 2, 0.15, 0.12)], { d: 10, lumps: 0.8 }); corners(F, W, H, -0.36, k);
    F.put(PAPER, [F.box((page[0] + page[1]) / 2, mid, -0.17, (page[1] - page[0]) / 2, H / 2 - 0.24, 0.17, 0.07)], { d: 12, lumps: 0.7, seed: 5, paint: (x, y, z) => (z < -0.06 && Math.sin(z * 90) > 0 ? EDGE : PAPER) });
    F.put(SPINE, [F.rod([0.2 * k, -0.22, -0.2], [0.2 * k, -H + 0.22, -0.2], 0.27 * k)], { d: 13, lumps: 0.8 });
    F.put(GOLD, [0.16, 0.5, 0.84].map((t) => F.at(F.ring(0, 0, 0, 0.26 * k, 0.055 * k), [0.2 * k, -H * t, -0.2])), { k: 0.01, d: 18, shine: 0.9 });
    F.put(0xd8453c, [F.sheet([[left + 0.02, 0.14], [left + 0.3 * k, 0.14], [left + 0.3 * k, -0.34 * k], [left + 0.16 * k, -0.22 * k], [left + 0.02, -0.34 * k]], 0.02, 0.02)].map((s) => F.at(s, [0, 0, 0.03])), { d: 30, lumps: 0.4 });      // a ribbon to find the page again
  }),
  // The front board, shut: its outside is towards us, and it turns on the spine, at x = 0.
  one('spellbook-cover', (F, spec) => {
    const { width: W, height: H, k } = sizes(spec), x = W / 2 + 0.1, y = -H / 2, r = W * 0.27;
    F.put(LEATHER, [F.box(x, y, 0.13, W / 2 - 0.1, H / 2, 0.12, 0.1)], { d: 10, lumps: 0.8, seed: 3 }); corners(F, W, H, 0.17, k);
    F.put(GOLD, [F.at(F.ring(0, 0, 0, r, 0.075 * k), [x, y, 0.27], { x: Math.PI / 2 })], { d: 13, shine: 0.9, lumps: 0.5 });
    F.put(STAR, F.round(5, (c, s) => F.rod([x, y, 0.27], [x + c * r * 0.78, y + s * r * 0.78, 0.26], 0.17 * k, 0.04 * k), Math.PI / 2), { k: 0.05, d: 15, shine: 0.8, lumps: 0.5 });
  }),
  tile('spell-square', 0xe2c797, 0.1), ...Object.entries(SCHOOLS).map(([school, color]) => tile(`spell-square-${school}`, color)),
  one('spell-other', (F) => F.put(STAR, F.round(5, (c, s) => F.rod([0, 0, 0.1], [c * 0.34, s * 0.34, 0.1], 0.13, 0.05), Math.PI / 2), { d: 44, shine: 0.8 })),
  // A pebble with a cross cut into it, to shut the book.
  one('spellbook-shut', (F) => { const x = (s) => F.rod([-0.13, -0.13 * s, 0.15], [0.13, 0.13 * s, 0.15], 0.05); F.put(0xd8453c, [F.cut(F.cut(F.ball(0, 0, 0.02, 0.34, 0.32, 0.13), x(1), 0.02), x(-1), 0.02)], { d: 44, shine: 0.4 }); }),
];
