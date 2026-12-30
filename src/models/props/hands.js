// The hands of the sculptor, who puts the slab of each level on the table (src/view/journey.js) who builds on it while the game goes on (crew.js), and makes the dungeon into something else when it is all over (hall.js), in gloves and
// striped sleeves. Each is a left hand whose arm comes in
// from the left, or from the front; the right one is the same, mirrored. Sizes are the map's: a level is 8 wide.
import { bench } from '../bodies/tools.js';
const GLOVE = 0xfff1da, SLEEVE = 0xd8604c, STRIPE = 0xf3cd4b, SEAM = 0xe6cfae;
const one = (name, make) => ({ name, make(K) { const F = bench(K); make(F); return F.g; } });
// The cuff, and a sleeve long enough to reach out of the picture.
// on: it goes on as far again, for a hand that is seen from further off as well (view/crew.js).
const arm = (F, a, b, r = 0.36, on = false) => {
  const at = (t) => a.map((v, i) => v + (b[i] - v) * t), paint = (x, y, z) => (Math.sin((Math.hypot(x - a[0], y - a[1], z - a[2])) * 7) > 0.35 ? STRIPE : SLEEVE); F.put(GLOVE, [F.rod(at(-0.04), at(0.05), r * 0.86, r * 1.12)], { d: 16 });
  F.put(SLEEVE, [F.rod(at(0.09), b, r * 1.12, r * 1.4)], { d: 9, lumps: 2, paint }); if (on) F.put(SLEEVE, [F.rod(at(0.97), at(2.05), r * 1.4, r * 1.45)], { d: 9, lumps: 2, paint });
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
    arm(F, [0.3, 1.24, 0.56], [2.4, 13, 4.4], 0.29, true);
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
  // The four that build on the slab while the game is played (view/crew.js). Their arms go up and out of the picture, past the camera.
  // On the left side of a piece that is being set down, which begins at x = 0: palm on its side, fingers away from us, the least of them at y = 0.
  one('hand-set', (F) => {
    F.put(GLOVE, [F.ball(-0.2, 0.42, 0.14, 0.17, 0.36, 0.32), ...F.many(4, (i) => F.coil([[-0.19, 0.12 + i * 0.2, 0.02], [-0.14, 0.11 + i * 0.2, -0.3], [-0.02, 0.1 + i * 0.2, -0.56 + Math.abs(i - 2) * 0.05]], 0.115, 0.1)), F.coil([[-0.16, 0.66, 0.28], [0.02, 0.6, 0.38], [0.13, 0.5, 0.3]], 0.12, 0.1)], { k: 0.045, d: 26, lumps: 1.3 });
    F.put(SEAM, F.many(3, (i) => F.rod([-0.36, 0.3 + i * 0.15, 0.02], [-0.35, 0.3 + i * 0.14, 0.26], 0.026)), { d: 34 }); arm(F, [-0.26, 0.68, 0.42], [-3.2, 11, 6], 0.27, true);
  }),
  // One finger that goes round a seam: its tip is at the middle of everything, and it comes from above.
  one('hand-smooth', (F) => {
    F.put(GLOVE, [F.coil([[0, 0.09, 0], [0.05, 0.42, 0.1], [0.2, 0.74, 0.24]], 0.105, 0.15), F.ball(0.32, 0.98, 0.42, 0.32, 0.3, 0.32), ...F.many(3, (i) => F.coil([[0.34 + i * 0.14, 0.86, 0.14 + i * 0.1], [0.4 + i * 0.13, 0.62, 0.12 + i * 0.11], [0.34 + i * 0.12, 0.6, 0.34 + i * 0.09]], 0.125, 0.115)), F.coil([[0.1, 0.92, 0.5], [0.02, 0.7, 0.4], [0.14, 0.58, 0.28]], 0.125, 0.11)], { k: 0.04, d: 26, lumps: 1.3 }); arm(F, [0.42, 1.28, 0.56], [2.6, 13, 4.6], 0.28, true);
  }),
  // The same hand with a tool in it, whose tip is at the middle of everything: a fork to score with, a brush for slip, a wooden rib to smooth with, and the toggle at one end of a cutting wire.
  ...['fork', 'brush', 'rib', 'wire'].map((tool) => one(`hand-${tool}`, (F) => {
    const grip = tool === 'rib' ? [0, 0.34, 0.1] : tool === 'wire' ? [0.03, 0.1, 0] : [0.1, 0.62, 0.12], up = (t, s = 0) => [grip[0] * t * 1.6 + s, 0.62 * t * 1.6, grip[2] * t * 1.6];
    if (tool === 'fork') F.put(0xc9ced8, [F.rod(up(0.34), up(1.25), 0.035, 0.045), F.ball(...up(0.3), 0.12, 0.07, 0.05), ...F.many(4, (i) => F.rod(up(0.24, -0.09 + i * 0.06), [-0.09 + i * 0.06, 0.01, 0], 0.024, 0.018))], { k: 0.01, d: 46, shine: 1 });
    else if (tool === 'rib') F.put(0xb9793f, [F.at(F.sheet([[-0.3, 0.04], [-0.17, 0], [0.17, 0], [0.3, 0.04], [0.33, 0.2], [0.2, 0.36], [0, 0.31], [-0.2, 0.36], [-0.33, 0.2]], 0.02, 0.02), [0, 0.01, 0], { x: 0.28 })], { d: 46, shine: 0.6 });
    else if (tool === 'wire') F.put(0x8a5a36, [F.rod([0.03, 0.1, -0.24], [0.03, 0.1, 0.24], 0.06)], { d: 46 });
    else { F.put(0x8a5a36, [F.rod(up(0.32), up(1.35), 0.045, 0.03)]); F.put(0xe8d3b0, [F.rod(up(0.3), [0, 0.03, 0], 0.075, 0.03)], { lumps: 1.4 }); }
    const at = (x, y, z) => [x + grip[0], y + grip[1], z + grip[2]];
    F.put(GLOVE, [F.coil([at(0.1, 0.02, -0.02), at(0.28, 0.32, -0.1), at(0.24, 0.74, 0.12)], 0.105, 0.15), F.coil([at(-0.1, 0.02, 0.04), at(-0.22, 0.32, 0.16), at(-0.05, 0.7, 0.38)], 0.115, 0.16), F.ball(...at(0.2, 0.88, 0.4), 0.34, 0.32, 0.34), ...F.many(3, (i) => F.coil([at(0.4 + i * 0.12, 0.82, 0.14 + i * 0.1), at(0.5 + i * 0.12, 0.52, 0.1 + i * 0.12), at(0.36 + i * 0.1, 0.4, 0.32 + i * 0.1)], 0.13, 0.115))], { k: 0.04, d: 26, lumps: 1.3 }); arm(F, at(0.3, 1.18, 0.54), [2.6, 13, 4.6], 0.28, true);
  })),
  // A fist, knuckles to the front, that comes down on whatever is at the middle of everything: four fingers, the least of them at the bottom, and the thumb
  // shut across the upper two. Nothing but the thumb may stick out at the sides, or it looks like a finger too many. The arm goes up and away.
  one('hand-fist', (F) => {
    F.put(GLOVE, [F.ball(0, 0.64, -0.14, 0.62, 0.66, 0.5), F.box(0, 0.16, -0.04, 0.42, 0.14, 0.36, 0.12), ...F.many(4, (i) => F.coil([[-0.42 - i * 0.015, 0.19 + i * 0.275, 0.1], [-0.27, 0.19 + i * 0.275, 0.4 + i * 0.012], [0.22, 0.19 + i * 0.275, 0.42 + i * 0.012], [0.4 + i * 0.015, 0.19 + i * 0.275, 0.1]], 0.145, 0.145))], { k: 0.035, d: 26, lumps: 1.2 });
    F.put(GLOVE, [F.coil([[-0.6, 0.86, 0.12], [-0.44, 0.93, 0.46], [-0.1, 0.87, 0.65], [0.14, 0.77, 0.65]], 0.185, 0.165)], { k: 0.03, d: 30, lumps: 1.2 });
    F.put(SEAM, F.many(3, (i) => F.rod([-0.2 + i * 0.2, 1.16, -0.34], [-0.17 + i * 0.17, 0.8, -0.56], 0.035)), { d: 34 }); arm(F, [0.04, 1.3, -0.16], [2.6, 8.4, -2.4], 0.4);
  }),
];
