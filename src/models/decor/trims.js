// What the walls of a room wear along their top once the player knows what kind of room it is (view/rooms.js). The wall is at z = 0, its top is at
// y = 0.7 and the room is towards +z. Each is one square wide and ends the same on both sides, so that they join.
import { bench } from '../bodies/tools.js';
const one = (name, make, more) => ({ name, ...more, make(K) { const F = bench(K); make(F); return F.g; } });
const GOLD = 0xe8b84a, RED = 0xb8323c, WHITE = 0xf4f0fa, OAK = 0xc98f4e, OAK_DARK = 0xb17a3e;
export default [
  // The edge of an oak shelf, as in the shop of a clay center: warm bulbs on a wire under it, and a card. They are of clay and do not shine, since the room may be dark.
  // No pots stand on it. In a shop they would look like something to buy.
  one('trim-shop', (F) => {
    F.put(OAK, [F.box(0, 0.68, 0.08, 0.5, 0.022, 0.12, 0.01), F.box(0, 0.635, 0.045, 0.5, 0.035, 0.055, 0.012)], { k: 0.012, d: 48, paint: (x, y, z) => (y < 0.655 || Math.sin(z * 90 + Math.sin(x * Math.PI * 2) * 1.4) > 0.75 ? OAK_DARK : OAK) });
    const sag = (x) => 0.6 - 0.075 * (1 - (2 * x) ** 2), at = [-0.375, -0.125, 0.125, 0.375]; F.put(0x3a3038, [F.coil(F.many(9, (i) => [[-0.5 + i / 8, sag(-0.5 + i / 8), 0.135]]), 0.011), ...at.map((x) => F.ball(x, sag(x) - 0.018, 0.135, 0.02, 0.022, 0.02))], { k: 0.004, d: 70 });
    F.put(0xffc65a, at.map((x) => F.ball(x, sag(x) - 0.062, 0.135, 0.034, 0.042, 0.034)), { k: 0.002, d: 60, shine: 1 });
    F.put(0xf7f3e6, [F.at(F.box(0, 0, 0, 0.075, 0.05, 0.008, 0.006), [0.2, 0.665, 0.212], { x: -0.12, z: 0.05 })], { k: 0.002, d: 70 });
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
