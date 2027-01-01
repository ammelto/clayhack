// What stands in the sculptors' workshop round their table (src/view/shop.js says where). Sizes are those of the small slabs (view/tablet.js): one is 8 wide.
// Things stand at y = 0 and face +z. What hangs on a wall has the wall at z = 0 and its middle at x = 0.
//
// This is the real world: plain things that do their work, and that somebody has worn smooth. What is thrown shows the lines of the fingers, what is built shows its joints, and that is all there is on them.
import { glazed, sized } from '../form/prop.js';

const { PI, abs, atan2, cos, floor, hypot, max, sin } = Math, make = sized(4.5), one = (name, f, o) => make(`shop-${name}`, f, o), HUNG = { hung: true };
const OAK = 0x9a6238, DARK = 0x6b4026, CREAM = 0xf2e6cf, IRON = 0x6a6472, STONE = 0x8f8894, WET = 0xb9785a, BRICK = 0xc8653f, BRICKS = [0xc8653f, 0xb9573a, 0xd27850], RED = 0xc8503c, TEAL = 0x3f9a92, BLUE = 0x4f7fc4, GOLD = 0xf0b83a, METAL = { shine: 0.6 };
const saw = (v) => ((v % 1) + 1) % 1, finger = (v) => { const t = 2 * saw(v) - 1; return 1 - t * t; };      // finger: how deep, for fingers side by side

const VASE = [[0, 0.36], [0.55, 0.62], [1.15, 0.28], [1.5, 0.4]], JAR = [[0, 0.42], [0.5, 0.66], [0.95, 0.5], [1.1, 0.54]], BOWL = [[0, 0.3], [0.12, 0.34], [0.55, 0.78]], CUP = [[0, 0.28], [0.7, 0.36]], TALLER = [[0, 0.34], [0.9, 0.52], [1.7, 0.2], [2.05, 0.3]], POTTED = [[0, 0.4], [0.75, 0.62], [0.9, 0.66]];
// A pot that stands at x, y, z: glazed, with its foot left bare, or, without `shine`, as it came off the wheel.
const pot = (F, x, y, z, side, colour, { band, d = 16, shine = 0.65, wall = 0.16, rings = 0.19 } = {}) => F.put(colour, F.pot(side, { x, y, z, wall, rings }), { d, shine, ...(shine > 0.3 && { paint: glazed(colour, { x, y, z, bands: band }) }) });
// Planks: grooves where one board ends and the next begins.
const planks = (F, bit, along, wide, from = 0) => F.scored(bit, (x, y, z) => along(x, y, z) - from, wide, 0.05, 0.07);

// A board on two brackets, with what stands on it.
function board(F, half) { F.put(OAK, F.box(0, -0.12, 0.85, half, 0.12, 0.85, 0.07), { d: 9, shine: 0.2 }); F.put(DARK, F.both((s) => [F.box(s * (half - 0.8), -0.76, 0.12, 0.15, 0.6, 0.12, 0.06), F.coil([[s * (half - 0.8), -1.2, 0.18], [s * (half - 0.8), -0.95, 0.85], [s * (half - 0.8), -0.3, 1.35]], 0.13)]), { k: 0.1, d: 12 }); }

// What is seen in a window: how it glows, and the colour of each place in it.
const round = (x, y, x0, y0, r) => hypot(x - x0, y - y0) < r, hills = (x) => -1.15 + 0.35 * sin(x * 1.9), STARS = [[-1.4, 1.6], [-0.5, 1.1], [-1.2, 0.3], [0.2, 1.75], [-0.35, 0.05], [1.45, -0.1], [0.6, 0.2]];
const PANES = {
  '': [0x8a86b8, 0.45, (x, y) => (round(x, y, 0.95, 1.05, 0.42) ? 0xfff2c0 : y < hills(x) ? 0x4b5d86 : y < -0.2 ? 0xf0b0a0 : y < 0.6 ? 0xc0a4d8 : 0x8a9ade)],
  '-day': [0x9cc4e8, 0.6, (x, y) => (y < hills(x) ? 0x6fa062 : round(x, y, -0.7, 0.7, 0.42) || round(x, y, -0.25, 0.85, 0.5) || round(x, y, 0.25, 0.68, 0.38) ? 0xffffff : y < -0.2 ? 0xcfe8f6 : 0x8cc4ee)],
  '-dawn': [0xc08a90, 0.45, (x, y) => (y < hills(x) ? 0x4a4a78 : round(x, y, -0.9, -0.75, 0.45) ? 0xfff0b0 : y < -0.2 ? 0xffc494 : y < 0.7 ? 0xf0a4b4 : 0x9a94d0)],
  '-night': [0x26356c, 0.5, (x, y) => (round(x, y, 0.95, 1.05, 0.4) && !round(x, y, 1.15, 1.15, 0.34) || STARS.some(([a, b]) => round(x, y, a, b, 0.1)) ? 0xfff6d0 : y < hills(x) ? 0x10162e : y < -0.2 ? 0x2c3a72 : 0x1c2654)],
};
export default [
  // The kiln: a beehive of bricks with a chimney. Its mouth is open, and what is being fired stands in the glow.
  one('kiln', (F) => {
    F.put(STONE, F.wall(F.melt(0.1, F.disc(0, 0.2, 0, 3.65, 0.2, 0.12), F.box(0, 0.16, 3.6, 1.7, 0.16, 0.9, 0.1)), 3.6, 16, { h: 4, edge: 0.14, deep: 0.07, from: -2 }), { d: 8 });
    const ROW = 0.54, mouth = F.melt(0.08, F.box(0, 1.75, 2.3, 1.05, 0.95, 2.4, 0.05), F.rod([0, 2.6, 0.9], [0, 2.6, 4.6], 1.06)), laid = (bit, R, n) => F.wall(bit, R, n, { h: ROW, edge: 0.11, deep: 0.065 });
    F.put(BRICK, [F.cut(laid(F.melt(0.5, F.cone(0, 0.3, 0, 3.15, 3.0, 2.6, 0.2), F.ball(0, 2.8, 0, 3.02, 2.75, 3.02)), 3.05, 18), mouth, 0.08), laid(F.cone(0, 4.9, 0, 1.2, 0.85, 3.9, 0.12), 1, 8)], { k: 0.16, d: 10, shine: 0.15, paint: (x, y, z) => {
      const r = hypot(x, z); if (abs(x) < 1.12 && z > 0 && r < 2.72 && y < 3.75) return 0x5a2418; const row = floor(y / ROW), n = floor((atan2(x, z) / (2 * PI)) * (r < 1.5 && y > 5 ? 8 : 18) + (row & 1) / 2); return BRICKS[(((row * 5 + n * 7) % 3) + 3) % 3];
    } });
    // The arch round the mouth is one thick band of clay, with the joints between its stones pressed into it. The one at the top holds the others.
    const band = F.form((x, y, z) => { const r = y > 2.55 ? hypot(x, y - 2.55) : abs(x), d = max(abs(r - 1.36) - 0.3, 0.3 - y), e = d + 0.1, f = max(z - 3.08, 1.6 - z); return hypot(max(e, 0), max(f, 0)) - 0.1 + Math.min(max(e, f), 0); }, -1.66, 0.3, 1.5, 1.66, 4.21, 3.18), stone = (x, y) => (y > 2.55 ? atan2(y - 2.55, abs(x)) / (PI / 9) : (y - 2.55) / 0.56);
    F.put(CREAM, F.worn(band, (x, y) => { const v = stone(x, y), q = 1 - (abs(v - Math.round(v)) / 0.13) ** 2; return q > 0 ? 0.075 * q * q : 0; }), { d: 14 });
    F.put(IRON, [F.ring(0, 5.55, 0, 1.16, 0.13), F.ring(0, 8.7, 0, 0.82, 0.17)], { d: 12, ...METAL });
    F.put(0xff9a3c, [F.box(0, 1.9, 0.45, 1.0, 1.35, 0.25, 0.2), F.ball(-0.5, 0.95, 1.2, 0.5, 0.22, 0.6), F.ball(0.45, 0.95, 1.4, 0.55, 0.2, 0.6)], { k: 0.3, d: 9, glow: [0xe03c06, 0.75], paint: (_, y) => (y < 1.15 ? 0xd2380c : y < 1.9 ? 0xf0701c : 0x8a2408) });
    for (const [x, z, side, c] of [[-0.42, 2.0, VASE.map(([h, r]) => [h * 0.9, r * 0.62]), 0x6a2814], [0.42, 2.15, JAR.map(([h, r]) => [h * 0.8, r * 0.62]), 0x7a3018]]) pot(F, x, 1.02, z, side, c, { shine: 0.2, wall: 0.13, rings: 0 });
  }),
  // The shelf in the kiln, on which everything stands that is fired, with the wash on it that keeps the glaze from sticking, and where some of it has stuck all the same. It is on three props. The camera comes very close to it (view/ending.js). y = 0 is its top, and z = 0 its front.
  one('kiln-shelf', (F) => {
    const wash = (x, z) => sin(x * 7.1 + 2 * sin(z * 5.3)) + sin(z * 8.7 - 1.5 * sin(x * 6.1)); F.put(CREAM, F.worn(F.box(0, -0.045, -0.78, 1.0, 0.045, 0.78, 0.018), (x, y, z) => (y > -0.02 ? 0.004 * max(0, wash(x, z)) : 0)), { d: 40, shine: 0.1, paint: (x, y, z) => (y < -0.03 ? 0xb89a80 : (x - 0.62) ** 2 + (z + 0.33) ** 2 < 0.006 + 0.002 * sin(9 * atan2(z + 0.33, x - 0.62)) ? 0x3f8f8a : wash(x, z) > 0.9 ? 0xd9c8ae : 0xefe2cc) });
    F.put(STONE, [[-0.8, -0.14], [0.8, -0.14], [0, -1.35]].map(([x, z]) => F.cone(x, -0.3, z, 0.1, 0.12, 0.24, 0.03)), { d: 18, shine: 0.1 });
  }),
  // Three cones in a wad of clay, that tell how hot it has been: each of them bends at another heat. They stand up straight until then.
  ...['', '-bent'].map((fired) => one(`kiln-cones${fired}`, (F) => {
    F.put(fired ? 0xc9805a : WET, F.thumbs(F.box(0, 0.035, 0, 0.27, 0.035, 0.075, 0.03), [[-0.2, 0.075, 0.05, 0.05, 0.02], [0.05, 0.08, 0.06, 0.05, 0.02], [0.22, 0.07, 0.05, 0.05, 0.02]]), { d: 60, shine: 0.15 });
    [[-0.17, 0xf0d8d0, 1.9], [0, 0xe8e4d4, 1.15], [0.17, 0xd8dcea, 0.25]].forEach(([x, c, bends]) => { const at = [[x, 0.05, 0, 0.036]]; let a = 0.14, px = x, py = 0.05; for (let i = 0; i < 9; i++) { a += fired ? (bends * (i + 1)) / 45 * 1.6 : 0; px += 0.042 * sin(a); py += 0.042 * Math.cos(a); at.push([px, Math.max(0.085, py), 0, 0.036 - 0.0026 * (i + 1)]); } F.put(c, F.string(at, 30), { d: 70, shine: fired ? 0.6 : 0.1 }); });
  })),
  // Its door, taken off and leaning on whatever is behind it.
  one('kiln-door', (F) => {
    const lean = (b) => F.at(b, [0, 0.05, 0.75], { x: -0.22 }), leaf = F.form((x, y, z) => { const e = y > 2 ? hypot(x, y - 2) - 1.15 : max(abs(x) - 1.15, -y), a = max(e + 0.09, 0), b = max(abs(z) - 0.09, 0); return hypot(a, b) - 0.09 + Math.min(max(e + 0.09, abs(z) - 0.09), 0); }, -1.15, 0, -0.18, 1.15, 3.15, 0.18);
    F.put(IRON, [lean(leaf), [0.55, 2.1].map((y) => lean(F.box(0, y, 0.19, 1.05, 0.16, 0.07, 0.06)))], { k: 0.03, d: 13, shine: 0.4 }); F.put(IRON, [0.55, 2.1].flatMap((y) => [-0.82, 0.82].map((x) => lean(F.ball(x, y, 0.28, 0.1)))), { d: 20, ...METAL }); F.put(DARK, F.coil([[-0.35, 1.36, 0.66], [-0.35, 1.42, 1.0], [0.35, 1.42, 1.0], [0.35, 1.36, 0.66]], 0.1), { d: 18 });
  }),
  // Bark drawn down with the fingers, and the rings of the tree where they are sawn off.
  one('logs', (F) => {
    const at = [[-1.05, 0.36], [-0.35, 0.36], [0.35, 0.36], [1.05, 0.36], [-0.7, 0.96], [0, 0.96], [0.7, 0.96], [-0.35, 1.56], [0.35, 1.56]]; at.forEach(([x, y], i) => { const end = 2.2 + (i % 4) * 0.12, bark = i % 3 ? 0x7a4a2c : 0x8a5a38, log = F.at(F.disc(0, 0, 0, 0.35, (end + 0.3) / 2, 0.06), [x, y, (end + 0.3) / 2], { x: PI / 2 }); F.put(bark, F.scored(F.worn(log, (px, py, z) => (z < end + 0.2 && z > 0.06 ? 0.045 * finger((atan2(py - y, px - x) / (2 * PI)) * 7 + i * 0.3 + 0.12 * sin(z * 2.4)) : 0)), (px, py) => hypot(px - x, py - y) + 0.09, 0.18, 0.045, 0.3, (px, py, z) => (z > end + 0.2 ? 1 : 0)), { d: 19, shine: 0.15, paint: (px, py, z) => (z > end + 0.2 && hypot(px - x, py - y) < 0.31 ? 0xdcb684 : bark) }); });
  }),
  // A kick wheel, with a pot half thrown on it.
  one('wheel', (F) => {
    F.put(OAK, [F.both((s) => F.both((t) => F.rod([s * 1.75, 0, t * 1.45], [s * 1.6, 2.75, t * 1.3], 0.18, 0.17))), F.both((s) => [F.box(s * 1.66, 1.35, 0, 0.1, 0.13, 1.3, 0.05), F.box(0, 2.55, s * 1.3, 1.65, 0.2, 0.12, 0.05)]), planks(F, F.box(0, 2.82, 0, 1.95, 0.13, 1.65, 0.09), (x, y, z) => z, 1.1, 0.55)], { k: 0.07, d: 10, shine: 0.2 });
    F.put(STONE, F.disc(0, 0.62, 0, 1.4, 0.2, 0.1), { d: 10 }); F.put(IRON, F.rod([0, 0.1, 0], [0, 3.1, 0], 0.14), { d: 14, ...METAL }); F.put(CREAM, F.cut(F.cone(0, 2.92, 0, 1.3, 1.5, 0.62, 0.1), F.cone(0, 3.08, 0, 1.08, 1.3, 0.8, 0.05)), { d: 12, shine: 0.5 });
    F.put(IRON, F.disc(0, 3.3, 0, 0.92, 0.08, 0.04), { d: 14, ...METAL }); F.put(WET, F.pot([[0, 0.55], [0.45, 0.8], [1.05, 0.58], [1.3, 0.68]], { y: 3.36, rings: 0.22, deep: 0.045 }), { d: 17, shine: 0.6 });
  }),
  // Its seat is dished by whoever has sat on it.
  one('stool', (F) => { F.put(RED, F.cut(F.disc(0, 2.12, 0, 0.94, 0.16, 0.12), F.ball(0, 2.62, 0, 0.95, 0.4, 0.95), 0.08), { d: 14, shine: 0.35 }); F.put(OAK, [F.round(3, (c, s) => F.rod([c * 0.92, 0, s * 0.92], [c * 0.5, 2.0, s * 0.5], 0.15, 0.13)), F.ring(0, 0.85, 0, 0.73, 0.09)], { k: 0.08, d: 14, shine: 0.25 }); }),
  // Clay as it comes, in bags: each is twisted shut at one end.
  one('bags', (F) => {
    const bag = (x, y, z, turn, c, stripe) => { const to = [x, y, z], t = { y: turn }; F.put(c, F.at(F.worn(F.melt(0.22, F.box(0, 0, 0, 1.0, 0.42, 0.72, 0.36), F.egg([0.7, 0, 0], [1.14, 0.03, 0], 0.38, 0.13)), (px, py, pz) => (px > 0.55 ? 0.05 * finger((atan2(py, pz) / (2 * PI)) * 9) * Math.min(1, (px - 0.55) * 3) : 0)), to, t), { d: 11, shine: 0.25, paint: (px, _, pz) => (abs((px - x) * cos(turn) - (pz - z) * sin(turn) + 0.1) < 0.24 ? stripe : c) });
      F.put(c, F.at(F.worn(F.at(F.lathe([[0, 0.14], [0.2, 0.27]], { k: 0.04 }), [1.14, 0.03, 0], { z: -PI / 2 }), (px, py, pz) => 0.04 * finger((atan2(py, pz) / (2 * PI)) * 7)), to, t), { d: 16, shine: 0.25 }); F.put(stripe, F.at(F.at(F.ring(0, 0, 0, 0.14, 0.06), [1.16, 0.03, 0], { z: PI / 2 }), to, t), { d: 20 }); };
    bag(-0.65, 0.42, 0.1, 0.12, 0xd9c39c, RED); bag(1.7, 0.42, -0.05, -0.2, 0xcdb58c, BLUE); bag(0.5, 1.2, 0, 0.06, 0xe2cfaa, TEAL);
  }),
  // A block of clay under a damp cloth, which hangs down over it in folds.
  one('block', (F) => {
    F.put(WET, F.box(0, 0.8, 0, 1.0, 0.8, 0.8, 0.14), { d: 11, shine: 0.3 }); const hang = (x, y, z) => (y < 1.5 ? Math.min(1, (1.5 - y) * 1.6) : 0) * 0.09 * finger((abs(x) > 1.0 ? z : x) * 2.1 + 0.2), edge = (x, y, z) => 0.72 + 0.12 * sin(x * 2.6 + 1) + 0.1 * cos(z * 3);
    F.put(CREAM, F.keep(F.worn(F.cut(F.box(0, 1.1, 0, 1.13, 0.66, 0.93, 0.14), F.box(0, 0.5, 0, 0.97, 1.08, 0.77, 0.1), 0.02), hang), F.form((x, y, z) => (edge(x, y, z) - y) * 0.85, -1.3, 0.5, -1.1, 1.3, 1.9, 1.1), 0.05), { d: 13, shine: 0.15, paint: (x, y, z) => { const e = y - edge(x, y, z); return e > 0.12 && e < 0.26 ? BLUE : CREAM; } });
  }),
  // Two buckets: a tin one of slip, and a wooden one of glaze with the stick in it.
  ...[['slip', WET, 0x8d97a8], ['glaze', TEAL, 0xb08a5a]].map(([name, wet, tin]) => one(`bucket-${name}`, (F) => {
    const wood = name === 'glaze', body = F.cone(0, 0, 0, 0.78, 1.0, 1.6, 0.08), hole = F.cone(0, 1.0, 0, 0.76, 0.87, 0.9, 0.03); F.put(tin, F.cut(wood ? F.wall(body, 0.9, 13, { h: 9, edge: 0.07, deep: 0.05, from: -4 }) : body, hole, 0.05), { d: 14, shine: wood ? 0.2 : 0.55 });
    F.put(wood ? IRON : tin, [F.ring(0, 1.5, 0, 0.97, 0.09), F.ring(0, 0.45, 0, 0.83, 0.075)], { d: 14, ...METAL }); F.put(wet, wood ? F.disc(0, 1.2, 0, 0.86, 0.08, 0.04) : F.worn(F.disc(0, 1.22, 0, 0.86, 0.1, 0.04), (x, y, z) => (y > 1.26 ? 0.05 * finger(hypot(x, z) * 3 - atan2(x, z) / (2 * PI)) : 0)), { d: 13, shine: 0.75 }); F.put(IRON, F.coil([[-0.99, 1.5, 0], [-0.86, 1.35, 0.72], [0, 1.24, 1.12], [0.86, 1.35, 0.72], [0.99, 1.5, 0]], 0.07), { d: 18, ...METAL }); if (wood) F.put(OAK, F.rod([0.2, 0.9, -0.1], [0.75, 2.7, -0.5], 0.1), { d: 16 });
  })),
  // Shelves on the wall: glazed, still to be glazed, and one for the little figures.
  one('shelf-glazed', (F) => { board(F, 4.4); pot(F, -3.5, 0, 0.85, VASE, BLUE, { band: [[0.7, 0.9, CREAM]] }); pot(F, -2.0, 0, 0.85, BOWL, TEAL); pot(F, -0.45, 0, 0.85, TALLER, GOLD, { band: [[0.3, 0.5, RED]] }); pot(F, 1.05, 0, 0.85, JAR, 0xb65a78, { band: [[0.5, 0.68, CREAM]] }); pot(F, 2.35, 0, 0.85, CUP, CREAM, { band: [[0.3, 0.45, BLUE]] }); pot(F, 3.5, 0, 0.85, VASE, 0x6a9a4c); }, HUNG),
  one('shelf-raw', (F) => { board(F, 4.4); const C = 0xd9b08c, D = 0xcf9a74, E = 0xe6c8a4, dry = { shine: 0.1 }; pot(F, -3.55, 0, 0.85, JAR, C, dry); pot(F, -2.3, 0, 0.85, CUP, D, dry); pot(F, -1.4, 0, 0.85, CUP, D, dry); pot(F, 0.05, 0, 0.85, TALLER, E, dry); pot(F, 1.75, 0, 0.85, BOWL, C, dry); pot(F, 1.75, 0.35, 0.85, BOWL, D, dry); pot(F, 3.45, 0, 0.85, VASE, E, dry); }, HUNG),
  // They are put on it by view/shop.js: one every 1.75.
  one('shelf-bare', (F) => board(F, 4.4), HUNG),
  // Tools on their pegs: a loop, a brush, a paddle, a knife and a pair of calipers.
  one('tools', (F) => {
    F.put(0xb58a5a, planks(F, F.box(0, 0, 0.1, 2.9, 1.75, 0.1, 0.06), (x, y) => y, 1.16, 0.58), { d: 9 }); F.put(DARK, F.both((s) => [F.box(s * 2.9, 0, 0.14, 0.14, 1.85, 0.16, 0.06), F.box(0, s * 1.75, 0.14, 3.0, 0.14, 0.16, 0.06)]), { k: 0.03, d: 10 }); F.put(IRON, F.many(5, (i) => F.rod([(i - 2) * 1.08, 1.12, 0.15], [(i - 2) * 1.08, 1.18, 0.5], 0.08)), { k: 0.001, d: 18, ...METAL });
    const z = 0.36; F.put(0xc08a50, [F.string([[-2.16, 1.0, z, 0.12], [-2.16, 0.5, z, 0.15], [-2.16, -0.12, z, 0.12]]), F.string([[-1.08, 1.0, z, 0.1], [-1.08, 0.2, z, 0.13], [-1.08, -0.35, z, 0.09]]), F.string([[1.08, 1.0, z, 0.12], [1.08, 0.5, z, 0.16], [1.08, 0.05, z, 0.12]])], { k: 0.001, d: 16, shine: 0.25 });
    F.put(0xb9b7c4, [F.coil([[-2.16, -0.15, z], [-2.45, -0.5, z], [-2.38, -0.95, z], [-1.94, -0.95, z], [-1.87, -0.5, z], [-2.16, -0.15, z]], 0.085), F.sheet([[0.88, 0.05], [1.28, 0.05], [1.28, -0.75], [0.96, -1.1], [0.88, -0.9]], { z, t: 0.07, rim: 0.035 }), F.rod([-1.08, -0.3, z], [-1.08, -0.5, z], 0.12)], { k: 0.001, d: 18, ...METAL }); F.put(CREAM, F.point([-1.08, -0.44, z], [-1.08, -1.05, z], 0.17, { flat: 0.8, tip: 0.2 }), { d: 18 });
    F.put(RED, [F.box(0, -0.05, z, 0.36, 0.62, 0.1, 0.1), F.string([[0, 1.12, z, 0.13], [0, 0.8, z, 0.14], [0, 0.4, z, 0.12]])], { k: 0.12, d: 15, shine: 0.25 }); F.put(OAK, [F.both((s) => F.coil([[2.16, 0.98, z], [2.16 + s * 0.44, 0.55, z], [2.16 + s * 0.42, -0.15, z], [2.16 + s * 0.1, -0.62, z]], 0.13, 0.06)), F.ball(2.16, 0.98, z, 0.19, 0.19, 0.14)], { d: 16, shine: 0.25 });
  }, HUNG),
  // A window, and what there is in it: the evening, or another time of day (view/daylight.js).
  ...Object.entries(PANES).map(([when, [glow, much, sky]]) => one(`window${when}`, (F) => {
    F.put(0x9fb8e8, F.box(0, 0, 0.05, 1.9, 2.1, 0.05, 0.02), { d: when === '-night' ? 30 : 16, paint: sky, glow: [glow, much] });
    F.put(CREAM, [F.both((s) => [F.box(s * 1.95, 0, 0.16, 0.2, 2.3, 0.2, 0.08), F.box(0, s * 2.15, 0.16, 2.1, 0.2, 0.2, 0.08)]), F.box(0, 0, 0.14, 0.1, 2.1, 0.12, 0.05), F.box(0, 0.1, 0.14, 1.9, 0.1, 0.12, 0.05), F.box(0, -2.4, 0.4, 2.4, 0.12, 0.42, 0.07)], { k: 0.06, d: 10, shine: 0.2 });
    // A plant somebody waters: every leaf is pulled out from the middle of it.
    pot(F, 1.2, -2.28, 0.45, POTTED.map(([h, r]) => [h * 0.7, r * 0.6]), BRICK, { d: 18, shine: 0.2, wall: 0.12, rings: 0 }); F.put(0x5c9c4c, [F.round(6, (c, s, i) => F.point([1.2, -1.72, 0.45], [1.2 + c * 0.62, -1.28 + (i % 2) * 0.3, 0.45 + s * 0.4], 0.2, { flat: 0.45, tip: 0.2 })), F.point([1.2, -1.7, 0.45], [1.24, -0.78, 0.45], 0.21, { flat: 0.45, tip: 0.2 })], { k: 0.03, d: 18, shine: 0.25 });
  }, HUNG)),
  one('door', (F) => {
    F.put(DARK, [F.both((s) => F.box(s * 2.25, 4.1, 0.15, 0.25, 4.1, 0.25, 0.09)), F.box(0, 8.35, 0.15, 2.6, 0.28, 0.28, 0.09)], { k: 0.05, d: 8 }); F.put(TEAL, [planks(F, F.box(0, 4.05, 0.08, 2.05, 4.05, 0.12, 0.05), (x) => x, 0.82, 0.41), [1.6, 6.6].map((y) => F.box(0, y, 0.24, 1.9, 0.27, 0.09, 0.07))], { k: 0.04, d: 10, shine: 0.25 }); F.put(GOLD, [F.rod([1.55, 4.0, 0.15], [1.55, 4.0, 0.4], 0.1), F.ball(1.55, 4.0, 0.46, 0.21, 0.21, 0.16)], { d: 18, ...METAL });
  }),
  // An apron and a straw hat, on pegs.
  one('apron', (F) => {
    F.put(OAK, [F.box(0, 1.7, 0.08, 1.7, 0.18, 0.08, 0.06), F.many(3, (i) => F.rod([(i - 1) * 1.2, 1.7, 0.1], [(i - 1) * 1.2, 1.78, 0.5], 0.1))], { k: 0.06, d: 13 }); const cloth = F.sheet([[-0.34, 1.5], [0.34, 1.5], [0.42, 0.75], [0.85, 0.5], [0.95, -1.5], [-0.95, -1.5], [-0.85, 0.5], [-0.42, 0.75]].map(([x, y]) => [x - 1.0, y]), { z: 0.32, t: 0.1, rim: 0.06, soft: 0.06 });
    F.put(BLUE, [F.worn(cloth, (x, y) => 0.07 * finger((x + 1) * (2.6 - y * 0.3) * 0.8 + 0.5) * max(0, Math.min(1, 0.2 - y))), F.coil([[-1.3, 1.45, 0.34], [-1.2, 1.86, 0.4], [-0.8, 1.86, 0.4], [-0.7, 1.45, 0.34]], 0.07)], { k: 0.04, d: 15, shine: 0.15 }); F.put(BLUE, F.sheet([[-1.5, 0.1], [-0.5, 0.1], [-0.55, -0.58], [-1.45, -0.58]], { z: 0.44, t: 0.06, rim: 0.05 }), { d: 16, shine: 0.15 });
    const straw = F.melt(0.1, F.coin(1.2, 1.25, 0.44, 0.85, 0.08, 0.07), F.ball(1.2, 1.28, 0.55, 0.46, 0.46, 0.36)); F.put(GOLD, F.scored(straw, (x, y) => hypot(x - 1.2, y - 1.27), 0.14, 0.03, 0.35), { d: 17, shine: 0.15 }); F.put(RED, F.hoop(1.2, 1.28, 0.6, 0.45, 0.07), { d: 18 });
  }, HUNG),
  // The sculptors' broom: straw drawn down with the fingers, and bound twice.
  one('broom', (F) => { F.put(OAK, F.rod([0, 1.2, 0.95], [0.1, 5.6, 0.2], 0.11), { d: 13, shine: 0.25 }); F.put(GOLD, F.at(F.drawn(F.lathe([[0, 0.78], [0.5, 0.66], [1.1, 0.3], [1.4, 0.24]], { k: 0.08 }), 13, 0.07), [0, 0, 1.0], { x: -0.12 }), { d: 14, shine: 0.15 }); F.put(RED, [F.at(F.ring(0, 0, 0, 0.36, 0.085), [0, 1.02, 0.88], { x: -0.12 }), F.at(F.ring(0, 0, 0, 0.52, 0.075), [0, 0.76, 0.91], { x: -0.12 })], { d: 18 }); }),
];
