// What words are carved into when there is something to read: a slab of the floor, a gravestone, a scrap of paper, a page. Seen from the front, its middle at 0
// and its face at FACE, which is left smooth: whatever a hand did to it is round the edge. Its size follows game/reading.js: cols and rows are how much room the words take.
import { FACE, LOOKS, tabletShape } from '../../game/reading.js';
import { luck, sized } from '../form/prop.js';
const { abs, max, min, round } = Math, EARTH = 0x8a6242, GOLD = 0xe9b040;
// Thumbs side by side along the edge of something w by h, from below it on the left round to below it on the right, or all the way.
const nibbled = (w, h, { foot = true, top = 1 } = {}) => { const out = [], along = (x0, y0, x1, y1) => { const n = max(2, round(Math.hypot(x1 - x0, y1 - y0) / 0.5)); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; out.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 0.02, 0.2 + 0.05 * luck(out.length), 0.022 + 0.022 * luck(out.length, 2)]); } }; along(-w / 2, -h / 2, -w / 2, (h / 2) * top); if (top === 1) along(-w / 2, h / 2, w / 2, h / 2); along(w / 2, (h / 2) * top, w / 2, -h / 2); if (foot) along(w / 2, -h / 2, -w / 2, -h / 2); return out; };

const MAKE = {
  // A slab as it was cut out of the floor, its edge patted down with a thumb.
  slab: (F, { w, h, look }) => F.put(look.color, F.thumbs(F.box(0, 0, 0, w / 2, h / 2, FACE, 0.09), nibbled(w, h)), { d: 16, shine: look.shine || 0.2 }),
  // Round on top, like the ones in the dungeon, with the earth pushed up against its foot.
  grave: (F, { w, h, look }) => {
    const r = w * 0.3; F.put(look.color, F.thumbs(F.form((x, y, z) => { const up = y - h / 2 + r, e = up > 0 ? (Math.hypot(x / (w / 2), up / r) - 1) * r * 0.8 : max(abs(x) - w / 2, -h / 2 - y), a = max(e + 0.06, 0), b = max(abs(z) - FACE + 0.06, 0); return Math.hypot(a, b) - 0.06 + min(max(e + 0.06, abs(z) - FACE + 0.06), 0); }, -w / 2, -h / 2, -FACE, w / 2, h / 2, FACE), nibbled(w, h, { foot: false, top: 0.4 })), { d: 16 });
    // The picture of it goes 0.12 past the stone on every side (view/reading.js), and the earth has to stay inside that.
    const y = -h / 2 + 0.07, end = w / 2 - 0.01; F.put(EARTH, F.thumbs(F.string([[-end, y - 0.06, 0.1, 0.1], [-w * 0.27, y - 0.01, 0.12, 0.16], [0, y + 0.01, 0.13, 0.175], [w * 0.28, y - 0.015, 0.12, 0.155], [end, y - 0.06, 0.1, 0.1]]), [-0.33, -0.11, 0.12, 0.34].map((x, i) => [x * w, y + 0.06 - (i % 2) * 0.05, 0.27, 0.16, 0.05])), { d: 19 });
  },
  // A sheet rolled out thin, with one corner that will not lie flat.
  paper: (F, { w, h, look }) => F.put(look.color, [F.box(0, 0, FACE / 2, w / 2, h / 2, FACE / 2, 0.035), F.coil([[w / 2 - 0.36, -h / 2 + 0.04, FACE], [w / 2 - 0.16, -h / 2 + 0.16, FACE + 0.02], [w / 2 - 0.04, -h / 2 + 0.36, FACE]], 0.055)], { k: 0.06, d: 17, shine: 0.1 }),
  // A long page between two rollers.
  page: (F, { w, h, look }) => {
    F.put(look.color, F.box(0, 0, FACE / 2, w / 2 - 0.14, h / 2 - 0.08, FACE / 2, 0.03), { d: 14, shine: 0.1 });
    for (const s of [-1, 1]) { const y = s * (h / 2 - 0.12); F.put(look.color, F.scored(F.rod([-w / 2 + 0.14, y, 0.1], [w / 2 - 0.14, y, 0.1], 0.11), (x, q, z) => Math.atan2(q - y, z - 0.1) / 2.1 + 0.3, 1, 0.025, 0.09), { d: 20, shine: 0.1 }); F.put(look.trim, F.both((x) => F.ball(x * (w / 2 - 0.07), y, 0.1, 0.095, 0.115, 0.115)), { k: 0.001, d: 24 }); }
  },
  // One page of a book, on its cover.
  book: (F, { w, h, look }) => { F.put(look.trim, F.box(0, 0, -0.02, w / 2, h / 2, 0.07, 0.06), { d: 14, shine: 0.3 }); F.put(look.color, F.box(0, 0, FACE / 2, w / 2 - 0.12, h / 2 - 0.12, FACE / 2, 0.035), { d: 14, shine: 0.1 }); },
  // A slab between two pillars, as at Delphi, each with the flutes drawn down it.
  oracle: (F, { w, h, look }) => {
    F.put(look.color, F.box(0, 0, 0, w / 2 - 0.12, h / 2 - 0.1, FACE, 0.05), { d: 14 });
    for (const s of [-1, 1]) { const x = s * (w / 2 - 0.13); F.put(look.trim, [F.drawn(F.rod([x, -h / 2 + 0.1, 0.06], [x, h / 2 - 0.1, 0.06], 0.115), 8, 0.025, { x, z: 0.06 }), [-1, 1].map((e) => F.box(x, e * (h / 2 - 0.07), 0.06, 0.16, 0.065, 0.15, 0.04))], { k: 0.03, d: 22 }); F.put(GOLD, F.ball(x, h / 2 - 0.07, 0.21, 0.065, 0.065, 0.05), { shine: 0.55, d: 30 }); }
  },
};
const one = sized(1.5);
export default Object.entries(LOOKS).map(([on, look]) => one(`tablet-${on}`, (F, { cols, rows }) => MAKE[look.shape](F, { ...tabletShape(on, cols, rows), look }), { hung: true }));
