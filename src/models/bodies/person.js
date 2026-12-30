// Whoever walks on two legs, in the new shapes (models/form), from a goblin to a demon prince. What is worn (outfit.js) is said in the same options.
// late: how far along the game they are, 0 to 1 (models/late.js). It makes them slimmer, and `more` gives them more pieces. Their size, colours and signature stay.
//
// There is one trunk. All that goes round it, a belt, a suit, a cloak, is the same trunk a little bigger, so it fits whoever wears it.
//   kit(P, B)      what they have on over whatever they wear, armour too (kit.js), but under a cloak
//   tuck(P, B)     what is stuck in their hair, when there is no hat on it
//   more(P, B)     what only this one has on, on their own clothes. B: { late, W, H, R, top, on(a, y, out), print(a, y, r, t, o), trunk, gem, out }
//   head(P, B)     a head of their own, in place of the one here
// Monsters have more to choose from (parts.js):
//   size, tall, big       how big all of it is, how long the body is for its width, and how big the head is for the body
//   face: { nose, ears, eyes, eye, jaw, teeth, cross }      eyes: how many; eye: their colour
//   horns, wings, tail: [kind, colour], collar, claws, hoof     colours, all of them
//   arms: 2, heads: 1, float, coils     float: no legs, but a curl of mist; coils: a snake from the waist down, in this colour
//   waist: they are narrower in the middle; creed: whose side they are on (kin.js)
//   carve: (x, y, z) => deep      what is pressed into all of its body, like wrappings or blocks
import * as THREE from 'three';
import { figure } from '../form/figure.js';
import { WEAVE, also, round, strokes, thumbs } from '../form/marks.js';
import { RUB, rules } from '../form/rules.js';
import { PI, TAU, abs, atan2, ball, both, cl, cos, hypot, join, keep, limb, max, min, minus, mix, moved, press, pull, roll, sd, side, sin, sm, sqrt, turned, unit } from '../form/shapes.js';
import { dressed, folds } from './outfit.js';
import { beard, beardAt, hairdo } from './hair.js';
import { WIDE, hat, hatted } from './hats.js';
import { creed } from './kit.js';
import { held } from './held.js';
import { lateOf } from '../late.js';
import { EARS, claws, coils, collar, ears, horns, inCollar, mist, nose as noseOf, shade, tail, teeth, wings } from './parts.js';

const GOLD = 0xe0ac3a, BONE = 0xf0e2c0, EYE = 0x2a1c18, STEEL = 0xc4ccd6, CUFF = 0xf1ebdc;
// [how high, how far out from the middle], for a coat that ends at the hip and for a robe that stands on the floor; and for monsters with nothing on, whose chest is broader than their hips, unless they are fat.
const COAT = [[0.13, 0.17], [0.17, 0.195], [0.26, 0.202], [0.35, 0.178], [0.44, 0.135], [0.5, 0.075]], BODY = [[0.12, 0.125], [0.165, 0.152], [0.26, 0.172], [0.355, 0.188], [0.43, 0.165], [0.5, 0.082]], BULK = [[0.12, 0.15], [0.17, 0.185], [0.26, 0.2], [0.355, 0.19], [0.44, 0.155], [0.5, 0.08]], ROBE = [[0, 0.262], [0.05, 0.252], [0.18, 0.205], [0.32, 0.168], [0.43, 0.13], [0.5, 0.075]], DEEP = 0.9;
// A finger is drawn down the breastbone and the spine, and under each side of the chest; round a belly it follows the belly.
const flesh = (fat) => [[[0, 0.455], [0, 0.4], [0, 0.345]], [[PI, 0.45], [PI, 0.36], [PI, 0.23]], ...[-1, 1].flatMap((s) => [fat ? [[s * 0.95, 0.4], [s * 0.6, 0.345], [s * 0.18, 0.33]] : [[s * 0.95, 0.395], [s * 0.6, 0.352], [s * 0.16, 0.345]], fat ? [[s * 1.05, 0.25], [s * 0.6, 0.185], [s * 0.12, 0.17]] : [[s * 0.55, 0.285], [s * 0.34, 0.225], [s * 0.12, 0.185]], [[s * 2.35, 0.43], [s * 2.2, 0.35], [s * 1.8, 0.28]]])].map((l) => round(l));
// Where the hands are, from the shoulders: across, up and forward.
const POSES = { down: () => [0.3, -0.15, 0.12], out: () => [0.17, -0.05, 0.31], fists: (s) => (s > 0 ? [0.18, -0.03, 0.27] : [0.25, -0.05, 0.23]), up: () => [0.31, 0.13, 0.11], pray: () => [0.05, -0.12, 0.25], low: () => [0.3, -0.25, 0.1] };

// One who is always the same. Nobody's name is asked for: `name` may be a list, and the first of them says how late in the game it is.
export const one = (name, o) => ({ name, make: (K, spec) => person(K, o, { late: lateOf([].concat(name)[0].replace('@', '')), play: spec?.play }) });

export function person(K, o, { late = 0, play } = {}) { if (K.wears) o = dressed(o, K.wears); return figure((P) => twoLegs(P, o, late), { play, shine: o.shine }); }
// The same, laid into a figure that has more to it. bust: it ends at the waist.
export function twoLegs(P, o, late) {
  const { size = 1, tall = 1, big = 1 } = o;
  const whole = size !== 1 && P.enter({ by: size }), low_ = () => (tall !== 1 ? P.enter({ by: [1, tall, 1] }) : null), up_ = (y, by = 1) => (tall !== 1 || by !== 1 ? P.enter({ at: [0, y * (tall - by), 0], by }) : null); let leave = low_();
  const { wide, limb: L, stroke, depth, thumb } = rules(late), W = wide * (o.wide || 1), H = 0.66, R = 0.185, top = 0.5, v = o.over || {}, robe = o.robe, skin = o.skin, coat = o.bare ? skin : o.coat, weave = WEAVE[o.cloth?.cut], gloss = o.cloth?.shine ? { shine: 0.2 + o.cloth.shine * 0.45 } : {}, beads = o.cloth?.cut === 'studs' ? [0.02, 0.018] : o.cloth?.cut === 'rings' ? [0.036, 0.018] : null, dots = o.cloth?.dots, cloth = (!weave && !beads && !dots && o.cloth?.paint) || o.paint || null, fat = (o.fat || 0) * mix(1.25, 0.7, late), low = robe ? 0 : 0.13, vest = robe && v.vest ? 0.016 : 0;
  // The weight is at the bottom: what is early is widest there, and not much wider at the shoulders.
  const naked = o.bare && !o.hero && !robe, shape = robe ? ROBE : naked ? (o.fat ? BULK : BODY) : COAT, broad = (y) => mix(W * 1.02, mix(1, W, 0.55), cl(y / 0.5)), points = shape.map(([y, r]) => [y, r * broad(y) * (o.waist ? 1 - 0.09 * max(0, 1 - ((y - 0.34) / 0.11) ** 2) + 0.03 * max(0, 1 - ((y - 0.19) / 0.08) ** 2) : 1)]), swell = (a, y) => fat * 0.085 * max(0, cos(a)) ** 1.5 * sm(0.08, mix(0.17, 0.27, late), y) * sm(0.46, 0.3, y);
  const plain = turned(points, { sz: DEEP, swell, k: 0.035 }), far = (a, y) => plain.r(y) + swell(a, y) + (y > 0.2 ? vest : 0), on = (a, y, out = 0) => { const r = far(a, y) + out; return [sin(a) * r, y, cos(a) * r * DEEP]; };
  // A band round the trunk: its middle at y, half as high as h.
  const band = (y, h, t, out = 0) => (x, u, z) => { const a = atan2(x, z / DEEP), r = far(a, y) + out; return (hypot(max(abs(hypot(x, z / DEEP) - r) - t * 0.4, 0), max(abs(u - y) - h, 0)) - t) * 0.85; };
  const box = (r, y0, y1) => [-r, y0, -r, r, y1, r], reach = 0.3 * broad(low) + 0.03, print = (a, y, r, t, q) => press(on(a, y, t * 0.3), [sin(a), 0.12, cos(a)], r, t, q), B = { late, W, H, R, top, on, print, trunk: plain, gem: v.gem, plates: v.plates, zip: v.zip, cap: (r, t, out = 0) => { const q = 0.0627 * L * (o.arm || 1) - 0.012 + out; return press([0.125 * W + 0.682 * q, (0.465 * (tall - 1) + 0.46 + 0.731 * q) / tall, 0], [0.682, 0.731, 0], r * mix(1, o.arm || 1, 0.7), t); } };      // cap: something that lies over the top of a sleeve, on the right, however thick the arm is and wherever it is set
  const thick = o.armor ? 0.022 : 0; B.out = thick || (beads ? 0.012 : 0);

  // ---- legs ----
  const hip = 0.1 * mix(1, W, 0.8), boots = o.boots ?? o.legs ?? skin;
  if (o.float || o.bust) { /* it hangs in the air, or grows out of something */ }
  else if (o.coils) coils(P, o.coils, W);
  else if (robe) P.add(v.shafts ?? boots, [-hip - 0.1, 0, 0.06, hip + 0.1, 0.1, 0.34], both(keep(0.02, ball(hip * 0.85, 0.026, 0.2 * W, 0.062, 0.046, 0.085), side([0, 0, 0], [0, -1, 0]))), { detail: 50 });
  else for (const s of [-1, 1]) {
    const name = s > 0 ? 'right' : 'left', x = s * hip, w = 0.068 * (o.leg || 1) * mix(1, L, 0.45);
    P.part(`foot-${name}`, [x, 0.05, 0.02], () => o.hoof ? P.add(o.hoof, [x - 0.11, 0, -0.1, x + 0.11, 0.12, 0.13], minus(0.014, turned([[0, w * 1.38], [0.05, w * 1.22], [0.1, w * 1.05]], { x, z: 0.018, k: 0.02 }), limb([[x, -0.01, 0.13, 0.02], [x, 0.09, 0.1, 0.0175]])), { detail: 54 }) : P.add(boots, [x - 0.115, 0, -0.1, x + 0.115, v.shafts ? 0.17 : 0.12, 0.22], join(RUB, keep(0.018, ball(x, 0.035, 0.062, w * 1.18, 0.062, 0.125), side([0, 0, 0], [0, -1, 0])), v.shafts != null && roll([[x, 0.06, 0.012, w * 1.1], [x, 0.11, 0.004, w * 1.13], [x, 0.135, 0.002, w * 1.16]], { uneven: 0.02 })) , { detail: 52 }));
    P.part(`leg-${name}`, [x, 0.21, 0], () => P.add(o.legs ?? skin, [x - 0.12, 0.03, -0.12, x + 0.12, 0.25, 0.13], join(RUB, roll([[x, 0.07, 0.01, w], [x, 0.14, 0.002, w * 1.08], [x * 0.92, 0.2, 0, w * 1.1]], { seed: s + 3, uneven: 0.03 }), !v.shafts && o.turnups && late > 0.3 && sd.torus(x, 0.108, 0.005, w * 0.98, 0.02)), { paint: (o.legs ?? skin) === skin ? o.paint : null, fine: o.wrapped && weave ? () => (x, y, z) => weave(atan2(x, z) * 0.07, y) : (o.legs ?? skin) === skin && o.carve ? () => o.carve : null, detail: 46 }));
  }

  // ---- the trunk ----
  // Fingers are drawn from the shoulders to the hem, and gather the cloth where the belt holds it: more of them, and finer, the later it is.
  const many = Math.round(mix(5, 9, late)), hem = shape[0][0], fall = (n, a) => round([[a, 0.43], [a * 1.02, 0.36], [a * 1.03, robe ? 0.24 : 0.27], ...(robe ? [[a * 1.03, 0.1]] : [[a * 1.02, 0.2]])]);
  P.add(vest ? robe : coat, box(reach + fat * 0.05, o.float ? 0 : low, 0.53), join(0.026, o.float ? join(0.04, keep(0.03, plain, side([0, 0.2, 0], [0, -1, 0])), mist(W)) : o.bust ? keep(0.03, plain, side([0, 0.24, 0], [0, -1, 0])) : plain, robe && !o.float && !o.coils && !o.bust && turned([[0, 0.262 * W], [0.03, 0.272 * W], [0.07, 0.25 * W]], { sz: DEEP, k: 0.03, swell: (a) => 0.012 * cos(a * 6 + 0.6) })), { ...(vest ? {} : gloss), paint: vest ? null : cloth, detail: weave && !vest && !v.mantle && !v.apron ? 54 : 50, fine: () => (weave && !vest ? (x, y, z) => weave(atan2(x, z / DEEP) * 0.19, y) : o.carve ? o.carve : naked ? strokes(plain, flesh(o.fat), stroke, depth) : strokes(plain, Array.from({ length: many }, (_, i) => fall(i, ((i + 0.5) / many) * TAU + 0.12)), stroke, depth)) });
  if (vest) P.add(coat, box(reach, 0.18, 0.55), keep(0.016, turned(points.map(([y, r]) => [y, r + vest]), { sz: DEEP, swell, k: 0.03 }), side([0, 0.205, 0], [0, -1, 0])), { ...gloss, paint: cloth, detail: v.mantle || v.apron ? 46 : 52, fine: weave && (() => (x, y, z) => weave(atan2(x, z / DEEP) * 0.19, y)) });      // a suit over a robe
  if (o.kilt) { const [c, hem_] = o.kilt, f = turned([[hem_, 0.236 * W], [hem_ + 0.05, 0.232 * W], [0.24, 0.205 * W], [0.31, 0.19 * W]], { sz: DEEP, k: 0.02, swell: (a, y) => swell(a, y) + 0.008 * cos(a * 7) }); P.add(c, box(reach + 0.02, hem_ - 0.02, 0.35), f, { detail: 48, fine: () => strokes(f, Array.from({ length: many }, (_, i) => { const a = ((i + 0.5) / many) * TAU; return round([[a, 0.27], [a, 0.2], [a, hem_ + 0.03]]); }), stroke, depth) }); }
  if (v.long && !robe) P.add(v.long, box(reach + fat * 0.05 + 0.03, 0.08, 0.26), turned([[0.09, 0.222 * W], [0.13, 0.226 * W], [0.24, 0.2 * W]], { sz: DEEP, k: 0.02, swell }), { ...gloss, paint: cloth, detail: 43, fine: weave && (() => (x, y, z) => weave(atan2(x, z / DEEP) * 0.19, y)) });
  P.as = 'gear';      // it belongs to what they wear, and lies on it
  if (o.belt) P.add(o.belt, box(reach + fat * 0.05 + 0.03, 0.24, 0.34), band(0.29, 0.016, 0.016, 0.004), { detail: 52 });
  if (o.belt && o.buckle) { const [x, y, z] = on(0, 0.29, 0.028); P.add(o.buckle, [x - 0.07, y - 0.06, z - 0.05, x + 0.07, y + 0.06, z + 0.04], moved(sd.box(0, 0, 0, 0.044, 0.036, 0.018, 0.016), [x, y, z]), { detail: 60, melt: 0.014 }); }
  if (o.creed && !v.apron) {      // over the belt, and over whatever hangs below it
    const over = (y) => max(o.kilt ? mix(0.236, 0.2, cl((y - o.kilt[1]) / 0.12)) * W + 0.008 : 0, v.long && !robe ? 0.224 * W : 0); P.as = 'on';
    creed(P, B, o.creed, { low: robe ? 0.055 : 0.05, front: (out) => turned([...(robe ? [] : [[0.04, 0.19 * W], [0.1, 0.185 * W]]), ...points].map(([y, r]) => [y, max(r, y < 0.3 ? over(y) : 0) + vest + (v.trim ? 0.018 : 0) + (o.belt && y > 0.25 && y < 0.33 ? 0.02 : 0) + out]), { sz: DEEP, swell, k: 0.03 }) }); P.as = 'gear';
  }
  if (o.armor) P.add(o.armor, box(reach + 0.07, 0.31, 0.6), join(0.02, keep(0.02, turned(points.map(([y, r]) => [y, r + thick + vest]), { sz: DEEP, swell, k: 0.03 }), side([0, 0.335, 0], [0, -1, 0])), !v.mantle && both(v.plates ? B.cap(0.085, 0.036) : B.cap(0.082, 0.03))), { ...gloss, detail: 50, fine: () => strokes(plain, [round([[-0.02, 0.45], [0, 0.4], [0.02, 0.345]])], stroke, depth) });
  if (v.zip) { P.add(v.zip, [-0.12, 0.38, 0, 0.12, 0.53, 0.26], both(roll([[...on(0.2, 0.4, 0.008), 0.022], [...on(0.5, 0.45, 0.012), 0.03], [...on(0.95, 0.485, 0.012), 0.022]])), { detail: 56 }); P.add(STEEL, [-0.04, 0.18, 0.05, 0.04, 0.47, 0.34], limb([0.2, 0.28, 0.36, 0.44].map((y) => [...on(0, y, 0.002), 0.017])), { detail: 60, melt: 0.014 }); }
  if (v.trim) P.add(v.trim, [-0.05, 0, 0.02, 0.05, 0.49, 0.36], limb([0.05, 0.13, 0.21, 0.29, 0.38, 0.46].map((y) => [...on(0, y, 0.008), 0.021])), { detail: 54, melt: 0.02 });
  // Studs and rings are pellets in rows, each pressed on by itself, a ring with a dent in it. So is what is on a shirt.
  if (beads && !v.mantle && !v.apron) {
    const [r, t] = beads, all = [0.2, 0.35, 0.43].flatMap((y, i) => { const n = i === 2 ? 9 : 11; return Array.from({ length: n }, (_, k) => [((k + (i % 2) / 2) / n) * TAU, y]); }).filter(([a, y]) => !v.gem || y < 0.3 || cos(a) < 0.93);
    P.add(STEEL, box(reach + fat * 0.05 + 0.03, 0.15, 0.48), join(0.001, all.map(([a, y]) => (r > 0.03 ? minus(0.008, print(a, y, r, t), ball(...on(a, y, 0.022), 0.016)) : print(a, y, r, t)))), { detail: 54, melt: 0.014, shine: 0.5 });
  }
  if (dots && !v.mantle && !v.apron) for (const c of new Set(dots.map((d) => d[0]))) P.add(c, box(reach + fat * 0.05 + 0.03, 0.16, 0.48), join(0.012, dots.filter((d) => d[0] === c).map(([, x, y]) => print(Math.asin(cl(x / far(0, y), -1, 1)), y, 0.038, 0.017))), { detail: 54, melt: 0.014 });
  // Points stand out of the shoulders, each pulled up between finger and thumb. A cloak lies flat over them.
  if (v.spikes && !v.mantle) for (const s of [-1, 1]) P.add(BONE, [min(0, s * 0.36 * W), 0.4, -0.12, max(0, s * 0.36 * W), 0.62, 0.05], join(0.002, [0, 1].map((i) => pull([s * (0.17 + i * 0.04) * W, 0.475 - i * 0.03, -0.035], [s * (0.25 + i * 0.05) * W, 0.57 - i * 0.05, -0.055], 0.034, { flat: 0.8, tip: 0.3 }))), { detail: 56, melt: 0.02 });
  P.as = '';
  if (v.apron) {      // a smock, hung round the neck, over everything that is under it
    const out = 0.026 + max(thick, B.out, o.belt ? 0.03 : 0), f = turned(points.map(([y, r]) => [y, max(r, v.long && y < 0.27 ? 0.215 * W : 0) + vest + out]), { sz: DEEP, swell, k: 0.02 }), wide = (y) => mix(0.17, 0.09, sm(0.3, 0.44, y)) * W;
    P.add(v.apron, [-0.21 * W, 0.09, -0.16, 0.21 * W, 0.54, 0.4], join(0.012, keep(0.016, keep(0.016, f, (x, y, z) => max(0.12 - y, y - 0.43, -z)), (x, y) => abs(x) - wide(y)), limb([...[0.55, 1, 1.6, 2.3, PI].map((a) => [...on(a, 0.47, 0.012 + thick), 0.018]), ...[-2.3, -1.6, -1, -0.55].map((a) => [...on(a, 0.47, 0.012 + thick), 0.018])])), { detail: 52 });
    const stain = (x, y, r) => { const a = x / far(0, y); const [p, q, z] = on(a, y, out); return press([p, q, z], [sin(a), 0, cos(a)], r, 0.016); }; P.as = 'on'; P.add(0x9ccb4f, [-0.12, 0.14, 0.08, 0.14, 0.44, 0.42], join(0.002, stain(-0.05, 0.37, 0.034), stain(0.065, 0.21, 0.03)), { detail: 56, melt: 0.014 });
  }
  if (v.mantle) {      // round the shoulders and down the back, open in front
    const [c, pin] = v.mantle, foot = robe ? 0 : 0.04, m = turned([[foot, 0.3 * W], [0.14, 0.292 * W], [0.27, 0.262 * W], [0.38, 0.215 * W], [0.46, 0.165 * W], [0.53, 0.09]], { sz: 0.95, z: -0.012, k: 0.03, swell: (a, y) => 0.01 * cos(a * 7) + swell(a, y) }), open = (x, y, z) => max((abs(x) - 0.03 - 0.62 * max(0, z)) * 0.85, 0.02 - z);
    P.add(c, [-0.33 * W, foot, -0.33 * W, 0.33 * W, 0.56, 0.31 * W], join(0.02, minus(0.022, m, open), sd.torus(0, 0.495, 0, 0.1 * mix(1, W, 0.6), 0.032)), { detail: 42, paint: folds(c, 0.42), fine: () => strokes(m, [1.2, 1.7, 2.2, 2.7, -2.9, -2.4, -1.9, -1.4].map((a) => round([[a, 0.4], [a, 0.28], [a, 0.12]])), stroke, depth) });
    P.as = 'on'; const [px, py, pz] = o.beard ? [0.13 * W, 0.47, 0.12] : [0, 0.478, on(0, 0.478, 0.045)[2]]; P.add(pin, [px - 0.07, py - 0.06, pz - 0.09, px + 0.07, py + 0.07, pz + 0.07], press([px, py, pz], [px * 3, 0.2, 1], 0.036, 0.026), { detail: 60, melt: 0.014 });      // at the shoulder, for those with a beard
  }
  P.as = 'on';
  if (o.sash) P.add(o.sash, box(reach + 0.04, 0.2, 0.55), limb([[0.95, 0.478], [0.35, 0.44], [-0.15, 0.37], [-0.6, 0.31], [-1.2, 0.27]].map(([a, y]) => [...on(-a, y, B.out + 0.006), 0.028])), { detail: 50, melt: 0.02 });
  if (o.cape) {      // it hangs behind, and is pinned to both shoulders
    const m = turned([[0.045, 0.31 * W], [0.14, 0.302 * W], [0.27, 0.268 * W], [0.38, 0.22 * W], [0.46, 0.17 * W], [0.53, 0.1]], { sz: 0.98, z: -0.02, k: 0.03, swell: (a) => 0.01 * cos(a * 7) });
    P.add(o.cape, [-0.35 * W, 0.045, -0.36 * W, 0.35 * W, 0.555, -0.035], keep(0.014, m, (x, y, z) => (z + 0.055) * 0.95), { detail: 44, fine: () => strokes(m, [1.9, 2.35, 2.85, -2.85, -2.35, -1.9].map((a) => round([[a, 0.42], [a, 0.28], [a, 0.1]])), stroke, depth) });
    P.add(o.pins ?? GOLD, [-0.17 * W - 0.05, 0.41, -0.05, 0.17 * W + 0.05, 0.56, 0.17], both(press([0.13 * W + thick * 0.7, 0.482 + thick * 0.5, 0.055 + thick * 1.6], [0.7, 0.5, 0.7], 0.038, 0.032)), { detail: 56, melt: 0.014, shine: 0.45 });
  }
  if (o.quiver) {      // over the right shoulder, with three arrows in it
    const z = o.cape ? -0.3 : -0.215; P.add(o.quiver, [-0.12, 0.22, z - 0.08, 0.2, 0.6, z + 0.09], roll([[-0.045, 0.29, z, 0.052], [0.04, 0.42, z, 0.056], [0.105, 0.53, z, 0.062]]), { detail: 50 });
    P.add(BONE, [0.04, 0.5, z - 0.08, 0.29, 0.72, z + 0.08], join(0.001, [-1, 0, 1].map((i) => limb([[0.1 + i * 0.03, 0.53, z + i * 0.012, 0.0175], [0.15 + i * 0.045, 0.665 - abs(i) * 0.02, z + i * 0.016, 0.026]]))), { detail: 54, melt: 0.014 });
  }
  if (o.chain && !v.gem) { P.add(GOLD, box(0.19 * W, 0.36, 0.55), limb([[0.02, 0.415], [0.5, 0.455], [1.05, 0.482], [1.7, 0.484], [2.4, 0.484], [PI, 0.484], [3.88, 0.484], [4.58, 0.484], [5.23, 0.482], [5.78, 0.455], [TAU - 0.02, 0.415]].map(([a, y]) => [...on(a, y, B.out + 0.012), 0.018])), { detail: 54, melt: 0.014, shine: 0.45 }); P.add(o.chain, [-0.07, 0.31, 0.08, 0.07, 0.45, 0.3], press(on(0, 0.385, B.out + 0.02), [0, 0.1, 1], 0.046, 0.03), { detail: 58, melt: 0.014, shine: 0.45 }); }
  if (v.gem) {      // it lies on whatever is outermost there
    const y = 0.4, out = max(v.apron ? 0.026 + max(thick, B.out, o.belt ? 0.03 : 0) : 0, thick, v.trim ? 0.03 : 0, v.zip ? 0.018 : 0) + 0.012, z = max(on(0, y, out)[2], o.beard ? max(beardAt(o.beard, H, y), beardAt(o.beard, H, y + 0.04)) + 0.012 : 0);
    P.add(GOLD, [-0.18 * W, 0.4, -0.17, 0.18 * W, 0.55, z + 0.04], limb([[0.02, y + 0.03, z, 0.013], ...[0.5, 1.05, 1.7, 2.4, PI].map((a) => [...on(a, a < 0.8 ? 0.455 : 0.482, out + (a < 0.8 ? 0.006 : 0.012)), 0.0165]), ...[-2.4, -1.7, -1.05, -0.5].map((a) => [...on(a, a > -0.8 ? 0.455 : 0.482, out + (a > -0.8 ? 0.006 : 0.012)), 0.0165]), [-0.02, y + 0.03, z, 0.013]]), { detail: 60, melt: 0.014 });
    P.add(v.gem, [-0.07, y - 0.07, z - 0.05, 0.07, y + 0.07, z + 0.07], press([0, y, z + 0.012], [0, 0, 1], 0.045, 0.03), { detail: 62, melt: 0.01 });
  }
  P.as = '';

  // ---- arms ----
  leave?.(); leave = up_(0.465);
  // Each is a roll with one thumb where it was set in, and a hand like a mitten: a ball, a thumb, and three fat fingers shut round whatever is in them.
  const pose = POSES[o.pose] || POSES.down, glove = o.gloves ?? skin, arm = 0.056 * L * (o.arm || 1), r = 0.054 * (o.hand || o.arm || 1) * mix(1, L, 0.45) * (o.gloves ? 1.1 : 1);
  for (const s of [-1, 1]) P.part(s > 0 ? 'arm-right' : 'arm-left', [s * 0.13 * W, 0.465, 0], () => { for (let pair = (o.arms || 2) / 2 - 1; pair >= 0; pair--) {
    const drop = pair * 0.085, back = P.enter({ at: [0, -drop, 0] }), [px, py, pz] = pair ? [0.3 + pair * 0.035, 0.05 - pair * 0.1, 0.17 - pair * 0.05] : pose(s), a = [s * 0.125 * W, 0.46, 0], h = [s * (px + (o.pose === 'out' ? 0 : 0.012)) * mix(1, W, 0.75), 0.468 + py, pz], e = [(a[0] + h[0]) / 2 + s * 0.035, (a[1] + h[1]) / 2 - 0.005, (a[2] + h[2]) / 2 - 0.022], way = unit([h[0] - e[0], h[1] - e[1], h[2] - e[2]]), end = h.map((q, i) => q - (o.bell ? 0.036 : 0) * way[i]), f = roll([[...a, arm * 1.12], [...e, arm * 1.06], [...end, o.bell ? arm * mix(1.5, 1.3, 1 - late) : arm]], { seed: s + 4, uneven: 0.04 });      // a wide sleeve stops short of the hand
    const bounds = (p, q, m) => [min(...p.map((v) => v[0])) - q, min(...p.map((v) => v[1])) - (m ?? q), min(...p.map((v) => v[2])) - q, max(...p.map((v) => v[0])) + q, max(...p.map((v) => v[1])) + q, max(...p.map((v) => v[2])) + q];
    P.add(o.bare || o.sleeves === false ? skin : coat, bounds([a, e, h], arm * (o.bell ? 1.6 : 1.3)), f, { ...(o.bare || o.sleeves === false ? {} : gloss), paint: cloth, detail: 45, fine: () => also(o.bare && o.carve, !o.bare && weave && ((x, y, z) => weave(z, hypot(x - a[0], y - a[1], z - a[2]))), thumbs(f, [[[s * 0.5, 0.6, 0.3], [-s * 0.6, -0.25, -0.3], thumb * 0.8]])) });
    const c = [h[0] + s * 0.016, h[1] - 0.026, h[2] + 0.036], fist = join(0.01, ball(...c, r, r * 0.94, r), [-1, 0, 1].map((i) => press([c[0] - s * r * 0.12, c[1] + i * r * 0.56, c[2] + r * 0.66], [0, 0, 1], r * 0.46, r * 0.5, { long: 1.5, up: [1, 0, 0] })), press([c[0] - s * r * 0.75, c[1] + r * 0.42, c[2] + r * 0.3], [-s, 0.2, 0.4], r * 0.42, r * 0.4, { long: 1.35 }));
    if (o.claws) claws(P, o.claws, s, c, r);
    P.add(glove, bounds([c], r * 1.75), o.fingers ? o.fingers(s, c, r) : fist, { detail: 53 });
    const wrist = (R, t) => (x, y, z) => { const a = x - end[0] + way[0] * 0.024, b = y - end[1] + way[1] * 0.024, c = z - end[2] + way[2] * 0.024, q = a * way[0] + b * way[1] + c * way[2]; return hypot(sqrt(max(0, a * a + b * b + c * c - q * q)) - R, q) - t; };      // a ring round the end of the sleeve
    if (v.cuffs && !o.bell) P.add(v.cuffs, bounds([h], arm * 1.1 + 0.055), wrist(arm * 1.04, 0.026), { detail: 46 });
    else if (o.cuffs && late > 0.4) P.add(o.cuffs, bounds([h], arm * (o.bell ? 1.45 : 1.1) + 0.055), wrist(arm * (o.bell ? 1.4 : 1.02), 0.0215), { detail: 46 });
    for (const [q, gem] of v.rings || []) if (q === s) { P.add(GOLD, bounds([c], r * 2), moved(sd.torus(0, 0, 0, r * 1.04, 0.015), [c[0], c[1], c[2] + r * 0.1]), { detail: 62, melt: 0.014 }); P.add(gem, bounds([[c[0], c[1], c[2] + r * 1.2]], 0.05), press([c[0], c[1] + 0.004, c[2] + r * 1.2], [0, 0, 1], 0.025, 0.022), { detail: 66, melt: 0.01 }); }
    // A shield hangs in front of the knuckles, so that they rest against the back of it.
    if (!pair && (o.hero || (s > 0 ? o.hold : o.guard || o.off))) for (const name of s > 0 ? ['weapon'] : ['shield', o.off && 'off']) { if (!name) continue; const g = new THREE.Group(); g.name = name; g.position.set(c[0] + s * 0.004, c[1] + 0.006, c[2] + 0.004); if (s > 0) g.rotation.set(0.45, 0, o.hero ? -0.3 : -0.08); else if (name === 'shield') { const reach = r * 1.18 + 0.004; g.position.x -= 0.03 * W + 0.02 * fat + sin(0.45) * reach; g.position.z += cos(0.45) * reach; g.rotation.y = -0.45; } P.hang(g); if (name === 'off') P.apart(g, () => (typeof o.off === 'function' ? o.off(P, B) : held(P, o.off))); else { const in_ = s > 0 ? o.hold : o.guard; if (in_) P.apart(g, () => (typeof in_ === 'function' ? in_(P, B) : held(P, in_))); } if (size !== 1) g.scale.setScalar(size ** 0.6); }
    back();
  } });

  // ---- the head ----
  leave?.();
  if (o.heads > 1) for (const s of [1, -1]) { const by = big * 0.8, at = [s * 0.165 * W, 0.475 * tall - 0.475 * by - 0.012, 0], in_ = P.enter({ at, by }); P.part(s > 0 ? 'head' : 'head-1', [0, 0.475, 0], () => head(P, s > 0 ? o : { ...o, ...o.other }, B)); in_(); }
  else { leave = up_(0.475, big); P.part('head', [0, 0.475, 0], () => { if (o.head) o.head(P, B); else head(P, o, B); }); leave?.(); }
  leave = low_();
  if (o.collar) collar(P, o.collar, B);
  if (o.wings) { P.as = 'on'; wings(P, o.wings, { y: 0.41, z: o.cape ? -0.27 * W : -0.13 * W, late }); P.as = ''; }
  if (o.tail) tail(P, [o.tail[0], o.tail[1] ?? skin, o.tail[2]], { y: robe ? 0.15 : 0.21, z: -0.17 * W, late });
  if (o.kit && !v.mantle && !v.apron && !v.trim) { P.as = 'kit'; o.kit(P, B); P.as = ''; }
  if (o.more && !v.covered) { P.as = 'own'; o.more(P, B); }
  leave?.(); if (whole) whole();
}

// A head: cheeks low and heavy when it is early, one roll for the brow, a nose, and a bead in each of two thumb holes.
function head(P, o, { late, H, R, W }) {
  const { stroke, depth } = rules(late), v = o.over || {}, face = o.face || {}, hair = o.hair, early = 1 - late, ey = H + 0.028, ex = 0.07, jowl = ball(0, H - mix(0.062, 0.074, early), 0.024, R * mix(0.8, 1.06, early), R * 0.62, R * mix(0.82, 0.9, early)), skull = join(0.04, ball(0, H + 0.01, -0.004, R * 0.95, R * 0.94, R * 0.94), jowl, limb([[0, 0.47, -0.005, 0.075], [0, 0.55, -0.002, 0.08]]));
  const kind = face.nose && noseOf(P, face.nose, { H, R, skin: o.skin, color: face.tip }), nose = kind ? kind.of[0] : press([0, H - 0.022, 0.182], [0, 0.05, 1], mix(0.046, 0.056, early), 0.056, { long: mix(1.12, 0.95, early) }), lugs = ears(face.ears || 'round', { H, R, low: WIDE.test(o.hat?.[0]) }), [ew, eh] = EARS[face.ears || 'round'];
  const eyes = face.eyes ?? 2, one = eyes === 1, q = face.wide ?? 1, hollows = one ? ball(0, ey + 0.012, 0.18, 0.058, 0.05, 0.038) : eyes ? both(ball(ex, ey, 0.176, 0.037 * q, 0.034 * q, 0.034)) : null, third = eyes === 3 && ball(0, ey + 0.066, 0.165, 0.035, 0.033, 0.034), jaw = face.jaw && ball(0, H - 0.1, 0.05, R * 0.98, 0.09, R * 0.86);
  P.add(o.skin, [-ew, 0.43, -0.21, ew, H + eh, kind ? 0.34 : 0.27], join(0.014, minus(0.02, jaw ? join(0.03, join(RUB, skull, lugs), jaw) : join(RUB, skull, lugs), [hollows, third, kind?.cut].flat().filter(Boolean)), nose), { ao: 0.6, detail: 53, paint: o.paint, fine: o.carve ? () => o.carve : kind?.of.length ? null : () => strokes(skull, [[-1, 1].map((s) => [0, 0.03, 0.06, 0.085].map((x) => x * (face.mouth || 1)).map((x) => [[s * x, H - 0.112 + (x / 0.085 / (face.mouth || 1)) ** 2 * 0.042, 0.5], [0, 0, -1]])).flat().sort((p, q) => p[0][0] - q[0][0])].map((l) => l.filter((p, i) => !i || p[0][0] - l[i - 1][0][0] > 0.001)), 0.0185, 0.62) });
  const seen = face.eye ?? EYE; if (!v.band && one) P.eye([0, ey + 0.01, 0.153], [0.037, 0.034, 0.024], seen); else if (!v.band && eyes) P.eyes([ex, ey, 0.151], [0.0205 * q, 0.0235 * q, 0.017 * q], seen); if (third) P.eye([0, ey + 0.066, 0.139], [0.0205, 0.0225, 0.017], seen);
  kind?.more?.(); face.more?.(P, { H, R, late }); if (face.teeth) teeth(P, face.teeth, { H }); if (o.horns) horns(P, o.horns, { H, late });
  if (o.stache && !o.beard) P.add(o.stache, [-0.18, H - 0.17, 0.08, 0.18, H - 0.02, 0.28], both(roll([[0.012, H - 0.074, 0.206, 0.028], [0.068, H - 0.084, 0.194, 0.031], [0.128, H - 0.118, 0.152, 0.0175]])), { detail: 56, melt: 0.02 });
  const worn = o.hat && hatted(o.hat[0]), brim = worn ? H + worn : 9;
  if (hair) hairdo(P, hair, { H, R, late, brim, open: o.hat?.[0] === 'crown', within: o.collar && inCollar(W), ties: [o.hat?.[0] === 'band' && [H + 0.082, R * 1.03, 0.026], v.band && [ey, R * 1.12, 0.046]].filter(Boolean) });
  if (o.beard) beard(P, o.beard, { H, late });
  // A cloth tied over the nose. It is the face itself a little bigger, so no nose or jaw comes through it, and it dips under the eyes.
  if (o.mask) { const under = join(0.04, skull, jaw || skull, nose); P.add(o.mask, [-0.25, H - 0.22, -0.05, 0.25, H + 0.07, 0.32], keep(0.012, (x, y, z) => under(x, y, z) - 0.019, (x, y, z) => max(y - H + 0.014 - 0.052 * Math.exp(-((x / 0.036) ** 2)) - 0.16 * max(0, abs(x) - 0.1), H - 0.2 - y, -0.02 - z)), { detail: 54, melt: 0.02 }); }
  if (!v.band && face.brow !== false) P.add(typeof face.brow === 'number' ? face.brow : hair?.[1] ?? (kind || o.bare ? shade(o.skin, 0.6) : 0x5a4030), [-0.15, ey + 0.01, 0.06, 0.15, ey + 0.095, 0.24], one ? roll([[-0.075, ey + 0.066, 0.165, 0.019], [0, ey + 0.078, 0.186, 0.024], [0.075, ey + 0.066, 0.165, 0.019]]) : join(0.004, both(roll([[0.032, ey + (face.cross ? 0.04 : 0.064), 0.176, 0.0165], [0.074, ey + (face.cross ? 0.052 : 0.063), 0.163, 0.0205], [0.118, ey + (face.cross ? 0.05 : 0.034), 0.136, 0.0135]]))), { detail: 62, melt: 0.024 });
  if (face.glasses) P.add(face.glasses, [-0.16, ey - 0.075, 0.05, 0.16, ey + 0.06, 0.24], join(0.008, both(moved(sd.torus(0, 0, 0, 0.044, 0.0125), [ex, ey - 0.008, 0.18], { x: PI / 2, y: 0.22 })), roll([[-0.03, ey - 0.004, 0.196, 0.0125], [0, ey, 0.2, 0.0125], [0.03, ey - 0.004, 0.196, 0.0125]], { uneven: 0 })), { detail: 66, melt: 0.01 });
  if (v.band) P.add(v.band, [-0.25, ey - 0.13, -0.33, 0.25, ey + 0.07, 0.26], join(0.012, keep(0.014, join(0.03, ball(0, H + 0.01, hair ? -0.012 : 0, R * (hair ? 1.15 : 1.1), R * 1.08, R * (hair ? 1.17 : 1.1)), ball(0, H - 0.04, 0.03, R * 1.06, R * 0.8, R * 1.04)), (x, y) => abs(y - ey) - 0.042), !/^(hood|kabuto|great)$/.test(o.hat?.[0]) && [pull([0.015, ey, -0.19], [0.09, ey - 0.1, -0.27], 0.036, { flat: 0.6, tip: 0.6 }), pull([-0.015, ey, -0.19], [-0.05, ey - 0.12, -0.27], 0.036, { flat: 0.6, tip: 0.6 })]), { detail: 54, melt: 0.014 });
  if (o.hat) { P.as = 'on'; hat(P, o.hat, { H, R, late, jaw: !!face.jaw, mask: !!o.mask }); P.as = ''; } else o.tuck?.(P, { H, R, late });
}
