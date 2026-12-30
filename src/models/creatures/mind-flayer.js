// The mind flayer, a little past the middle of the game: calm and upright, in a robe with long folds, and where a mouth should be there are tentacles.
import { person } from '../bodies/person.js';
import { hat } from '../bodies/hats.js';
import { rules } from '../form/rules.js';
import { strokes } from '../form/marks.js';
import { PI, ball, both, join, limb, minus, roll, tri } from '../form/shapes.js';
import { lateOf } from '../late.js';

const EYE = 0xf2e6a0;
// A tall brain of a head, creased where two halves of it were pressed together, with heavy brows over two pale beads. Four tentacles are rolled out and hung on under them.
const face = (skin, tip, crown) => (P, { H, late }) => {
  const { stroke, depth } = rules(late), h = H + 0.012, dome = join(0.05, ball(0, h + 0.05, -0.03, 0.166, 0.168, 0.175), ball(0, h - 0.05, 0.012, 0.128, 0.11, 0.13), limb([[0, 0.47, -0.005, 0.062], [0, 0.57, 0, 0.07]])), ex = 0.064, ey = h + 0.012;
  const lines = [[[0, 0.85, 0.5], [0, 0.95, 0], [0, 0.6, -0.8], [0, 0.1, -1]], ...[-1, 1].flatMap((s) => [[[s * 0.35, 0.8, 0.45], [s * 0.6, 0.75, 0], [s * 0.6, 0.4, -0.65]], [[s * 0.85, 0.2, 0], [s * 0.9, 0.05, -0.35], [s * 0.7, -0.1, -0.7]]])];
  P.add(skin, [-0.21, 0.44, -0.24, 0.21, h + 0.24, 0.21], join(0.016, minus(0.018, dome, both(ball(ex, ey, 0.155, 0.034, 0.028, 0.034))), both(roll([[0.018, ey + 0.036, 0.142, 0.021], [0.07, ey + 0.047, 0.132, 0.026], [0.128, ey + 0.05, 0.088, 0.015]]))), { detail: 58, ao: 0.6, fine: () => strokes(dome, lines.map((l) => l.map((w) => [[w[0] * 0.6, h + 0.05 + w[1] * 0.6, w[2] * 0.6 - 0.03], w.map((v) => -v)])), stroke, depth) });
  P.eyes([ex, ey - 0.002, 0.126], [0.021, 0.017, 0.018], EYE);
  const arm = (s, x, long, out) => roll([[s * x, h - 0.045, 0.115, 0.036], [s * (x + 0.012 + out * 0.3), h - 0.125, 0.165, 0.032], [s * (x + 0.02 + out), h - 0.125 - long * 0.5, 0.16, 0.025], [s * (x + 0.012 + out * 1.4), h - 0.125 - long, 0.195, 0.0175]], { seed: s * 2 + x * 40, uneven: 0.05 });
  P.add(tip, [-0.21, 0.3, 0.04, 0.21, h, 0.26], join(0.006, [-1, 1].flatMap((s) => [arm(s, 0.026, 0.165, 0), arm(s, 0.076, 0.12, 0.03)])), { detail: 58, melt: 0.024 });
  if (crown) hat(P, ['crown', crown], { H: h + 0.045, R: 0.178, late });
};
// Three long fingers and a thumb, rolled to a point.
const fingers = (s, c, r) => join(0.01, ball(...c, r * 0.86), ...[-1, 0, 1].map((i) => roll([[c[0] + i * r * 0.5, c[1], c[2] + r * 0.4, 0.023], [c[0] + i * r * 0.75, c[1] + 0.014, c[2] + r * 1.15, 0.0205], [c[0] + i * r * 0.85, c[1] - 0.012, c[2] + r * 1.75, 0.0175]])), roll([[c[0] - s * r * 0.6, c[1] + 0.012, c[2] + 0.01, 0.023], [c[0] - s * r * 1.2, c[1] + 0.03, c[2] + r * 0.7, 0.0175]]));
// A collar that stands up behind the head, pinched to a point on each side.
const more = (color) => (P, { W, on }) => P.add(color, [-0.3 * W, 0.4, -0.27, 0.3 * W, 0.76, 0.13], join(0.02, [-1, 1].map((s) => join(0.024, tri([s * 0.13, 0.45, 0.0], [s * 0.27, 0.7, -0.09], [s * 0.05, 0.45, -0.13], 0.021), tri([s * 0.05, 0.45, -0.13], [s * 0.27, 0.7, -0.09], [0, 0.6, -0.21], 0.021), tri([s * 0.05, 0.45, -0.13], [0, 0.6, -0.21], [0, 0.45, -0.13], 0.021))), limb([1.05, 1.7, 2.4, PI, 3.88, 4.58, 5.23].map((a) => [...on(a, 0.468, 0.008), 0.0255]))), { detail: 50 });

const mind = (name, { skin, tip, robe, collar, belt, crown }) => ({ name, make: (K, spec) => person(K, { skin, coat: robe, robe, boots: 0x3a2440, belt, buckle: crown, pose: 'out', bell: true, fingers, head: face(skin, tip, crown), more: more(collar) }, { late: lateOf(name), play: spec.play }) });
export default [
  mind('mind flayer', { skin: 0xa882c4, tip: 0x9468b4, robe: 0x5f2f7e, collar: 0x452058, belt: 0xd0a040 }),
  mind('master mind flayer', { skin: 0x9a68c0, tip: 0x8450a8, robe: 0x35204e, collar: 0xb03a86, belt: 0xd0a040, crown: 0xe0ac3a }),
];
