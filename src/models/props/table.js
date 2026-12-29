// What the sculptors have left lying on their table, beside the slab the level is dug into (view/slab.js). The table is at y = 0.
import { bench } from '../bodies/tools.js';

const one = (name, make) => ({ name: `table-${name}`, make(K) { const F = bench(K); make(F); return F.g; } }), CREAM = 0xf6e8d0, RED = 0xc8503c;
export default [
  one('loop-tool', (F) => { F.put(0xb8844e, [F.rod([-1.5, 0.2, 0], [0.4, 0.2, 0], 0.15, 0.19), F.ball(-1.5, 0.2, 0, 0.17)], { k: 0.05, d: 18, lumps: 0.4, paint: (x) => (Math.abs(x + 1.1) < 0.07 || Math.abs(x + 0.9) < 0.04 ? RED : 0xb8844e) }); F.put(0x9a98a6, [F.rod([0.38, 0.2, 0], [0.72, 0.2, 0], 0.2, 0.15), F.coil([[0.7, 0.2, 0.05], [1.05, 0.2, 0.34], [1.5, 0.2, 0.26], [1.66, 0.2, 0], [1.5, 0.2, -0.26], [1.05, 0.2, -0.34], [0.7, 0.2, -0.05]], 0.045)], { k: 0.03, d: 24, shine: 1, lumps: 0.3 }); }),
  one('water-bowl', (F) => { F.put(0x4f86b8, [F.cut(F.ball(0, 0.5, 0, 1.15, 0.62, 1.15), F.ball(0, 0.92, 0, 1.0, 0.62, 1.0)), F.ring(0, 0.66, 0, 1.06, 0.09), F.disc(0, 0.04, 0, 0.6, 0.06)], { k: 0.05, d: 18, shine: 1, paint: (x, y) => (Math.abs(y - 0.4) < 0.06 ? CREAM : 0x4f86b8) }); F.put(0x9cc8d8, [F.disc(0, 0.5, 0, 0.97, 0.03, 0.02)], { d: 18, shine: 1 }); F.put(0xf0c860, [F.box(0.95, 0.78, 0.5, 0.36, 0.17, 0.26, 0.1)], { d: 26, lumps: 2.4 }); }),
  // A jar of glaze brushes and a wooden knife.
  one('brush-jar', (F) => {
    F.put(CREAM, [F.cut(F.cone(0, 0, 0, 0.5, 0.56, 1.05, 0.08), F.cone(0, 0.2, 0, 0.36, 0.42, 1.2, 0.05))], { d: 24, shine: 0.9, paint: (_, y) => (y > 0.62 && y < 0.84 ? 0x3f8f8a : CREAM) });
    for (const [x, z, lean, tip, tall] of [[-0.2, 0.1, -0.24, 0x4f7fc4, 2.1], [0.16, 0.18, 0.2, RED, 1.95], [0.02, -0.2, 0.04, 0xf0b83a, 2.3]]) { const top = [x + lean * tall, tall, z * 1.6]; F.put(0xb8844e, [F.rod([x, 0.25, z], top, 0.05, 0.06)], { d: 26, lumps: 0.4 }); F.put(tip, [F.ball(top[0] + lean * 0.12, top[1] + 0.14, top[2], 0.1, 0.19, 0.1)], { d: 32 }); }
  }),
  one('rolling-pin', (F) => { F.put(0xc99a62, [F.rod([-1.25, 0.32, 0], [1.25, 0.32, 0], 0.31)], { d: 16, lumps: 0.5 }); F.put(RED, F.both((s) => [F.rod([s * 1.5, 0.32, 0], [s * 1.72, 0.32, 0], 0.1), F.rod([s * 1.85, 0.32, 0], [s * 2.2, 0.32, 0], 0.15, 0.13)]), { k: 0.06, d: 24, shine: 0.7 }); }),
  // What is left of the block the slabs are cut from, on its board, and a pinch of it.
  one('lump', (F) => {
    F.put(0x8c5f3a, [F.box(0, 0.08, 0, 1.45, 0.08, 1.15, 0.05)], { d: 16, lumps: 0.5 }); F.put(0xb9785a, [F.cut(F.box(-0.12, 0.72, -0.05, 0.95, 0.6, 0.75, 0.22), F.at(F.box(0, 0, 0, 1.2, 0.5, 1.2, 0.02), [0.9, 1.45, 0], { z: -0.42 })), F.ball(1.05, 0.32, 0.6, 0.24, 0.19, 0.22)], { k: 0.03, d: 16, lumps: 1.6 });
  }),
  // The wire that cuts it, between two toggles.
  one('cutter', (F) => { F.put(0xb8844e, [F.rod([-1.1, 0.13, -0.32], [-1.1, 0.13, 0.32], 0.12), F.rod([0.9, 0.13, -0.05], [1.35, 0.13, 0.45], 0.12)], { k: 0.01, d: 24, lumps: 0.6 }); F.put(0xb9b7c4, [F.coil([[-1.1, 0.08, 0], [-0.6, 0.06, 0.35], [0, 0.06, 0.1], [0.45, 0.06, -0.3], [1.12, 0.08, 0.2]], 0.035)], { d: 30, shine: 1 }); }),
];
