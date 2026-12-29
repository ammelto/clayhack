// The sides of hallways, and the land far below. Nothing here lies on a floor: patterns are part of the tile itself (bodies/marks.js).
import { bench } from '../bodies/tools.js';
const one = (name, make, more) => ({ name, ...more, make(K) { const F = bench(K); make(F); return F.g; } });
const bed = (name, make) => one(name, make, { bed: true });

// The sides of hallways are one long roll of clay, cut where it is always the same: every piece ends in the same outline, so any two join.
//   (name)       half a side of a square, along x, its middle at the origin
//   (name)-end   the same, from x = 0 on, but it stops there, rounded off
//   (name)-out   round the outside of a bend, from the middle of the north side of a square to the middle of its east side
//   (name)-in    round the inside of one: the same, but round a square of rock
// A path is { b: the ground it covers, at(x, z) => [how far off the middle of the roll, how far along it], long, humps, cut }.
const ROUND = 0.3, LAP = 0.06;      // LAP: how far a piece reaches into the next, tapering, so that its own cut end is buried there
const line = (x0, x1, blunt) => ({ long: x1 - x0, humps: 1, b: [x0, 0, x1, 0], at: (x, z) => (blunt && x > x1 ? [Math.hypot(x - x1, z), x1 - x0] : [Math.abs(z), x - x0]), cut: (x) => Math.max(x0 - x, blunt ? -1 : x - x1) });
const bend = (o) => {
  const c = o - ROUND, arc = (ROUND * Math.PI) / 2, long = 2 * c + arc;      // straight, a quarter turn about (c, -c), straight
  return { long, humps: Math.round(long / 0.5), b: [0, -o, o, 0], cut: (x, z) => Math.max(-x, z), at: (x, z) => {
    const u = x - c, v = -z - c; if (u > 0 && v > 0) return [Math.abs(Math.hypot(u, v) - ROUND), c + ROUND * Math.atan2(u, v)];
    return v > u ? [Math.abs(v - ROUND), x] : [Math.abs(u - ROUND), long + z];
  } };
};
// Halfway between two humps the roll is always as thick and as high, and that is where it is cut.
const swell = (p, s) => (1 - Math.cos((s / p.long) * p.humps * Math.PI * 2)) / 2;
const over = (p, w, y0, y1) => [p.b[0] - w, y0, p.b[1] - w, p.b[2] + w, y1, p.b[3] + w];
const rounded = (d, y, w, y0, y1, r) => { const a = d - w + r, b = Math.abs(y - (y0 + y1) / 2) - (y1 - y0) / 2 + r; return Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) - r; };
const lapped = (d, cut) => Math.max(d + 0.3 * Math.max(0, cut), cut - LAP);
const ridge = (p, { wide = 0.1, foot = -0.2, top = 0.2, hump = 1 } = {}) => ({ b: over(p, wide + 0.025, foot, top + 0.07), f: (x, y, z) => { const [d, s] = p.at(x, z), h = hump * swell(p, s); return lapped(rounded(d, y, wide + 0.025 * h, foot, top + 0.07 * h, 0.09), p.cut(x, z)); } });
const trough = (p) => ({ b: over(p, 0.15, -0.2, 0.03), f: (x, y, z) => { const [d] = p.at(x, z); return lapped(Math.max(rounded(d, y, 0.15, -0.2, 0.03, 0.03), -rounded(d, y, 0.09, -0.1, 0.3, 0.02)), p.cut(x, z)); } });
const side = (name, make) => [['', line(-0.25, 0.25)], ['-end', line(0, 0.36, true)], ['-out', bend(0.62)], ['-in', bend(0.38)]].map(([part, path]) => one(name + part, (F) => make(F, path), { tint: true }));

export default [
  ...side('kerb', (F, path) => F.put(0xf0e8e4, [ridge(path)], { lumps: 0.5, d: 26 })),
  ...side('high-kerb', (F, path) => F.put(0xf0e8e4, [ridge(path, { top: 1.45 })], { lumps: 0.8, d: 22 })),      // the same, for whoever walks between them (view/rigs.js)
  ...side('gutter', (F, path) => { F.put(0xf0e8e4, [trough(path)], { lumps: 0.4, d: 30 }); F.put(0x3f7f94, [ridge(path, { wide: 0.1, foot: -0.16, top: -0.03, hump: 0 })], { shine: 1, d: 22, lumps: 0.6 }); }),
  // Far below, where nothing has been dug. Each is a couple of squares across, its top at about y = 0.
  bed('mound', (F) => F.put(0xffffff, [F.ball(0, -0.5, 0, 1.25, 0.62, 1.15), F.ball(0.7, -0.6, 0.6, 0.8, 0.5, 0.7), F.ball(-0.7, -0.62, -0.5, 0.8, 0.5, 0.8)], { k: 0.25, d: 7, lumps: 3 })),
  bed('spires', (F) => F.put(0xffffff, [F.ball(0, -0.75, 0, 1.3, 0.4, 1.2), F.rod([0, -0.6, 0], [0.08, 0.25, 0], 0.42, 0.07), F.rod([0.7, -0.6, 0.45], [0.8, -0.05, 0.5], 0.3, 0.06), F.rod([-0.65, -0.6, -0.4], [-0.78, 0.02, -0.42], 0.32, 0.06)], { k: 0.12, d: 8, lumps: 2 })),
  bed('cubes', (F) => F.put(0xffffff, [F.box(-0.5, -0.5, -0.4, 0.62, 0.5, 0.62, 0.1), F.box(0.6, -0.62, 0.3, 0.55, 0.5, 0.6, 0.1), F.at(F.box(0, 0, 0, 0.34, 0.34, 0.34, 0.08), [-0.35, 0.15, -0.3], { y: 0.5 })], { k: 0.02, d: 8 })),
  bed('puffs', (F) => F.put(0xffffff, [F.ball(0, -0.4, 0, 0.9, 0.5, 0.75), F.ball(0.75, -0.5, 0.2, 0.6, 0.38, 0.55), F.ball(-0.75, -0.5, -0.1, 0.65, 0.4, 0.55), F.ball(0.1, -0.5, 0.65, 0.6, 0.35, 0.5)], { k: 0.15, d: 7 })),
];
