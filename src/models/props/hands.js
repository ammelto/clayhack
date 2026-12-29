// The hands of the sculptor, who puts the slab of each level on the table (src/view/journey.js) and makes the dungeon into something else when it is all over (hall.js), in gloves and
// striped sleeves. Each is a left hand whose arm comes in
// from the left, or from the front; the right one is the same, mirrored. Sizes are the map's: a level is 8 wide.
import { bench } from '../bodies/tools.js';
const GLOVE = 0xfff1da, SLEEVE = 0xd8604c, STRIPE = 0xf3cd4b, SEAM = 0xe6cfae;
const one = (name, make) => ({ name, make(K) { const F = bench(K); make(F); return F.g; } });
// The cuff, and a sleeve long enough to reach out of the picture.
const arm = (F, a, b, r = 0.36) => {
  const at = (t) => a.map((v, i) => v + (b[i] - v) * t); F.put(GLOVE, [F.rod(at(-0.04), at(0.05), r * 0.86, r * 1.12)], { d: 16 });
  F.put(SLEEVE, [F.rod(at(0.09), b, r * 1.12, r * 1.4)], { d: 9, lumps: 2, paint: (x, y, z) => (Math.sin((Math.hypot(x - a[0], y - a[1], z - a[2])) * 7) > 0.35 ? STRIPE : SLEEVE) });
};
export default [
  // Holding a small slab by its front edge, which is at z = 0 with the clay behind it: the thumb on top, at y = 0.125, and the fingers under it. The arm comes from where we are.
  one('hand-hold', (F) => {
    F.put(GLOVE, [F.ball(0.02, 0.1, 0.4, 0.42, 0.24, 0.3), ...F.many(4, (i) => F.coil([[-0.3 + i * 0.21, 0.06, 0.28], [-0.33 + i * 0.22, -0.2, 0.06], [-0.34 + i * 0.225, -0.23, -0.3 - Math.abs(i - 3) * 0.03]], 0.125, 0.11)), F.coil([[0.3, 0.2, 0.42], [0.36, 0.34, 0.12], [0.24, 0.265, -0.3]], 0.16, 0.135)], { k: 0.05, d: 26, lumps: 1.3 });
    F.put(SEAM, F.many(3, (i) => F.rod([-0.2 + i * 0.16, 0.33, 0.28], [-0.17 + i * 0.14, 0.33, 0.54], 0.03)), { d: 34 }); arm(F, [-0.06, 0.24, 0.72], [-4.6, 4.6, 7], 0.29);
  }),
  // Holding something small between finger and thumb, whose tips meet at the middle of everything. The arm comes from above.
  one('hand-pinch', (F) => {
    F.put(GLOVE, [F.coil([[0.13, 0.02, -0.02], [0.3, 0.34, -0.12], [0.24, 0.78, 0.12]], 0.105, 0.16), F.coil([[-0.13, 0.02, 0.04], [-0.24, 0.34, 0.16], [-0.06, 0.72, 0.4]], 0.115, 0.17), F.ball(0.2, 0.92, 0.42, 0.36, 0.34, 0.36), ...F.many(3, (i) => F.coil([[0.4 + i * 0.13, 0.86, 0.14 + i * 0.1], [0.52 + i * 0.12, 0.54, 0.1 + i * 0.12], [0.38 + i * 0.1, 0.42, 0.34 + i * 0.1]], 0.135, 0.12))], { k: 0.04, d: 26, lumps: 1.3 });
    arm(F, [0.3, 1.24, 0.56], [2.4, 13, 4.4], 0.29);
  }),
  // Round the front edge of whatever it holds, which is at x = 0, z = 0: four fingers across the front, the palm on its side.
  one('hand-grab', (F) => {
    F.put(GLOVE, [F.ball(-0.42, 0, -0.32, 0.34, 0.74, 0.6), ...F.many(4, (i) => F.coil([[-0.42, 0.5 - i * 0.34, -0.05], [-0.22, 0.52 - i * 0.35, 0.24], [0.2, 0.52 - i * 0.355, 0.27], [0.62 - Math.abs(i - 1.2) * 0.09, 0.5 - i * 0.35, 0.13]], 0.175, 0.15)), F.coil([[-0.45, 0.55, -0.2], [-0.3, 0.88, -0.02], [-0.02, 1.04, 0.16]], 0.19, 0.15)], { k: 0.06, d: 24, lumps: 1.4 });
    F.put(SEAM, F.many(3, (i) => F.rod([-0.5, 0.26 - i * 0.26, 0.2], [-0.66, 0.24 - i * 0.24, 0.02], 0.035)), { d: 34 }); arm(F, [-0.75, -0.05, -0.4], [-7.5, -1.6, 0.2]);
  }),
  // Flat against the side of a wall of clay, which is at x = 0: palm forward, fingers up.
  one('hand-push', (F) => {
    F.put(GLOVE, [F.ball(-0.2, -0.05, 0, 0.2, 0.48, 0.5), ...F.many(4, (i) => F.rod([-0.18, 0.25, -0.36 + i * 0.24], [-0.13, 0.98 - Math.abs(i - 1.4) * 0.12, -0.46 + i * 0.3], 0.145, 0.13)), F.coil([[-0.2, -0.15, 0.35], [-0.18, 0.1, 0.66], [-0.14, 0.38, 0.82]], 0.17, 0.14)], { k: 0.05, d: 24, lumps: 1.4 }); arm(F, [-0.42, -0.25, 0], [-7.5, -1.5, 1.4]);
  }),
  // One finger, whose tip is at the middle of everything, touching the front of something. The arm comes from below.
  one('hand-point', (F) => {
    F.put(GLOVE, [F.coil([[0.02, 0, 0.09], [0.12, -0.06, 0.5], [0.3, -0.22, 0.9]], 0.12, 0.17), F.ball(0.46, -0.42, 1.12, 0.36, 0.38, 0.34), ...F.many(3, (i) => F.coil([[0.42 + i * 0.17, -0.2 - i * 0.12, 0.92], [0.36 + i * 0.17, -0.36 - i * 0.13, 0.7], [0.34 + i * 0.16, -0.56 - i * 0.1, 0.86]], 0.145, 0.13)), F.coil([[0.2, -0.5, 1.15], [0.06, -0.42, 0.9], [0.14, -0.3, 0.72]], 0.15, 0.13)], { k: 0.04, d: 26, lumps: 1.3 }); arm(F, [0.62, -0.68, 1.3], [3.4, -5.6, 3.6], 0.3);
  }),
  // Flat on the floor, which is at y = 0, to rub it smooth: palm down, fingers away from us, thumb to the inside. The arm comes from where we are.
  one('hand-rub', (F) => {
    F.put(GLOVE, [F.ball(0, 0.25, 0.12, 0.5, 0.24, 0.52), ...F.many(4, (i) => F.coil([[-0.34 + i * 0.23, 0.24, -0.15], [-0.41 + i * 0.275, 0.25, -0.6], [-0.45 + i * 0.3, 0.14, -1.04 + Math.abs(i - 1.6) * 0.12]], 0.15, 0.13)), F.coil([[0.3, 0.22, 0.32], [0.62, 0.22, 0.12], [0.8, 0.15, -0.2]], 0.17, 0.14)], { k: 0.05, d: 24, lumps: 1.4 });
    F.put(SEAM, F.many(3, (i) => F.rod([-0.2 + i * 0.2, 0.475, 0.02], [-0.17 + i * 0.17, 0.485, 0.34], 0.035)), { d: 34 }); arm(F, [-0.06, 0.36, 0.72], [-2.9, 1.9, 7.4], 0.29);
  }),
  // A fist, knuckles to the front, that comes down on whatever is at the middle of everything: four fingers, the least of them at the bottom, and the thumb
  // shut across the upper two. Nothing but the thumb may stick out at the sides, or it looks like a finger too many. The arm goes up and away.
  one('hand-fist', (F) => {
    F.put(GLOVE, [F.ball(0, 0.64, -0.14, 0.62, 0.66, 0.5), F.box(0, 0.16, -0.04, 0.42, 0.14, 0.36, 0.12), ...F.many(4, (i) => F.coil([[-0.42 - i * 0.015, 0.19 + i * 0.275, 0.1], [-0.27, 0.19 + i * 0.275, 0.4 + i * 0.012], [0.22, 0.19 + i * 0.275, 0.42 + i * 0.012], [0.4 + i * 0.015, 0.19 + i * 0.275, 0.1]], 0.145, 0.145))], { k: 0.035, d: 26, lumps: 1.2 });
    F.put(GLOVE, [F.coil([[-0.6, 0.86, 0.12], [-0.44, 0.93, 0.46], [-0.1, 0.87, 0.65], [0.14, 0.77, 0.65]], 0.185, 0.165)], { k: 0.03, d: 30, lumps: 1.2 });
    F.put(SEAM, F.many(3, (i) => F.rod([-0.2 + i * 0.2, 1.16, -0.34], [-0.17 + i * 0.17, 0.8, -0.56], 0.035)), { d: 34 }); arm(F, [0.04, 1.3, -0.16], [2.6, 8.4, -2.4], 0.4);
  }),
];
