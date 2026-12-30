// The clay class (src/view/classroom.js): what lies on its tables, and what those who take it have left there. Sizes are those of the workshop (shop.js), whose shelves, stools and
// bags are in here as well. Things stand at y = 0; what hangs on a wall has the wall at z = 0. Raw clay is red earthenware.
//
// The class is the real world, so nothing here is as grand as what is in the dungeon. What it does show is how a thing is made: the clay is lying there half way, coiled, rolled, cut or pinched.
import { glazed, sized } from '../form/prop.js';

export const RAW = 0xa8644a, RAWS = [0xa8644a, 0xb06c50, 0x9c5c44];
const { PI, abs, atan2, cos, hypot, max, min, sin } = Math, OAK = 0xc99a62, STEEL = 0xaab4c2, WHITE = 0xf6f1e6, BLUE = 0x3f86cc, YELLOW = 0xf2c230, CREAM = 0xf0dca8, RED = 0xb8443a, METAL = { shine: 0.6 };

const big = sized(5), small = sized(2.6), one = (name, make, o) => small(`class-${name}`, make, o), clay = { d: 17, shine: 0.25 }, finger = (v) => { const t = 2 * (((v % 1) + 1) % 1) - 1; return 1 - t * t; };
// Rolled out under the pin, which left its strokes across it.
const rolled = (F, pts) => F.worn(F.flat(pts, { y: 0.08, t: 0.08, rim: 0.055, bevel: 0.14, soft: 0.05 }), (x, y, z) => (y > 0.05 ? 0.022 * finger(x * 1.7 + 0.1 * sin(z * 2)) : 0));
// Sets the hands of a clock (class-clock). hour: 0 to 24, with the minutes behind the dot.
export const setClock = (o, hour) => { for (const [name, turns] of [['hour', hour / 12], ['minute', hour % 1]]) { const h = o.getObjectByName(name); if (h) h.rotation.z = -turns * 2 * PI; } };
export default [
  // ---- raw clay, on its way to be something ----
  // Rolled out under the palm. One is wound up already: the foot of a pot.
  one('coils', (F) => {
    F.put(RAW, F.string(F.many(24, (i) => { const a = i * 0.72, r = 0.06 + i * 0.0235; return [[-0.72 + cos(a) * r, 0.125, 0.12 + sin(a) * r, 0.125]]; })), { k: 0.004, ...clay });
    F.put(RAW, [F.coil([[0.2, 0.13, 0.62], [0.7, 0.13, 0.5], [1.25, 0.13, 0.55]], 0.13), F.coil([[0.12, 0.13, 0.12], [0.6, 0.13, 0.2], [1.3, 0.13, 0.08]], 0.13), F.coil([[-0.55, 0.13, -0.66], [0.3, 0.13, -0.42], [1.15, 0.13, -0.6]], 0.13)], { k: 0.004, ...clay });
  }),
  one('slab', (F) => F.put(RAW, rolled(F, [[-1.05, -0.8], [0, -0.92], [0.95, -0.9], [1.1, 0], [1.04, 0.78], [0.1, 0.9], [-1.0, 0.82], [-1.1, 0]]), clay)),
  one('window', (F) => { F.put(RAW, F.cut(rolled(F, [[-1.05, -0.9], [0, -0.96], [1.0, -0.95], [1.1, 0.85], [0, 0.94], [-0.95, 0.95]]), F.disc(0.05, 0.1, 0, 0.56, 0.3, 0.02), 0.04), clay); F.put(RAW, F.coil([[1.3, 0.09, 0.62], [1.62, 0.09, 0.25], [1.5, 0.09, -0.3]], 0.09, 0.055), clay); }),
  one('strips', (F) => F.put(RAW, F.many(3, (i) => { const x = -0.7 + i * 0.62, mid = F.many(7, (j) => { const z = -0.95 + j * 0.32; return [[x + 0.16 * sin(z * 1.7 + i), z]]; }); return F.flat([...mid.map(([a, z]) => [a - 0.17, z]), ...mid.map(([a, z]) => [a + 0.17, z]).reverse()], { y: 0.07, t: 0.07, rim: 0.05, bevel: 0.08, soft: 0.03 }); }), { k: 0.004, ...clay })),
  // A ball, one with a thumb in it that will be a bowl, and one that was patted flat.
  one('balls', (F) => { F.put(RAW, F.cut(F.thumbs(F.ball(-0.48, 0.33, 0, 0.46, 0.35, 0.43), F.round(6, (c, s) => [[-0.48 + c * 0.45, 0.4, s * 0.42, 0.2, 0.04]])), F.ball(-0.48, 0.62, 0, 0.26, 0.36, 0.25), 0.1), clay); F.put(RAW, F.ball(0.45, 0.28, 0.27, 0.35, 0.29, 0.33), clay); F.put(RAW, F.thumbs(F.ball(0.3, 0.13, -0.5, 0.42, 0.14, 0.28), [-0.22, 0, 0.22].map((x) => [0.3 + x, 0.27, -0.5, 0.17, 0.06])), clay); }),
  // Built up out of coils. Below they are smeared into each other, further up they still show.
  one('cylinder', (F) => F.put(RAWS[1], F.worn(F.pot([[0, 0.62], [0.7, 0.63], [1.5, 0.58]], { wall: 0.2 }), (x, y, z) => { const t = 2 * ((((y - 1.5 + atan2(x, z) * 0.006) / 0.21) % 1 + 1) % 1) - 1; return hypot(x, z) > 0.5 ? 0.065 * t ** 4 * max(0, min(1, (y - 0.45) * 2)) : 0; }), { ...clay, d: 20 })),
  // ---- tools ----
  one('roller', (F) => { F.put(OAK, F.rod([-0.34, 0.24, 0], [0.34, 0.24, 0], 0.24), { d: 20, shine: 0.25 }); F.put(STEEL, F.coil([[-0.6, 0.24, 0], [-0.56, 0.2, 0.5], [0, 0.15, 0.72], [0.56, 0.2, 0.5], [0.6, 0.24, 0]], 0.065), { d: 24, ...METAL }); F.put(RED, F.string([[0, 0.14, 0.68, 0.08], [0, 0.13, 0.9, 0.12], [0, 0.12, 1.45, 0.11]]), { d: 24, shine: 0.4 }); }),
  // A fork to roughen with, a stick, and a ruler.
  one('tools', (F) => {
    F.put(RED, F.string([[-0.8, 0.09, -0.48, 0.08], [-0.3, 0.09, -0.53, 0.095], [0.3, 0.09, -0.59, 0.075]]), { d: 26, shine: 0.4 }); F.put(STEEL, [F.rod([0.28, 0.09, -0.59], [0.5, 0.09, -0.61], 0.06), F.box(0.55, 0.09, -0.615, 0.06, 0.05, 0.2, 0.04), F.many(3, (i) => F.rod([0.58, 0.09, -0.76 + i * 0.145], [0.95, 0.08, -0.78 + i * 0.145], 0.045, 0.035))], { k: 0.03, d: 30, ...METAL });
    F.put(OAK, F.string([[-0.85, 0.065, -0.14, 0.045], [0, 0.065, -0.05, 0.065], [0.45, 0.065, 0, 0.065], [0.7, 0.065, 0.03, 0.03]]), { d: 28, shine: 0.25 }); F.put(BLUE, F.box(0, 0.06, 0.5, 1.1, 0.055, 0.15, 0.035), { d: 26, paint: (x, y, z) => (z < 0.46 && ((x + 9) % 0.2) < 0.06 ? WHITE : BLUE) });
  }),
  one('spray', (F) => { F.put(WHITE, F.lathe([[0, 0.36], [0.72, 0.36], [0.98, 0.27], [1.18, 0.15]], { k: 0.08 }), { d: 18, shine: 0.6, paint: (_, y) => (y > 0.24 && y < 0.62 ? 0x3a4a5a : WHITE) }); F.put(YELLOW, [F.disc(0, 1.25, 0, 0.18, 0.1, 0.04), F.box(0, 1.46, 0.1, 0.13, 0.13, 0.33, 0.08), F.coil([[0, 1.4, 0.3], [0, 1.24, 0.35], [0, 1.1, 0.47]], 0.07)], { k: 0.06, d: 22, shine: 0.6 }); }),
  one('cup', (F) => { F.put(0x5a9a9a, F.pot([[0, 0.36], [0.78, 0.43]], { wall: 0.1, rings: 0.2 }), { d: 22, shine: 0.6, paint: glazed(0x5a9a9a, { foot: 0.1 }) }); for (const [x, z, a, c] of [[-0.12, 0, -0.32, RED], [0.12, 0.1, 0.26, BLUE], [0.02, -0.14, 0.05, YELLOW]]) { F.put(OAK, F.rod([x, 0.16, z], [x + a, 1.32, z * 1.6], 0.055), { d: 26 }); F.put(c, F.string([[x + a, 1.28, z * 1.6, 0.07], [x + a * 1.07, 1.4, z * 1.65, 0.11], [x + a * 1.2, 1.62, z * 1.75, 0.03]]), { d: 30 }); } }),
  // A bag for all of it, which sags where it is not full.
  one('bag', (F) => { F.put(0x8a3a34, F.worn(F.melt(0.2, F.box(0, 0.6, 0, 1.0, 0.56, 0.33, 0.26), F.box(0, 0.2, 0, 1.12, 0.2, 0.44, 0.18)), (x, y) => 0.06 * finger(x * 1.3 + 0.1) * max(0, 1 - ((y - 1.05) / 0.6) ** 2)), { d: 14, shine: 0.45 }); F.put(0x6e2c2a, F.both((s) => F.coil([[-0.5, 0.8, s * 0.36], [-0.48, 1.2, s * 0.34], [-0.33, 1.76, s * 0.3], [0.33, 1.76, s * 0.3], [0.48, 1.2, s * 0.34], [0.5, 0.8, s * 0.36]], 0.085)), { d: 19, shine: 0.45 }); }),
  // ---- what somebody left, who will be back ----
  // They made it themselves: a thumb is in the side of it, where it is held.
  one('mug', (F) => { F.put(YELLOW, [F.thumbs(F.pot([[0, 0.41], [0.86, 0.46]], { wall: 0.15 }), [[0, 0.5, 0.45, 0.26, 0.032]]), F.coil([[0.42, 0.68, 0], [0.8, 0.64, 0], [0.78, 0.3, 0], [0.42, 0.2, 0]], 0.095)], { k: 0.05, d: 20, shine: 0.6, paint: (x, y) => (y < 0.09 ? 0xb87850 : y > 0.34 && y < 0.54 && hypot(x, 0) < 0.45 ? WHITE : YELLOW) }); F.put(0x7a4526, F.disc(0, 0.64, 0, 0.315, 0.05, 0.03), { d: 20, shine: 0.8 }); }),
  one('specs', (F) => F.put(RED, [F.both((s) => [F.at(F.ring(0, 0, 0, 0.33, 0.085), [s * 0.44, 0.4, 0], { x: PI / 2 - 0.12 }), F.coil([[s * 0.8, 0.46, 0], [s * 0.78, 0.42, -0.5], [s * 0.5, 0.08, -1.05]], 0.07)]), F.coil([[-0.13, 0.46, 0.02], [0, 0.5, 0.03], [0.13, 0.46, 0.02]], 0.07)], { k: 0.05, d: 24, shine: 0.6 })),
  // Somebody has thought about how a hero is to look.
  one('sketch', (F) => {
    const limb = (x, y, [a, b, c, d]) => { const u = c - a, v = d - b, t = max(0, min(1, ((x - a) * u + (y - b) * v) / (u * u + v * v))); return hypot(x - a - u * t, y - b - v * t) < 0.04; }, lines = [[-0.34, 0.62, 0, 0.98], [0, 0.98, 0.34, 0.62], [-0.22, 0.08, -0.34, -0.5], [0.22, 0.08, 0.34, -0.5], [-0.34, -0.5, 0.34, -0.5], [0.26, -0.05, 0.62, 0.2], [0.62, -0.3, 0.62, 0.7], [-0.26, -0.05, -0.55, -0.25], [-0.14, -0.5, -0.14, -0.8], [0.14, -0.5, 0.14, -0.8]];
    F.put(WHITE, F.flat([[-0.85, -1.1], [0.85, -1.1], [0.85, 1.1], [-0.85, 1.1]], { y: 0.04, t: 0.04, rim: 0.03 }), { d: 34, paint: (x, _, z) => (abs(hypot(x, -z - 0.4) - 0.3) < 0.04 || lines.some((l) => limb(x, -z, l)) ? 0x4a4458 : WHITE) });
    F.put(BLUE, F.rod([0.95, 0.08, -0.5], [1.24, 0.08, 0.5], 0.075), { d: 24, shine: 0.4 }); F.put(OAK, F.point([1.235, 0.08, 0.48], [1.31, 0.075, 0.76], 0.075, { flat: 1, tip: 0.2 }), { d: 34 });
  }),
  // Thrown over a stool, whose seat is at y = 0. It is knitted: the ribs are drawn down it, and closer together along the hem.
  one('cardigan', (F) => {
    const wool = 0x6f9a8a, rib = 0x5d8576, all = F.melt(0.16, F.box(0, 0.1, 0, 1.12, 0.13, 0.95, 0.12), F.box(1.12, -0.62, 0.05, 0.14, 0.82, 0.86, 0.12), F.box(-0.15, -0.42, 1.0, 0.8, 0.62, 0.13, 0.12), F.coil([[-0.9, 0.12, 0.6], [-1.2, -0.05, 0.75], [-1.26, -0.8, 0.8], [-1.16, -1.55, 0.72]], 0.25, 0.2)), hem = (x, y) => y < -1.2 || (x < 0.9 && x > -1 && y < -0.82);
    F.put(wool, F.worn(all, (x, y, z) => hem(x, y) ? 0.04 * (1 - finger((x + (x > 0.9 ? z : 0)) * 4.6)) : 0.05 * finger(x * 0.8 + z * 0.5 + 0.2) * finger(x * 0.3 - z * 0.7)), { d: 15, shine: 0.1, paint: (x, y) => (hem(x, y) ? rib : wool) }); F.put(CREAM, F.many(3, (i) => F.thumbs(F.ball(0.42, -0.1 - i * 0.32, 1.15, 0.1, 0.1, 0.06), [[0.42, -0.1 - i * 0.32, 1.22, 0.06, 0.03]])), { d: 26 });
  }, { hung: true }),
  // ---- round the room ----
  // A round kiln with a lid, in steel with bands round it, and the box that keeps an eye on it.
  big('class-kiln', (F) => {
    F.put(0x5a5660, F.round(4, (c, s) => F.rod([c * 1.9, 0, s * 1.9], [c * 1.8, 0.75, s * 1.8], 0.18), 0.78), { k: 0.02, d: 10 }); F.put(STEEL, F.disc(0, 2.95, 0, 2.5, 2.25, 0.12), { d: 8, ...METAL }); F.put(0x7a8492, [[0.9, 2.2, 3.65].map((y) => F.ring(0, y, 0, 2.5, 0.12)), F.box(0, 5.5, -2.55, 0.5, 0.9, 0.16, 0.06), F.both((s) => F.box(s * 0.3 - 0.9, 2.95, 2.36, 0.1, 2.0, 0.14, 0.06))], { k: 0.03, d: 10, ...METAL });
    F.put(CREAM, F.wall(F.disc(0, 5.42, 0, 2.56, 0.26, 0.12), 2.56, 11, { h: 4, edge: 0.13, deep: 0.05, from: 3 }), { d: 9 }); F.put(STEEL, [F.ring(0, 5.42, 0, 2.55, 0.11), F.coil([[-0.5, 5.4, 2.6], [-0.45, 5.5, 3.0], [0.45, 5.5, 3.0], [0.5, 5.4, 2.6]], 0.11)], { k: 0.03, d: 12, ...METAL });
    F.put(RED, F.box(1.5, 2.9, 2.25, 0.62, 1.0, 0.32, 0.12), { d: 13, shine: 0.4 }); F.put(WHITE, [F.box(1.5, 3.4, 2.58, 0.42, 0.24, 0.05, 0.04), F.many(3, (i) => F.ball(1.13 + i * 0.37, 2.6, 2.58, 0.13, 0.13, 0.08))], { k: 0.01, d: 20 }); F.put(0xffb46a, F.many(2, (i) => F.ball(-0.1, 2.0 + i * 1.9, 2.52, 0.18, 0.18, 0.12)), { d: 18 });
  }),
  // Posts to stand the shelves of a kiln on: little blocks with a hole through them.
  one('bricks', (F) => { const at = []; for (let y = 0; y < 3; y++) for (let x = 0; x < 6 - y; x++) if ((x * 3 + y * 5) % 7) at.push([-1.5 + x * 0.6 + y * 0.28 + 0.03 * ((x * 7) % 3), 0.28 + y * 0.55]); for (const [c, own] of [[CREAM, (i) => i % 3], [0xe6c98c, (i) => !(i % 3)]]) F.put(c, at.filter((_, i) => own(i)).map(([x, y]) => F.cut(F.box(x, y, 0, 0.27, 0.26, 0.42, 0.08), F.rod([x, y, -0.6], [x, y, 0.6], 0.13), 0.03)), { k: 0.001, d: 17, shine: 0.1 }); }),
  // What did not come out as it was meant to: a vase that sat down, a mug whose handle fell off, and half a bowl.
  one('whoops', (F) => {
    F.put(0x7aa2b8, F.cut(F.melt(0.2, F.worn(F.ball(-1.5, 0.42, 0, 0.72, 0.42, 0.62), (x, y) => 0.05 * finger(y * 4.5 + x * 0.4)), F.rod([-1.5, 0.6, 0], [-1.02, 0.95, 0.12], 0.3, 0.27)), F.rod([-1.1, 0.88, 0.1], [-0.7, 1.2, 0.2], 0.17), 0.04), { d: 17, shine: 0.6 });
    const crack = F.coil([[0.06, 0.95, 0.44], [-0.02, 0.72, 0.44], [0.08, 0.55, 0.44], [0.02, 0.32, 0.42]], 0.075, 0.02); F.put(0xd8a05a, [F.cut(F.pot([[0, 0.41], [0.85, 0.46]], { wall: 0.1, rings: 0.21 }), crack, 0.02), F.both((s) => F.ball(0.44, 0.44 + s * 0.2, 0, 0.09, 0.1, 0.11))], { k: 0.05, d: 21, shine: 0.6 }); F.put(0xd8a05a, F.coil([[0.52, 0.09, 0.42], [0.82, 0.09, 0.52], [0.78, 0.09, 0.82], [0.46, 0.09, 0.76]], 0.09), { d: 22, shine: 0.6 });
    F.put(0xb65a78, F.cut(F.pot([[0, 0.34], [0.1, 0.38], [0.62, 0.72]], { x: 1.5, wall: 0.13, rings: 0.2 }), F.form((x, y, z) => (0.12 + 0.09 * sin(y * 9) - (x - 1.5) * 0.7 - z * 0.7) * 0.8, 1, -0.1, -1, 2.4, 0.9, 1), 0.03), { d: 18, shine: 0.6, paint: glazed(0xb65a78, { x: 1.5, foot: 0.1 }) });
  }),
  one('clock', (F) => {
    F.put(0x3a3440, F.hoop(0, 0, 0.12, 0.95, 0.12), { d: 15 }); F.put(WHITE, F.coin(0, 0, 0.09, 0.93, 0.07, 0.03), { d: 20 });
    F.put(0x3a3440, Array.from({ length: 12 }, (_, i) => { const a = (i * PI) / 6, r = i % 3 ? 0.71 : 0.66; return F.rod([r * sin(a), r * cos(a), 0.165], [0.78 * sin(a), 0.78 * cos(a), 0.165], 0.035); }), { k: 0.001, d: 30 }); F.put(RED, F.ball(0, 0, 0.24, 0.1, 0.1, 0.06), { d: 26 });
    for (const [name, long, r] of [['hour', 0.42, 0.065], ['minute', 0.64, 0.05]]) F.part(name, [0, 0, 0], () => F.put(0x3a3440, F.rod([0, 0, 0.2], [0, long, 0.2], r), { d: 24 }));
  }, { hung: true }),
];
