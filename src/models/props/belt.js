// The belt that Fire opens (src/view/belt.js): a strap with a quiver on it for what is readied, and a tongue of leather or a pouch for each other thing.
// Seen from the front like the spell book: x goes right, y goes up, and what hangs there is in front of z = 0. Its size follows game/belt.js.
//
// It is all rolled out flat, cut, and pressed thinner along the edge, as leather is; what holds two pieces together is a stitch or a stud, and both are as big as a fingertip.
import { LOOP, beltShape, sag } from '../../game/belt.js';
import { sized } from '../form/prop.js';
const { PI, abs, cos, hypot, max, round, sin } = Math, LEATHER = 0x8f5a3c, DARK = 0x5e4036, INSIDE = 0x35231d, SUEDE = 0xc9a57c, THREAD = 0xf3e2b8, GOLD = 0xe9b040, STEEL = 0xcfd6e0, WOOD = 0xb07848, CREAM = 0xf6ead0, RED = 0xd1483f, METAL = { shine: 0.55 };
export const HIDE = { LEATHER, DARK, INSIDE, GOLD };      // the icon for it on the bench is of the same (quiver.js)
const made = sized(2.4), one = (name, make) => made(name, make, { hung: true });
// Stitches along some lines, each a little roll of clay with its ends pressed in.
const sew = (F, lines, { gap = 0.3, z = 0.1, long = 0.075, r = 0.042 } = {}) => F.copies(THREAD, F.coil([[-long, 0, -0.02], [0, 0, 0.012], [long, 0, -0.02]], r), lines.flatMap(([[ax, ay], [bx, by]]) => { const n = max(1, round(hypot(bx - ax, by - ay) / gap)), a = Math.atan2(by - ay, bx - ax); return F.many(n, (i) => { const t = (i + 0.5) / n; return [[ax + (bx - ax) * t, ay + (by - ay) * t, z, a]]; }); }));
const stud = (F, x, y, z, r = 0.1) => F.put(GOLD, F.thumbs(F.ball(x, y, z, r, r, r * 0.75), [[x, y, z + r * 0.8, r * 0.6, 0.02]]), { ...METAL, d: 34 });
const strapOf = ({ cols = 5 }) => beltShape(cols, 1).strap;
// Three feathers round a shaft, each scored where the barbs lie.
const vanes = (F, color, from, to, wide) => F.put(color, F.many(3, (i) => F.at(F.scored(F.sheet([[0.02, from], [wide, from + (to - from) * 0.28], [wide, to + 0.05], [0.02, to - 0.05]], { t: 0.045, rim: 0.03, bevel: wide }), (x, y) => y - x * 0.7, (to - from) / 3.4, 0.03, 0.16), [0, 0, 0], { y: 0.35 + i * 2.094 })), { k: 0.004, d: 32 });
const knot = (F, x, y, z, r = 0.1) => F.ball(x, y, z, r * 1.15, r, r);

// Arrows by their looks: shaft, head and feathers.
const ARROWS = { arrow: [WOOD, STEEL, RED], 'elven arrow': [0xd9b98a, 0xdcecd6, 0x5fae7a], 'orcish arrow': [0x6b4a38, 0x7d7a86, 0x565d80], 'silver arrow': [0xb9b3aa, 0xf4f8ff, 0x74a9ec], ya: [0xe0bd74, STEEL, CREAM] };

export default [
  one('belt-strap', (F, spec) => {
    const n = 22, W = strapOf(spec), h = 0.36, at = (i) => (i / n) * W, up = F.many(n + 1, (i) => [[at(i), sag(W, at(i)) + h]]), down = up.map(([x, y]) => [x, y - 2 * h]).reverse(), line = (o) => F.many(n, (i) => [[[at(i), sag(W, at(i)) + o], [at(i + 1), sag(W, at(i + 1)) + o]]]);
    // A groove along either edge, for the stitches to lie in.
    F.put(LEATHER, F.worn(F.sheet([...up, ...down], { t: 0.12, rim: 0.07, bevel: 0.2, soft: 0.05 }), (x, y) => { const q = 1 - ((abs(y - sag(W, x)) - 0.23) / 0.07) ** 2; return q > 0 ? 0.03 * q * q : 0; }), { d: 14, shine: 0.3 }); sew(F, [...line(0.23), ...line(-0.23)], { gap: 0.36, z: 0.115 });
  }),
  // The buckle, and the end of the belt pulled through it.
  one('belt-buckle', (F) => { const p = F.many(33, (i) => { const a = (i / 32) * 2 * PI + PI / 2; return [[Math.sign(cos(a)) * abs(cos(a)) ** 0.5 * 0.36, Math.sign(sin(a)) * abs(sin(a)) ** 0.5 * 0.47, 0.16]]; }); F.put(GOLD, F.coil(p, 0.105), { ...METAL, d: 26 }); F.put(GOLD, [F.coil([[-0.38, 0, 0.27], [0, 0, 0.29], [0.4, 0, 0.27]], 0.075, 0.06), F.ball(-0.37, 0, 0.23, 0.12)], { ...METAL, k: 0.06, d: 30 }); }),
  // The quiver: the mouth is at y = 0 and it hangs down from there.
  one('belt-quiver', (F) => {
    const H = 3.5, inside = (c) => (x, y, z) => (y > -0.88 && hypot(x, z) < 0.71 ? INSIDE : c), hole = F.cone(0, -0.9, 0, 0.6, 0.69, 1.4);
    F.put(LEATHER, F.cut(F.drawn(F.lathe([[-H, 0.54], [-H + 0.5, 0.62], [-1.6, 0.74], [0, 0.82]]), 13, 0.035, { over: (y) => (y < -0.5 && y > -H + 0.35 ? 1 : 0) }), hole, 0.05), { d: 15, shine: 0.3, paint: inside(LEATHER) });
    // A collar folded over the mouth, and pressed down with a thumb all the way round.
    F.put(DARK, F.cut(F.thumbs(F.lathe([[-0.5, 0.83], [-0.42, 0.9], [-0.12, 0.92], [0.02, 0.84]], { k: 0.08 }), F.round(9, (c, s) => [[c * 0.91, -0.27, s * 0.91, 0.24, 0.05]], PI / 2)), hole, 0.05), { d: 18, shine: 0.35, paint: inside(DARK) });
    F.put(DARK, [F.lathe([[-H - 0.36, 0.3], [-H - 0.2, 0.5], [-H + 0.42, 0.65]], { k: 0.08 })], { d: 18, shine: 0.35 }); F.put(GOLD, [F.ring(0, -H + 0.46, 0, 0.62, 0.07), F.ball(0, -H - 0.4, 0, 0.17)], { ...METAL, k: 0.002, d: 22 });
    // A star pressed on to its front, and a seam down either side of it.
    F.put(GOLD, F.round(5, (c, s) => F.point([0, -1.42, 0.75], [c * 0.4, -1.42 + s * 0.4, 0.73], 0.17, { flat: 0.6, tip: 0.35, side: [0, 0, 1] }), PI / 2), { ...METAL, k: 0.05, d: 28 });
    for (const a of [-0.7, 0.7]) { const g = F.many(6, (i) => { const y = -0.78 - i * 0.37, r = 0.835 + (y / H) * 0.27; return [[sin(a) * r, y, cos(a) * r, PI / 2]]; }); F.copies(THREAD, F.coil([[-0.085, 0, -0.02], [0, 0, 0.01], [0.085, 0, -0.02]], 0.045), g); }
  }),
  // What each thing hangs on: a tongue of leather over the belt, and a band that holds the thing on.
  one('belt-tab', (F) => {
    F.put(DARK, F.sheet([[-0.46, 0.4], [0.46, 0.4], [0.48, -2.1], [0.3, -2.36], [0, -2.46], [-0.3, -2.36], [-0.48, -2.1]], { z: 0.06, t: 0.1, rim: 0.055, bevel: 0.16, soft: 0.04 }), { d: 20, shine: 0.3 }); stud(F, 0, 0.17, 0.17, 0.11);
    sew(F, [[[-0.35, 0.1], [-0.35, -2.05]], [[0.35, 0.1], [0.35, -2.05]]], { gap: 0.31, z: 0.155 });
  }),
  one('belt-band', (F) => { F.put(LEATHER, F.string([[-0.47, 0, 0.1, 0.12], [-0.36, 0, 0.36, 0.11], [0, 0, 0.44, 0.12], [0.36, 0, 0.36, 0.11], [0.47, 0, 0.1, 0.12]]), { d: 30, shine: 0.3 }); for (const s of [-1, 1]) stud(F, s * 0.45, 0, 0.22, 0.09); }),
  // A pouch for what is slung: stones and gems. It stands open.
  one('belt-pouch', (F) => {
    const body = F.melt(0.35, F.ball(0, -1.5, 0.12, 0.92, 0.78, 0.55), F.box(0, -0.85, 0.1, 0.62, 0.5, 0.36, 0.3)), hole = F.ball(0, -0.42, 0.16, 0.56, 0.42, 0.34), in_ = (x, y, z) => hypot(x / 0.56, (y + 0.42) / 0.42, (z - 0.16) / 0.34) < 1.12;
    // Gathered where the string goes round it.
    F.put(LEATHER, F.cut(F.worn(body, (x, y) => { const t = ((x * 3.1) % 1 + 1) % 1 * 2 - 1, q = max(0, 1 - ((y + 1.02) / 0.5) ** 2); return 0.07 * (1 - t * t) * q; }), hole, 0.08), { d: 17, shine: 0.3, paint: (x, y, z) => (y > -0.85 && in_(x, y, z) ? INSIDE : LEATHER) });
    F.put(THREAD, [F.coil([[-0.68, -0.92, 0.38], [-0.3, -1.0, 0.54], [0.3, -1.0, 0.54], [0.68, -0.92, 0.38]], 0.08), knot(F, 0.14, -1.02, 0.6, 0.14), F.coil([[0.12, -1.04, 0.6], [0.0, -1.27, 0.69], [0.02, -1.52, 0.71]], 0.065, 0.085), F.coil([[0.16, -1.04, 0.6], [0.36, -1.24, 0.68], [0.36, -1.46, 0.68]], 0.065, 0.085)], { k: 0.03, d: 28 });
    F.put(DARK, F.both((s) => F.sheet([[s * 0.36 - 0.14, 0.44], [s * 0.36 + 0.14, 0.44], [s * 0.36 + 0.14, -0.72], [s * 0.36 - 0.14, -0.72]], { z: 0.08, t: 0.1, rim: 0.06, soft: 0.04 })), { k: 0.002, d: 24, shine: 0.3 }); for (const s of [-1, 1]) stud(F, s * 0.36, 0.17, 0.2, 0.09);
  }),

  // A slip of clay for a few words, on two cords that come down between the tongues.
  one('belt-sign', (F, { cols = 5 }) => {
    const x = LOOP * (cols % 2 ? 1.5 : 2); for (const s of [-1, 1]) F.put(THREAD, F.coil([[s * x, 2.75, -0.08], [s * x, 1.3, -0.04], [s * x, -0.1, 0.05]], 0.06), { d: 26 });
    F.put(SUEDE, F.box(0, -0.52, 0.05, 2.75, 0.54, 0.1, 0.1), { d: 17 }); for (const s of [-1, 1]) F.put(THREAD, knot(F, s * x, -0.12, 0.17, 0.1), { d: 34 });
  }),
  // The last place: a pouch for everything else the hero carries, tied up, with some of it sticking out.
  one('belt-else', (F) => {
    F.put(DARK, F.sheet([[-0.2, 0.4], [0.2, 0.4], [0.2, -0.62], [-0.2, -0.62]], { z: 0.04, t: 0.1, rim: 0.06, soft: 0.04 }), { d: 24, shine: 0.3 }); stud(F, 0, 0.17, 0.15);
    F.put(RED, F.thumbs(F.ball(-0.17, -0.56, 0.24, 0.19), [[-0.17, -0.37, 0.26, 0.1, 0.05]]), { d: 34, shine: 0.5 }); F.put(DARK, F.coil([[-0.17, -0.42, 0.25], [-0.16, -0.32, 0.27], [-0.1, -0.24, 0.28]], 0.04), { d: 40 });      // an apple
    F.put(CREAM, F.rod([0.13, -0.8, 0.2], [0.27, -0.3, 0.24], 0.12), { d: 34 }); F.put(0x4a72c4, F.at(F.ring(0, 0, 0, 0.12, 0.045), [0.225, -0.46, 0.226], { z: -0.27 }), { d: 40 });      // and a scroll
    const gather = (x, y, z) => { const t = (((Math.atan2(x, z - 0.2) / PI) * 4.5) % 1 + 1) % 1 * 2 - 1; return 0.06 * (1 - t * t) * max(0, 1 - ((y + 0.95) / 0.55) ** 2); };
    F.put(LEATHER, F.worn(F.melt(0.16, F.ball(0, -1.6, 0.2, 0.56, 0.56, 0.44), F.lathe([[-1.35, 0.42], [-1.05, 0.25], [-0.9, 0.24], [-0.62, 0.4]], { z: 0.2, sz: 0.85 })), gather), { d: 24, shine: 0.3 });
    F.put(THREAD, [F.ring(0, -0.94, 0.2, 0.26, 0.075), knot(F, 0.1, -0.95, 0.47, 0.12), F.coil([[0.08, -0.95, 0.47], [-0.03, -1.14, 0.58], [0, -1.33, 0.66]], 0.055, 0.075), F.coil([[0.12, -0.95, 0.47], [0.27, -1.11, 0.57], [0.27, -1.28, 0.62]], 0.055, 0.075)], { k: 0.03, d: 30 });
  }),

  // Missiles one at a time, standing up, with the middle at 0. Arrows, bolts and darts have their feathers at the top.
  ...Object.entries(ARROWS).map(([name, [shaft, head, feathers]]) => one(`shot-${name}`, (F) => { F.put(shaft, [F.rod([0, -1.3, 0], [0, 1.25, 0], 0.062), F.ball(0, 1.28, 0, 0.085)], { d: 26 }); F.put(head, F.point([0, -1.2, 0], [0, -1.62, 0], 0.17, { side: [0, 0, 1], flat: 0.5, tip: 0.12 }), { ...METAL, d: 36 }); vanes(F, feathers, 0.55, 1.18, 0.23); F.put(CREAM, F.ring(0, 0.46, 0, 0.055, 0.04), { d: 40 }); })),
  one('shot-crossbow bolt', (F) => { F.put(0x7d5232, F.rod([0, -0.62, 0], [0, 0.72, 0], 0.09), { d: 30 }); F.put(STEEL, F.point([0, -0.6, 0], [0, -1.04, 0], 0.17, { flat: 0.95, tip: 0.1 }), { ...METAL, d: 36 }); vanes(F, 0x4a72c4, 0.28, 0.72, 0.21); }),
  one('shot-dart', (F) => { F.put(STEEL, F.point([0, -0.26, 0], [0, -0.88, 0], 0.075, { flat: 0.95, tip: 0.2 }), { ...METAL, d: 40 }); F.put(GOLD, F.lathe([[-0.34, 0.08], [-0.16, 0.14], [0.06, 0.1], [0.14, 0.11]], { k: 0.04 }), { ...METAL, d: 34 }); F.put(WOOD, F.rod([0, 0.1, 0], [0, 0.6, 0], 0.055), { d: 34 }); vanes(F, 0x5fa553, 0.36, 0.86, 0.25); }),
  one('shot-boomerang', (F) => { const l = (r) => F.many(25, (i) => { const a = (i / 24 - 0.5) * 2, w = r * (1 - 0.45 * abs(a) ** 9); return [[cos(a) * 0.95 - 0.62 - abs(a) * 0.12, sin(a), w]]; }), o = l(0.17), f = [...o.map(([x, y, w]) => [x + w * cos(y), y + w * sin(y)]), ...o.map(([x, y, w]) => [x - w * cos(y), y - w * sin(y)]).reverse()]; F.put(WOOD, F.sheet(f, { z: 0.1, t: 0.1, rim: 0.045, bevel: 0.15, soft: 0.03 }), { d: 28, shine: 0.3, paint: (x, y) => (abs(abs(y) - 0.55) < 0.08 ? RED : WOOD) }); }),
  one('shot-stones', (F) => { F.put(0x9a98a4, F.ball(-0.3, 0, 0, 0.25, 0.2, 0.2), { d: 30 }); F.put(0x77707f, F.ball(0.12, 0.02, 0.12, 0.26, 0.19, 0.2), { d: 30 }); F.put(0xb9b3aa, F.ball(-0.07, 0.22, -0.02, 0.21, 0.17, 0.18), { d: 30 }); F.put(0x45a9a6, F.at(F.box(0, 0, 0, 0.13, 0.13, 0.13, 0.035), [0.37, 0.18, 0.04], { x: 0.5, z: 0.6 }), { d: 36, shine: 0.7 }); }),
];
