// The clay class (src/view/classroom.js): what lies on its tables, and what those who take it have left there. Sizes are those of the workshop (shop.js), whose shelves, stools and
// bags are in here as well. Things stand at y = 0; what hangs on a wall has the wall at z = 0. Raw clay is red earthenware.
import { bench } from '../bodies/tools.js';

export const RAW = 0xa8644a, RAWS = [0xa8644a, 0xb06c50, 0x9c5c44];
const OAK = 0xc99a62, STEEL = 0xaab4c2, WHITE = 0xf6f1e6, BLUE = 0x3f86cc, YELLOW = 0xf2c230, CREAM = 0xf0dca8, RED = 0xb8443a;

const one = (name, make) => ({ name: `class-${name}`, make(K) { const F = bench(K); make(F); return F.g; } }), slab = { d: 15, lumps: 1.1, shine: 0.25 };
// Sets the hands of a clock (class-clock). hour: 0 to 24, with the minutes behind the dot.
export const setClock = (o, hour) => { for (const [name, turns] of [['hour', hour / 12], ['minute', hour % 1]]) { const h = o.getObjectByName(name); if (h) h.rotation.z = -turns * 2 * Math.PI; } };
export default [
  // ---- raw clay, on its way to be something ----
  one('coils', (F) => { F.put(RAW, [F.coil([[-1.3, 0.13, 0.5], [0.4, 0.13, 0.62], [0.95, 0.13, 0.35], [0.7, 0.13, 0.05], [-0.6, 0.13, 0.1], [-1.2, 0.13, -0.05]], 0.13), F.coil([[-0.7, 0.13, -0.62], [0.2, 0.13, -0.5], [1.2, 0.13, -0.7]], 0.13)], { k: 0.01, ...slab }); }),
  one('slab', (F) => { F.put(RAW, [F.sheet([[-1.05, -0.8], [0.95, -0.92], [1.1, 0.78], [0.1, 0.9], [-1.0, 0.82]], 0.05, 0.05)].map((s) => F.at(s, [0, 0.1, 0], { x: -Math.PI / 2 })), slab); }),
  one('window', (F) => { F.put(RAW, [F.cut(F.at(F.sheet([[-1.05, -0.9], [1.0, -0.95], [1.1, 0.85], [-0.95, 0.95]], 0.05, 0.05), [0, 0.1, 0], { x: -Math.PI / 2 }), F.disc(0.05, 0.1, 0, 0.56, 0.3, 0.02), 0.03), F.coil([[1.3, 0.07, 0.6], [1.62, 0.07, 0.25], [1.5, 0.07, -0.3]], 0.07, 0.04)], slab); }),
  one('strips', (F) => { F.put(RAW, F.many(3, (i) => { const x = -0.7 + i * 0.62; return F.many(6, (j) => F.box(x + 0.22 * Math.sin(j * 0.5 + i), 0.06, -0.85 + j * 0.33, 0.13, 0.055, 0.3, 0.04)); }), { k: 0.12, ...slab }); }),
  one('balls', (F) => { F.put(RAW, [F.ball(-0.5, 0.32, 0, 0.46, 0.34, 0.4), F.ball(0.45, 0.26, 0.25, 0.36, 0.28, 0.33), F.ball(0.3, 0.16, -0.5, 0.42, 0.17, 0.27)], { d: 16, lumps: 2.6, shine: 0.25 }); }),
  one('cylinder', (F) => { F.put(RAWS[1], [F.cut(F.cone(0, 0, 0, 0.62, 0.58, 1.5, 0.07), F.cone(0, 0.2, 0, 0.48, 0.45, 1.6, 0.04), 0.03)], { d: 17, lumps: 1.4, shine: 0.3 }); }),
  // ---- tools ----
  one('roller', (F) => { F.put(OAK, [F.rod([-0.36, 0.24, 0], [0.36, 0.24, 0], 0.23)], { d: 22, lumps: 0.5 }); F.put(STEEL, [F.coil([[-0.5, 0.24, 0], [-0.55, 0.2, 0.5], [0, 0.14, 0.75], [0, 0.1, 1.45], [0.22, 0.1, 1.5], [0.05, 0.14, 0.8], [0.55, 0.2, 0.5], [0.5, 0.24, 0]], 0.04)], { k: 0.01, d: 26, shine: 1 }); }),
  one('tools', (F) => {
    F.put(WHITE, [F.rod([-0.75, 0.07, -0.5], [0.35, 0.07, -0.62], 0.06, 0.075), F.ball(0.52, 0.08, -0.64, 0.2, 0.05, 0.14), ...F.many(3, (i) => F.rod([0.62, 0.08, -0.73 + i * 0.08], [0.92, 0.08, -0.76 + i * 0.08], 0.03))], { k: 0.03, d: 28, shine: 0.9 });
    F.put(OAK, [F.rod([-0.85, 0.06, -0.12], [0.6, 0.06, 0.02], 0.055)], { d: 28 }); F.put(BLUE, [F.box(0, 0.05, 0.5, 1.1, 0.045, 0.14, 0.03)], { d: 24, paint: (x, y, z) => (z < 0.44 && ((x + 9) % 0.17) < 0.045 ? WHITE : BLUE) });
  }),
  one('spray', (F) => { F.put(WHITE, [F.cone(0, 0, 0, 0.38, 0.36, 0.85, 0.1), F.cone(0, 0.8, 0, 0.35, 0.14, 0.4, 0.06)], { k: 0.08, d: 18, shine: 0.9, paint: (_, y) => (y > 0.26 && y < 0.66 ? 0x3a4a5a : WHITE) }); F.put(YELLOW, [F.disc(0, 1.27, 0, 0.17, 0.1, 0.03), F.box(0, 1.46, 0.1, 0.13, 0.12, 0.34, 0.06), F.rod([0, 1.4, 0.32], [0, 1.12, 0.46], 0.06)], { k: 0.04, d: 24, shine: 0.8 }); }),
  one('cup', (F) => { F.put(0x5a9a9a, [F.cut(F.cone(0, 0, 0, 0.36, 0.43, 0.78, 0.06), F.cone(0, 0.12, 0, 0.27, 0.35, 0.9, 0.04))], { d: 22, shine: 0.9 }); for (const [x, z, a, c] of [[-0.12, 0, -0.32, RED], [0.12, 0.1, 0.26, BLUE], [0.02, -0.14, 0.05, YELLOW]]) { F.put(OAK, [F.rod([x, 0.2, z], [x + a, 1.35, z * 1.6], 0.045)], { d: 28 }); F.put(c, [F.ball(x + a * 1.1, 1.45, z * 1.7, 0.09, 0.15, 0.09)], { d: 30 }); } }),
  one('bag', (F) => { F.put(0x8a3a34, [F.melt(0.2, F.box(0, 0.62, 0, 1.0, 0.6, 0.36, 0.26), F.box(0, 0.2, 0, 1.12, 0.2, 0.44, 0.18))], { d: 12, lumps: 1.8, shine: 0.7 }); F.put(0x6e2c2a, F.both((s) => F.coil([[-0.5, 1.1, s * 0.2], [-0.35, 1.8, s * 0.3], [0.35, 1.8, s * 0.3], [0.5, 1.1, s * 0.2]], 0.07)), { d: 20, shine: 0.7 }); }),
  // ---- what somebody left, who will be back ----
  one('mug', (F) => { F.put(YELLOW, [F.cut(F.cone(0, 0, 0, 0.42, 0.46, 0.86, 0.07), F.cone(0, 0.12, 0, 0.34, 0.38, 0.9, 0.04)), F.coil([[0.42, 0.68, 0], [0.8, 0.62, 0], [0.78, 0.28, 0], [0.42, 0.2, 0]], 0.08)], { k: 0.04, d: 22, shine: 0.9, paint: (_, y) => (y > 0.3 && y < 0.5 ? WHITE : YELLOW) }); F.put(0x7a4526, [F.disc(0, 0.62, 0, 0.37, 0.04, 0.02)], { d: 22, shine: 1 }); }),
  one('specs', (F) => { F.put(RED, [...F.both((s) => [F.at(F.ring(0, 0, 0, 0.34, 0.06), [s * 0.44, 0.38, 0], { x: Math.PI / 2 - 0.12 }), F.coil([[s * 0.8, 0.44, 0], [s * 0.78, 0.4, -0.5], [s * 0.5, 0.07, -1.05]], 0.05)]), F.rod([-0.12, 0.44, 0.02], [0.12, 0.44, 0.02], 0.05)], { k: 0.03, d: 26, shine: 0.9 }); }),
  // Somebody has thought about how a hero is to look.
  one('sketch', (F) => {
    const line = (d) => Math.abs(d) < 0.035, limb = (x, y, a, b, c, d) => { const u = c - a, v = d - b, t = Math.max(0, Math.min(1, ((x - a) * u + (y - b) * v) / (u * u + v * v))); return Math.hypot(x - a - u * t, y - b - v * t) < 0.035; };
    F.put(WHITE, [F.at(F.sheet([[-0.85, -1.1], [0.85, -1.1], [0.85, 1.1], [-0.85, 1.1]], 0.03, 0.02), [0, 0.05, 0], { x: -Math.PI / 2 })], { d: 34, lumps: 0.5, paint: (x, _, z) => { const y = -z; return line(Math.hypot(x, y - 0.4) - 0.3) || limb(x, y, -0.34, 0.62, 0, 0.98) || limb(x, y, 0, 0.98, 0.34, 0.62) || limb(x, y, -0.22, 0.08, -0.34, -0.5) || limb(x, y, 0.22, 0.08, 0.34, -0.5) || limb(x, y, -0.34, -0.5, 0.34, -0.5) || limb(x, y, 0.26, -0.05, 0.62, 0.2) || limb(x, y, 0.62, -0.3, 0.62, 0.7) || limb(x, y, -0.26, -0.05, -0.55, -0.25) || limb(x, y, -0.14, -0.5, -0.14, -0.8) || limb(x, y, 0.14, -0.5, 0.14, -0.8) ? 0x4a4458 : WHITE; } });
    F.put(BLUE, [F.rod([0.95, 0.09, -0.5], [1.3, 0.09, 0.7], 0.06)], { d: 26 });
  }),
  // Thrown over a stool, whose seat is at y = 0.
  one('cardigan', (F) => {
    const wool = 0x6f9a8a, rib = 0x5d8576; F.put(wool, [F.box(0, 0.1, 0, 1.12, 0.13, 0.95, 0.12), F.box(1.12, -0.62, 0.05, 0.14, 0.82, 0.86, 0.12), F.box(-0.15, -0.42, 1.0, 0.8, 0.62, 0.13, 0.12), F.coil([[-0.9, 0.12, 0.6], [-1.2, -0.05, 0.75], [-1.26, -0.8, 0.8], [-1.16, -1.55, 0.72]], 0.25, 0.2)], { k: 0.16, d: 13, lumps: 2.2, paint: (x, y, z) => ((((x + z) * 4.2) % 1 + 1) % 1 < 0.2 || y < -1.32 ? rib : wool) });
    F.put(CREAM, F.many(3, (i) => F.ball(0.42, -0.1 - i * 0.32, 1.15, 0.08, 0.08, 0.05)), { d: 26 });
  }),
  // ---- round the room ----
  // A round kiln with a lid, in steel with bands round it, and the box that keeps an eye on it.
  one('kiln', (F) => {
    F.put(0x5a5660, F.round(4, (c, s) => F.rod([c * 1.9, 0, s * 1.9], [c * 1.8, 0.75, s * 1.8], 0.16), 0.78), { k: 0.02, d: 12 }); F.put(STEEL, [F.disc(0, 2.95, 0, 2.5, 2.25, 0.1)], { d: 9, lumps: 0.5, shine: 0.9 }); F.put(0x7a8492, [F.ring(0, 0.9, 0, 2.5, 0.09), F.ring(0, 2.2, 0, 2.5, 0.09), F.ring(0, 3.65, 0, 2.5, 0.09), F.box(0, 5.5, -2.55, 0.5, 0.9, 0.14, 0.05)], { k: 0.01, d: 13, shine: 0.9 });
    F.put(CREAM, [F.disc(0, 5.42, 0, 2.56, 0.26, 0.12)], { d: 10, lumps: 0.9 }); F.put(STEEL, [F.ring(0, 5.42, 0, 2.55, 0.1), F.coil([[-0.5, 5.4, 2.6], [-0.45, 5.5, 3.0], [0.45, 5.5, 3.0], [0.5, 5.4, 2.6]], 0.08)], { k: 0.01, d: 14, shine: 0.9 });
    F.put(RED, [F.box(1.5, 2.9, 2.25, 0.62, 1.0, 0.32, 0.08)], { d: 14, shine: 0.7 }); F.put(WHITE, [F.box(1.5, 3.4, 2.58, 0.4, 0.22, 0.04, 0.02), ...F.many(3, (i) => F.ball(1.15 + i * 0.35, 2.7, 2.58, 0.1, 0.1, 0.07))], { k: 0.01, d: 26 }); F.put(0xffb46a, F.many(2, (i) => F.ball(-0.6, 2.0 + i * 1.9, 2.5, 0.15, 0.15, 0.1)), { d: 26 });
  }),
  // Posts to stand the shelves of a kiln on: little blocks with a hole through them.
  one('bricks', (F) => { const at = []; for (let y = 0; y < 3; y++) for (let x = 0; x < 6 - y; x++) if ((x * 3 + y * 5) % 7) at.push([-1.5 + x * 0.6 + y * 0.28 + 0.03 * ((x * 7) % 3), 0.28 + y * 0.55]); at.forEach(([x, y], i) => F.put(i % 3 ? CREAM : 0xe6c98c, [F.box(x, y, 0, 0.27, 0.26, 0.42, 0.06)], { d: 15, lumps: 0.8, shine: 0.1, paint: (px, py, z) => (z > 0.38 && Math.hypot(px - x, py - y) < 0.12 ? 0x8a6a42 : i % 3 ? CREAM : 0xe6c98c) })); }),
  // What did not come out as it was meant to: a vase that sat down, a mug with a crack in it, and half a bowl.
  one('whoops', (F) => {
    F.put(0x7aa2b8, [F.cut(F.melt(0.2, F.ball(-1.5, 0.42, 0, 0.72, 0.42, 0.62), F.rod([-1.5, 0.6, 0], [-1.02, 0.95, 0.12], 0.3, 0.27)), F.rod([-1.1, 0.88, 0.1], [-0.7, 1.2, 0.2], 0.17))], { d: 15, shine: 1, lumps: 2 });
    F.put(0xd8a05a, [F.cut(F.cut(F.cone(0, 0, 0, 0.42, 0.46, 0.85, 0.06), F.cone(0, 0.14, 0, 0.32, 0.36, 0.9, 0.04)), F.at(F.box(0, 0, 0, 0.05, 0.4, 0.3, 0.02), [0.05, 0.65, 0.42], { z: 0.25 }), 0.02), F.coil([[0.42, 0.62, 0], [0.75, 0.55, 0], [0.7, 0.3, 0.02]], 0.08)], { d: 20, shine: 0.9 });
    F.put(0xb65a78, [F.cut(F.cut(F.ball(1.5, 0.5, 0, 0.7, 0.5, 0.7), F.ball(1.5, 0.75, 0, 0.58, 0.55, 0.58)), F.box(1.9, 0.9, 0.35, 0.45, 0.5, 0.5, 0.05), 0.02)], { d: 18, shine: 1 });
  }),
  one('clock', (F) => { F.put(0x3a3440, [F.at(F.ring(0, 0, 0, 0.95, 0.11), [0, 0, 0.12], { x: Math.PI / 2 })], { d: 16 }); F.put(WHITE, [F.at(F.disc(0, 0, 0, 0.93, 0.07, 0.02), [0, 0, 0.09], { x: Math.PI / 2 })], { d: 20, lumps: 0.4, paint: (x, y) => { const r = Math.hypot(x, y), a = Math.atan2(x, y) / (Math.PI / 6); return r > 0.66 && r < 0.82 && Math.abs(a - Math.round(a)) < 0.12 ? 0x3a3440 : WHITE; } }); for (const [name, long, r, turn] of [['hour', 0.44, 0.05, 1.29], ['minute', 0.64, 0.035, -0.53]]) { const h = F.put(0x3a3440, [F.rod([0, 0, 0.2], [0, long, 0.2], r)], { d: 26 }); h.name = name; h.rotation.z = turn; } }),
];
