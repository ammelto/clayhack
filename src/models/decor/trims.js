// What the walls of a room wear along their top once the player knows what kind of room it is (view/rooms.js). The wall is at z = 0, its top is at
// about y = 0.75 and the room is towards +z. Each is one square wide and ends the same on both sides, so that they join.
import { TAU, abs, ball, cos, hypot, join, limb, max, press, sin, smax } from '../form/shapes.js';
import { GOLD, box, one } from '../form/ornament.js';
const RED = 0xb8323c, WHITE = 0xf4f0fa, OAK = 0xc98f4e, OAK_DARK = 0xb17a3e, along = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(-0.52 + (i / n) * 1.04));
export default [
  // The edge of an oak shelf, as in the shop of a clay center: warm bulbs on a wire under it, and a card. They are of clay and do not shine, since the room may be dark.
  // No pots stand on it. In a shop they would look like something to buy.
  one('trim-shop', (P) => {
    P.add(OAK, [-0.51, 0.58, -0.03, 0.51, 0.73, 0.22], join(0.02, box(0, 0.685, 0.08, 0.6, 0.03, 0.125, 0.016), box(0, 0.63, 0.05, 0.6, 0.04, 0.06, 0.016)), { paint: (x, y, z) => (y < 0.655 || sin(z * 70 + sin(x * TAU) * 1.4) > 0.75 ? OAK_DARK : OAK), melt: 0.02 });
    const sag = (x) => 0.6 - 0.08 * (1 - (2 * x) ** 2), at = [-0.33, 0, 0.33]; P.add(0x3a3038, [-0.51, 0.47, 0.08, 0.51, 0.66, 0.19], join(0.008, limb(along(8, (x) => [x, sag(x), 0.135, 0.016])), ...at.map((x) => ball(x, sag(x) - 0.02, 0.135, 0.028, 0.028, 0.028))), { melt: 0.012, detail: 48 });
    P.add(0xffc65a, [-0.4, 0.38, 0.07, 0.4, 0.58, 0.2], join(0.001, ...at.map((x) => ball(x, sag(x) - 0.076, 0.135, 0.044, 0.052, 0.044))), { melt: 0, shine: 0.9 });
    P.add(0xf7f3e6, [0.08, 0.6, 0.17, 0.32, 0.75, 0.24], box(0.2, 0.675, 0.208, 0.09, 0.055, 0.019, 0.012), { melt: 0.012 });
  }),
  // A plait of white clay, with a gold bead at every turn.
  one('trim-temple', (P) => {
    const strand = (way) => limb(along(16, (x) => [x, 0.63 + way * 0.04 * cos((x + 0.5) * TAU * 2), 0.045 + way * 0.022 * sin((x + 0.5) * TAU * 2), 0.038]), 32);
    P.add(WHITE, [-0.51, 0.53, -0.03, 0.51, 0.73, 0.13], join(0.008, strand(1), strand(-1)), { detail: 46 }); P.add(GOLD, [-0.43, 0.59, 0.05, 0.43, 0.67, 0.13], join(0.001, ...[-0.375, -0.125, 0.125, 0.375].map((x) => press([x, 0.63, 0.085], [0, 0, 1], 0.032, 0.026))), { melt: 0.012, shine: 0.8 });
  }),
  // Red cloth hung in a swag from gold knobs, its folds drawn with a finger.
  one('trim-throne', (P) => {
    const hang = (x) => 1 - (2 * abs(((x + 1.5) % 1) - 0.5) - 1) ** 2, drop = (x) => 1 - (2 * x) ** 2, f = (x, y, z) => { const s = max(0, drop(x)), top = 0.69 - 0.05 * s, low = 0.61 - 0.2 * s, t = (top - y) / max(0.03, top - low); return 0.7 * smax(max(y - top, low - y), abs(z - 0.04 - 0.012 * cos(t * TAU * 2.5)) - 0.028 - 0.02 * s, 0.03); };
    P.add(RED, [-0.51, 0.38, -0.02, 0.51, 0.72, 0.13], f, { detail: 44 });
    P.add(GOLD, [-0.51, 0.32, 0.01, 0.51, 0.73, 0.15], join(0.004, press([-0.5, 0.655, 0.06], [0, 0, 1], 0.055, 0.05), press([0.5, 0.655, 0.06], [0, 0, 1], 0.055, 0.05), limb([[0, 0.43, 0.07, 0.024], [0, 0.4, 0.075, 0.018], [0, 0.35, 0.075, 0.03]])), { melt: 0.012, shine: 0.8 });
  }),
];
