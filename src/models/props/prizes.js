// What stands in the building of the treasure (src/view/sculpture/room) for what a hero did: a cup for an achievement, a rosette for a vow kept, and for each of the eight great deeds a prize of its own.
// Those have one bold outline each, the same for every class, so that whoever has seen one knows it again anywhere. One unit is one square of the map. The cup and the rosette have their middle at
// the middle of everything; a prize stands on y = 0.
import { bench } from '../bodies/tools.js';
const DARK = 0x6b4026, GOLD = 0xe6ad38, PAPER = 0xf2e2bf, one = (name, make) => ({ name, make(K, spec) { const F = bench(K); make(F, spec); return F.g; } }), prize = (deed, make) => one(`prize-${deed}`, make), D = { d: 70, k: 0.02 };
export default [
  one('prize-cup', (F) => {
    F.put(GOLD, [F.cut(F.cone(0, 0.02, 0, 0.055, 0.12, 0.17, 0.02), F.ball(0, 0.2, 0, 0.09, 0.09, 0.09)), F.rod([0, -0.07, 0], [0, 0.04, 0], 0.024, 0.032), F.disc(0, -0.08, 0, 0.07, 0.018, 0.01), ...F.both((s) => F.coil([[s * 0.1, 0.15, 0], [s * 0.18, 0.15, 0], [s * 0.16, 0.05, 0], [s * 0.07, 0.04, 0]], 0.018))], { k: 0.015, d: 74 }); F.put(DARK, [F.box(0, -0.125, 0, 0.08, 0.03, 0.08, 0.012)], { d: 60 });
  }),
  one('prize-rosette', (F) => {
    F.put(0x4f7fc4, [F.sheet([[-0.02, 0], [-0.13, -0.2], [-0.075, -0.18], [-0.05, -0.23], [0.04, -0.02]], 0.008, 0.01), F.sheet([[0.02, 0], [0.13, -0.2], [0.075, -0.18], [0.05, -0.23], [-0.04, -0.02]], 0.008, 0.01)], { k: 0.01, d: 66 });
    F.put(0x6ea0e0, F.round(9, (c, s) => F.ball(c * 0.09, 0.03 + s * 0.09, 0.03, 0.038, 0.038, 0.022)).concat(F.ball(0, 0.03, 0.03, 0.09, 0.09, 0.024)), { k: 0.012, d: 66 }); F.put(PAPER, [F.ball(0, 0.03, 0.05, 0.058, 0.058, 0.02)], { d: 74 });
  }),
  // Sokoban: a boulder in the hole it was pushed into.
  prize('puzzle', (F) => { F.put(DARK, [F.cut(F.box(0, 0.08, 0, 0.21, 0.08, 0.18, 0.03), F.ball(0, 0.27, 0, 0.17))], D); F.put(GOLD, [F.ball(0, 0.27, 0, 0.165, 0.16, 0.16)], D); }),
  // The bottom of the mines: a pickaxe, stuck in a rock.
  prize('mine', (F) => { F.put(0x8c8078, [F.ball(0, 0.03, 0, 0.17, 0.12, 0.14), F.ball(0.09, 0.03, 0.03, 0.1, 0.08, 0.1)], D); F.put(DARK, [F.rod([0, 0.06, 0], [0, 0.4, 0], 0.03, 0.026)], D); F.put(GOLD, [F.coil([[-0.22, 0.27, 0], [-0.12, 0.36, 0], [0, 0.4, 0], [0.12, 0.36, 0], [0.22, 0.27, 0]], 0.036, 0.03), F.box(0, 0.4, 0, 0.05, 0.045, 0.045, 0.015)], D); }),
  // Medusa: her head, with the snakes round it.
  prize('grotto', (F) => {
    F.put(0x6f9a58, F.many(9, (i) => { const t = Math.PI * (-0.12 + (1.24 * i) / 8), c = Math.cos(t), s = Math.sin(t), w = i % 2 ? 0.035 : -0.035; return F.coil([[c * 0.1, 0.23 + s * 0.12, 0], [c * 0.17 - s * w, 0.23 + s * 0.17 + c * w, 0.01], [c * 0.23, 0.23 + s * 0.215, 0.03]], 0.034, 0.026); }), D);
    F.put(GOLD, [F.ball(0, 0.22, 0.02, 0.12, 0.15, 0.1), F.rod([0, 0.05, 0], [0, 0.14, 0], 0.055, 0.05), F.disc(0, 0.025, 0, 0.12, 0.025, 0.012), F.ball(0, 0.205, 0.12, 0.024, 0.036, 0.026)], D); F.put(DARK, F.both((s) => F.ball(s * 0.048, 0.24, 0.108, 0.02, 0.014, 0.014)), D);
  }),
  // The Bell of Opening.
  prize('heroes', (F) => { F.put(GOLD, [F.cut(F.melt(0.03, F.cone(0, 0.07, 0, 0.19, 0.11, 0.2, 0.03), F.ball(0, 0.27, 0, 0.11, 0.09, 0.11), F.disc(0, 0.07, 0, 0.2, 0.022, 0.02)), F.cone(0, 0, 0, 0.14, 0.07, 0.18, 0.02))], D); F.put(DARK, [F.ball(0, 0.045, 0, 0.05), F.at(F.ring(0, 0, 0, 0.05, 0.02), [0, 0.39, 0], { x: Math.PI / 2 })], D); }),
  // The way into Gehennom: a flame.
  prize('forge', (F) => { F.put(DARK, [F.disc(0, 0.035, 0, 0.15, 0.035, 0.02)], D); F.put(0xd8582e, [F.ball(0, 0.16, 0, 0.13, 0.12, 0.09), F.coil([[-0.07, 0.17, 0], [-0.12, 0.27, 0], [-0.08, 0.36, 0]], 0.06, 0.016), F.coil([[0.03, 0.18, 0], [0.05, 0.31, 0], [-0.01, 0.46, 0]], 0.09, 0.018), F.coil([[0.08, 0.16, 0], [0.14, 0.25, 0], [0.13, 0.33, 0]], 0.05, 0.015)], { ...D, k: 0.05 }); F.put(GOLD, [F.ball(0, 0.14, 0.075, 0.07, 0.07, 0.035), F.coil([[0, 0.16, 0.08], [0.015, 0.23, 0.07], [0, 0.29, 0.05]], 0.04, 0.014)], D); }),
  // The Candelabrum of Invocation, with its seven candles.
  prize('vampire', (F) => {
    F.put(GOLD, [F.disc(0, 0.025, 0, 0.12, 0.025, 0.015), F.rod([0, 0.03, 0], [0, 0.27, 0], 0.03, 0.026), ...[0.075, 0.15, 0.225].flatMap((x, i) => F.both((s) => F.coil([[0, 0.17 - i * 0.045, 0], [s * x * 0.75, 0.175 - i * 0.045, 0], [s * x, 0.27, 0]], 0.021)))], D);
    F.put(PAPER, F.many(7, (i) => F.rod([(i - 3) * 0.075, 0.28, 0], [(i - 3) * 0.075, 0.355 + (i % 2) * 0.02, 0], 0.025)), { ...D, k: 0.005 }); F.put(0xd8582e, F.many(7, (i) => F.ball((i - 3) * 0.075, 0.405 + (i % 2) * 0.02, 0, 0.018, 0.03, 0.018)), { ...D, k: 0.005 });
  }),
  // The Book of the Dead, open on its stand.
  prize('library', (F) => { F.put(DARK, [F.disc(0, 0.025, 0, 0.12, 0.025, 0.015), F.rod([0, 0.03, 0], [0, 0.2, 0], 0.04), ...F.both((s) => F.at(F.box(0, 0, 0, 0.12, 0.155, 0.02, 0.015), [s * 0.115, 0.285, -0.015], { y: -s * 0.3, x: -0.3 }))], D); F.put(PAPER, F.both((s) => F.at(F.box(0, 0, 0, 0.1, 0.135, 0.024, 0.02), [s * 0.103, 0.288, 0.026], { y: -s * 0.3, x: -0.3 })), { ...D, k: 0.01 }); F.put(GOLD, [F.at(F.ring(0, 0, 0, 0.045, 0.014), [0.108, 0.29, 0.062], { x: Math.PI / 2 - 0.3 }), F.at(F.ring(0, 0, 0, 0.045, 0.014), [-0.108, 0.29, 0.062], { x: Math.PI / 2 - 0.3 })], { ...D, k: 0.004 }); }),
  // Ascended: a star between two wings.
  prize('heaven', (F) => {
    F.put(PAPER, F.both((s) => [[0.27, 0.36, 0.05], [0.24, 0.26, 0.045], [0.18, 0.18, 0.04]].map(([x, y, r]) => F.coil([[s * 0.05, 0.2, -0.02], [s * x * 0.6, y - 0.03, -0.02], [s * x, y + 0.03, -0.02]], 0.045, r * 0.7))), { ...D, k: 0.018 });
    F.put(GOLD, [F.sheet(Array.from({ length: 10 }, (_, i) => { const t = (i / 10) * 2 * Math.PI + Math.PI / 2, r = i % 2 ? 0.075 : 0.17; return [Math.cos(t) * r, 0.27 + Math.sin(t) * r]; }), 0.025, 0.02), F.rod([0, 0.03, 0], [0, 0.2, 0], 0.03), F.disc(0, 0.025, 0, 0.11, 0.025, 0.015)], D);
  }),
];
