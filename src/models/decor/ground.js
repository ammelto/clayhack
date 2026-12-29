// The clouds that the Planes hang over (view/slab.js). Nothing here lies on a floor: patterns are part of the tile itself (bodies/marks.js).
import { bench } from '../bodies/tools.js';
const bed = (name, make) => ({ name, bed: true, make(K) { const F = bench(K); make(F); return F.g; } });

export default [
  // A couple of squares across, its top at about y = 0.
  bed('puffs', (F) => F.put(0xffffff, [F.ball(0, -0.4, 0, 0.9, 0.5, 0.75), F.ball(0.75, -0.5, 0.2, 0.6, 0.38, 0.55), F.ball(-0.75, -0.5, -0.1, 0.65, 0.4, 0.55), F.ball(0.1, -0.5, 0.65, 0.6, 0.35, 0.5)], { k: 0.15, d: 7 })),
];
