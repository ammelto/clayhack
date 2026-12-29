// What words are carved into when there is something to read: a slab of the floor, a gravestone, a scrap of paper, a page. Seen from the front, its middle at 0
// and its face at FACE. Its size follows game/reading.js: cols and rows are how much room the words take.
import { FACE, LOOKS, tabletShape } from '../../game/reading.js';
const EARTH = 0x8a6242, GOLD = 0xe6b542;

const MAKE = {
  // A slab as it was cut out of the floor, a little worn at the edge.
  slab: ({ sd, piece, g, w, h, look }) => g.add(piece(sd.box(0, 0, 0, w / 2, h / 2, FACE, 0.09), [-w / 2 - 0.1, -h / 2 - 0.1, -FACE - 0.05, w / 2 + 0.1, h / 2 + 0.1, FACE + 0.06], look.color, { detail: 15, floor: null, lumps: 0.6, dents: 1, seed: 9, material: { shine: look.shine || 0.2 } })),
  // Round on top, like the ones in the dungeon, with the earth heaped up at its foot.
  grave: ({ sd, op, piece, g, w, h, look }) => {
    const r = w * 0.3; g.add(piece(op.blend(0.05, sd.box(0, -r / 2, 0, w / 2, h / 2 - r / 2, FACE, 0.08), sd.ellipsoid(0, h / 2 - r, 0, w / 2, r, FACE)), [-w / 2 - 0.1, -h / 2 - 0.1, -FACE - 0.05, w / 2 + 0.1, h / 2 + 0.1, FACE + 0.06], look.color, { detail: 15, floor: null, lumps: 0.6, dents: 1, seed: 4 }));
    g.add(piece(sd.ellipsoid(0, -h / 2, 0.12, w * 0.62, 0.17, 0.26), [-w * 0.66, -h / 2 - 0.22, -0.2, w * 0.66, -h / 2 + 0.22, 0.44], EARTH, { detail: 16, floor: null, lumps: 2 }));
  },
  // A sheet rolled out thin, with one corner that will not lie flat.
  paper: ({ sd, op, piece, g, w, h, look }) => g.add(piece(op.blend(0.05, sd.box(0, 0, FACE / 2, w / 2, h / 2, FACE / 2, 0.035), sd.capsule([w / 2 - 0.2, -h / 2 + 0.03, FACE], [w / 2 - 0.03, -h / 2 + 0.2, FACE], 0.045)), [-w / 2 - 0.1, -h / 2 - 0.1, -0.06, w / 2 + 0.1, h / 2 + 0.1, FACE + 0.1], look.color, { detail: 16, floor: null, lumps: 0.35, dents: 0, seed: 3 })),
  // A long page between two rollers.
  page: ({ sd, op, piece, g, w, h, look }) => {
    g.add(piece(sd.box(0, 0, FACE / 2, w / 2 - 0.14, h / 2 - 0.08, FACE / 2, 0.03), [-w / 2, -h / 2, -0.06, w / 2, h / 2, FACE + 0.06], look.color, { detail: 14, floor: null, lumps: 0.3, dents: 0, seed: 6 }));
    for (const s of [-1, 1]) { const y = s * (h / 2 - 0.12); g.add(piece(sd.capsule([-w / 2 + 0.14, y, 0.1], [w / 2 - 0.14, y, 0.1], 0.1), [-w / 2, y - 0.14, -0.05, w / 2, y + 0.14, 0.26], look.color, { detail: 18, floor: null, lumps: 0.5, dents: 0 })); g.add(piece(op.union(...[-1, 1].map((x) => sd.ellipsoid(x * (w / 2 - 0.07), y, 0.1, 0.075, 0.085, 0.085))), [-w / 2 - 0.03, y - 0.13, -0.03, w / 2 + 0.03, y + 0.13, 0.24], look.trim, { detail: 22, floor: null, lumps: 0.4, dents: 0 })); }
  },
  // One page of a book, on its cover.
  book: ({ sd, piece, g, w, h, look }) => {
    g.add(piece(sd.box(0, 0, -0.02, w / 2, h / 2, 0.07, 0.06), [-w / 2 - 0.08, -h / 2 - 0.08, -0.14, w / 2 + 0.08, h / 2 + 0.08, 0.1], look.trim, { detail: 14, floor: null, lumps: 0.5, dents: 1 }));
    g.add(piece(sd.box(0, 0, FACE / 2, w / 2 - 0.12, h / 2 - 0.12, FACE / 2, 0.035), [-w / 2, -h / 2, -0.06, w / 2, h / 2, FACE + 0.06], look.color, { detail: 14, floor: null, lumps: 0.3, dents: 0, seed: 2 }));
  },
  // A slab between two pillars, as at Delphi.
  oracle: ({ sd, op, piece, g, w, h, look }) => {
    g.add(piece(sd.box(0, 0, 0, w / 2 - 0.12, h / 2 - 0.1, FACE, 0.05), [-w / 2, -h / 2, -FACE - 0.05, w / 2, h / 2, FACE + 0.06], look.color, { detail: 14, floor: null, lumps: 0.4, dents: 1, seed: 8 }));
    for (const s of [-1, 1]) { const x = s * (w / 2 - 0.13); g.add(piece(op.blend(0.03, sd.capsule([x, -h / 2 + 0.1, 0.06], [x, h / 2 - 0.1, 0.06], 0.1), sd.box(x, -h / 2 + 0.07, 0.06, 0.15, 0.06, 0.14, 0.04), sd.box(x, h / 2 - 0.07, 0.06, 0.15, 0.06, 0.14, 0.04)), [x - 0.2, -h / 2 - 0.05, -0.12, x + 0.2, h / 2 + 0.05, 0.26], look.trim, { detail: 18, floor: null, lumps: 0.6 })); g.add(piece(sd.ellipsoid(x, h / 2 - 0.07, 0.2, 0.06, 0.06, 0.05), [x - 0.1, h / 2 - 0.16, 0.1, x + 0.1, h / 2 + 0.02, 0.28], GOLD, { detail: 30, floor: null, lumps: 0.3, dents: 0, material: { shine: 0.9 } })); }
  },
};
export default Object.entries(LOOKS).map(([on, look]) => ({ name: `tablet-${on}`, make(kit, { cols, rows }) { const g = new kit.THREE.Group(), { w, h } = tabletShape(on, cols, rows); MAKE[look.shape]({ ...kit, g, w, h, look }); return g; } }));
