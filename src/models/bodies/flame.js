// A flame, made three times over. An animator would swap one for the next, a few times a second: the view shows one of them at a time, by the
// `take` each piece is marked with (view/terrain.js). They burn at about the same height, and no two lean the same way.
const TAKES = [{ lean: 0.02, high: 0.2, lick: [-0.06, 0.12], fat: 1 }, { lean: -0.055, high: 0.165, lick: [0.065, 0.15], fat: 1.12 }, { lean: 0.06, high: 0.235, lick: [-0.045, 0.075], fat: 0.9 }];
export function flame(F, y, z, s = 1, x = 0) {
  TAKES.forEach(({ lean, high, lick: [side, up], fat }, take) => {
    const out = F.put(0xff8a30, [F.ball(x, y, z, 0.07 * s * fat, 0.08 * s, 0.065 * s * fat), F.rod([x, y + 0.03 * s, z], [x + lean * s, y + high * s, z], 0.055 * s, 0.01), F.rod([x + Math.sign(side) * 0.035 * s, y, z], [x + side * s, y + up * s, z], 0.035 * s, 0.008)], { k: 0.04, shine: 1, seed: take + 1 });
    const in_ = F.put(0xffdf70, [F.ball(x + lean * 0.3 * s, y - 0.005 + 0.01 * take, z + 0.045 * s, 0.038 * s, 0.055 * s, 0.03 * s)], { shine: 1 }); out.userData.take = in_.userData.take = take;
  });
}
