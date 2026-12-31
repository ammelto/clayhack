// The box that keeps an eye on the kiln (ui/kilnbox.js), which has the settings on it: a dial, knobs that point one way or the other, a lever with a lamp over it, a latch that opens it, a red button that stops everything, and the maker's plate. All of it
// faces us, with its middle at 0 and the face of the box at z = 0. The class has a kiln like that (classroom.js), and so its colours are those.
import { sized } from '../form/prop.js';
const { PI, atan2, cos, sin } = Math, STEEL = 0xaab4c2, DARK = 0x4a4452, GREY = 0x7a8492, RED = 0xc23b2c, YELLOW = 0xf2c230, CREAM = 0xf0dca8, RUST = 0xd9762f, METAL = { shine: 0.35 }, made = sized(2.4), one = (name, make) => made(`kiln-${name}`, make, { hung: true });
const screw = (F, x, y, a, z = 0.02, r = 0.2) => F.cut(F.coin(x, y, z, r, 0.14, 0.05), F.rod([x - cos(a) * r * 1.2, y - sin(a) * r * 1.2, z + 0.15], [x + cos(a) * r * 1.2, y + sin(a) * r * 1.2, z + 0.15], 0.045), 0.01), round = (r, n = 28) => Array.from({ length: n }, (_, i) => [r * cos((i / n) * 2 * PI), r * sin((i / n) * 2 * PI)]);
export default [
  // It is held off the hot side of the kiln by four arms, and is hollow: behind its door are all the rest of the switches (ui/wiring.js).
  one('shell', (F, { cols = 10, rows = 12 }) => {
    const w = cols / 2, h = rows / 2; F.put(GREY, F.both((s) => F.rod([s * w * 0.6, h * 0.6, -1.7], [s * w * 0.45, h * 0.6, -4.4], 0.3)), { k: 0.04, d: 10, ...METAL }); F.put(GREY, F.both((s) => F.rod([s * w * 0.6, -h * 0.6, -1.7], [s * w * 0.45, -h * 0.6, -4.4], 0.3)), { k: 0.04, d: 10, ...METAL });
    F.put(RED, F.cut(F.box(0, 0, -0.96, w, h, 0.6, 0.3), F.box(0, 0, -0.6, w - 0.36, h - 0.36, 0.7, 0.16), 0.05), { d: 8, shine: 0.3 }); F.put(DARK, F.box(0, 0, -1.26, w - 0.3, h - 0.3, 0.08, 0.04), { d: 8, shine: 0.1 });
  }),
  // The door, which has everything else on it. It hangs on its left side.
  one('door', (F, { cols = 10, rows = 12 }) => {
    const w = cols / 2, h = rows / 2; F.put(RED, F.box(0, 0, -0.17, w, h, 0.17, 0.14), { d: 8, shine: 0.3 }); F.put(STEEL, F.box(0, 0, -0.32, w - 0.5, h - 0.5, 0.07, 0.05), { d: 9, ...METAL }); F.put(STEEL, F.box(0, 0, -0.08, w - 0.3, h - 0.3, 0.1, 0.09), { d: 9, ...METAL }); F.put(GREY, [[-1, -1, 0.5], [1, -1, -0.8], [-1, 1, 1.9], [1, 1, 0.1]].map(([x, y, a]) => screw(F, x * (w - 0.72), y * (h - 0.72), a)), { k: 0.01, d: 24, ...METAL });
  }),
  // How loud: the marks round it, and the dial itself, which points up.
  one('scale', (F) => { F.put(DARK, F.many(11, (i) => { const a = -0.75 * PI + (i / 10) * 1.5 * PI, r = 1.42, l = i % 5 ? 0.12 : 0.24; return F.rod([sin(a) * r, cos(a) * r, 0.02], [sin(a) * (r + l), cos(a) * (r + l), 0.02], 0.055); }), { k: 0.01, d: 24 }); }),
  one('dial', (F) => {
    F.put(DARK, F.coin(0, 0, 0.1, 1.14, 0.26, 0.09), { d: 14, shine: 0.3 }); F.put(CREAM, F.thumbs(F.worn(F.coin(0, 0, 0.62, 0.86, 0.62, 0.16), (x, y, z) => (z < 0.85 ? 0.05 * (0.5 + 0.5 * cos(atan2(y, x) * 14)) : 0), 0.05), [[0, -0.1, 0.95, 0.5, 0.1]]), { d: 18, shine: 0.3 }); F.put(RED, F.string([[0, 0.38, 0.94, 0.08], [0, 0.74, 0.92, 0.09], [0, 0.93, 0.7, 0.09], [0, 1.02, 0.4, 0.08]]), { d: 24, shine: 0.3 });
  }),
  // One way or the other: a knob with a nose, that points up.
  one('nose', (F) => { F.put(DARK, F.coin(0, 0, 0.06, 0.62, 0.16, 0.06), { d: 18, shine: 0.3 }); F.put(0x2f2a36, F.cut(F.melt(0.12, F.coin(0, 0, 0.36, 0.42, 0.42, 0.14), F.rod([0, 0, 0.42], [0, 0.72, 0.4], 0.24, 0.13)), F.rod([0, 0.2, 0.72], [0, 0.74, 0.58], 0.05), 0.02), { d: 20, shine: 0.35 }); F.put(CREAM, F.rod([0, 0.24, 0.62], [0, 0.72, 0.5], 0.05), { d: 26 }); }),
  // A lever in its nut. It stands up, or, upside down, it hangs.
  one('nut', (F) => { F.put(GREY, [F.sheet(round(0.52, 6), { z: 0.06, t: 0.1, rim: 0.07, bevel: 0.08, soft: 0.04 }), F.coin(0, 0, 0.2, 0.33, 0.2, 0.05)], { k: 0.04, d: 20, ...METAL }); }),
  one('lever', (F) => { F.put(CREAM, F.egg([0, 0.05, 0.3], [0, 0.98, 0.82], 0.14, 0.27), { d: 20, shine: 0.4 }); }),
  ...[['lamp', 0x5a3a36, {}], ['lamp-lit', 0xffb43c, { shine: 0.7 }]].map(([name, colour, o]) => one(name, (F) => { F.put(GREY, F.hoop(0, 0, 0.04, 0.27, 0.08), { d: 22, ...METAL }); F.put(colour, F.ball(0, 0, 0.06, 0.24, 0.24, 0.2), { d: 22, shine: 0.6, ...o }); })),
  // Everything off: a red mushroom on a yellow plate.
  one('stop', (F) => { F.put(YELLOW, F.coin(0, 0, 0.03, 1.12, 0.12, 0.05), { d: 14 }); F.put(GREY, F.coin(0, 0, 0.24, 0.52, 0.34, 0.05), { d: 16, ...METAL }); }),
  one('stop-button', (F) => { F.put(RED, F.thumbs(F.ball(0, 0, 0.52, 0.86, 0.86, 0.32), [[0.05, 0.05, 0.84, 0.6, 0.09]]), { d: 15, shine: 0.45 }); }),
  // What the door is opened by: a wing that is turned.
  one('latch', (F) => { F.put(DARK, F.coin(0, 0, 0.06, 0.95, 0.16, 0.06), { d: 16, shine: 0.3 }); F.put(STEEL, F.hoop(0, 0, 0.14, 0.72, 0.07), { d: 20, ...METAL }); }),
  one('latch-wing', (F) => { F.put(RUST, F.thumbs(F.melt(0.2, F.coin(0, 0, 0.4, 0.4, 0.4, 0.14), F.rod([0, -0.78, 0.46], [0, 0.78, 0.46], 0.2)), [[0, 0.5, 0.62, 0.2, 0.05], [0, -0.5, 0.62, 0.2, 0.05]]), { d: 18, shine: 0.35 }); }),
  // Inside: the rails that the plates slide under, a plate, and what is on it: a switch, thrown one way or the other, or a wheel. And what there is to press on a rail.
  one('rail', (F, { cols = 9.6, rows = 1.2 }) => { const w = cols / 2; F.put(STEEL, F.box(0, 0, 0.3, w, rows / 2, 0.3, 0.1), { d: 9, ...METAL }); }),
  one('way', (F, { cols = 9.3 }) => { F.put(CREAM, F.box(0, 0, 0.13, cols / 2, 0.6, 0.13, 0.1), { d: 11, shine: 0.25 }); }),
  ...[['way-on', 0xe8792b, 1], ['way-off', 0x8d8794, -1]].map(([name, colour, s]) => one(name, (F) => { F.put(DARK, F.box(0, 0, 0.05, 0.52, 0.3, 0.09, 0.12), { d: 20, shine: 0.2 }); F.put(colour, F.ball(s * 0.23, 0, 0.2, 0.25, 0.25, 0.2), { d: 22, shine: 0.45 }); })),
  one('wheel', (F) => { F.put(DARK, F.coin(0, 0, 0.08, 0.4, 0.16, 0.05), { d: 20, shine: 0.3 }); F.put(STEEL, F.coin(0, 0, 0.2, 0.26, 0.2, 0.07), { d: 22, ...METAL }); F.put(RUST, F.rod([0, 0.02, 0.37], [0, 0.18, 0.37], 0.055), { d: 26 }); }),
  ...[['tab', CREAM], ['tab-main', RUST]].map(([name, colour]) => one(name, (F, { cols = 2 }) => { F.put(colour, F.box(0, 0, 0.1, cols / 2, 0.46, 0.1, 0.09), { d: 14, shine: 0.3 }); })),
  // Who made it.
  one('plate', (F, { cols = 3 }) => { const w = cols / 2, h = 0.62; F.put(0xc99a3e, F.box(0, 0, 0.02, w, h, 0.08, 0.06), { d: 14, shine: 0.4 }); F.put(0xe8c878, F.both((s) => F.ball(s * (w - 0.2), 0, 0.1, 0.09, 0.09, 0.06)), { d: 26, shine: 0.4 }); }),
  // A card about how it all works, that is stuck behind a clip. Nobody can read it from here.
  one('card', (F) => {
    F.put(0xf6eddb, F.sheet([[-1.2, -1.15], [1.22, -1.1], [1.16, 1.2], [-1.24, 1.14]], { z: 0.06, t: 0.05, rim: 0.03, bevel: 0.05 }), { d: 14 }); F.put(0x5b7f9c, F.many(4, (i) => F.rod([-0.85, 0.02 - i * 0.28, 0.12], [[0.8, 0.55, 0.75, 0.2][i], 0.04 - i * 0.28, 0.12], 0.035)), { k: 0.005, d: 26 }); F.put(DARK, F.melt(0.08, F.box(0, 1.16, 0.16, 0.5, 0.2, 0.12, 0.06), F.rod([-0.2, 1.4, 0.2], [0.2, 1.4, 0.2], 0.11)), { d: 20, ...METAL });
  }),
];
