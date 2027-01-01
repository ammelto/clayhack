// What there is in the places after the clay class (src/view/places.js): a fair, a gallery, a museum, and what the sculptor has gathered by then. Sizes are those of the workshop (shop.js).
// Things stand at y = 0; what hangs on a wall has the wall at z = 0.
import { glazed, sized } from '../form/prop.js';

const { PI, abs, cos, hypot, max, min, sin } = Math, big = sized(5), small = sized(2.6), one = (name, make, o) => small(`place-${name}`, make, o), HUNG = { hung: true };
const GILT = 0xd8a848, RED = 0xb8402e, BLUE = 0x4f7fa8, CREAM = 0xf3e8d2, GREEN = 0x5f8f4e, LEATHER = 0x9a5f3a, SKY = 0xa9cfe0, HILL = 0x86a860, FAR = 0x6f9a8c, NIGHT = 0x3f4f78;
// A picture that is made of clay, as all of it is: what is near stands out further. w, h: from the middle to the edge of the frame.
const framed = (F, w, h, wood, back) => { const t = 0.16; F.put(wood, [F.both((s) => F.box(s * (w - t), 0, 0.14, t, h, 0.13, 0.06)), F.box(0, h - t, 0.14, w, t, 0.13, 0.06), F.box(0, -h + t, 0.14, w, t, 0.13, 0.06)], { k: 0.03, d: 16, shine: 0.45 }); F.put(back, F.box(0, 0, 0.06, w - 0.2, h - 0.2, 0.05, 0.03), { d: 15, shine: 0.1 }); };
const inside = (F, w, h, s) => F.keep(s, F.box(0, 0, 0.1, w - 0.3, h - 0.3, 0.14, 0.02));

export default [
  // What the best of them gets: a ribbon, folded round and round.
  one('rosette', (F) => {
    F.put(RED, [F.at(F.flat([[-0.16, 0], [0.16, 0], [0.24, 1.1], [0, 0.95], [-0.24, 1.1]], { y: 0, t: 0.05, rim: 0.05 }), [-0.16, -0.3, 0.06], { x: PI / 2, z: -0.18 }), F.at(F.flat([[-0.16, 0], [0.16, 0], [0.24, 1.1], [0, 0.95], [-0.24, 1.1]], { y: 0, t: 0.05, rim: 0.05 }), [0.16, -0.3, 0.06], { x: PI / 2, z: 0.18 })], { d: 24, shine: 0.3 });
    F.put(RED, F.many(14, (i) => { const a = (i * PI) / 7; return F.ball(0.52 * cos(a), 0.52 * sin(a), 0.14, 0.17, 0.17, 0.1); }), { k: 0.03, d: 24, shine: 0.3 }); F.put(CREAM, F.many(11, (i) => { const a = (i * 2 * PI) / 11; return F.ball(0.33 * cos(a), 0.33 * sin(a), 0.22, 0.13, 0.13, 0.08); }), { k: 0.03, d: 26 }); F.put(GILT, F.ball(0, 0, 0.26, 0.24, 0.24, 0.1), { d: 26, shine: 0.7 });
  }, HUNG),
  // Three pictures: hills with a path, a pot on a table, and a tower at night.
  one('frame-1', (F) => {
    framed(F, 1.4, 1.05, LEATHER, SKY); F.put(FAR, inside(F, 1.4, 1.05, F.melt(0.05, F.ball(-0.6, -0.55, 0.1, 0.9, 0.7, 0.1), F.ball(0.7, -0.6, 0.1, 0.8, 0.95, 0.1))), { d: 20 }); F.put(HILL, inside(F, 1.4, 1.05, F.ball(-0.1, -1.05, 0.14, 1.7, 0.72, 0.12)), { d: 20 });
    F.put(CREAM, F.coil([[0.2, -0.72, 0.26], [0.05, -0.56, 0.27], [0.22, -0.42, 0.25]], 0.06, 0.03), { d: 26 }); F.put(0xf2c230, F.ball(0.45, 0.52, 0.13, 0.17, 0.17, 0.06), { d: 26 });
  }, HUNG),
  one('frame-2', (F) => {
    framed(F, 0.95, 1.2, GILT, 0x8a5560); F.put(0xb98452, inside(F, 0.95, 1.2, F.box(0, -0.85, 0.14, 0.8, 0.32, 0.08, 0.03)), { d: 20 }); F.put(BLUE, F.melt(0.06, F.ball(0, -0.3, 0.16, 0.36, 0.36, 0.12), F.box(0, 0.12, 0.16, 0.14, 0.16, 0.07, 0.05), F.box(0, 0.28, 0.16, 0.22, 0.05, 0.08, 0.04)), { d: 24, shine: 0.6 });
    for (const [x, y, c] of [[-0.24, 0.66, 0xf2c230], [0.06, 0.8, CREAM], [0.3, 0.6, RED]]) { F.put(GREEN, F.coil([[x * 0.2, 0.28, 0.16], [x * 0.6, 0.45, 0.16], [x, y, 0.15]], 0.035), { d: 28 }); F.put(c, F.ball(x, y, 0.18, 0.13, 0.13, 0.07), { d: 28 }); }
  }, HUNG),
  one('frame-3', (F) => {
    framed(F, 1.75, 1.35, GILT, NIGHT); F.put(0x52606c, inside(F, 1.75, 1.35, F.melt(0.05, F.ball(-0.7, -1.2, 0.12, 1.3, 0.8, 0.12), F.ball(1.0, -1.25, 0.12, 1.1, 0.7, 0.12))), { d: 18 }); F.put(0xb9a58c, [F.box(-0.45, -0.1, 0.18, 0.28, 0.62, 0.09, 0.04), F.box(0.1, -0.35, 0.16, 0.4, 0.35, 0.08, 0.04), ...[-0.66, -0.45, -0.24].map((x) => F.box(x, 0.6, 0.18, 0.065, 0.1, 0.09, 0.03))], { k: 0.02, d: 22 });
    F.put(0xf2c230, [F.box(-0.45, 0.2, 0.28, 0.06, 0.1, 0.02, 0.02), F.box(0.2, -0.3, 0.25, 0.05, 0.08, 0.02, 0.02)], { k: 0.01, d: 30 }); F.put(CREAM, [F.ball(0.95, 0.65, 0.14, 0.2, 0.2, 0.07), ...[[0.4, 0.85], [-1.1, 0.75], [1.3, 0.2], [-0.05, 0.6]].map(([x, y]) => F.ball(x, y, 0.13, 0.045, 0.045, 0.04))], { k: 0.001, d: 30 });
  }, HUNG),
  // And one of a shed at night with the light on, which hangs where the sculptor sees it.
  one('frame-4', (F) => {
    framed(F, 1.3, 1.1, LEATHER, NIGHT); F.put(HILL, inside(F, 1.3, 1.1, F.ball(0, -1.15, 0.12, 1.8, 0.62, 0.12)), { d: 20 }); F.put(0x8f6b4a, F.scored(F.box(-0.05, -0.28, 0.16, 0.46, 0.36, 0.1, 0.03), (x) => x, 0.15, 0.025, 0.03), { d: 24 }); F.put(0x5a4234, F.at(F.box(0, 0, 0, 0.62, 0.07, 0.13, 0.03), [-0.05, 0.14, 0.18], { z: 0.16 }), { d: 24 });
    F.put(0xf7c95a, F.box(-0.22, -0.2, 0.26, 0.11, 0.12, 0.02, 0.02), { d: 30, shine: 0.5 }); F.put(0x5f8a84, F.box(0.17, -0.34, 0.26, 0.12, 0.26, 0.02, 0.02), { d: 28 }); F.put(CREAM, [[0.75, 0.6, 0.15], [-0.8, 0.65, 0.04], [0.25, 0.72, 0.035], [-0.35, 0.5, 0.035]].map(([x, y, r]) => F.ball(x, y, 0.13, r, r, 0.05)), { k: 0.001, d: 30 });
  }, HUNG),
  // A palm in a pot, as tall as somebody.
  big('place-palm', (F) => {
    F.put(CREAM, F.pot([[0, 0.72], [0.5, 0.86], [1.25, 0.98], [1.4, 1.02]], { wall: 0.14 }), { d: 12, shine: 0.6 }); F.put(0x5a4234, F.disc(0, 1.18, 0, 0.86, 0.08, 0.05), { d: 12 }); F.put(0x8a6848, F.coil([[0, 1.1, 0], [0.08, 2.4, 0.05], [-0.04, 3.9, 0]], 0.17, 0.12), { d: 14 });
    F.put(GREEN, F.many(9, (i) => { const a = (i * 2 * PI) / 9 + 0.2, up = i % 2 ? 1.5 : 0.95, r = i % 2 ? 1.05 : 1.3, x = cos(a), z = sin(a); return F.coil([[0, 3.8, 0], [x * r * 0.45, 3.9 + up * 0.8, z * r * 0.45], [x * r * 0.85, 3.9 + up * 0.7, z * r * 0.85], [x * r, 3.75 + up * 0.15, z * r]], 0.17, 0.06); }), { k: 0.03, d: 14, shine: 0.3 });
  }),
  // Flowers that somebody sent.
  one('flowers', (F) => {
    F.put(BLUE, F.pot([[0, 0.34], [0.35, 0.5], [0.75, 0.36], [0.95, 0.42]], { wall: 0.09, rings: 0.2 }), { d: 20, shine: 0.7, paint: glazed(BLUE, { foot: 0.08 }) }); const at = [[-0.5, 1.75, 0.1, RED], [-0.15, 2.05, -0.15, CREAM], [0.25, 1.9, 0.15, 0xe49ab0], [0.58, 1.6, -0.05, RED], [0.05, 1.55, 0.36, 0xf2c230], [-0.3, 1.45, 0.32, 0xe49ab0]];
    F.put(GREEN, at.map(([x, y, z]) => F.coil([[x * 0.15, 0.4, z * 0.2], [x * 0.5, 1.1, z * 0.5], [x, y, z]], 0.045)), { k: 0.02, d: 24 }); for (const [x, y, z, c] of at) F.put(c, F.melt(0.03, F.ball(x, y, z, 0.2, 0.17, 0.2), F.ball(x, y + 0.1, z, 0.12, 0.1, 0.12)), { d: 24, shine: 0.2 });
  }),
  // A cup that was won.
  one('cup', (F) => { F.put(0x5a4234, F.box(0, 0.16, 0, 0.42, 0.16, 0.42, 0.05), { d: 20 }); F.put(GILT, [F.cone(0, 0.3, 0, 0.3, 0.09, 0.3, 0.04), F.cone(0, 0.55, 0, 0.09, 0.12, 0.25, 0.04), F.pot([[0.78, 0.16], [1.0, 0.44], [1.5, 0.52], [1.62, 0.56]], { wall: 0.08 }), F.both((s) => F.coil([[s * 0.48, 1.45, 0], [s * 0.85, 1.4, 0], [s * 0.8, 1.05, 0], [s * 0.42, 0.98, 0]], 0.055))], { k: 0.04, d: 20, shine: 0.8 }); }),
  // A suitcase that has been packed.
  one('case', (F) => { F.put(LEATHER, F.worn(F.box(0, 0.75, 0, 1.15, 0.75, 0.36, 0.14), (x, y, z) => 0.03 * max(0, 1 - abs(z) / 0.05)), { d: 17, shine: 0.3 }); F.put(0x5a4234, [F.both((s) => F.box(s * 0.62, 0.76, 0, 0.1, 0.78, 0.39, 0.05)), F.coil([[-0.3, 1.5, 0], [-0.24, 1.76, 0], [0.24, 1.76, 0], [0.3, 1.5, 0]], 0.065)], { k: 0.02, d: 20, shine: 0.3 }); F.put(GILT, F.both((s) => F.box(s * 0.62, 1.15, 0.4, 0.07, 0.09, 0.03, 0.02)), { d: 26, shine: 0.7 }); }),
  // A bale of straw, which at a fair is a seat.
  big('place-bale', (F) => { F.put(0xd9b760, F.worn(F.box(0, 0.95, 0, 1.7, 0.95, 0.95, 0.12), (x, y, z) => 0.05 * max(0, sin(x * 11 + 2 * sin(y * 7 + z * 5)) * sin(y * 13 + x))), { d: 12, shine: 0.05 }); F.put(0x8a5a3a, F.both((s) => F.box(s * 0.75, 0.95, 0, 0.05, 0.98, 0.98, 0.04)), { d: 14 }); }),
  // What one sits on in a gallery.
  big('place-seat', (F) => { F.put(0x4a5a66, F.worn(F.box(0, 1.9, 0, 2.3, 0.3, 0.9, 0.2), (x, y) => (y > 1.9 ? 0.06 * max(0, 1 - min(abs(abs(x) - 0.77), 1) * 9) : 0)), { d: 12, shine: 0.3 }); F.put(0x6a4c34, F.both((s) => [F.box(s * 1.8, 0.82, 0.55, 0.13, 0.82, 0.13, 0.05), F.box(s * 1.8, 0.82, -0.55, 0.13, 0.82, 0.13, 0.05)]), { k: 0.001, d: 14 }); }),
];
