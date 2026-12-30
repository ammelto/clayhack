// What stands in the sculptors' workshop round their table (src/view/shop.js says where). Sizes are those of the small slabs (view/tablet.js): one is 8 wide.
// Things stand at y = 0 and face +z. What hangs on a wall has the wall at z = 0 and its middle at x = 0.
import { bench } from '../bodies/tools.js';

const one = (name, make) => ({ name: `shop-${name}`, make(K) { const F = bench(K); make(F); return F.g; } });
const OAK = 0x9a6238, DARK = 0x6b4026, CREAM = 0xf2e6cf, IRON = 0x6a6472, STONE = 0x8f8894, WET = 0xb9785a, BRICK = 0xc8653f, BRICKS = [0xc8653f, 0xb9573a, 0xd27850], MORTAR = 0xe0b690, RED = 0xc8503c, TEAL = 0x3f9a92, BLUE = 0x4f7fc4, GOLD = 0xf0b83a;
const lit = (m, color, much) => { m.material.emissive.set(color); m.material.emissiveIntensity = much; m.name = 'ember'; return m; };

// A pot, thrown on the wheel: `side` is [height, how far out] from its foot to its rim. It is hollow, and as thick as `wall` everywhere.
function pot(F, x, y, z, side, colour, { band, d = 17, shine = 0.9, wall = 0.16, into } = {}) {
  const top = side.at(-1)[0], wide = Math.max(...side.map(([, r]) => r)), out = (h) => { let i = 1; while (i < side.length - 1 && side[i][0] < h) i++; const [a, p] = side[i - 1], [b, q] = side[i], t = Math.max(0, Math.min(1, (h - a) / (b - a))), s = t * t * (3 - 2 * t); return p + (q - p) * s; };
  const whole = { f: (px, py, pz) => { const h = py - y, r = Math.hypot(px - x, pz - z); const o = out(h); return Math.max((r - o) * 0.75, -h, h - top, Math.min((o - wall - r) * 0.75, h - wall)); }, b: [x - wide, y, z - wide, x + wide, y + top, z + wide] };
  return F.put(colour, [whole], { d, shine, lumps: 0.5, paint: band ? (_, h) => { for (const [a, b, c] of band) if (h - y > a && h - y < b) return c; return colour; } : null, into });
}
const VASE = [[0, 0.36], [0.55, 0.62], [1.15, 0.28], [1.5, 0.4]], JAR = [[0, 0.42], [0.5, 0.66], [0.95, 0.5], [1.1, 0.54]], BOWL = [[0, 0.3], [0.12, 0.34], [0.55, 0.78]], CUP = [[0, 0.28], [0.7, 0.36]], TALLER = [[0, 0.34], [0.9, 0.52], [1.7, 0.2], [2.05, 0.3]], POTTED = [[0, 0.4], [0.75, 0.62], [0.9, 0.66]];

// A board on two brackets, with what stands on it.
function board(F, half) { F.put(OAK, [F.box(0, -0.12, 0.85, half, 0.12, 0.85, 0.06)], { d: 9, lumps: 0.6 }); F.put(DARK, F.both((s) => [F.box(s * (half - 0.8), -0.75, 0.12, 0.13, 0.6, 0.12, 0.05), F.rod([s * (half - 0.8), -1.2, 0.18], [s * (half - 0.8), -0.28, 1.3], 0.11)]), { k: 0.08, d: 13 }); }

// What is seen in a window: how it glows, and the colour of each place in it.
const round = (x, y, x0, y0, r) => Math.hypot(x - x0, y - y0) < r, hills = (x) => -1.15 + 0.35 * Math.sin(x * 1.9), STARS = [[-1.4, 1.6], [-0.5, 1.1], [-1.2, 0.3], [0.2, 1.75], [-0.35, 0.05], [1.45, -0.1], [0.6, 0.2]];
const PANES = {
  '': [0x8a86b8, 0.45, (x, y) => (round(x, y, 0.95, 1.05, 0.42) ? 0xfff2c0 : y < hills(x) ? 0x4b5d86 : y < -0.2 ? 0xf0b0a0 : y < 0.6 ? 0xc0a4d8 : 0x8a9ade)],
  '-day': [0x9cc4e8, 0.6, (x, y) => (y < hills(x) ? 0x6fa062 : round(x, y, -0.7, 0.7, 0.42) || round(x, y, -0.25, 0.85, 0.5) || round(x, y, 0.25, 0.68, 0.38) ? 0xffffff : y < -0.2 ? 0xcfe8f6 : 0x8cc4ee)],
  '-dawn': [0xc08a90, 0.45, (x, y) => (y < hills(x) ? 0x4a4a78 : round(x, y, -0.9, -0.75, 0.45) ? 0xfff0b0 : y < -0.2 ? 0xffc494 : y < 0.7 ? 0xf0a4b4 : 0x9a94d0)],
  '-night': [0x26356c, 0.5, (x, y) => (round(x, y, 0.95, 1.05, 0.4) && !round(x, y, 1.15, 1.15, 0.34) || STARS.some(([a, b]) => round(x, y, a, b, 0.1)) ? 0xfff6d0 : y < hills(x) ? 0x10162e : y < -0.2 ? 0x2c3a72 : 0x1c2654)],
};
export default [
  // The kiln: a beehive of bricks with a chimney. Its mouth is open, and what is being fired stands in the glow.
  one('kiln', (F) => {
    F.put(STONE, [F.disc(0, 0.2, 0, 3.65, 0.2, 0.1), F.box(0, 0.16, 3.6, 1.7, 0.16, 0.9, 0.08)], { k: 0.1, d: 8 });
    const mouth = F.melt(0.08, F.box(0, 1.75, 2.3, 1.05, 0.95, 2.4, 0.05), { ...F.rod([0, 2.6, 0.9], [0, 2.6, 4.6], 1.06) });
    F.put(BRICK, [F.cut(F.melt(0.5, F.cone(0, 0.3, 0, 3.15, 3.0, 2.6, 0.2), F.ball(0, 2.8, 0, 3.02, 2.75, 3.02), F.cone(0, 4.7, 0, 1.25, 0.85, 4.1, 0.1)), mouth, 0.06)], { d: 9.5, lumps: 0.7, shine: 0.2, paint: (x, y, z) => {
      const r = Math.hypot(x, z); if (Math.abs(x) < 1.12 && z > 0 && r < 2.72 && y < 3.75) return 0x5a2418; const row = Math.floor(y / 0.52), high = y / 0.52 - row, round = r < 1.6 && y > 5 ? 10 : 18, a = (Math.atan2(x, z) / (2 * Math.PI)) * round + (row % 2) / 2, n = Math.floor(a), u = a - n; return high < 0.15 || u < 0.075 ? MORTAR : BRICKS[(((row * 5 + n * 7) % 3) + 3) % 3];
    } });
    F.put(CREAM, F.many(9, (i) => { const t = (i / 8) * Math.PI, x = -Math.cos(t) * 1.36, y = 2.55 + Math.sin(t) * 1.36; return F.at(F.box(0, 0, 0, 0.3, 0.21, 0.24, 0.08), [x, y, Math.sqrt(Math.max(0, 9.3 - x * x)) - 0.1 - Math.max(0, y - 2.8) * 0.3], { z: Math.PI - t }); }).concat(F.both((s) => [0.75, 1.3, 1.9].map((y) => F.box(s * 1.36, y, 2.72, 0.3, 0.25, 0.24, 0.08)))), { k: 0.02, d: 13, lumps: 0.8 });
    F.put(IRON, [F.ring(0, 5.55, 0, 1.18, 0.12), F.ring(0, 8.7, 0, 0.84, 0.15)], { d: 14, shine: 0.8 });
    lit(F.put(0xff9a3c, [F.box(0, 1.9, 0.45, 1.0, 1.35, 0.25, 0.2), F.ball(-0.5, 0.95, 1.2, 0.5, 0.22, 0.6), F.ball(0.45, 0.95, 1.4, 0.55, 0.2, 0.6)], { k: 0.3, d: 9, lumps: 2, paint: (_, y) => (y < 1.15 ? 0xd2380c : y < 1.9 ? 0xf0701c : 0x8a2408) }), 0xe03c06, 0.75);
    pot(F, -0.42, 1.02, 2.0, VASE.map(([h, r]) => [h * 0.9, r * 0.62]), 0x6a2814, { d: 18, shine: 0.2, wall: 0.13 }); pot(F, 0.42, 1.02, 2.15, JAR.map(([h, r]) => [h * 0.8, r * 0.62]), 0x7a3018, { d: 18, shine: 0.2, wall: 0.13 });
  }),
  // Its door, taken off and leaning on whatever is behind it.
  one('kiln-door', (F) => { F.put(IRON, [F.at(F.melt(0.05, F.box(0, 1.05, 0, 1.15, 1.05, 0.16, 0.06), F.keep(F.at(F.disc(0, 0, 0, 1.15, 0.16, 0.05), [0, 2.05, 0], { x: Math.PI / 2 }), F.box(0, 2.7, 0, 2, 0.7, 1))), [0, 0.05, 0.75], { x: -0.22 })], { d: 13, shine: 0.6 }); F.put(DARK, [F.coil([[-0.35, 1.5, 0.62], [-0.35, 1.55, 0.95], [0.35, 1.55, 0.95], [0.35, 1.5, 0.62]], 0.09)], { d: 18 }); }),
  one('logs', (F) => {
    const at = [[-1.05, 0.36], [-0.35, 0.36], [0.35, 0.36], [1.05, 0.36], [-0.7, 0.96], [0, 0.96], [0.7, 0.96], [-0.35, 1.56], [0.35, 1.56]]; at.forEach(([x, y], i) => F.put(i % 3 ? 0x7a4a2c : 0x8a5a38, [F.rod([x, y, 0.3], [x, y, 2.2 + (i % 4) * 0.12], 0.33, 0.3)], { d: 13, lumps: 1.4, paint: (px, py, z) => (z > 2.36 + (i % 4) * 0.12 ? (Math.hypot(px - x, py - y) % 0.13 < 0.05 ? 0xb98a58 : 0xdcb684) : i % 3 ? 0x7a4a2c : 0x8a5a38) }));
  }),
  // A kick wheel, with a pot half thrown on it.
  one('wheel', (F) => {
    F.put(OAK, [...F.both((s) => F.both((t) => F.rod([s * 1.75, 0, t * 1.45], [s * 1.6, 2.75, t * 1.3], 0.17, 0.16))), ...F.both((s) => [F.box(s * 1.66, 1.35, 0, 0.1, 0.13, 1.3, 0.05), F.box(0, 2.55, s * 1.3, 1.65, 0.2, 0.12, 0.05)]), F.box(0, 2.82, 0, 1.95, 0.13, 1.65, 0.08)], { k: 0.06, d: 10, lumps: 0.8 });
    F.put(STONE, [F.disc(0, 0.62, 0, 1.4, 0.2, 0.08)], { d: 11 }); F.put(IRON, [F.rod([0, 0.1, 0], [0, 3.1, 0], 0.13)], { d: 16, shine: 0.8 }); F.put(CREAM, [F.cut(F.cone(0, 2.92, 0, 1.3, 1.5, 0.62, 0.08), F.cone(0, 3.08, 0, 1.08, 1.3, 0.8, 0.05))], { d: 13, shine: 0.8 });
    F.put(IRON, [F.disc(0, 3.3, 0, 0.92, 0.07, 0.03)], { d: 16, shine: 0.9 }); pot(F, 0, 3.36, 0, [[0, 0.5], [0.45, 0.8], [1.05, 0.58], [1.3, 0.68]], WET, { d: 18, shine: 1 });
  }),
  one('stool', (F) => { F.put(RED, [F.disc(0, 2.12, 0, 0.92, 0.16, 0.12)], { d: 15, lumps: 0.8 }); F.put(OAK, [...F.round(3, (c, s) => F.rod([c * 0.92, 0, s * 0.92], [c * 0.5, 2.0, s * 0.5], 0.13)), F.ring(0, 0.85, 0, 0.73, 0.08)], { k: 0.05, d: 14 }); }),
  // Clay as it comes, in bags.
  one('bags', (F) => {
    const bag = (x, y, z, turn, c, stripe) => F.put(c, [F.at(F.box(0, 0, 0, 1.1, 0.42, 0.72, 0.34), [x, y, z], { y: turn }), F.at(F.ball(0, 0, 0, 0.2, 0.17, 0.24), [x + 1.14 * Math.cos(turn), y + 0.04, z - 1.14 * Math.sin(turn)])], { k: 0.12, d: 11, lumps: 2, paint: (px, _, pz) => (Math.abs((px - x) * Math.cos(turn) - (pz - z) * Math.sin(turn)) < 0.22 ? stripe : c) });
    bag(-0.65, 0.42, 0.1, 0.12, 0xd9c39c, RED); bag(1.7, 0.42, -0.05, -0.2, 0xcdb58c, BLUE); bag(0.5, 1.2, 0, 0.06, 0xe2cfaa, TEAL);
  }),
  // A block of clay under a damp cloth.
  one('block', (F) => { F.put(WET, [F.box(0, 0.8, 0, 1.0, 0.8, 0.8, 0.16)], { d: 11, lumps: 1.8 }); F.put(CREAM, [F.box(0, 1.6, 0, 1.08, 0.1, 0.88, 0.09), F.box(0.1, 1.2, 0.86, 0.75, 0.45, 0.07, 0.06), F.box(-1.06, 1.3, -0.05, 0.07, 0.36, 0.6, 0.06)], { k: 0.12, d: 12, lumps: 2, paint: (x) => (Math.abs(((x + 9) % 0.5) - 0.25) < 0.05 ? BLUE : CREAM) }); }),
  ...[['slip', WET, 0x8d97a8], ['glaze', TEAL, 0xb08a5a]].map(([name, wet, tin]) => one(`bucket-${name}`, (F) => {
    F.put(tin, [F.cut(F.cone(0, 0, 0, 0.78, 1.0, 1.6, 0.08), F.cone(0, 1.0, 0, 0.74, 0.86, 0.9, 0.03)), F.ring(0, 1.55, 0, 0.96, 0.08), F.ring(0, 0.45, 0, 0.84, 0.06)], { k: 0.04, d: 15, shine: 0.7 }); F.put(wet, [F.disc(0, 1.2, 0, 0.84, 0.08, 0.04)], { d: 13, shine: 1, lumps: 1.5 }); F.put(IRON, [F.coil([[-0.99, 1.5, 0], [-0.86, 1.35, 0.72], [0, 1.24, 1.12], [0.86, 1.35, 0.72], [0.99, 1.5, 0]], 0.05)], { d: 20 }); if (name === 'glaze') F.put(OAK, [F.rod([0.2, 0.9, -0.1], [0.75, 2.7, -0.5], 0.09)], { d: 16 });
  })),
  // Shelves on the wall: glazed, still to be glazed, and a mixture.
  one('shelf-glazed', (F) => { board(F, 4.4); pot(F, -3.5, 0, 0.85, VASE, BLUE, { band: [[0.7, 0.86, CREAM]] }); pot(F, -2.0, 0, 0.85, BOWL, TEAL); pot(F, -0.45, 0, 0.85, TALLER, GOLD, { band: [[0.2, 0.4, RED], [0.6, 0.7, RED]] }); pot(F, 1.05, 0, 0.85, JAR, 0xb65a78, { band: [[0.3, 0.42, CREAM], [0.6, 0.7, CREAM]] }); pot(F, 2.35, 0, 0.85, CUP, CREAM, { band: [[0.3, 0.45, BLUE]] }); pot(F, 3.5, 0, 0.85, VASE, 0x6a9a4c); }),
  one('shelf-raw', (F) => { board(F, 4.4); const C = 0xd9b08c, D = 0xcf9a74, E = 0xe6c8a4; pot(F, -3.55, 0, 0.85, JAR, C, { shine: 0.1 }); pot(F, -2.3, 0, 0.85, CUP, D, { shine: 0.1 }); pot(F, -1.4, 0, 0.85, CUP, D, { shine: 0.1 }); pot(F, 0.05, 0, 0.85, TALLER, E, { shine: 0.1 }); pot(F, 1.75, 0, 0.85, BOWL, C, { shine: 0.1 }); pot(F, 1.75, 0.35, 0.85, BOWL, D, { shine: 0.1 }); pot(F, 3.45, 0, 0.85, VASE, E, { shine: 0.1 }); }),
  // For the little figures, which are put on it by view/shop.js: one every 1.75.
  one('shelf-bare', (F) => board(F, 4.4)),
  // Tools on their pegs.
  one('tools', (F) => {
    F.put(0xb58a5a, [F.box(0, 0, 0.1, 2.9, 1.75, 0.1, 0.06)], { d: 9, lumps: 0.5 }); F.put(DARK, F.both((s) => [F.box(s * 2.9, 0, 0.14, 0.12, 1.85, 0.16, 0.05), F.box(0, s * 1.75, 0.14, 3.0, 0.12, 0.16, 0.05)]), { k: 0.03, d: 11 });
    F.put(IRON, F.many(5, (i) => F.rod([(i - 2) * 1.08, 1.12, 0.15], [(i - 2) * 1.08, 1.16, 0.48], 0.06)), { k: 0.01, d: 20 });
    F.put(0xc08a50, [F.rod([-2.16, 0.95, 0.36], [-2.16, -0.1, 0.36], 0.13, 0.15), F.rod([-1.08, 0.95, 0.36], [-1.08, -0.35, 0.36], 0.12, 0.09), F.rod([1.08, 0.95, 0.36], [1.08, 0.1, 0.36], 0.13, 0.14)], { k: 0.01, d: 16, lumps: 0.6 });
    F.put(0xb9b7c4, [F.coil([[-2.16, -0.15, 0.36], [-2.45, -0.5, 0.36], [-2.38, -0.95, 0.36], [-1.94, -0.95, 0.36], [-1.87, -0.5, 0.36], [-2.16, -0.15, 0.36]], 0.06), F.box(1.08, -0.5, 0.36, 0.3, 0.55, 0.05, 0.04)], { k: 0.01, d: 18, shine: 0.9 });
    F.put(CREAM, [F.ball(-1.08, -0.6, 0.36, 0.13, 0.34, 0.12)], { d: 18 }); F.put(RED, [F.box(0, 0.3, 0.36, 0.33, 0.72, 0.09, 0.08)], { d: 15, lumps: 0.6 }); F.put(OAK, [F.at(F.ring(0, 0, 0, 0.42, 0.09), [2.16, 0.62, 0.36], { x: Math.PI / 2 }), F.rod([2.16, 0.2, 0.36], [2.16, -0.9, 0.36], 0.12)], { k: 0.05, d: 16 });
  }),
  // A window, and what there is in it: the evening, or another time of day (view/daylight.js).
  ...Object.entries(PANES).map(([when, [glow, much, sky]]) => one(`window${when}`, (F) => {
    lit(F.put(0x9fb8e8, [F.box(0, 0, 0.05, 1.9, 2.1, 0.05, 0.02)], { d: when === '-night' ? 34 : 16, lumps: 0.3, paint: sky }), glow, much);
    F.put(CREAM, [...F.both((s) => [F.box(s * 1.95, 0, 0.16, 0.2, 2.3, 0.2, 0.07), F.box(0, s * 2.15, 0.16, 2.1, 0.2, 0.2, 0.07)]), F.box(0, 0, 0.14, 0.09, 2.1, 0.12, 0.04), F.box(0, 0.1, 0.14, 1.9, 0.09, 0.12, 0.04), F.box(0, -2.4, 0.4, 2.4, 0.12, 0.42, 0.06)], { k: 0.04, d: 10 });
    pot(F, 1.2, -2.28, 0.45, POTTED.map(([h, r]) => [h * 0.7, r * 0.6]), BRICK, { d: 18, shine: 0.2, wall: 0.12 }); F.put(0x5c9c4c, [...F.round(6, (c, s) => F.ball(1.2 + c * 0.3, -1.35 + 0.1 * s, 0.45 + s * 0.2, 0.24, 0.3, 0.22)), F.ball(1.2, -1.1, 0.45, 0.26, 0.34, 0.24)], { k: 0.05, d: 16, lumps: 2 });
  })),
  one('door', (F) => {
    F.put(DARK, [...F.both((s) => F.box(s * 2.25, 4.1, 0.15, 0.25, 4.1, 0.25, 0.08)), F.box(0, 8.35, 0.15, 2.6, 0.28, 0.28, 0.08)], { k: 0.05, d: 8 }); F.put(TEAL, [F.box(0, 4.05, 0.08, 2.05, 4.05, 0.1, 0.04), F.box(0, 1.6, 0.2, 1.9, 0.25, 0.08, 0.05), F.box(0, 6.6, 0.2, 1.9, 0.25, 0.08, 0.05)], { k: 0.03, d: 9, lumps: 0.6, paint: (x, _, z) => (z < 0.22 && ((x + 9) % 0.82) < 0.1 ? 0x2c6f6a : TEAL) }); F.put(GOLD, [F.ball(1.55, 4.0, 0.42, 0.2)], { d: 18, shine: 1 });
  }),
  // An apron and a hat, on pegs.
  one('apron', (F) => {
    F.put(OAK, [F.box(0, 1.7, 0.08, 1.7, 0.18, 0.08, 0.05), ...F.many(3, (i) => F.rod([(i - 1) * 1.2, 1.7, 0.1], [(i - 1) * 1.2, 1.78, 0.5], 0.09))], { k: 0.04, d: 14 }); F.put(BLUE, [F.at(F.sheet([[-0.34, 1.5], [0.34, 1.5], [0.42, 0.75], [0.85, 0.5], [0.95, -1.5], [-0.95, -1.5], [-0.85, 0.5], [-0.42, 0.75]], 0.07, 0.07), [-1.0, 0, 0.32]), F.coil([[-1.3, 1.45, 0.34], [-1.2, 1.86, 0.4], [-0.8, 1.86, 0.4], [-0.7, 1.45, 0.34]], 0.05), F.box(-1.0, -0.25, 0.44, 0.5, 0.34, 0.06, 0.05)], { k: 0.04, d: 15, lumps: 2 });
    F.put(GOLD, [F.at(F.disc(0, 0, 0, 0.85, 0.07, 0.05), [1.2, 1.25, 0.42], { x: 1.35 }), F.ball(1.2, 1.28, 0.55, 0.46, 0.46, 0.34)], { k: 0.08, d: 16, lumps: 1.2 });
  }),
  // The sculptors' broom.
  one('broom', (F) => { F.put(OAK, [F.rod([0, 1.2, 0.95], [0.1, 5.6, 0.2], 0.1)], { d: 13 }); F.put(GOLD, [F.at(F.cone(0, 0, 0, 0.75, 0.24, 1.35, 0.08), [0, 0, 1.0], { x: -0.12 })], { d: 14, lumps: 2.4 }); F.put(RED, [F.ring(0, 1.02, 0.92, 0.36, 0.08)], { d: 18 }); }),
];
