// Six legs, eight legs, or far too many. Every one is a few balls pressed together, with legs rolled thin and bent once.
//   kind: 'ant' | 'spider' | 'scorpion' | 'centipede'
//   coat, head, back, legs, feelers      colours of its parts;  size, plump
//   stripe (rolls wound round behind), mark (one pressed on the back), wing, stinger, jaws, fuzz, crown, shell (a wing case), eye, cross
import { figure } from '../form/figure.js';
import { strokes } from '../form/marks.js';
import { rules } from '../form/rules.js';
import { PI, abs, ball, both, cos, join, keep, land, limb, minus, mix, press, pull, roll, rows, sin, sm } from '../form/shapes.js';
import { lateOf } from '../late.js';
import { INK, crown, shade, wings } from './parts.js';

// A roll wound round it at z, and pressed flat.
const band = (f, z, w = 0.027) => keep(0.012, (x, y, c) => f(x, y, c) - 0.011, (x, y, c) => abs(c - z) - w), hair = (f, n = 9) => (x, y, z) => { const q = f(x, y, z); return q > 0.02 ? 0 : 0.012 * rows((Math.atan2(x, y - 0.2) / PI) * n + (Math.floor((z + 1) / 0.075) % 2) * 0.5, 0.2) * sm(0.5, 0.2, abs(((z + 1) / 0.075) % 1 - 0.5)); };
export const bug = (name, o) => ({ name, make: (K, spec) => { const late = lateOf(name); return figure((P) => {
  const { limb: L, wide } = rules(late), leave = P.enter({ by: o.size ?? 1 }), { kind = 'ant', coat, back = coat, head = coat, legs = coat, feelers = legs, plump = 1, eye = INK } = o, W = plump * mix(1, wide, 0.4), T = mix(1, L, 0.6), brow = shade(head, 0.62);
  // Legs go up to a knee and down to a point on the floor.
  const legsAt = (list, y, r) => P.add(legs, [-0.5, 0, -0.45, 0.5, y + 0.2, 0.45], both(join(0.004, list.map(([x0, z0, x1, z1, up = 0.1]) => limb([[x0, y, z0, r * 1.15], [mix(x0, x1, 0.5), y + up, mix(z0, z1, 0.5), r], [mix(x0, x1, 0.86), 0.09, mix(z0, z1, 0.88), r * 0.92], [x1, 0.022, z1, r * 0.82]])))), { detail: 52, melt: 0.024 });
  const eyes = ([x, y, z], r) => P.eyes([x, y, z], [r, r * 1.15, r * 0.85], eye), frown = ([x, y, z], r) => P.add(brow, [-x - 0.06, y, z - 0.05, x + 0.06, y + r * 3.5, z + 0.06], both(roll([[x - r * 1.3, y + r * (o.cross ? 1.2 : 1.8), z + r * 0.6, 0.0145], [x, y + r * 1.75, z + r * 0.2, 0.0175], [x + r * 1.4, y + r * (o.cross ? 2.2 : 1.3), z - r * 0.7, 0.013]])), { detail: 60, melt: 0.024 });
  if (kind === 'centipede') {
    const at = (t) => [sin(t * 5.6) * 0.13, 0.085 + 0.15 * sm(0.78, 1, t), mix(-0.42, 0.27, t)], n = 9, parts = Array.from({ length: n }, (_, i) => { const [x, y, z] = at(i / (n - 1)); return ball(x, y, z, 0.092 * W * mix(0.72, 1, sm(0, 0.3, i / n)), 0.068, 0.056); });
    P.add(coat, [-0.25, 0, -0.5, 0.25, 0.32, 0.34], join(0.006, parts.filter((_, i) => i % 2 === 0)), { detail: 50, melt: 0.024 }); P.add(o.stripe, [-0.25, 0, -0.5, 0.25, 0.32, 0.34], join(0.006, parts.filter((_, i) => i % 2)), { detail: 50, melt: 0.024 });
    P.add(legs, [-0.42, 0, -0.5, 0.42, 0.24, 0.32], join(0.002, Array.from({ length: 8 }, (_, i) => { const [x, y, z] = at(i / (n - 1)); return [-1, 1].map((s) => limb([[x + s * 0.06, y, z, 0.025], [x + s * 0.13, y + 0.03, z - 0.01, 0.0215], [x + s * 0.175, 0.022, z - 0.015, 0.0185]])); })), { detail: 52, melt: 0.02 });
    const [hx, hy, hz] = at(1), H = hy + 0.075, z = hz + 0.05; P.part('head', [hx, hy, hz], () => { const f = join(0.02, ball(hx, H, z, 0.1, 0.082, 0.092)); P.add(head, [hx - 0.13, H - 0.12, z - 0.13, hx + 0.13, H + 0.12, z + 0.13], minus(0.012, f, [-1, 1].map((s) => ball(hx + s * 0.05, H + 0.022, z + 0.085, 0.029))), { detail: 56, ao: 0.6 }); for (const s of [-1, 1]) P.eye([hx + s * 0.05, H + 0.022, z + 0.074], [0.019, 0.021, 0.017], eye); P.add(brow, [hx - 0.12, H + 0.02, z, hx + 0.12, H + 0.09, z + 0.12], join(0.001, [-1, 1].map((s) => roll([[hx + s * 0.024, H + 0.044, z + 0.085, 0.0145], [hx + s * 0.055, H + 0.056, z + 0.07, 0.017], [hx + s * 0.082, H + 0.058, z + 0.04, 0.013]]))), { detail: 60, melt: 0.024 });
      P.add(feelers, [hx - 0.23, H, z - 0.05, hx + 0.23, H + 0.27, z + 0.2], join(0.002, [-1, 1].flatMap((s) => [limb([[hx + s * 0.04, H + 0.06, z + 0.02, 0.022], [hx + s * 0.1, H + 0.18, z + 0.05, 0.0195], [hx + s * 0.17, H + 0.2, z + 0.13, 0.0185]])])), { detail: 54, melt: 0.02 }); P.add(o.jaws ?? shade(head, 0.5), [hx - 0.09, H - 0.12, z + 0.03, hx + 0.09, H, z + 0.2], join(0.001, [-1, 1].map((s) => limb([[hx + s * 0.05, H - 0.045, z + 0.07, 0.024], [hx + s * 0.062, H - 0.06, z + 0.125, 0.0205], [hx + s * 0.018, H - 0.065, z + 0.155, 0.014]]))), { detail: 60, melt: 0.014 }); });
    leave(); return;
  }
  if (kind === 'spider') {
    const chest = ball(0, 0.18, 0.1, 0.135 * W, 0.1, 0.135), rear = join(0.02, ball(0, 0.235, -0.18, 0.19 * W, 0.17 * W, 0.2 * W)); P.add(coat, [-0.2, 0.05, -0.08, 0.2, 0.3, 0.26], chest, { detail: 50 }); P.add(back, [-0.27, 0.03, -0.45, 0.27, 0.45, 0.05], rear, { detail: 46, fine: () => (o.fuzz ? hair(rear) : strokes(rear, [-1, 1].flatMap((s) => [0.5, 1.05].map((a) => [-0.04, -0.15, -0.26, -0.33].map((z) => [[sin(a) * s * 0.6, 0.235 + cos(a) * 0.6, z], [-sin(a) * s, -cos(a), 0]]))), 0.024, 0.5)) });
    if (o.stripe) P.add(o.stripe, [-0.11, 0.2, -0.42, 0.11, 0.5, 0.04], join(0.002, [[-0.06, 0.05], [-0.16, 0.064], [-0.26, 0.05]].map(([z, w]) => { const q = land(rear, [0, 0.9, z], [0, -1, 0]); return press(q.at, q.way, w, 0.016, { long: 0.72, up: [0, 0, 1] }); })), { detail: 54, melt: 0.014 });
    legsAt([[0.08, 0.17, 0.3, 0.38, 0.13], [0.1, 0.12, 0.43, 0.19, 0.15], [0.1, 0.07, 0.44, -0.06, 0.15], [0.08, 0.03, 0.34, -0.29, 0.13]], 0.17, 0.028 * T);
    P.part('head', [0, 0.17, 0.15], () => { const z = 0.24, f = ball(0, 0.195, z - 0.03, 0.095 * W, 0.08, 0.075), e = land(f, [0.042 * W, 0.215, 1], [0, 0, -1]).at, u = land(f, [0.076 * W, 0.24, 1], [0, 0, -1]).at; P.add(head, [-0.14, 0.09, 0.1, 0.14, 0.3, 0.32], minus(0.012, f, both(ball(...e, 0.029))), { detail: 56, ao: 0.6 }); eyes(e, 0.0195); P.eyes(u, [0.0135, 0.0145, 0.0125], eye); frown([e[0], e[1] + 0.012, e[2]], 0.019); if (o.jaws) P.add(o.jaws, [-0.08, 0.04, 0.2, 0.08, 0.18, 0.33], both(pull([0.034, 0.145, 0.262], [0.03, 0.07, 0.29], 0.024, { flat: 0.85, tip: 0.35 })), { detail: 62, melt: 0.014 }); });
  } else if (kind === 'scorpion') {
    const body = join(0.03, ball(0, 0.165, 0.12, 0.135 * W, 0.09, 0.12), ball(0, 0.16, -0.05, 0.15 * W, 0.092, 0.16), ball(0, 0.155, -0.2, 0.11 * W, 0.08, 0.1)); P.add(coat, [-0.21, 0.04, -0.33, 0.21, 0.29, 0.27], body, { detail: 50, fine: () => (x, y, z) => (y < 0.12 ? 0 : 0.014 * rows((z + 0.3) / 0.088, 0.17)) });
    legsAt([[0.1, 0.06, 0.38, 0.12, 0.08], [0.1, -0.02, 0.41, -0.05, 0.08], [0.1, -0.1, 0.37, -0.23, 0.08]], 0.15, 0.027 * T);
    P.add(coat, [-0.42, 0.08, 0.08, 0.42, 0.26, 0.55], both(join(0.014, limb([[0.09, 0.16, 0.18, 0.037], [0.23, 0.18, 0.2, 0.035], [0.27, 0.175, 0.3, 0.036]]), ball(0.26, 0.175, 0.36, 0.062, 0.045, 0.072), pull([0.29, 0.175, 0.4], [0.255, 0.175, 0.525], 0.034, { side: [0, 1, 0], flat: 0.9, tip: 0.35 }), pull([0.23, 0.175, 0.4], [0.185, 0.175, 0.5], 0.029, { side: [0, 1, 0], flat: 0.9, tip: 0.35 }))), { detail: 54 });
    P.part('tail', [0, 0.17, -0.27], () => { const path = [[0.2, -0.3, 0.062], [0.27, -0.365, 0.06], [0.355, -0.385, 0.056], [0.44, -0.36, 0.053], [0.505, -0.295, 0.052]]; P.add(coat, [-0.09, 0.12, -0.46, 0.09, 0.58, -0.22], join(0.012, path.map(([y, z, r]) => ball(0, y, z, r))), { detail: 52 }); P.add(o.stinger ?? 0x3a2430, [-0.07, 0.4, -0.34, 0.07, 0.62, -0.08], limb([[0, 0.525, -0.26, 0.048], [0, 0.55, -0.2, 0.042], [0, 0.515, -0.14, 0.026], [0, 0.455, -0.125, 0.0145]]), { detail: 56, melt: 0.02 }); });
    const e = land(body, [0.055 * W, 0.2, 1], [0, 0, -1]).at; P.eyes(e, [0.019, 0.021, 0.017], eye); frown(e, 0.02); if (o.crown) crown(P, [0, 0.265, 0.1], 0.07);
  } else {
    const chest = ball(0, 0.2, 0.0, 0.1 * W, 0.09, 0.105), rear = join(0.02, ball(0, 0.22, -0.2, 0.138 * W, 0.13 * W, 0.18), pull([0, 0.21, -0.3], [0, 0.185, -0.405], 0.075, { flat: 0.95, tip: 0.35 })), at = [0, 0.19, -0.36];
    P.add(coat, [-0.15, 0.08, -0.13, 0.15, 0.32, 0.13], chest, { detail: 50, fine: o.fuzz ? () => hair(chest, 7) : null }); P.add(back, [-0.2 * W, 0.05, -0.43, 0.2 * W, 0.39, 0.0], rear, { detail: 48, fine: () => (o.stripe ? null : (x, y, z) => 0.012 * rows((z + 0.02) / 0.083, 0.17)) || (() => 0) });
    if (o.stripe) P.add(o.stripe, [-0.21 * W, 0.04, -0.4, 0.21 * W, 0.41, 0.0], join(0.001, [-0.115, -0.21, -0.305].map((z) => band(rear, z))), { detail: 50, melt: 0.02, fine: null });
    // Two halves of a case shut over its back, with the line between them.
    if (o.shell) { const case_ = minus(0.012, keep(0.02, ball(0, 0.215, -0.15, 0.215 * W, 0.19, 0.27), (x, y) => 0.17 - y), limb([[0, 0.45, 0.15, 0.0165], [0, 0.42, -0.15, 0.0165], [0, 0.15, -0.44, 0.0165]])); P.add(o.shell, [-0.29 * W, 0.13, -0.45, 0.29 * W, 0.43, 0.15], case_, { detail: 48, shine: 0.6, fine: () => strokes(case_, [-1, 1].flatMap((s) => [0.45, 0.95].map((a) => [0.05, -0.1, -0.25, -0.35].map((z) => [[sin(a) * s * 0.6, 0.2 + cos(a) * 0.6, z], [-sin(a) * s, -cos(a), 0]]))), 0.022, 0.5) }); }
    legsAt([[0.06, 0.06, 0.3, 0.26, 0.09], [0.07, 0.0, 0.36, -0.01, 0.09], [0.06, -0.05, 0.32, -0.27, 0.09]], 0.18, 0.027 * T);
    P.part('head', [0, 0.21, 0.09], () => {
      const f = join(0.02, ball(0, 0.245, 0.19, 0.12 * W, 0.108, 0.105)), e = land(f, [0.062 * W, 0.27, 1], [0, 0, -1]).at; P.add(head, [-0.17 * W, 0.1, 0.05, 0.17 * W, 0.38, 0.33], minus(0.012, f, both(ball(e[0], e[1], e[2] + 0.008, 0.036))), { detail: 54, ao: 0.6 }); eyes([e[0], e[1], e[2] - 0.004], 0.025); frown([e[0], e[1] + 0.008, e[2]], 0.023);
      P.add(feelers, [-0.22, 0.29, 0.1, 0.22, 0.5, 0.36], both(limb([[0.045, 0.33, 0.2, 0.022], [0.08, 0.425, 0.215, 0.0195], [0.135, 0.44, 0.29, 0.0225]])), { detail: 54, melt: 0.02 });
      if (o.jaws) P.add(o.jaws, [-0.12, 0.11, 0.2, 0.12, 0.25, 0.42], both(limb([[0.055 * W, 0.19, 0.265, 0.029], [0.085 * W, 0.175, 0.335, 0.025], [0.026, 0.17, 0.385, 0.0155]])), { detail: 58, melt: 0.014 });
      if (o.crown) crown(P, [0, 0.365, 0.15], 0.062);
    });
    if (o.stinger) P.add(o.stinger, [-0.04, 0.12, -0.52, 0.04, 0.24, -0.35], pull([0, 0.19, -0.38], [0, 0.17, -0.5], 0.031, { flat: 0.95, tip: 0.35 }), { detail: 60, melt: 0.014 });
    if (o.wing) wings(P, ['bug', o.wing, 0.95], { y: 0.29, z: -0.04, late });
  }
  leave();
}, { play: spec?.play, shine: o.shine ?? 0.4 }); } });
