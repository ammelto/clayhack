// The spell book that stays open (src/view/spellbook.js): seen from above, its page towards us and the spine on the left. One unit is one square of
// the page. The top edge is y = 0, the left edge x = 0, and the page is at z = 0. Its size follows game/spells.js.
import { bookShape } from '../../game/spells.js';
import { sized } from '../form/prop.js';
const { PI, abs, min } = Math, LEATHER = 0x5b3f8c, SPINE = 0x4a3175, GOLD = 0xe9b040, PAPER = 0xf0dcb4, EDGE = 0xd9bd8a, STAR = 0xf0c34a, RED = 0xd1483f, METAL = { shine: 0.55 };
// What colour the squares are: one for each school, as NetHack calls them.
export const SCHOOLS = { attack: 0xc9483f, healing: 0x5fa553, divination: 0x4a7cc9, enchantment: 0xd873ac, clerical: 0xe0ad3a, escape: 0x3fa39c, matter: 0x9a6a41 };
const book = sized(2.4), small = sized(1), hung = { hung: true }, sizes = ({ cols = 4, rows = 3 }) => bookShape(cols, rows), star = (F, x, y, z, r, w) => F.round(5, (c, s) => F.point([x, y, z], [x + c * r, y + s * r, z], w, { side: [0, 0, 1], flat: 0.55, tip: 0.35 }), PI / 2);
// Leather folded over a board, and pressed down along the edge, so that a groove runs round it. The corners are held by caps of gold.
const cover = (F, x0, x1, H, z, thick, k) => { const x = (x0 + x1) / 2, w = (x1 - x0) / 2, h = H / 2; return F.worn(F.box(x, -h, z, w, h, thick, thick * 0.8), (p, q) => { const d = min(w - abs(p - x), h - abs(q + h)), e = 1 - ((d - 0.24 * k) / (0.09 * k)) ** 2; return e > 0 ? 0.045 * e * e : 0; }); };
const corners = (F, W, H, z, k) => F.put(GOLD, [0.2, H - 0.2].map((y, i) => { const s = i ? 1 : -1, a = 0.46 * k, X = W + 0.05, Y = -y - s * 0.25, p = [[X, Y], [X - a * 1.5, Y], [X, Y + s * a * 1.5]]; return F.sheet(s > 0 ? p : p.reverse(), { z, t: 0.17, rim: 0.12, bevel: 0.1, soft: 0.05 }); }), { ...METAL, k: 0.001, d: 17 });
const tile = (name, color, deep = 0.13) => small(name, (F) => F.put(color, F.cut(F.box(0, 0, 0.02, 0.46, 0.46, 0.09, 0.09), F.ball(0, 0, 0.21, 0.42, 0.42, deep), 0.06), { d: 26, shine: 0.12 }), hung);

export default [
  // The back board with the pages on it, and the spine with its bands.
  book('spellbook', (F, spec) => {
    const { width: W, height: H, k, left } = sizes(spec), mid = -H / 2, x0 = 0.4 * k, x1 = W - 0.24;
    F.put(LEATHER, F.box(W / 2, mid, -0.42, W / 2, H / 2, 0.15, 0.12), { d: 10, shine: 0.3 }); corners(F, W, H, -0.38, k);
    // The pages show at the sides, a few lines scored with a needle.
    F.put(PAPER, F.scored(F.box((x0 + x1) / 2, mid, -0.17, (x1 - x0) / 2, H / 2 - 0.24, 0.17, 0.07), (x, y, z) => z + 0.02, 0.09, 0.03, 0.3, (x, y, z) => (z < -0.05 ? 1 : 0)), { d: 12, shine: 0.1, paint: (x, y, z) => (z < -0.06 ? EDGE : PAPER) });
    F.put(SPINE, F.rod([0.2 * k, -0.22, -0.2], [0.2 * k, -H + 0.22, -0.2], 0.27 * k), { d: 13, shine: 0.3 }); F.put(GOLD, [0.16, 0.5, 0.84].map((t) => F.ring(0.2 * k, -H * t, -0.2, 0.26 * k, 0.07 * k)), { ...METAL, k: 0.001, d: 18 });
    const a = left + 0.02, b = left + 0.3 * k; F.put(RED, F.sheet([[a, 0.14], [b, 0.14], [b, -0.36 * k], [(a + b) / 2, -0.22 * k], [a, -0.36 * k]], { z: 0.03, t: 0.045, rim: 0.03, soft: 0.02 }), { d: 28 });      // a ribbon to find the page again
  }, hung),
  // The front board, shut: its outside is towards us, and it turns on the spine, at x = 0.
  book('spellbook-cover', (F, spec) => {
    const { width: W, height: H, k } = sizes(spec), x = W / 2 + 0.1, y = -H / 2, r = W * 0.27; F.put(LEATHER, cover(F, 0.2, W, H, 0.13, 0.12, k), { d: 11, shine: 0.3 }); corners(F, W, H, 0.17, k);
    F.put(GOLD, F.hoop(x, y, 0.27, r, 0.095 * k), { ...METAL, d: 13 }); F.put(STAR, star(F, x, y, 0.27, r * 0.86, 0.36 * k), { ...METAL, k: 0.08, d: 16 });
  }, hung),
  tile('spell-square', 0xe2c797, 0.1), ...Object.entries(SCHOOLS).map(([school, color]) => tile(`spell-square-${school}`, color)),
  small('spell-other', (F) => F.put(STAR, star(F, 0, 0, 0.1, 0.39, 0.17), { ...METAL, k: 0.05 }), hung),
  // A pebble with a cross cut into it, to shut the book.
  small('spellbook-shut', (F) => { const x = (s) => F.rod([-0.13, -0.13 * s, 0.15], [0.13, 0.13 * s, 0.15], 0.05); F.put(RED, F.cut(F.cut(F.ball(0, 0, 0.02, 0.34, 0.32, 0.13), x(1), 0.02), x(-1), 0.02), { d: 44, shine: 0.3 }); }, hung),
];
