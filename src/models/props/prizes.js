// What stands in the treasure room (src/view/sculpture/room) for what a hero did: a cup for an achievement, a rosette for a vow kept. One unit is one square of the map, and the middle of
// each is at the middle of everything.
import { bench } from '../bodies/tools.js';
const DARK = 0x6b4026, GOLD = 0xf0b83a, PAPER = 0xf2e2bf, one = (name, make) => ({ name, make(K, spec) { const F = bench(K); make(F, spec); return F.g; } });
export default [
  one('prize-cup', (F) => {
    F.put(GOLD, [F.cut(F.cone(0, 0.02, 0, 0.055, 0.12, 0.17, 0.02), F.ball(0, 0.2, 0, 0.09, 0.09, 0.09)), F.rod([0, -0.07, 0], [0, 0.04, 0], 0.024, 0.032), F.disc(0, -0.08, 0, 0.07, 0.018, 0.01), ...F.both((s) => F.coil([[s * 0.1, 0.15, 0], [s * 0.18, 0.15, 0], [s * 0.16, 0.05, 0], [s * 0.07, 0.04, 0]], 0.018))], { k: 0.015, d: 74, shine: 1 }); F.put(DARK, [F.box(0, -0.125, 0, 0.08, 0.03, 0.08, 0.012)], { d: 60 });
  }),
  one('prize-rosette', (F) => {
    F.put(0x4f7fc4, [F.sheet([[-0.02, 0], [-0.13, -0.2], [-0.075, -0.18], [-0.05, -0.23], [0.04, -0.02]], 0.008, 0.01), F.sheet([[0.02, 0], [0.13, -0.2], [0.075, -0.18], [0.05, -0.23], [-0.04, -0.02]], 0.008, 0.01)], { k: 0.01, d: 66 });
    F.put(0x6ea0e0, F.round(9, (c, s) => F.ball(c * 0.09, 0.03 + s * 0.09, 0.03, 0.038, 0.038, 0.022)).concat(F.ball(0, 0.03, 0.03, 0.09, 0.09, 0.024)), { k: 0.012, d: 66 }); F.put(PAPER, [F.ball(0, 0.03, 0.05, 0.058, 0.058, 0.02)], { d: 74 });
  }),
];
