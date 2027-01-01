// What is in the shed that it all begins in (src/view/shed.js): a small kiln that somebody has mended, a door, and the few things whoever works here has. Sizes are those of the workshop (shop.js).
// Things stand at y = 0; what hangs on a wall has the wall at z = 0. All of it is old and has been used for something else before, and all of it is looked after.
import { sized } from '../form/prop.js';

const { PI, abs, hypot, max, sin } = Math, big = sized(5), small = sized(2.6), one = (name, make, o) => small(`shed-${name}`, make, o), METAL = { shine: 0.5 }, HUNG = { hung: true };
const OAK = 0xa87848, DARK = 0x6e4c34, PLANK = 0x8e7460, TIN = 0x98a2ac, RUST = 0xa8694a, BRICK = 0xb9603f, CREAM = 0xf0e0c0, WATER = 0x6fa3b8, PAPER = 0xfbf0d4, RED = 0xc8503c, GREEN = 0x6c9a54, YELLOW = 0xf2c230, BRASS = 0xd8a848;
const finger = (v) => { const t = 2 * (((v % 1) + 1) % 1) - 1; return 1 - t * t; };
export const CURLS = 5;      // how many flyers there are, each with its corner curled further (shed-flyer-1 to -5)

export default [
  // A small kiln out of an old drum, on four bricks. One side of it was patched, and its lid is held down by a stone. The box with the settings is on its front, where that of the class is as well (class-kiln).
  big('shed-kiln', (F) => {
    F.put(BRICK, F.both((s) => F.both((t) => [F.box(s * 1.35, 0.28, t * 1.25, 0.62, 0.27, 0.42, 0.1)])), { k: 0.001, d: 11, shine: 0.1 }); F.put(BRICK, [F.at(F.box(0, 0, 0, 0.66, 0.16, 0.4, 0.08), [-1.35, 0.7, 1.25]), F.at(F.box(0, 0, 0, 0.66, 0.16, 0.4, 0.08), [1.35, 0.7, 1.25]), F.both((s) => F.box(s * 1.35, 0.7, -1.25, 0.66, 0.16, 0.4, 0.08))], { k: 0.001, d: 11, shine: 0.1 });
    F.put(0xa08a78, F.thumbs(F.disc(0, 2.95, 0, 2.5, 2.1, 0.14), [[-2.4, 3.9, 0.9, 0.7, 0.12], [2.3, 1.9, 1.1, 0.8, 0.14]]), { d: 8, ...METAL, paint: (x, y, z) => (y + 0.25 * sin(x * 2.1 + z) + 0.15 * sin(z * 3.7) < 1.35 ? RUST : 0xa08a78) });
    F.put(0x80746c, [1.5, 4.5].map((y) => F.ring(0, y, 0, 2.5, 0.13)), { d: 10, ...METAL }); F.put(TIN, F.thumbs(F.at(F.box(0, 0, 0, 0.1, 0.62, 0.7, 0.08), [2.18, 3.5, 1.15], { y: -0.48 }), []), { d: 14, ...METAL }); F.put(0x6a6472, [-1, 1].flatMap((a) => [-1, 1].map((b) => F.ball(2.18 + 0.1 + 0.25 * -b * 0.9, 3.5 + a * 0.46, 1.15 + b * 0.46 + 0.05, 0.08))), { k: 0.001, d: 22, ...METAL });
    F.put(CREAM, F.wall(F.disc(0, 5.28, 0, 2.58, 0.26, 0.12), 2.58, 11, { h: 4, edge: 0.13, deep: 0.05, from: 3 }), { d: 9, shine: 0.1 }); F.put(0x8f8894, F.thumbs(F.ball(0.7, 5.84, 0.3, 0.72, 0.36, 0.55), [[0.4, 6.1, 0.6, 0.4, 0.08]]), { d: 13, shine: 0.1 });
    F.put(0xffb46a, F.ball(-1.2, 1.35, 2.25, 0.2, 0.2, 0.14), { d: 18, glow: [0xff7a20, 0.8] });
  }),
  // A tin pail that has been dropped, full to where a leak has filled it. The last drop has only just gone in: rings go out from it.
  one('pail', (F) => {
    F.put(TIN, F.thumbs(F.cut(F.cone(0, 0, 0, 0.72, 0.98, 1.5, 0.07), F.cone(0, 0.9, 0, 0.74, 0.88, 1.0, 0.03), 0.05), [[0.7, 0.6, 0.6, 0.5, 0.1], [-0.85, 1.0, 0.2, 0.34, 0.07]]), { d: 15, ...METAL }); F.put(TIN, [F.ring(0, 1.46, 0, 0.97, 0.08), F.ring(0, 0.12, 0, 0.74, 0.07)], { d: 15, ...METAL });
    F.put(WATER, F.worn(F.disc(0, 1.14, 0, 0.87, 0.1, 0.04), (x, y, z) => (y > 1.18 ? 0.05 * finger(hypot(x - 0.1, z + 0.05) * 3.2) * max(0, 1 - hypot(x - 0.1, z + 0.05) * 0.9) : 0)), { d: 16, shine: 0.9 });
    F.put(0x6a6472, F.coil([[-0.99, 1.4, 0], [-0.9, 1.2, 0.66], [0, 1.04, 1.06], [0.9, 1.2, 0.66], [0.99, 1.4, 0]], 0.06), { d: 18, ...METAL });
  }),
  // A jam jar with what grows round the shed in it.
  one('jar', (F) => {
    F.put(0xa8ccc4, F.pot([[0, 0.3], [0.5, 0.34], [0.68, 0.27], [0.8, 0.29]], { wall: 0.07 }), { d: 24, shine: 0.85 }); const stems = [[-0.34, 1.5, 0.1, YELLOW], [0.05, 1.78, -0.1, CREAM], [0.38, 1.42, 0.12, YELLOW], [0.2, 1.15, 0.3, RED]];
    F.put(GREEN, [stems.map(([x, y, z]) => F.coil([[x * 0.1, 0.2, 0], [x * 0.4, 0.8, z * 0.4], [x, y, z]], 0.045)), F.point([-0.05, 0.8, 0.1], [-0.5, 1.02, 0.25], 0.1, { flat: 0.4, tip: 0.2 }), F.point([0.08, 0.85, 0.1], [0.56, 0.95, 0], 0.1, { flat: 0.4, tip: 0.2 })], { k: 0.03, d: 26 });
    for (const [x, y, z, c] of stems) { F.put(c, F.many(6, (i) => { const a = (i * PI) / 3; return F.ball(x + 0.13 * Math.cos(a), y + 0.13 * sin(a), z + 0.03, 0.085, 0.085, 0.05); }), { k: 0.02, d: 30 }); F.put(c === YELLOW ? 0x9a5a2c : YELLOW, F.ball(x, y, z + 0.06, 0.08, 0.08, 0.06), { d: 32 }); }
  }),
  // The key to the shed, on its nail.
  one('key', (F) => {
    F.put(0x6a6472, F.rod([0, 0, 0], [0, 0.05, 0.3], 0.05), { d: 30, ...METAL }); const z = 0.16; F.put(RED, F.coil([[0, 0.02, z], [-0.11, -0.25, z], [0, -0.52, z], [0.11, -0.25, z], [0, 0.02, z]], 0.035), { d: 32 });
    F.put(BRASS, [F.hoop(0, -0.72, z, 0.2, 0.055), F.rod([0, -0.92, z], [0, -1.6, z], 0.055), F.box(0.13, -1.5, z, 0.12, 0.05, 0.05, 0.03), F.box(0.11, -1.33, z, 0.1, 0.045, 0.05, 0.03)], { k: 0.03, d: 30, shine: 0.7 });
  }, HUNG),
  // What was pinned up by the door: a flyer for a class. Its words are put on it by view/shed.js. Every time it is looked at again, its lower corner has curled a little more.
  ...Array.from({ length: CURLS }, (_, n) => one(`flyer-${n + 1}`, (F) => {
    const W = 0.95, H = 1.25, from = 1.5 - 0.17 * n, R = 0.5, lift = (x, y) => { const s = max(0, (x / W - y / H) / 1.0 - from); return R * (1 - Math.cos(Math.min(PI * 0.75, (s * 1.1) / R))); };
    F.put(PAPER, F.form((x, y, z) => { const b = max(abs(x) - W, abs(y) - H), q = abs(z - 0.07 - lift(x, y)) - 0.035; return (Math.hypot(max(b + 0.03, 0), max(q + 0.02, 0)) + Math.min(max(b + 0.03, q + 0.02), 0) - 0.025) * 0.6; }, -W - 0.05, -H - 0.05, 0, W + 0.05, H + 0.05, 1.5), { d: 30, shine: 0.05 });
    F.put(RED, F.ball(0, H - 0.16, 0.15, 0.1, 0.1, 0.08), { d: 30, shine: 0.6 });
  }, HUNG)),
  // A sheet of tin from somewhere else, nailed over the place where the rain came in.
  big('shed-patch', (F) => {
    F.put(TIN, F.worn(F.box(0, 0, 0.1, 1.5, 1.1, 0.06, 0.05), (x, y, z) => (z > 0.1 ? 0.05 * finger(x * 1.7) : 0)), { d: 14, ...METAL, paint: (x, y) => (y + 0.3 * sin(x * 2.3 + 1) < -0.72 ? RUST : TIN) });
    F.put(0x5a5660, [[-1.3, 0.9], [1.3, 0.92], [-1.32, -0.88], [1.28, -0.92], [0, 0.95]].map(([x, y]) => F.ball(x, y, 0.19, 0.1, 0.1, 0.07)), { k: 0.001, d: 22, ...METAL });
  }, HUNG),
  // A board that hangs from two nails. What is painted on it is in view/shed.js.
  big('shed-sign', (F) => {
    F.put(OAK, F.worn(F.box(0, 0, 0.16, 2.6, 0.78, 0.1, 0.07), (x, y, z) => (z > 0.2 ? 0.02 * max(0, sin(y * 9 + 0.6 * sin(x * 0.9))) ** 4 : 0)), { d: 12, shine: 0.15, paint: (x, y) => (max(abs(x) / 2.6, abs(y) / 0.78) > 0.93 + 0.02 * sin(x * 5 + y * 7) ? OAK : 0x34665f) });
    F.put(0x4a4450, F.both((s) => [F.ball(s * 1.7, 1.32, 0.08, 0.1, 0.1, 0.08), F.coil([[s * 1.7, 1.3, 0.1], [s * 1.72, 1.0, 0.14], [s * 1.7, 0.7, 0.16]], 0.05)]), { k: 0.02, d: 20, ...METAL });
  }, HUNG),
  // A rug, wound up out of strips of old clothes.
  big('shed-rug', (F) => {
    const r = (x, z) => hypot(x / 1.9, z), HUES = [RED, CREAM, 0x5f8a84, CREAM, YELLOW, 0x6e5a78, CREAM, RED]; F.put(RED, F.worn(F.form((x, y, z) => max((r(x, z) - 1.6) * 0.75, abs(y - 0.08) - 0.07), -3.1, 0, -1.65, 3.1, 0.18, 1.65), (x, y, z) => (y > 0.08 ? 0.05 * (1 - finger(r(x, z) * 5)) : 0)), { d: 13, shine: 0.05, paint: (x, _, z) => HUES[Math.min(7, Math.floor(r(x, z) * 5))] });
  }),
  // A door out of the same planks as the shed, with a board across it on a slant so that it does not hang.
  big('shed-door', (F) => {
    F.put(DARK, [F.both((s) => F.box(s * 2.05, 4, 0.12, 0.22, 4, 0.22, 0.08)), F.box(0, 8.1, 0.14, 2.45, 0.24, 0.25, 0.09)], { k: 0.04, d: 8, shine: 0.1 });
    F.put(0x5f8a84, F.scored(F.box(0, 3.95, 0.06, 1.85, 3.95, 0.11, 0.05), (x) => x + 0.46, 0.92, 0.06, 0.07), { d: 10, shine: 0.15, paint: (x, y) => (y + 0.35 * sin(x * 3.1) + 0.2 * sin(x * 7.3) < 0.9 ? PLANK : 0x5f8a84) });
    const slant = Math.atan2(4.4, 3.1); F.put(0x4f7670, [[1.5, 6.4].map((y) => F.box(0, y, 0.22, 1.75, 0.25, 0.09, 0.06)), F.at(F.box(0, 0, 0, 2.55, 0.23, 0.08, 0.06), [0, 3.95, 0.21], { z: slant })], { k: 0.03, d: 10, shine: 0.15 });
    F.put(0x4a4450, [[1.5, 6.4].map((y) => F.box(-1.3, y, 0.33, 0.6, 0.1, 0.05, 0.04)), F.box(1.45, 3.9, 0.22, 0.12, 0.3, 0.06, 0.04), F.coil([[1.45, 4.05, 0.28], [1.45, 4.0, 0.5], [1.45, 3.7, 0.5], [1.45, 3.65, 0.28]], 0.06)], { k: 0.03, d: 18, ...METAL });
  }),
];
