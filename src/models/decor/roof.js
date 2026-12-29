// What is overhead in first person (view/rigs.js). The underside of each piece is at y = 0, a square wide, so that they join.
import { bench } from '../bodies/tools.js';
const one = (name, make, more) => ({ name, ...more, make(K) { const F = bench(K); make(F); return F.g; } }), roof = (name, make) => one(name, make, { tint: true, overhead: true });
export default [
  roof('roof-slab', (F) => F.put(0xf0e8e4, [F.box(0, 0.1, 0, 0.51, 0.1, 0.51, 0.05)], { d: 14, lumps: 1.2 })),
  // Dug, not built: it sags, and a drip or two has set.
  roof('roof-rock', (F) => F.put(0xf0e8e4, [F.box(0, 0.1, 0, 0.52, 0.09, 0.52, 0.05), F.ball(-0.2, 0.08, 0.16, 0.3, 0.13, 0.26), F.ball(0.24, 0.09, -0.18, 0.26, 0.15, 0.28), F.rod([0.2, 0.06, 0.24], [0.21, -0.12, 0.25], 0.09, 0.02), F.rod([-0.26, 0.06, -0.22], [-0.27, -0.07, -0.23], 0.08, 0.025)], { k: 0.09, d: 16, lumps: 2 })),
  one('roof-beam', (F) => F.put(0x8a5a36, [F.box(0, 0.01, 0, 0.1, 0.09, 0.53, 0.035)], { d: 20, lumps: 1 }), { overhead: true }),
];
