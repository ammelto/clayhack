// What the sculptors have left lying on their table, beside the slab the level is dug into (view/slab.js). The table is at y = 0.
import { bench } from '../bodies/tools.js';

const one = (name, make) => ({ name: `table-${name}`, make(K) { const F = bench(K); make(F); return F.g; } }), CREAM = 0xf6e8d0, RED = 0xc8503c;
export default [
  one('loop-tool', (F) => { F.put(0xb8844e, [F.rod([-1.5, 0.2, 0], [0.4, 0.2, 0], 0.15, 0.19), F.ball(-1.5, 0.2, 0, 0.17)], { k: 0.05, d: 18, lumps: 0.4, paint: (x) => (Math.abs(x + 1.1) < 0.07 || Math.abs(x + 0.9) < 0.04 ? RED : 0xb8844e) }); F.put(0x9a98a6, [F.rod([0.38, 0.2, 0], [0.72, 0.2, 0], 0.2, 0.15), F.coil([[0.7, 0.2, 0.05], [1.05, 0.2, 0.34], [1.5, 0.2, 0.26], [1.66, 0.2, 0], [1.5, 0.2, -0.26], [1.05, 0.2, -0.34], [0.7, 0.2, -0.05]], 0.045)], { k: 0.03, d: 24, shine: 1, lumps: 0.3 }); }),
  one('water-bowl', (F) => { F.put(0x4f86b8, [F.cut(F.ball(0, 0.5, 0, 1.15, 0.62, 1.15), F.ball(0, 0.92, 0, 1.0, 0.62, 1.0)), F.ring(0, 0.66, 0, 1.06, 0.09), F.disc(0, 0.04, 0, 0.6, 0.06)], { k: 0.05, d: 18, shine: 1, paint: (x, y) => (Math.abs(y - 0.4) < 0.06 ? CREAM : 0x4f86b8) }); F.put(0x9cc8d8, [F.disc(0, 0.5, 0, 0.97, 0.03, 0.02)], { d: 18, shine: 1 }); F.put(0xf0c860, [F.box(0.95, 0.78, 0.5, 0.36, 0.17, 0.26, 0.1)], { d: 26, lumps: 2.4 }); }),
];
