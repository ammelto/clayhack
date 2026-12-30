// A flame, made three times over. An animator would swap one for the next, a few times a second: the view shows one of them at a time, by the `take` each piece is marked with
// (view/terrain.js). They burn at about the same height, and no two lean the same way. Each is a tongue pulled up out of a ball, with a smaller one beside it.
import { ball, join, limb } from './shapes.js';
const TAKES = [{ lean: 0.03, high: 0.23, lick: [-0.07, 0.13], fat: 1 }, { lean: -0.06, high: 0.19, lick: [0.075, 0.16], fat: 1.12 }, { lean: 0.065, high: 0.27, lick: [-0.05, 0.085], fat: 0.9 }];
export function flame(P, y, z, s = 1, x = 0) {
  TAKES.forEach(({ lean, high, lick: [side, up], fat }, take) => {
    const r = 0.072 * s * fat, tongue = limb([[x, y, z, r], [x - lean * 0.5 * s, y + high * 0.42 * s, z, r * 0.72], [x + lean * s, y + high * s, z, 0.006]]), small = limb([[x + side * 0.5 * s, y, z, r * 0.62], [x + side * 1.1 * s, y + up * 0.55 * s, z, r * 0.42], [x + side * 0.9 * s, y + up * s, z, 0.006]]);
    P.add(0xff8a30, [x - 0.17 * s, y - 0.1 * s, z - 0.1 * s, x + 0.17 * s, y + 0.3 * s, z + 0.1 * s], join(0.03, tongue, small), { take, shine: 1, detail: 44, melt: 0 });
    P.add(0xffdf70, [x - 0.08 * s, y - 0.09 * s, z, x + 0.08 * s, y + 0.1 * s, z + 0.12 * s], ball(x + lean * 0.3 * s, y + 0.01 * take, z + 0.05 * s, 0.04 * s, 0.06 * s, 0.034 * s), { take, shine: 1, detail: 44, melt: 0 });
  });
}
