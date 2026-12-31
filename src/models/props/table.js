// What the sculptors have left lying on their table, beside the slab the level is dug into (view/slab.js). The table is at y = 0.
// This is the real world: plain things out of a studio, that have been used.
import { glazed, sized } from '../form/prop.js';

const make = sized(2.6), one = (name, f) => make(`table-${name}`, f), { PI, sin } = Math, CREAM = 0xf6e8d0, RED = 0xc8503c, WOOD = 0xb8844e, STEEL = 0x9a98a6, WET = 0xb9785a, METAL = { shine: 0.6 };
export default [
  // Its handle is turned, with two lines cut round it, and the wire comes out of a collar.
  one('loop-tool', (F) => { F.put(WOOD, F.worn(F.string([[-1.55, 0.2, 0, 0.14], [-1.3, 0.2, 0, 0.19], [-0.8, 0.2, 0, 0.16], [-0.1, 0.2, 0, 0.2], [0.4, 0.2, 0, 0.15]]), (x) => { let d = 0; for (const a of [-1.12, -0.92]) d = Math.max(d, 1 - ((x - a) / 0.05) ** 2); return d * 0.035; }), { d: 20, shine: 0.3, paint: (x) => (x > -1.1 && x < -0.94 ? RED : WOOD) }); F.put(STEEL, [F.rod([0.36, 0.2, 0], [0.74, 0.2, 0], 0.19, 0.13), F.coil([[0.7, 0.2, 0.05], [1.02, 0.2, 0.32], [1.42, 0.2, 0.3], [1.64, 0.2, 0], [1.42, 0.2, -0.3], [1.02, 0.2, -0.32], [0.7, 0.2, -0.05]], 0.062)], { k: 0.05, d: 24, ...METAL }); }),
  one('water-bowl', (F) => { const side = [[0, 0.56], [0.1, 0.6], [0.45, 1.02], [0.8, 1.15]]; F.put(0x4f86b8, F.pot(side, { wall: 0.14, rings: 0.2, deep: 0.03 }), { d: 17, shine: 0.7, paint: glazed(0x4f86b8, { bands: [[0.42, 0.56, CREAM]], foot: 0.1 }) }); F.put(0x9cc8d8, F.disc(0, 0.52, 0, 0.96, 0.05, 0.03), { d: 15, shine: 0.9 });
    F.put(0xf0c860, F.thumbs(F.at(F.box(0, 0, 0, 0.38, 0.17, 0.27, 0.13), [0.93, 0.83, 0.5], { y: -0.5, z: -0.12 }), [[0.93, 1.03, 0.5, 0.26, 0.08]]), { d: 24 }); }),
  // A jar of glaze brushes.
  one('brush-jar', (F) => {
    F.put(CREAM, F.pot([[0, 0.47], [0.5, 0.52], [1.05, 0.56]], { wall: 0.13, rings: 0.21 }), { d: 22, shine: 0.6, paint: glazed(CREAM, { bands: [[0.6, 0.84, 0x3f8f8a]] }) });
    for (const [x, z, lean, tip, tall] of [[-0.18, 0.1, -0.24, 0x4f7fc4, 2.0], [0.15, 0.17, 0.2, RED, 1.85], [0.02, -0.18, 0.04, 0xf0b83a, 2.2]]) { const at = (t, dz = 0) => [x + lean * t, t, z * (1 + 0.6 * (t / tall)) + dz]; F.put(WOOD, F.rod(at(0.18), at(tall - 0.1), 0.055, 0.07), { d: 24 }); F.put(STEEL, F.rod(at(tall - 0.16), at(tall + 0.04), 0.09, 0.1), { d: 30, ...METAL }); F.put(tip, F.string([[...at(tall + 0.04), 0.09], [...at(tall + 0.16), 0.125], [...at(tall + 0.38), 0.03]]), { d: 32 }); }
  }),
  one('rolling-pin', (F) => { F.put(0xc99a62, F.string([[-1.28, 0.32, 0, 0.27], [-1.15, 0.32, 0, 0.315], [0, 0.32, 0, 0.32], [1.15, 0.32, 0, 0.315], [1.28, 0.32, 0, 0.27]]), { d: 16, shine: 0.3 }); F.put(RED, F.both((s) => F.string([[s * 1.45, 0.32, 0, 0.1], [s * 1.62, 0.32, 0, 0.1], [s * 1.86, 0.32, 0, 0.16], [s * 2.14, 0.32, 0, 0.14], [s * 2.22, 0.32, 0, 0.09]])), { d: 24, shine: 0.5 }); }),
  // What is left of the block the slabs are cut from, on its board: the wire went through it at a slant and left its lines. Beside it is a pinch of it.
  one('lump', (F) => {
    F.put(0x8c5f3a, F.scored(F.box(0, 0.08, 0, 1.45, 0.08, 1.15, 0.05), (x, y, z) => z, 0.77, 0.04, 0.05), { d: 14 });
    const over = (x, y) => (y - 1.28 + 0.44 * (x - 0.1)) * 0.915, half = F.form((x, y) => over(x, y), -1.4, 0, -1.2, 1.4, 1.6, 1.2), body = F.keep(F.box(-0.12, 0.74, -0.05, 0.95, 0.62, 0.75, 0.16), half, 0.05);
    F.put(WET, F.scored(body, (x, y, z) => z + 0.05 * sin(x * 4), 0.16, 0.025, 0.4, (x, y) => (over(x, y) > -0.05 ? 1 : 0)), { d: 17, shine: 0.3 }); F.put(WET, F.thumbs(F.ball(1.05, 0.33, 0.62, 0.25, 0.18, 0.22), [[1.05, 0.54, 0.62, 0.2, 0.09]]), { d: 24, shine: 0.3 });
  }),
  // The wire that cuts it, between two toggles, each with a groove where it is tied on.
  one('cutter', (F) => {
    const toggle = (x, z, turn) => F.at(F.string([[0, 0, -0.34, 0.1], [0, 0, -0.2, 0.135], [0, 0, 0, 0.085], [0, 0, 0.2, 0.135], [0, 0, 0.34, 0.1]]), [x, 0.135, z], { y: turn }); F.put(WOOD, [toggle(-1.1, 0, 0), toggle(1.14, 0.2, PI / 4)], { k: 0.001, d: 26, shine: 0.3 });
    F.put(STEEL, [F.coil([[-1.1, 0.1, 0], [-0.6, 0.055, 0.35], [0, 0.055, 0.1], [0.45, 0.055, -0.3], [1.14, 0.1, 0.2]], 0.05), F.at(F.ring(0, 0, 0, 0.09, 0.045), [-1.1, 0.135, 0], { x: PI / 2 }), F.at(F.ring(0, 0, 0, 0.09, 0.045), [1.14, 0.135, 0.2], { x: PI / 2, y: PI / 4 })], { d: 30, ...METAL });
  }),
  // What the loop took off: curls of clay, and crumbs of it.
  one('scraps', (F) => {
    F.put(WET, [F.coil([[-0.75, 0.07, 0.25], [-0.4, 0.1, -0.02], [-0.05, 0.24, 0.08], [0, 0.12, 0.34], [-0.26, 0.07, 0.36]], 0.085, 0.05), F.coil([[0.2, 0.06, -0.55], [0.55, 0.08, -0.42], [0.8, 0.22, -0.12], [0.62, 0.3, 0.06], [0.45, 0.14, -0.06]], 0.09, 0.05), F.coil([[0.45, 0.06, 0.62], [0.75, 0.09, 0.56], [0.98, 0.07, 0.72]], 0.075, 0.045)], { k: 0.01, d: 26, shine: 0.3 });
    F.put(WET, [[-0.55, -0.4, 0.09], [-0.25, -0.52, 0.06], [0.2, 0.75, 0.07], [1.08, 0.2, 0.06], [-0.92, -0.1, 0.055]].map(([x, z, r]) => F.ball(x, r * 0.75, z, r, r * 0.8, r)), { d: 30, shine: 0.3 });
  }),
  // It has wiped clay off, and nobody has washed it since.
  one('sponge', (F) => { const holes = [[-0.4, 0.5, 0.1], [0.05, 0.53, -0.2], [0.42, 0.49, 0.08], [0.1, 0.53, 0.25], [-0.2, 0.52, -0.32], [0.62, 0.4, -0.2], [-0.62, 0.38, -0.12]]; F.put(0xe9b95a, F.thumbs(F.at(F.box(0, 0.26, 0, 0.78, 0.25, 0.5, 0.2), [0, 0, 0], { y: 0.05 }), holes.map(([x, y, z], i) => [x, y, z, 0.09 + 0.02 * (i % 3), 0.07])), { d: 26, shine: 0.1, paint: (x, y, z) => (x + 0.3 * sin(z * 5) > 0.28 && y > 0.2 ? WET : 0xe9b95a) }); }),
];
