// The sides of hallways, and the land far below. Nothing here lies on a floor: patterns are part of the tile itself (bodies/marks.js).
import { bench } from '../bodies/tools.js';
const one = (name, make, more) => ({ name, ...more, make(K) { const F = bench(K); make(F); return F.g; } });
const bed = (name, make) => one(name, make, { bed: true });
export default [
  // Half a side of a hallway: as long as half a square, along x.
  one('kerb', (F) => F.put(0xf0e8e4, [F.ball(-0.13, 0.12, 0, 0.16, 0.27, 0.14), F.ball(0.1, 0.1, 0.01, 0.17, 0.32, 0.13), F.box(0, 0, 0, 0.25, 0.12, 0.12, 0.05)], { k: 0.05, lumps: 1.6, d: 22 }), { tint: true }),
  one('gutter', (F) => { F.put(0xf0e8e4, [F.box(0, -0.04, -0.13, 0.25, 0.1, 0.045, 0.03), F.box(0, -0.06, 0.13, 0.25, 0.07, 0.035, 0.025)], { k: 0.004, d: 26 }); F.put(0x3f7f94, [F.box(0, -0.1, 0, 0.25, 0.08, 0.12, 0.02)], { shine: 1, d: 22, lumps: 2 }); }, { tint: true }),
  // Far below, where nothing has been dug. Each is a couple of squares across, its top at about y = 0.
  bed('mound', (F) => F.put(0xffffff, [F.ball(0, -0.5, 0, 1.25, 0.62, 1.15), F.ball(0.7, -0.6, 0.6, 0.8, 0.5, 0.7), F.ball(-0.7, -0.62, -0.5, 0.8, 0.5, 0.8)], { k: 0.25, d: 7, lumps: 3 })),
  bed('spires', (F) => F.put(0xffffff, [F.ball(0, -0.75, 0, 1.3, 0.4, 1.2), F.rod([0, -0.6, 0], [0.08, 0.25, 0], 0.42, 0.07), F.rod([0.7, -0.6, 0.45], [0.8, -0.05, 0.5], 0.3, 0.06), F.rod([-0.65, -0.6, -0.4], [-0.78, 0.02, -0.42], 0.32, 0.06)], { k: 0.12, d: 8, lumps: 2 })),
  bed('cubes', (F) => F.put(0xffffff, [F.box(-0.5, -0.5, -0.4, 0.62, 0.5, 0.62, 0.1), F.box(0.6, -0.62, 0.3, 0.55, 0.5, 0.6, 0.1), F.at(F.box(0, 0, 0, 0.34, 0.34, 0.34, 0.08), [-0.35, 0.15, -0.3], { y: 0.5 })], { k: 0.02, d: 8 })),
  bed('puffs', (F) => F.put(0xffffff, [F.ball(0, -0.4, 0, 0.9, 0.5, 0.75), F.ball(0.75, -0.5, 0.2, 0.6, 0.38, 0.55), F.ball(-0.75, -0.5, -0.1, 0.65, 0.4, 0.55), F.ball(0.1, -0.5, 0.65, 0.6, 0.35, 0.5)], { k: 0.15, d: 7 })),
];
