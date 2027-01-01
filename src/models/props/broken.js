// What is on the whoops shelf (src/view/whoops.js): all of it went wrong, and none of it is thrown away. Sizes are those of the workshop (shop.js), and things stand at y = 0. Where a thing has come apart one sees the clay under its glaze.
import { glazed, sized } from '../form/prop.js';

const { PI, atan2, cos, hypot, sin } = Math, small = sized(2.6), one = (name, make, o) => small(`broken-${name}`, make, o), BARE = 0xb87850, DRY = 0xa8644a, BLUE = 0x5b93b4, PINK = 0xc07a88, CREAM = 0xeeddb8, GREEN = 0x7f9f6a, GOLD = 0xd8a05a;
export default [
  // Three bowls that melted into one another, and sat down.
  one('slump', (F) => { F.put(BLUE, F.melt(0.1, F.cut(F.pot([[0, 0.42], [0.18, 0.56], [0.5, 0.86]], { wall: 0.13, rings: 0.2 }), F.ball(0.1, 0.75, 0, 0.62, 0.45, 0.62), 0.06), F.ball(0.42, 0.2, 0.3, 0.5, 0.2, 0.42)), { d: 17, shine: 0.7, paint: glazed(BLUE, { foot: 0.1 }) }); F.put(CREAM, F.at(F.pot([[0, 0.3], [0.14, 0.42], [0.36, 0.66]], { wall: 0.11, rings: 0.2 }), [0.06, 0.3, 0.02], { z: 0.3, x: 0.12 }), { d: 19, shine: 0.7 }); }),
  // What a pot is once it has been on the floor: pieces of it swept together, with the handle on top.
  one('shards', (F) => {
    const bit = (x, z, r, a, c) => F.put(c, F.at(F.flat([[-r, -r * 0.7], [r * 0.5, -r], [r, 0.1 * r], [0.2 * r, r], [-0.8 * r, 0.5 * r]], { y: 0.06, t: 0.06, rim: 0.045, bevel: 0.03, soft: 0.02 }), [x, 0, z], { y: a }), { d: 20, shine: 0.6 }); [[-0.75, 0.1, 0.42, 0.4, GREEN], [0.1, 0.42, 0.4, 2.1, GREEN], [0.72, 0.05, 0.36, 4, BARE], [0.15, -0.45, 0.38, 5.2, GREEN], [-0.5, -0.6, 0.24, 1.2, BARE], [0.85, 0.66, 0.2, 3, GREEN]].forEach((b) => bit(...b));
    F.put(GREEN, F.coil([[-0.32, 0.17, 0.05], [-0.1, 0.2, -0.36], [0.35, 0.2, -0.3], [0.42, 0.17, 0.1]], 0.1), { d: 20, shine: 0.6 });
  }),
  // A plate in two halves, that somebody has laid together again.
  one('plate', (F) => { const half = (s) => { const edge = F.many(9, (i) => { const a = (i * PI) / 8; return [[s * sin(a), -cos(a)]]; }); return F.at(F.flat([...edge, [s * 0.1, 0.5], [s * -0.08, 0.1], [s * 0.12, -0.35]], { y: 0.07, t: 0.06, rim: 0.07, bevel: 0.2, soft: 0.03 }), [s * 0.16, 0, s * 0.08], { y: s * 0.07 }); }; const ring = (x, _, z) => (hypot(x, z) > 0.72 && hypot(x, z) < 0.92 ? PINK : CREAM); F.put(CREAM, half(1), { d: 19, shine: 0.7, paint: ring }); F.put(CREAM, half(-1), { d: 19, shine: 0.7, paint: ring }); }),
  // Somebody with a pointed hat, whose head has come off and lies beside them.
  one('head', (F) => { F.put(DRY, [F.cone(0, 0, 0, 0.5, 0.3, 0.95, 0.1), F.both((s) => F.coil([[s * 0.3, 0.8, 0], [s * 0.55, 0.55, 0.12], [s * 0.42, 0.3, 0.3]], 0.13))], { k: 0.08, d: 18, shine: 0.1 }); F.put(DRY, F.at(F.melt(0.05, F.ball(0, 0, 0, 0.34), F.ball(0, -0.04, 0.34, 0.1), F.cone(0, 0.16, 0, 0.36, 0.05, 0.72, 0.04)), [1.15, 0.34, 0.25], { z: -1.75, y: 0.4 }), { d: 20, shine: 0.1 }); }),
  // A vase with a hole blown into it, as happens when the clay was still wet inside.
  one('vase', (F) => { F.put(GOLD, F.cut(F.pot([[0, 0.4], [0.5, 0.68], [1.0, 0.6], [1.45, 0.3], [1.75, 0.42]], { wall: 0.12, rings: 0.2 }), F.form((x, y, z) => hypot(x * 0.95, (y - 0.82) * 1.05, z - 0.72) - 0.4 - 0.07 * sin(atan2(y - 0.82, x) * 5), -0.6, 0.2, 0.1, 0.6, 1.5, 1.2), 0.02), { d: 18, shine: 0.65, paint: glazed(GOLD, { foot: 0.12 }) }); F.put(BARE, F.at(F.flat([[-0.2, -0.16], [0.16, -0.2], [0.24, 0.12], [-0.1, 0.2]], { y: 0.05, t: 0.05, rim: 0.04, bevel: 0.03, soft: 0.02 }), [0.3, 0, 0.98], { y: 0.5 }), { d: 22 }); }),
  // A tower that did not want to stand straight, and has lost its battlements.
  one('tower', (F) => { const lean = (y) => 0.26 * y * y; F.put(DRY, F.worn(F.melt(0.06, F.string([[0, 0.6, 0, 0.58], [lean(0.7), 0.7, 0, 0.52], [lean(1.3), 1.3, 0, 0.47], [lean(1.75), 1.75, 0, 0.5]]), F.disc(0, 0.1, 0, 0.75, 0.1, 0.05)), (x, y, z) => 0.05 * Math.max(0, sin(y * 11)) + 0.03 * Math.max(0, sin(atan2(z, x - lean(y)) * 6))), { d: 17, shine: 0.1 }); F.put(DRY, [F.box(1.15, 0.14, 0.45, 0.17, 0.14, 0.15, 0.05), F.box(0.95, 0.12, 0.86, 0.13, 0.12, 0.16, 0.05), F.box(1.5, 0.12, 0.7, 0.15, 0.12, 0.12, 0.05)], { k: 0.001, d: 20, shine: 0.1 }); }),
];
