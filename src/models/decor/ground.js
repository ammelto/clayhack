// Flat things: patterns on a floor, never more than a finger high, so nobody takes one for something to pick up or fall into.
// Hallway sides and the land far below are here too.
import { bench } from '../bodies/tools.js';
const one = (name, make, more) => ({ name, ...more, make(K) { const F = bench(K); make(F); return F.g; } });
const flat = (F, color, parts, o) => F.put(color, parts, { k: 0.006, d: 40, ...o });
const crack = (F) => [F.coil([[-0.44, -0.004, -0.1], [-0.2, -0.004, 0.04], [0.02, -0.004, -0.03], [0.2, -0.004, 0.14], [0.44, -0.004, 0.1]], 0.02, 0.018), F.coil([[0.02, -0.004, -0.03], [0.09, -0.004, -0.2], [0.05, -0.004, -0.44]], 0.018, 0.014), F.coil([[-0.2, -0.004, 0.04], [-0.24, -0.004, 0.24]], 0.016, 0.01)];
const bed = (name, make) => one(name, make, { bed: true });
export default [
  one('cracks', (F) => flat(F, 0x9a8470, crack(F))),
  one('embers', (F) => flat(F, 0xb8432a, crack(F)), { glow: [0], faint: true }),
  one('moss', (F) => flat(F, 0x7fa658, [F.ball(-0.24, 0.002, -0.22, 0.2, 0.026, 0.17), F.ball(-0.06, 0.002, -0.3, 0.15, 0.022, 0.11), F.ball(-0.33, 0.002, 0.02, 0.1, 0.022, 0.14), F.ball(0.12, 0.002, -0.34, 0.07, 0.018, 0.06), F.ball(-0.3, 0.002, 0.22, 0.05, 0.016, 0.05)], { k: 0.03, lumps: 2 })),
  one('flower', (F) => flat(F, 0xf0e8dc, [...F.round(5, (c, s) => F.ball(c * 0.17, 0, s * 0.17, 0.095, 0.016, 0.095), 0.3), F.ball(0, 0.004, 0, 0.055, 0.02, 0.055)], { k: 0.004 }), { tint: true }),
  one('ripple', (F) => flat(F, 0xc8a67c, [0.24, 0.42, 0.6, 0.78].map((r) => F.coil(F.many(9, (i) => { const a = (i / 8) * Math.PI / 2; return [[-0.45 + Math.cos(a) * r, 0, -0.45 + Math.sin(a) * r]]; }).filter(([x, , z]) => x < 0.44 && z < 0.44), 0.022)))),
  one('lozenge', (F) => flat(F, 0xf0e8dc, [F.at(F.cut(F.box(0, 0, 0, 0.22, 0.014, 0.22, 0.01), F.box(0, 0, 0, 0.14, 0.1, 0.14, 0.01), 0.006), [0, 0.002, 0], { y: Math.PI / 4 }), F.at(F.box(0, 0, 0, 0.06, 0.014, 0.06, 0.01), [0, 0.002, 0], { y: Math.PI / 4 })]), { tint: true }),
  one('corners', (F) => flat(F, 0xf0e8dc, F.both((a) => F.both((b) => [F.box(a * 0.27, 0, b * 0.38, 0.11, 0.014, 0.035, 0.01), F.box(a * 0.38, 0, b * 0.27, 0.035, 0.014, 0.11, 0.01)]))), { tint: true }),
  one('checker', (F) => flat(F, 0xf0e8dc, F.both((s) => F.box(s * 0.21, 0, s * 0.21, 0.17, 0.012, 0.17, 0.01))), { tint: true }),
  // Half a side of a hallway: as long as half a square, along x.
  one('kerb', (F) => F.put(0xf0e8e4, [F.ball(-0.13, 0.12, 0, 0.16, 0.27, 0.14), F.ball(0.1, 0.1, 0.01, 0.17, 0.32, 0.13), F.box(0, 0, 0, 0.25, 0.12, 0.12, 0.05)], { k: 0.05, lumps: 1.6, d: 22 }), { tint: true }),
  one('gutter', (F) => { F.put(0xf0e8e4, [F.box(0, -0.04, -0.13, 0.25, 0.1, 0.045, 0.03), F.box(0, -0.06, 0.13, 0.25, 0.07, 0.035, 0.025)], { k: 0.004, d: 26 }); F.put(0x3f7f94, [F.box(0, -0.1, 0, 0.25, 0.08, 0.12, 0.02)], { shine: 1, d: 22, lumps: 2 }); }, { tint: true }),
  // Far below, where nothing has been dug. Each is a couple of squares across, its top at about y = 0.
  bed('mound', (F) => F.put(0xffffff, [F.ball(0, -0.5, 0, 1.25, 0.62, 1.15), F.ball(0.7, -0.6, 0.6, 0.8, 0.5, 0.7), F.ball(-0.7, -0.62, -0.5, 0.8, 0.5, 0.8)], { k: 0.25, d: 7, lumps: 3 })),
  bed('spires', (F) => F.put(0xffffff, [F.ball(0, -0.75, 0, 1.3, 0.4, 1.2), F.rod([0, -0.6, 0], [0.08, 0.25, 0], 0.42, 0.07), F.rod([0.7, -0.6, 0.45], [0.8, -0.05, 0.5], 0.3, 0.06), F.rod([-0.65, -0.6, -0.4], [-0.78, 0.02, -0.42], 0.32, 0.06)], { k: 0.12, d: 8, lumps: 2 })),
  bed('cubes', (F) => F.put(0xffffff, [F.box(-0.5, -0.5, -0.4, 0.62, 0.5, 0.62, 0.1), F.box(0.6, -0.62, 0.3, 0.55, 0.5, 0.6, 0.1), F.at(F.box(0, 0, 0, 0.34, 0.34, 0.34, 0.08), [-0.35, 0.15, -0.3], { y: 0.5 })], { k: 0.02, d: 8 })),
  bed('puffs', (F) => F.put(0xffffff, [F.ball(0, -0.4, 0, 0.9, 0.5, 0.75), F.ball(0.75, -0.5, 0.2, 0.6, 0.38, 0.55), F.ball(-0.75, -0.5, -0.1, 0.65, 0.4, 0.55), F.ball(0.1, -0.5, 0.65, 0.6, 0.35, 0.5)], { k: 0.15, d: 7 })),
];
