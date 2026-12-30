// The Tourist: a loud shirt, a straw hat and a camera, which nobody else in the class would bring. The first hero in the new shapes, and the first who grows:
// at each of NetHack's rank titles they are a little slimmer and have one more thing on that was made with care.
import { kin } from '../bodies/kin.js';
import { person } from '../bodies/person.js';
import { also, thumb } from '../form/marks.js';
import { TAU, ball, cos, join, max, mix, moved, press, sd, sin } from '../form/shapes.js';
import { RANKS, lateOf, lateOfHero } from '../late.js';

// NetHack gives every Tourist a Hawaiian shirt, and this is it. (outfit.js has it for everybody else.)
const SHIRT = 0xe8604f, FLOWER = 0xffdf74, HEART = 0xfaf3e2, LEAF = 0x3f9a78, STRAW = 0xe3c172, CASE = 0x35333d, GLASS = 0x8fd0ea, HAIR = 0xb8762f, BAND = 0x2f8f8a;

// It is in their hand all through the game.
function camera(P) {
  P.add(CASE, [-0.12, -0.06, -0.05, 0.12, 0.17, 0.1], join(0.012, sd.box(0, 0.035, 0.025, 0.098, 0.068, 0.044, 0.026), sd.box(-0.02, 0.112, 0.02, 0.04, 0.022, 0.03, 0.016), ball(0.068, 0.108, 0.02, 0.022)), { detail: 54, fine: () => also(thumb(sd.box(0, 0.035, 0.025, 0.098, 0.068, 0.044, 0.026), [-0.075, 0.035, 0.5], [0, 0, -1], 0.03)) });
  P.add(STRAW, [-0.07, -0.05, 0.04, 0.09, 0.12, 0.13], moved(sd.torus(0, 0, 0, 0.044, 0.0165), [0.012, 0.033, 0.077], { x: TAU / 4 }), { detail: 60, melt: 0.014 }); P.add(GLASS, [-0.05, -0.03, 0.04, 0.07, 0.1, 0.13], press([0.012, 0.033, 0.075], [0, 0, 1], 0.036, 0.026), { detail: 60, melt: 0.014 });
}

// Where a flower is pressed on the shirt: [how far round, how high]. The first are there from the start.
const FLOWERS = [[0.42, 0.405], [-0.5, 0.36], [0.1, 0.235], [2.6, 0.38], [-0.95, 0.225], [-2.5, 0.28], [1.0, 0.25], [3.1, 0.24], [-0.05, 0.36], [1.75, 0.2], [-1.75, 0.2]];
function more(P, { late, print, on, W, gem }) {
  const rank = Math.round(late * (RANKS - 1)), some = FLOWERS.slice(0, 5 + Math.ceil(rank * 0.4)).filter(([a, y]) => !gem || Math.hypot(a * 0.18, y - 0.4) > 0.09), size = mix(0.049, 0.038, late), box = [-0.33 * W, 0.14, -0.27 * W, 0.33 * W, 0.47, 0.33 * W];
  // At first a flower is one flat pellet. Later it is five petals, each laid on by itself, and then there are leaves.
  const petals = ([a, y]) => (rank < 3 ? [print(a, y, size, 0.017)] : [0, 1, 2, 3, 4].map((i) => { const t = (i / 5) * TAU + a * 3, r = size * 0.72; return print(a + (sin(t) * r) / 0.2, y + cos(t) * r, size * 0.52, 0.016); }));
  P.add(FLOWER, box, join(0.004, some.flatMap(petals)), { detail: 54, melt: 0.014 });
  if (rank >= 1) P.add(HEART, box, join(0.001, some.map(([a, y]) => print(a, y, 0.02, 0.028))), { detail: 58, melt: 0.01 });
  if (rank >= 5) P.add(LEAF, box, join(0.001, some.map(([a, y], i) => print(a + (i % 2 ? 0.27 : -0.27), y - 0.034, 0.02, 0.015, { long: 1.7, up: [i % 2 ? 0.7 : -0.7, 0.7, 0] }))), { detail: 56, melt: 0.01 });
  // An open collar. Then somebody has hung flowers round their neck, unless an amulet is there, and at last there is a purse on the hip.
  if (rank >= 2) P.add(SHIRT, [-0.18, 0.4, 0, 0.18, 0.53, 0.25], join(0.004, [-1, 1].map((s) => press(on(s * 0.42, 0.452, 0.012), [s * 0.4, 0.35, 0.85], 0.034, 0.02, { long: 1.9, up: [s * 0.75, 0.6, -0.2] }))), { detail: 56, melt: 0.02 });
  if (rank >= 6 && !gem) { const n = 16, bead = (i) => { const a = (i / n) * TAU, y = 0.494 - 0.088 * max(0, cos(a)) ** 1.4; return press(on(a, y, 0.03), [sin(a), 0.5, cos(a)], 0.034, 0.03); }, row = (odd) => join(0.002, Array.from({ length: n }, (_, i) => i).filter((i) => (i % 2 === 1) === odd).map(bead)), around = [-0.25 * W, 0.34, -0.25 * W, 0.25 * W, 0.54, 0.32 * W]; P.add(HEART, around, row(false), { detail: 54, melt: 0.014 }); P.add(rank >= 8 ? 0xf08aa8 : FLOWER, around, row(true), { detail: 54, melt: 0.014 }); }
  if (rank >= 7) { const a = 1.25, [x, y, z] = on(a, 0.2, 0.028); P.add(0x8a5a36, [x - 0.1, y - 0.1, z - 0.1, x + 0.1, y + 0.1, z + 0.1], moved(join(0.01, sd.box(0, 0, 0, 0.055, 0.05, 0.03, 0.026), press([0, 0.018, 0.028], [0, 0, 1], 0.045, 0.02, { long: 0.7 })), [x, y, z], { y: a }), { detail: 54, melt: 0.02 }); }
}

const LOOK = { hero: true, skin: 0xf2ab8c, coat: SHIRT, legs: 0xe2cfa2, boots: 0x7d5a3e, hair: ['short', HAIR], fat: 0.75, turnups: true, shirt: 'Hawaiian shirt', off: camera, more };
// The hat gets a ribbon with the second title, and with the fifth somebody has put a flower in it.
const posy = (P, { late, on }) => {
  if (late < 0.5) return; const a = 0.6, r = 0.2, at = [sin(a) * r, 0.045, cos(a) * r], way = [sin(a), 0.1, cos(a)], round = [-0.05, 0.66, 0, 0.27, 0.96, 0.28];
  P.add(HEART, round, on(join(0.004, [0, 1, 2, 3, 4].map((i) => { const t = (i / 5) * TAU; return press([at[0] + cos(t) * 0.032 * cos(a), at[1] + sin(t) * 0.032, at[2] - cos(t) * 0.032 * sin(a)], way, 0.025, 0.018); }))), { detail: 58, melt: 0.014 }); P.add(FLOWER, round, on(press(at.map((v, i) => v + way[i] * 0.013), way, 0.02, 0.02)), { detail: 62, melt: 0.01 });
};

export default { name: 'tourist', grows: true, make: (K, spec) => { const late = spec.level === undefined ? lateOf('tourist') : lateOfHero(spec.level); return person(K, { ...kin('tourist', LOOK, spec.kin), cuffs: late > 0.35 ? HEART : null, hat: ['straw', STRAW, late > 0 ? BAND : null, posy] }, { late, play: spec.play }); } };
