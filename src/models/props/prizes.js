// What stands in the building of the treasure (src/view/sculpture/room) for what a hero did: a cup for an achievement, a rosette for a vow kept, and for each of the eight great deeds a prize of its own.
// Those have one bold outline each, the same for every class, so that whoever has seen one knows it again anywhere. One unit is one square of the map. The cup and the rosette have their middle at
// the middle of everything; a prize stands on y = 0.
import { sized } from '../form/prop.js';
const { PI, atan2, cos, hypot, max, sin } = Math, make = sized(1), DARK = 0x6b4026, GOLD = 0xe6ad38, PAPER = 0xf2e2bf, FIRE = 0xd8582e, INK = 0x3a2a30, prize = (deed, f) => make(`prize-${deed}`, f), D = { d: 66, k: 0.02 }, G = { ...D, shine: 0.6 };
const foot = (F, r = 0.12) => F.lathe([[0, r], [0.03, r * 0.96], [0.055, r * 0.45]], { k: 0.015 });
export default [
  make('prize-cup', (F) => {
    F.put(GOLD, [F.cut(F.drawn(F.lathe([[0.02, 0.05], [0.09, 0.105], [0.19, 0.12]], { k: 0.03 }), 9, 0.012, { over: (y) => max(0, 1 - y / 0.14) }), F.ball(0, 0.2, 0, 0.092, 0.09, 0.092), 0.01), F.lathe([[-0.1, 0.075], [-0.075, 0.06], [-0.04, 0.026], [0.04, 0.034]], { k: 0.02 }), F.both((s) => F.coil([[s * 0.1, 0.16, 0], [s * 0.18, 0.155, 0], [s * 0.165, 0.06, 0], [s * 0.07, 0.04, 0]], 0.022))], { k: 0.018, d: 70, shine: 0.6 }); F.put(DARK, F.box(0, -0.125, 0, 0.085, 0.032, 0.085, 0.014), { d: 60 });
  }, { hung: true }),
  // Its ribbon is pleated round the middle with the side of a finger.
  make('prize-rosette', (F) => {
    F.put(0x4f7fc4, F.both((s) => F.sheet((s < 0 ? (l) => l : (l) => l.reverse())([[s * 0.02, 0], [s * 0.14, -0.2], [s * 0.08, -0.18], [s * 0.05, -0.23], [s * -0.04, -0.02]]), { t: 0.018, rim: 0.013, bevel: 0.02, soft: 0.008 })), { k: 0.01, d: 66 });
    F.put(0x6ea0e0, F.worn(F.coin(0, 0.03, 0.03, 0.128, 0.026, 0.02), (x, y) => { const t = 2 * ((((atan2(x, y - 0.03) / (2 * PI)) * 11 % 1) + 1) % 1) - 1; return 0.018 * t * t * max(0, (hypot(x, y - 0.03) - 0.05) / 0.08); }), { d: 70 }); F.put(PAPER, F.thumbs(F.ball(0, 0.03, 0.05, 0.062, 0.062, 0.024), [[0, 0.03, 0.076, 0.045, 0.012]]), { d: 74 });
  }, { hung: true }),
  // Sokoban: a boulder in the hole it was pushed into.
  prize('puzzle', (F) => { F.put(DARK, F.cut(F.rows(F.box(0, 0.08, 0, 0.21, 0.08, 0.18, 0.025), 0.21, 0.18, { h: 0.08, w: 0.14, edge: 0.022, deep: 0.014 }), F.ball(0, 0.27, 0, 0.17), 0.012), D); F.put(GOLD, F.thumbs(F.ball(0, 0.27, 0, 0.165, 0.16, 0.16), [[-0.07, 0.34, 0.13, 0.08, 0.02], [0.08, 0.27, 0.14, 0.08, 0.02]]), G); }),
  // The bottom of the mines: a pickaxe, stuck in a rock.
  prize('mine', (F) => { F.put(0x8c8078, F.thumbs(F.melt(0.02, F.ball(0, 0.03, 0, 0.17, 0.12, 0.14), F.ball(0.09, 0.03, 0.03, 0.1, 0.08, 0.1)), [[-0.1, 0.09, 0.09, 0.08, 0.025], [0.02, 0.06, 0.13, 0.08, 0.025]]), D); F.put(DARK, F.rod([0, 0.06, 0], [0, 0.4, 0], 0.034, 0.03), D); F.put(GOLD, [F.both((s) => F.string([[0, 0.4, 0, 0.042], [s * 0.12, 0.365, 0, 0.038], [s * 0.235, 0.265, 0, 0.012]])), F.box(0, 0.4, 0, 0.052, 0.05, 0.05, 0.018)], G); }),
  // Medusa: her head, with the snakes round it.
  prize('grotto', (F) => {
    F.put(0x6f9a58, F.many(9, (i) => { const t = PI * (-0.12 + (1.24 * i) / 8), c = cos(t), s = sin(t), w = i % 2 ? 0.035 : -0.035; return F.string([[c * 0.1, 0.23 + s * 0.12, 0, 0.036], [c * 0.17 - s * w, 0.23 + s * 0.17 + c * w, 0.01, 0.028], [c * 0.225, 0.23 + s * 0.21, 0.028, 0.026], [c * 0.25, 0.23 + s * 0.235, 0.035, 0.034]]); }), D);
    F.put(GOLD, [F.thumbs(F.ball(0, 0.22, 0.02, 0.12, 0.15, 0.1), [-1, 1].map((s) => [s * 0.048, 0.243, 0.115, 0.042, 0.016])), F.lathe([[0, 0.12], [0.04, 0.11], [0.08, 0.055], [0.14, 0.055]], { k: 0.02 }), F.ball(0, 0.205, 0.12, 0.024, 0.036, 0.024)], G); F.put(INK, F.both((s) => F.ball(s * 0.048, 0.243, 0.105, 0.02, 0.018, 0.014)), D);
  }),
  // The Bell of Opening.
  prize('heroes', (F) => { F.put(GOLD, F.cut(F.worn(F.lathe([[0.05, 0.205], [0.085, 0.19], [0.17, 0.135], [0.28, 0.11], [0.36, 0.03]], { k: 0.03 }), (x, y) => { const q = 1 - ((y - 0.2) / 0.016) ** 2; return q > 0 ? 0.014 * q * q : 0; }), F.cone(0, 0, 0, 0.15, 0.07, 0.18, 0.02), 0.01), G); F.put(DARK, [F.ball(0, 0.05, 0, 0.052), F.hoop(0, 0.39, 0, 0.05, 0.024)], D); }),
  // The way into Gehennom: a flame.
  prize('forge', (F) => { F.put(DARK, F.lathe([[0, 0.12], [0.045, 0.16], [0.075, 0.15]], { k: 0.02 }), D); F.put(FIRE, [F.ball(0, 0.16, 0, 0.13, 0.12, 0.09), F.coil([[-0.07, 0.17, 0], [-0.13, 0.27, 0], [-0.08, 0.36, 0]], 0.062, 0.014), F.coil([[0.03, 0.18, 0], [0.055, 0.31, 0], [-0.01, 0.46, 0]], 0.092, 0.014), F.coil([[0.08, 0.16, 0], [0.145, 0.25, 0], [0.13, 0.33, 0]], 0.052, 0.013)], { ...D, k: 0.05 }); F.put(GOLD, [F.ball(0, 0.14, 0.075, 0.07, 0.07, 0.04), F.coil([[0, 0.16, 0.085], [0.015, 0.23, 0.08], [0, 0.29, 0.055]], 0.042, 0.013)], { ...D, k: 0.03 }); }),
  // The Candelabrum of Invocation, with its seven candles.
  prize('vampire', (F) => {
    F.put(GOLD, [foot(F, 0.125), F.rod([0, 0.03, 0], [0, 0.27, 0], 0.03, 0.026), F.ball(0, 0.1, 0, 0.044, 0.026, 0.044), [0.075, 0.15, 0.225].map((x, i) => F.both((s) => [F.coil([[0, 0.17 - i * 0.045, 0], [s * x * 0.75, 0.175 - i * 0.045, 0], [s * x, 0.27, 0]], 0.022), F.ball(s * x, 0.272, 0, 0.034, 0.017, 0.034)])), F.ball(0, 0.272, 0, 0.034, 0.017, 0.034)], { ...G, k: 0.015 });
    F.put(PAPER, F.many(7, (i) => F.rod([(i - 3) * 0.075, 0.28, 0], [(i - 3) * 0.075, 0.355 + (i % 2) * 0.02, 0], 0.025)), { ...D, k: 0.001 }); F.put(FIRE, F.many(7, (i) => { const x = (i - 3) * 0.075, y = 0.392 + (i % 2) * 0.02; return F.string([[x, y, 0, 0.02], [x, y + 0.02, 0, 0.021], [x + 0.004, y + 0.055, 0, 0.007]]); }), { ...D, k: 0.001 });
  }),
  // The Book of the Dead, open on its stand.
  prize('library', (F) => {
    const leaf = (s, w, h, t, x, y, z) => F.at(F.box(0, 0, 0, w, h, t, 0.018), [s * x, y, z], { y: -s * 0.3, x: -0.3 }); F.put(DARK, [foot(F), F.rod([0, 0.03, 0], [0, 0.2, 0], 0.042), F.both((s) => leaf(s, 0.122, 0.157, 0.022, 0.115, 0.285, -0.015))], D);
    F.put(PAPER, F.both((s) => leaf(s, 0.1, 0.135, 0.026, 0.103, 0.288, 0.026)), { ...D, k: 0.01 }); F.put(GOLD, F.both((s) => F.at(F.hoop(0, 0, 0, 0.045, 0.018), [s * 0.108, 0.29, 0.056], { x: -0.3, y: -s * 0.3 })), { ...G, k: 0.004 });
  }),
  // Ascended: a star between two wings.
  prize('heaven', (F) => {
    F.put(PAPER, F.both((s) => [[0.28, 0.37], [0.25, 0.265], [0.185, 0.18]].map(([x, y]) => F.string([[s * 0.05, 0.2, -0.045, 0.04], [s * x * 0.6, y - 0.03, -0.045, 0.045], [s * x, y + 0.03, -0.045, 0.014]]))), { ...D, k: 0.014 });
    F.put(GOLD, [F.thumbs(F.sheet(F.many(10, (i) => { const t = (i / 10) * 2 * PI + PI / 2, r = i % 2 ? 0.082 : 0.185; return [[cos(t) * r, 0.27 + sin(t) * r]]; }), { z: 0.045, t: 0.045, rim: 0.018, bevel: 0.07, soft: 0.008 }), [[0, 0.27, 0.09, 0.05, 0.014]]), F.rod([0, 0.03, 0], [0, 0.2, 0], 0.032), foot(F, 0.115)], { ...G, k: 0.018 });
  }),
];
