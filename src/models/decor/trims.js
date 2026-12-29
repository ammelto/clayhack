// What the walls of a room wear along their top once the player knows what kind of room it is (view/rooms.js). The wall is at z = 0, its top is at
// y = 0.7 and the room is towards +z. Each is one square wide and ends the same on both sides, so that they join.
import { bench } from '../bodies/tools.js';
const one = (name, make, more) => ({ name, ...more, make(K) { const F = bench(K); make(F); return F.g; } });
const GOLD = 0xe8b84a, RED = 0xb8323c, CREAM = 0xfff1da, WHITE = 0xf4f0fa;
export default [
  // A striped awning with a scalloped edge.
  one('trim-shop', (F) => {
    const flap = (i) => F.at(F.box(0, 0, 0, 0.066, 0.03, 0.12, 0.016), [-0.4375 + i * 0.125, 0.66, 0.105], { x: 0.42 }), lip = (i) => F.ball(-0.4375 + i * 0.125, 0.6, 0.212, 0.064, 0.055, 0.03);
    for (const [n, color] of [[0, 0xd8604c], [1, CREAM]]) F.put(color, F.many(4, (i) => [flap(i * 2 + n), lip(i * 2 + n)]), { k: 0.012, d: 56 });
  }),
  // A plaited roll of white clay, with a gold bead at every turn.
  one('trim-temple', (F) => {
    const plait = (way) => F.coil(F.many(9, (i) => [[-0.5 + i / 8, 0.63 + way * 0.035 * Math.cos((i / 8) * Math.PI * 4), 0.035 + way * 0.018 * Math.sin((i / 8) * Math.PI * 4)]]), 0.032);
    F.put(WHITE, [plait(1), plait(-1)], { k: 0.006, d: 48 }); F.put(GOLD, F.many(4, (i) => F.ball(-0.375 + i * 0.25, 0.63, 0.075, 0.026)), { k: 0.002, shine: 1 });
  }),
  // Red cloth hung in a swag from gold knobs.
  one('trim-throne', (F) => {
    F.put(RED, [F.coil(F.many(9, (i) => { const x = -0.5 + i / 8; return [[x, 0.66 - 0.17 * (1 - (2 * x) ** 2), 0.05]]; }), 0.045), F.coil(F.many(9, (i) => { const x = -0.5 + i / 8; return [[x, 0.67 - 0.1 * (1 - (2 * x) ** 2), 0.04]]; }), 0.042)], { k: 0.012, d: 46 });
    F.put(GOLD, [F.ball(-0.5, 0.66, 0.065, 0.045), F.ball(0.5, 0.66, 0.065, 0.045), F.ball(0, 0.455, 0.07, 0.02), F.rod([0, 0.45, 0.07], [0, 0.4, 0.072], 0.016, 0.024)], { k: 0.004, shine: 1 });
  }),
];
