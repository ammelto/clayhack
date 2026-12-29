// What stands in the clay dungeon at the end of a game for things that have no model of their own (src/view/finds.js). Each is
// about one square wide and stands at the front of its level, seen from the front.
import { bench } from '../bodies/tools.js';
const one = (name, make) => ({ name, make(K) { const F = bench(K); make(F); return F.g; } });
const WOOD = 0xb4733a, DARK = 0x6b4026, STONE = 0xc4bcc6, GOLD = 0xf0b83a, CREAM = 0xf6ecd8, RED = 0xd23f34;
export const FLAG = { x: 0.92, y: 1.36, w: 1.45, h: 0.36 }, BOARD = { y: 0.68, w: 1.42, h: 0.5, z: 0.075 };      // where there is room for words: the middle of the cloth, and of the board
export default [
  // Where the hero was. The pole is at x = 0 and the cloth flies to the right of it, over the mouth of the level.
  one('find-flag', (F) => {
    F.put(WOOD, [F.rod([0, -0.22, 0], [0, 1.66, 0], 0.045, 0.036)], { d: 34 }); F.put(GOLD, [F.ball(0, 1.71, 0, 0.075)], { d: 48, shine: 0.9 });
    F.put(RED, [F.sheet([[0, 1.61], [1.95, 1.59], [1.74, 1.36], [1.95, 1.12], [0, 1.12]], 0.022, 0.02)], { d: 34, lumps: 0.6 }); F.put(DARK, [F.ring(0, 1.55, 0, 0.045, 0.018), F.ring(0, 1.18, 0, 0.045, 0.018)], { k: 0.005, d: 54 });
  }),
  // A shop: a counter for its wares, at y = 0.36, under a striped awning.
  one('find-stall', (F) => {
    F.put(WOOD, [F.box(0, 0.17, 0.12, 0.44, 0.17, 0.2, 0.03), F.box(0, 0.345, 0.13, 0.48, 0.025, 0.24, 0.02), ...F.both((s) => F.rod([s * 0.42, 0, -0.12], [s * 0.42, 0.9, -0.12], 0.035))], { k: 0.02, d: 30 });
    F.put(CREAM, [F.at(F.box(0, 0, 0, 0.53, 0.035, 0.27, 0.03), [0, 0.92, 0.06], { x: 0.42 }), ...F.many(6, (i) => F.ball((i - 2.5) * 0.176, 0.79, 0.3, 0.088, 0.08, 0.035))], { k: 0.02, d: 34, paint: (x) => (Math.floor((x + 0.528) / 0.176) & 1 ? CREAM : RED) });
  }),
  // A temple: pillars and a gable, with a doorway between them.
  one('find-temple', (F) => {
    F.put(STONE, [F.box(0, 0.05, 0, 0.52, 0.05, 0.3, 0.02), F.box(0, 0.12, 0, 0.46, 0.04, 0.26, 0.02), F.box(0, 0.4, -0.12, 0.36, 0.3, 0.08, 0.03), F.box(0, 0.73, 0.02, 0.48, 0.045, 0.27, 0.02), F.at(F.sheet([[-0.5, 0], [0, 0.26], [0.5, 0]], 0.2, 0.025), [0, 0.78, 0.02])], { k: 0.015, d: 32, lumps: 0.6 });
    F.put(CREAM, [-0.38, -0.17, 0.17, 0.38].map((x) => F.rod([x, 0.15, 0.17], [x, 0.7, 0.17], 0.055, 0.048)), { k: 0.01, d: 40 }); F.put(0x3a2c38, [F.box(0, 0.36, -0.03, 0.1, 0.22, 0.03, 0.03)], { d: 44 }); F.put(GOLD, [F.ball(0, 0.87, 0.24, 0.055, 0.055, 0.03)], { d: 54, shine: 0.9 });
  }),
  // The castle, or a fort.
  one('find-castle', (F) => {
    const teeth = (x, z, r, y, n) => F.round(n, (c, s) => F.box(x + c * r, y, z + s * r, 0.035, 0.05, 0.035, 0.015)); F.put(STONE, [F.box(0, 0.26, 0, 0.4, 0.26, 0.16, 0.03), ...F.many(4, (i) => F.box((i - 1.5) * 0.17, 0.55, 0.12, 0.045, 0.05, 0.035, 0.015)), ...F.both((s) => [F.rod([s * 0.4, 0.05, 0.02], [s * 0.4, 0.68, 0.02], 0.13), F.disc(s * 0.4, 0.8, 0.02, 0.15, 0.04), ...teeth(s * 0.4, 0.02, 0.115, 0.87, 6)])], { k: 0.012, d: 36, lumps: 0.7 });
    F.put(0x3a2c38, [F.box(0, 0.16, 0.16, 0.12, 0.16, 0.02, 0.02), F.ball(0, 0.32, 0.16, 0.12, 0.1, 0.022)], { k: 0.02, d: 44 }); F.put(WOOD, [F.box(0, 0.02, 0.32, 0.12, 0.025, 0.16, 0.015)], { d: 40 });
  }),
  // For anything else: a board to write on.
  one('find-sign', (F) => {
    F.put(DARK, F.both((s) => F.rod([s * 0.5, 0, 0], [s * 0.5, 0.95, 0], 0.045, 0.04)), { d: 34 }); F.put(CREAM, [F.box(0, BOARD.y, 0.03, 0.76, 0.29, 0.035, 0.03)], { d: 30, lumps: 0.5 });
  }),
];
