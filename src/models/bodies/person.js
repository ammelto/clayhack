// Whoever walks on two legs, in the new shapes (models/form). It takes the same options as biped.js, which it is to replace, so what is worn (outfit.js) is said in one way for both.
// late: how far along the game they are, 0 to 1 (models/late.js). It makes them slimmer, and `more` gives them more pieces. Their size, colours and signature stay.
//
// There is one trunk. All that goes round it, a belt, a suit, a cloak, is the same trunk a little bigger, so it fits whoever wears it.
//   more(P, B)     what only this one has on. B: { late, W, H, R, top, on(a, y, out), print(a, y, r, t, o), trunk, gem }
//   head(P, B)     a head of their own, in place of the one here
import * as THREE from 'three';
import { figure } from '../form/figure.js';
import { WEAVE, also, round, strokes, thumbs } from '../form/marks.js';
import { RUB, rules } from '../form/rules.js';
import { PI, TAU, abs, atan2, ball, both, cl, cos, hypot, join, keep, limb, max, min, minus, mix, moved, press, pull, roll, sd, side, sin, sm, turned } from '../form/shapes.js';
import { dressed, folds } from './outfit.js';
import { hat, hatted } from './hats.js';

const GOLD = 0xe0ac3a, BONE = 0xf0e2c0, EYE = 0x2a1c18, STEEL = 0xc4ccd6, CUFF = 0xf1ebdc;
// [how high, how far out from the middle], for a coat that ends at the hip and for a robe that stands on the floor.
const COAT = [[0.13, 0.17], [0.17, 0.195], [0.26, 0.202], [0.35, 0.178], [0.44, 0.135], [0.5, 0.075]], ROBE = [[0, 0.262], [0.05, 0.252], [0.18, 0.205], [0.32, 0.168], [0.43, 0.13], [0.5, 0.075]], DEEP = 0.9;
const POSES = { down: [0.3, -0.15, 0.12], out: [0.17, -0.05, 0.31] };

export function person(K, o, { late = 0, play } = {}) {
  if (K.wears) o = dressed(o, K.wears);
  return figure((P) => {
    const { wide: W, limb: L, stroke, depth, thumb } = rules(late), H = 0.66, R = 0.185, top = 0.5, v = o.over || {}, robe = o.robe, skin = o.skin, coat = o.coat, weave = WEAVE[o.cloth?.cut], gloss = o.cloth?.shine ? { shine: 0.2 + o.cloth.shine * 0.45 } : {}, beads = o.cloth?.cut === 'studs' ? [0.02, 0.018] : o.cloth?.cut === 'rings' ? [0.036, 0.018] : null, dots = o.cloth?.dots, cloth = (!weave && !beads && !dots && o.cloth?.paint) || null, fat = (o.fat || 0) * mix(1.25, 0.7, late), low = robe ? 0 : 0.13;
    // The weight is at the bottom: what is early is widest there, and not much wider at the shoulders.
    const shape = robe ? ROBE : COAT, broad = (y) => mix(W * 1.02, mix(1, W, 0.55), cl(y / 0.5)), points = shape.map(([y, r]) => [y, r * broad(y)]), swell = (a, y) => fat * 0.085 * max(0, cos(a)) ** 1.5 * sm(0.08, mix(0.17, 0.27, late), y) * sm(0.46, 0.3, y);
    const plain = turned(points, { sz: DEEP, swell, k: 0.035 }), far = (a, y) => plain.r(y) + swell(a, y), on = (a, y, out = 0) => { const r = far(a, y) + out; return [sin(a) * r, y, cos(a) * r * DEEP]; };
    // A band round the trunk: its middle at y, half as high as h.
    const band = (y, h, t, out = 0) => (x, u, z) => { const a = atan2(x, z / DEEP), r = far(a, y) + out; return (hypot(max(abs(hypot(x, z / DEEP) - r) - t * 0.4, 0), max(abs(u - y) - h, 0)) - t) * 0.85; };
    const box = (r, y0, y1) => [-r, y0, -r, r, y1, r], reach = 0.3 * broad(low) + 0.03, print = (a, y, r, t, q) => press(on(a, y, t * 0.3), [sin(a), 0.12, cos(a)], r, t, q), B = { late, W, H, R, top, on, print, trunk: plain, gem: v.gem };
    const thick = o.armor ? 0.022 : 0;

    // ---- legs ----
    const hip = 0.1 * mix(1, W, 0.8), boots = o.boots ?? o.legs ?? skin;
    if (robe) P.add(v.shafts ?? boots, [-hip - 0.1, 0, 0.06, hip + 0.1, 0.1, 0.34], both(keep(0.02, ball(hip * 0.85, 0.026, 0.2 * W, 0.062, 0.046, 0.085), side([0, 0, 0], [0, -1, 0]))), { detail: 50 });
    else for (const s of [-1, 1]) {
      const name = s > 0 ? 'right' : 'left', x = s * hip, w = 0.068 * mix(1, L, 0.45);
      P.part(`foot-${name}`, [x, 0.05, 0.02], () => P.add(boots, [x - 0.115, 0, -0.1, x + 0.115, v.shafts ? 0.17 : 0.12, 0.22], join(RUB, keep(0.018, ball(x, 0.035, 0.062, w * 1.18, 0.062, 0.125), side([0, 0, 0], [0, -1, 0])), v.shafts != null && roll([[x, 0.06, 0.012, w * 1.1], [x, 0.11, 0.004, w * 1.13], [x, 0.135, 0.002, w * 1.16]], { uneven: 0.02 })) , { detail: 52 }));
      P.part(`leg-${name}`, [x, 0.21, 0], () => P.add(o.legs ?? skin, [x - 0.12, 0.03, -0.12, x + 0.12, 0.25, 0.13], join(RUB, roll([[x, 0.07, 0.01, w], [x, 0.14, 0.002, w * 1.08], [x * 0.92, 0.2, 0, w * 1.1]], { seed: s + 3, uneven: 0.03 }), !v.shafts && o.turnups && late > 0.3 && sd.torus(x, 0.108, 0.005, w * 0.98, 0.02)), { fine: o.wrapped && weave && (() => (x, y, z) => weave(atan2(x, z) * 0.07, y)), detail: 46 }));
    }

    // ---- the trunk ----
    // Fingers are drawn from the shoulders to the hem, and gather the cloth where the belt holds it: more of them, and finer, the later it is.
    const many = Math.round(mix(5, 9, late)), hem = shape[0][0], fall = (n, a) => round([[a, 0.43], [a * 1.02, 0.36], [a * 1.03, robe ? 0.24 : 0.27], ...(robe ? [[a * 1.03, 0.1]] : [[a * 1.02, 0.2]])]);
    P.add(coat, box(reach + fat * 0.05, low, 0.53), join(0.026, plain, robe && turned([[0, 0.262 * W], [0.03, 0.272 * W], [0.07, 0.25 * W]], { sz: DEEP, k: 0.03, swell: (a) => 0.012 * cos(a * 6 + 0.6) })), { ...gloss, paint: cloth, detail: weave && !v.mantle && !v.apron ? 56 : 50, fine: () => (weave ? (x, y, z) => weave(atan2(x, z / DEEP) * 0.19, y) : strokes(plain, Array.from({ length: many }, (_, i) => fall(i, ((i + 0.5) / many) * TAU + 0.12)), stroke, depth)) });
    if (v.long && !robe) P.add(v.long, box(reach + fat * 0.05 + 0.03, 0.08, 0.26), turned([[0.09, 0.222 * W], [0.13, 0.226 * W], [0.24, 0.2 * W]], { sz: DEEP, k: 0.02, swell }), { ...gloss, paint: cloth, detail: 46, fine: weave && (() => (x, y, z) => weave(atan2(x, z / DEEP) * 0.19, y)) });
    if (o.belt) P.add(o.belt, box(reach + fat * 0.05 + 0.03, 0.24, 0.34), band(0.29, 0.016, 0.016, 0.004), { detail: 52 });
    if (o.belt && o.buckle) { const [x, y, z] = on(0, 0.29, 0.028); P.add(o.buckle, [x - 0.07, y - 0.06, z - 0.05, x + 0.07, y + 0.06, z + 0.04], moved(sd.box(0, 0, 0, 0.044, 0.036, 0.018, 0.016), [x, y, z]), { detail: 60, melt: 0.014 }); }
    if (o.armor) P.add(o.armor, box(reach + 0.05, 0.31, 0.56), join(0.02, keep(0.02, turned(points.map(([y, r]) => [y, r + thick]), { sz: DEEP, swell, k: 0.03 }), side([0, 0.335, 0], [0, -1, 0])), both(press([0.165 * W, 0.462, 0], [0.7, 0.7, 0], 0.082, 0.05))), { ...gloss, detail: 50, fine: () => strokes(plain, [round([[-0.02, 0.45], [0, 0.4], [0.02, 0.345]])], stroke, depth) });
    if (v.zip) { P.add(v.zip, [-0.12, 0.38, 0, 0.12, 0.53, 0.26], both(roll([[...on(0.2, 0.4, 0.008), 0.022], [...on(0.5, 0.45, 0.012), 0.03], [...on(0.95, 0.485, 0.012), 0.022]])), { detail: 56 }); P.add(STEEL, [-0.04, 0.18, 0.05, 0.04, 0.47, 0.34], limb([0.2, 0.28, 0.36, 0.44].map((y) => [...on(0, y, 0.002), 0.017])), { detail: 60, melt: 0.014 }); }
    if (v.trim) P.add(v.trim, [-0.05, 0, 0.02, 0.05, 0.49, 0.36], limb([0.05, 0.13, 0.21, 0.29, 0.38, 0.46].map((y) => [...on(0, y, 0.008), 0.021])), { detail: 54, melt: 0.02 });
    // Studs and rings are pellets in rows, each pressed on by itself, a ring with a dent in it. So is what is on a shirt.
    if (beads && !v.mantle && !v.apron) {
      const [r, t] = beads, all = [0.2, 0.35, 0.43].flatMap((y, i) => { const n = i === 2 ? 9 : 11; return Array.from({ length: n }, (_, k) => [((k + (i % 2) / 2) / n) * TAU, y]); });
      P.add(STEEL, box(reach + fat * 0.05 + 0.03, 0.15, 0.48), join(0.001, all.map(([a, y]) => (r > 0.03 ? minus(0.008, print(a, y, r, t), ball(...on(a, y, 0.022), 0.016)) : print(a, y, r, t)))), { detail: 54, melt: 0.014, shine: 0.5 });
    }
    if (dots && !v.mantle && !v.apron) for (const c of new Set(dots.map((d) => d[0]))) P.add(c, box(reach + fat * 0.05 + 0.03, 0.16, 0.48), join(0.012, dots.filter((d) => d[0] === c).map(([, x, y]) => print(Math.asin(cl(x / far(0, y), -1, 1)), y, 0.038, 0.017))), { detail: 54, melt: 0.014 });
    // Points stand out of the shoulders, each pulled up between finger and thumb.
    if (v.spikes) for (const s of [-1, 1]) P.add(BONE, [min(0, s * 0.36 * W), 0.4, -0.12, max(0, s * 0.36 * W), 0.62, 0.05], join(0.002, [0, 1].map((i) => pull([s * (0.17 + i * 0.04) * W, 0.475 - i * 0.03, -0.035], [s * (0.25 + i * 0.05) * W, 0.57 - i * 0.05, -0.055], 0.034, { flat: 0.8, tip: 0.3 }))), { detail: 56, melt: 0.02 });
    if (v.apron) {      // a smock, hung round the neck, over everything that is under it
      const out = 0.026 + max(thick, o.belt ? 0.03 : 0), f = turned(points.map(([y, r]) => [y, max(r, v.long && y < 0.27 ? 0.215 * W : 0) + out]), { sz: DEEP, swell, k: 0.02 }), wide = (y) => mix(0.17, 0.09, sm(0.3, 0.44, y)) * W;
      P.add(v.apron, [-0.21 * W, 0.09, -0.16, 0.21 * W, 0.54, 0.4], join(0.012, keep(0.016, keep(0.016, f, (x, y, z) => max(0.12 - y, y - 0.43, -z)), (x, y) => abs(x) - wide(y)), limb([...[0.55, 1, 1.6, 2.3, PI].map((a) => [...on(a, 0.47, 0.012 + thick), 0.018]), ...[-2.3, -1.6, -1, -0.55].map((a) => [...on(a, 0.47, 0.012 + thick), 0.018])])), { detail: 52 });
      const stain = (x, y, r) => { const a = x / far(0, y); const [p, q, z] = on(a, y, out); return press([p, q, z], [sin(a), 0, cos(a)], r, 0.016); }; P.add(0x9ccb4f, [-0.12, 0.14, 0.08, 0.14, 0.44, 0.42], join(0.002, stain(-0.05, 0.37, 0.034), stain(0.065, 0.21, 0.03)), { detail: 56, melt: 0.014 });
    }
    if (v.mantle) {      // round the shoulders and down the back, open in front
      const [c, pin] = v.mantle, foot = robe ? 0 : 0.04, m = turned([[foot, 0.3 * W], [0.14, 0.292 * W], [0.27, 0.262 * W + fat * 0.02], [0.38, 0.215 * W], [0.46, 0.165 * W], [0.53, 0.09]], { sz: 0.95, z: -0.012, k: 0.03, swell: (a) => 0.01 * cos(a * 7) }), open = (x, y, z) => max((abs(x) - 0.03 - 0.62 * max(0, z)) * 0.85, 0.02 - z);
      P.add(c, [-0.33 * W, foot, -0.33 * W, 0.33 * W, 0.56, 0.31 * W], join(0.02, minus(0.022, m, open), sd.torus(0, 0.495, 0, 0.1 * mix(1, W, 0.6), 0.032)), { detail: 42, paint: folds(c, 0.42), fine: () => strokes(m, [1.2, 1.7, 2.2, 2.7, -2.9, -2.4, -1.9, -1.4].map((a) => round([[a, 0.4], [a, 0.28], [a, 0.12]])), stroke, depth) });
      P.add(pin, [-0.07, 0.42, 0.04, 0.07, 0.55, 0.26], press([0, 0.478, on(0, 0.478, 0.045)[2]], [0, 0.2, 1], 0.036, 0.026), { detail: 60, melt: 0.014 });
    }
    if (v.gem) {      // it lies on whatever is outermost there
      const y = 0.4, out = max(v.apron ? 0.026 + max(thick, o.belt ? 0.03 : 0) : 0, thick, v.trim ? 0.03 : 0, v.zip ? 0.018 : 0) + 0.012, [, , z] = on(0, y, out);
      P.add(GOLD, [-0.18 * W, 0.4, -0.17, 0.18 * W, 0.55, z + 0.04], limb([[0.02, y + 0.03, z, 0.013], ...[0.5, 1.05, 1.7, 2.4, PI].map((a) => [...on(a, a < 0.8 ? 0.455 : 0.482, out + (a < 0.8 ? 0.006 : 0.012)), 0.0165]), ...[-2.4, -1.7, -1.05, -0.5].map((a) => [...on(a, a > -0.8 ? 0.455 : 0.482, out + (a > -0.8 ? 0.006 : 0.012)), 0.0165]), [-0.02, y + 0.03, z, 0.013]]), { detail: 60, melt: 0.014 });
      P.add(v.gem, [-0.07, y - 0.07, z - 0.05, 0.07, y + 0.07, z + 0.07], press([0, y, z + 0.012], [0, 0, 1], 0.045, 0.03), { detail: 62, melt: 0.01 });
    }

    // ---- arms ----
    // Each is a roll with one thumb where it was set in, and a hand like a mitten: a ball, a thumb, and three fat fingers shut round whatever is in them.
    const [px, py, pz] = POSES[o.pose] || POSES.down, glove = o.gloves ?? skin, arm = 0.056 * L, r = 0.054 * mix(1, L, 0.45) * (o.gloves ? 1.1 : 1);
    for (const s of [-1, 1]) P.part(s > 0 ? 'arm-right' : 'arm-left', [s * 0.13 * W, 0.465, 0], () => {
      const a = [s * 0.125 * W, 0.46, 0], h = [s * (px + (o.pose === 'out' ? 0 : 0.012)) * mix(1, W, 0.75), 0.468 + py, pz], e = [(a[0] + h[0]) / 2 + s * 0.035, (a[1] + h[1]) / 2 - 0.005, (a[2] + h[2]) / 2 - 0.022], f = roll([[...a, arm * 1.12], [...e, arm * 1.06], [...h, o.bell ? arm * 1.5 : arm]], { seed: s + 4, uneven: 0.04 });
      const bounds = (p, q, m) => [min(...p.map((v) => v[0])) - q, min(...p.map((v) => v[1])) - (m ?? q), min(...p.map((v) => v[2])) - q, max(...p.map((v) => v[0])) + q, max(...p.map((v) => v[1])) + q, max(...p.map((v) => v[2])) + q];
      P.add(o.bare ? skin : robe && robe !== true ? o.sleeve ?? coat : coat, bounds([a, e, h], arm * (o.bell ? 1.6 : 1.3)), f, { ...(o.bare ? {} : gloss), paint: cloth, detail: 48, fine: () => also(!o.bare && weave && ((x, y, z) => weave(z, hypot(x - a[0], y - a[1], z - a[2]))), thumbs(f, [[[s * 0.5, 0.6, 0.3], [-s * 0.6, -0.25, -0.3], thumb * 0.8]])) });
      const c = [h[0] + s * 0.016, h[1] - 0.026, h[2] + 0.036], fist = join(0.01, ball(...c, r, r * 0.94, r), [-1, 0, 1].map((i) => press([c[0] - s * r * 0.12, c[1] + i * r * 0.56, c[2] + r * 0.66], [0, 0, 1], r * 0.46, r * 0.5, { long: 1.5, up: [1, 0, 0] })), press([c[0] - s * r * 0.75, c[1] + r * 0.42, c[2] + r * 0.3], [-s, 0.2, 0.4], r * 0.42, r * 0.4, { long: 1.35 }));
      P.add(glove, bounds([c], r * 1.75), o.fingers ? o.fingers(s, c, r) : fist, { detail: 56 });
      if (v.cuffs) P.add(v.cuffs, bounds([h], r * 1.9), moved(sd.torus(0, 0, 0, arm * 0.98, 0.026), [h[0] - s * 0.012, h[1] + 0.012, h[2] - 0.018], { x: 0.9, z: -s * 0.5 }), { detail: 54 });
      else if (o.cuffs && late > 0.4 && !K.wears?.cloak) P.add(o.cuffs, bounds([h], r * 1.9), moved(sd.torus(0, 0, 0, arm * 0.92, 0.019), [h[0] - s * 0.012, h[1] + 0.012, h[2] - 0.018], { x: 0.9, z: -s * 0.5 }), { detail: 54 });
      for (const [q, gem] of v.rings || []) if (q === s) { P.add(GOLD, bounds([c], r * 2), moved(sd.torus(0, 0, 0, r * 1.04, 0.015), [c[0], c[1], c[2] + r * 0.1]), { detail: 62, melt: 0.014 }); P.add(gem, bounds([[c[0], c[1], c[2] + r * 1.2]], 0.05), press([c[0], c[1] + 0.004, c[2] + r * 1.2], [0, 0, 1], 0.025, 0.022), { detail: 66, melt: 0.01 }); }
      if (o.hero) for (const name of s > 0 ? ['weapon'] : ['shield', o.off && 'off']) { if (!name) continue; const g = new THREE.Group(); g.name = name; g.position.set(c[0] + s * 0.004, c[1] + 0.006, c[2] + 0.004); if (s > 0) g.rotation.set(0.45, 0, -0.3); else if (name === 'shield') { g.position.x -= 0.03; g.rotation.y = -0.45; } P.hang(g); if (name === 'off') P.apart(g, () => o.off(P, B)); }
    });

    // ---- the head ----
    P.part('head', [0, 0.475, 0], () => { if (o.head) o.head(P, B); else head(P, o, B); });
    if (o.more && !v.covered) o.more(P, B);
  }, { play, shine: o.shine });
}

// A head: cheeks low and heavy when it is early, one roll for the brow, a nose, and a bead in each of two thumb holes.
function head(P, o, { late, H, R }) {
  const { stroke, depth } = rules(late), v = o.over || {}, face = o.face || {}, hair = o.hair, early = 1 - late, ey = H + 0.028, ex = 0.07, jowl = ball(0, H - mix(0.062, 0.074, early), 0.024, R * mix(0.8, 1.06, early), R * 0.62, R * mix(0.82, 0.9, early)), skull = join(0.04, ball(0, H + 0.01, -0.004, R * 0.95, R * 0.94, R * 0.94), jowl, limb([[0, 0.47, -0.005, 0.075], [0, 0.55, -0.002, 0.08]]));
  const nose = press([0, H - 0.022, 0.182], [0, 0.05, 1], mix(0.046, 0.056, early), 0.056, { long: mix(1.12, 0.95, early) }), ears = both(press([R * 0.97, H - 0.012, -0.005], [0.8, 0, 0.5], 0.036, 0.028, { long: 1.25 }));
  P.add(o.skin, [-0.25, 0.43, -0.21, 0.25, H + 0.21, 0.27], join(0.014, minus(0.02, join(RUB, skull, ears), both(ball(ex, ey, 0.176, 0.037, 0.034, 0.034))), nose), { ao: 0.6, detail: 56, fine: () => strokes(skull, [[-1, 1].map((s) => [0, 0.03, 0.06, 0.085].map((x) => [[s * x, H - 0.112 + (x / 0.085) ** 2 * 0.042, 0.5], [0, 0, -1]])).flat().sort((p, q) => p[0][0] - q[0][0])].map((l) => l.filter((p, i) => !i || p[0][0] - l[i - 1][0][0] > 0.001)), 0.0185, 0.62) });
  if (!v.band) P.eyes([ex, ey, 0.151], [0.0205, 0.0235, 0.017], EYE);
  const worn = o.hat && hatted(o.hat[0]), brim = worn ? H + worn : 9;
  if (hair) {      // a cap of clay laid over the skull, cut away from the face, with fingers drawn down it from the crown
    const [, color] = hair, cap = ball(0, H + 0.018, -0.02, R * 1.07, R * 1.05, R * 1.03), cut = (x, y, z) => 0.7 * (z - 0.045 - max(0, y - H - 0.08) * 1.6 + (y < H - 0.03 ? (H - 0.03 - y) * 0.9 : 0));
    const f = keep(0.02, keep(0.018, cap, cut), side([0, H - 0.105, 0], [0, -1, 0])), n = Math.round(mix(5, 9, late));
    P.add(color, [-0.23, H - 0.13, -0.24, 0.23, min(brim, H + 0.23), 0.19], brim < 9 ? keep(0.012, f, side([0, brim, 0], [0, 1, 0])) : f, { detail: 52, fine: () => strokes(cap, Array.from({ length: n }, (_, i) => { const a = PI + (i - (n - 1) / 2) * (2.9 / n); return [[0.5, 0.75], [0.8, 0.35], [0.8, 0], [0.8, -0.3]].map(([q, up]) => { const w = [-sin(a) * q, -up, -cos(a) * q]; return [[-w[0], H + up, -w[2]], w]; }); }), stroke, depth) });
  }
  if (!v.band && face.brow !== false) P.add(typeof face.brow === 'number' ? face.brow : hair?.[1] ?? 0x5a4030, [-0.15, ey + 0.01, 0.06, 0.15, ey + 0.095, 0.24], join(0.004, both(roll([[0.032, ey + (face.cross ? 0.04 : 0.064), 0.176, 0.0165], [0.074, ey + (face.cross ? 0.052 : 0.063), 0.163, 0.0205], [0.118, ey + (face.cross ? 0.05 : 0.034), 0.136, 0.0135]]))), { detail: 62, melt: 0.024 });
  if (face.glasses) P.add(face.glasses, [-0.16, ey - 0.075, 0.05, 0.16, ey + 0.06, 0.24], join(0.008, both(moved(sd.torus(0, 0, 0, 0.044, 0.0125), [ex, ey - 0.008, 0.18], { x: PI / 2, y: 0.22 })), roll([[-0.03, ey - 0.004, 0.196, 0.0125], [0, ey, 0.2, 0.0125], [0.03, ey - 0.004, 0.196, 0.0125]], { uneven: 0 })), { detail: 66, melt: 0.01 });
  if (v.band) P.add(v.band, [-0.25, ey - 0.13, -0.33, 0.25, ey + 0.07, 0.26], join(0.012, keep(0.014, join(0.03, ball(0, H + 0.01, 0, R * 1.09, R * 1.06, R * 1.1), ball(0, H - 0.04, 0.03, R * 1.06, R * 0.8, R * 1.04)), (x, y) => abs(y - ey) - 0.042), pull([0.015, ey, -0.19], [0.09, ey - 0.1, -0.27], 0.036, { flat: 0.6, tip: 0.6 }), pull([-0.015, ey, -0.19], [-0.05, ey - 0.12, -0.27], 0.036, { flat: 0.6, tip: 0.6 })), { detail: 54, melt: 0.014 });
  if (o.hat) hat(P, o.hat, { H, R, late });
}
