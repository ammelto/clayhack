// A grown dragon, sitting with its wings half spread. It belongs late in the game: slim, and put together from many pieces, each laid on by hand.
// The colours are all that tells one from another: { coat, belly, wing, horn, eye }, and shine for the metal ones.
import { figure } from '../form/figure.js';
import { also, round, strokes, thumb, thumbs } from '../form/marks.js';
import { rules } from '../form/rules.js';
import { PI, TAU, atan2, abs, ball, both, cos, hypot, join, limb, max, min, minus, mix, press, pull, roll, rows, sin, sm, stuck, tri } from '../form/shapes.js';
import { shade, wings } from './parts.js';

const HORN = 0xf0e2c0, EYE = 0xffd34a, TOOTH = 0xf7efdc, RUB = 0.02;
// Fingers drawn along the tail from the rump to the tip.
const along = (tail, ups, w, deep) => strokes(tail, ups.map((up) => [0.12, 0.3, 0.48, 0.66, 0.84].map((t) => { const [x, y, z] = tail.at(t), o = [x + 0.08, 0, z + 0.05], l = hypot(o[0], o[2]) || 1, n = [o[0] / l, up, o[2] / l]; return [[x + n[0] * 0.3, y + n[1] * 0.3, z + n[2] * 0.3], n.map((v) => -v)]; })), w, deep);
// Skin rolled out flat and hung from the wrist, cut back between the fingers; a thumb has been drawn down it from the wrist.
const web = (W, tips, root, { back = 0.22, t = 0.0165, k = 0.02 } = {}) => { const all = [...tips, root], f = []; for (let i = 0; i + 1 < all.length; i++) { const a = all[i], b = all[i + 1], m = [0, 1, 2].map((j) => mix((a[j] + b[j]) / 2, W[j], back)); m[2] -= 0.03; f.push(tri(W, a, m, t), tri(W, m, b, t)); } return join(k, ...f); };
const drawn = (W, many, deep) => (x, y, z) => deep * rows((atan2(y - W[1], abs(x) - abs(W[0])) / TAU) * many, 0.3) * sm(0.05, 0.14, hypot(x - W[0], y - W[1]));
const toes = (x, y, z, r, turn) => [-1, 0, 1].map((i) => { const a = i * 0.62 + turn; return press([x + sin(a) * r * 1.25, y, z + cos(a) * r * 1.25], [0, 1, 0], r * 0.62, r * 0.66, { long: 1.45, up: [sin(a), 0, cos(a)] }); });

export function drake({ coat, belly, wing = coat, horn = HORN, eye = EYE, shine, late = 1, heads = null, wears }, how) {
  const { stroke, depth, thumb: wide } = rules(late);
  const lean = heads ? 0.84 : 1;      // three heads take as much clay as one, all told
  return figure((P) => {
    const neck = limb([[0, 0.28, -0.02, 0.145], [0, 0.41, 0.005, 0.108], [0, 0.52, -0.045, 0.084], [0, 0.61, -0.05, 0.078], [0, 0.68, 0, 0.075]]), tail = limb([[0, 0.13, -0.15, 0.12], [-0.12, 0.08, -0.29, 0.085], [-0.29, 0.062, -0.26, 0.063], [-0.39, 0.052, -0.1, 0.05], [-0.37, 0.045, 0.08, 0.038], [-0.27, 0.045, 0.19, 0.026]]), more = heads ? [-1, 1].map((s) => limb([[s * 0.03, 0.3, 0, 0.11], [s * 0.13, 0.41, 0.02, 0.08], [s * 0.225, 0.48, 0.0, 0.066], [s * 0.255, 0.555, 0.03, 0.062]])) : [], trunk = join(0.05, ball(0, 0.2, -0.05, 0.155, 0.18, 0.17), ball(0, 0.32, 0.01, 0.135, 0.13, 0.12), neck, more);
    const thigh = (s) => press([s * 0.155, 0.135, -0.035], [s, 0.05, 0.1], 0.13, 0.082, { long: 1.02 }), shin = (s) => roll([[s * 0.2, 0.07, -0.08, 0.05], [s * 0.215, 0.045, 0.02, 0.043], [s * 0.22, 0.04, 0.09, 0.045]], { seed: s + 3 }), arm = (s) => roll([[s * 0.115, 0.345, 0.045, 0.068], [s * 0.155, 0.25, 0.085, 0.056], [s * 0.125, 0.15, 0.13, 0.043], [s * 0.125, 0.05, 0.175, 0.042]], { seed: s + 6 });
    P.add(coat, [-0.46, 0, -0.4, 0.34, 0.77, 0.32], join(RUB, join(0.05, trunk, tail), ...[-1, 1].flatMap((s) => [thigh(s), shin(s), arm(s), ...toes(s * 0.222, 0.033, 0.1, 0.045, s * 0.2), ...toes(s * 0.125, 0.032, 0.18, 0.042, s * 0.1)])), { detail: 54 * lean, fine: () => also(along(tail, [0.95, 0.25], 0.026, 0.55), strokes(trunk, [-1, 1].flatMap((s) => [0.75, 1.1].map((a) => round([[s * a, 0.58], [s * a, 0.5], [s * a * 1.05, 0.42]]))), stroke, depth), ...[-1, 1].map((s) => thumb(arm(s), [s * 0.5, 0.35, 0.5], [-s * 0.75, 0, -1], wide))) });

    // Scales are flat pellets, pressed on from the bottom up so that each row lies over the one below. One thumb each: the print is what holds it there.
    const scales = [], pads = [], scale = (f, from, way, r, t, long) => { pads.push([from, way, r * 0.72, { deep: 0.7 }]); scales.push(stuck(f, from, way, r, t, { long })); };
    for (let r = 0; r < 4; r++) for (let i = 0; i < 7; i++) { const a = PI + (i - 3 + (r & 1) * 0.5) * 0.48, y = 0.14 + r * 0.082; if (abs(a - PI) < 1.75) scale(trunk, [sin(a) * 0.5, y + 0.05, cos(a) * 0.5], [-sin(a), -0.1, -cos(a)], 0.054 - r * 0.003, 0.02, 1.15); }
    for (let r = 0; r < 3; r++) for (const s of [-1, 1]) for (const o of [0.5, 1.4]) { const y = 0.48 + r * 0.07, a = PI + s * (o + (r & 1) * 0.35); scale(trunk, [sin(a) * 0.4, y - 0.02, cos(a) * 0.4 - 0.03], [-sin(a), 0, -cos(a)], 0.042, 0.018, 1.15); }
    for (const s of [-1, 1]) for (const [y, z] of [[0.19, -0.075], [0.185, 0.025], [0.105, -0.02]]) scale(thigh(s), [s * 0.5, y, z], [-s, 0, 0], 0.05, 0.016, 1.1);
    for (const s of [-1, 1]) for (const [y, z, way] of [[0.335, 0.11, [-0.8, -0.1, -0.6]], [0.262, 0.135, [-0.75, 0, -0.65]]]) scale(arm(s), [s * (0.155 - way[0] * 0.2), y, z - way[2] * 0.2 - 0.07], [s * way[0], way[1], way[2]], 0.046, 0.018, 1.15);
    const laid = join(0.009, ...scales); P.add(coat, [-0.3, 0.06, -0.3, 0.3, 0.76, 0.22], laid, { detail: 66 * lean, fine: () => thumbs(laid, pads), ao: 1, melt: 0.024 });
    // The belly is a ladder of rolls, squashed flat.
    P.add(belly, [-0.13, 0.07, -0.02, 0.13, 0.66, 0.2], join(0.012, ...Array.from({ length: 6 }, (_, i) => stuck(trunk, [0, 0.125 + i * 0.087, 0.5], [0, 0, -1], 0.048, 0.028, { long: mix(2.05, 1.1, i / 5), up: [1, 0, 0] }))), { detail: 64 * lean });

    // A long head, a jaw, one roll for each brow, and a ball under it for the eye. Two fangs are enough.
    const face = (name, coat) => P.part(name, [0, 0.62, -0.03], () => {
      const skull = join(0.028, ball(0, 0.715, 0.025, 0.095, 0.078, 0.095), roll([[0, 0.715, 0.07, 0.077], [0, 0.697, 0.17, 0.06], [0, 0.697, 0.235, 0.058]]), both(press([0.032, 0.735, 0.255], [0.3, 0.6, 0.6], 0.032, 0.028)));
      P.add(coat, [-0.15, 0.54, -0.1, 0.15, 0.86, 0.33], join(0.018, minus(0.016, skull, both(ball(0.088, 0.748, 0.105, 0.032, 0.026, 0.034))), both(roll([[0.03, 0.765, 0.15, 0.023], [0.078, 0.793, 0.09, 0.031], [0.11, 0.81, 0.01, 0.017]])), roll([[0, 0.65, 0.0, 0.064], [0, 0.618, 0.11, 0.048], [0, 0.614, 0.205, 0.042]], { seed: 4 })), { ao: 0.6 });
      P.eyes([0.074, 0.75, 0.1], [0.021, 0.021, 0.026], eye);
      P.add(TOOTH, [-0.08, 0.59, 0.18, 0.08, 0.7, 0.29], both(pull([0.042, 0.672, 0.23], [0.042, 0.612, 0.24], 0.021, { flat: 0.85, tip: 0.3 })), { detail: 76 * lean, melt: 0.014 });
      P.add(horn, [-0.2, 0.64, -0.14, 0.2, 1.0, 0.06], join(0.001, both(roll([[0.052, 0.775, 0.0, 0.034], [0.08, 0.835, -0.055, 0.028], [0.1, 0.905, -0.075, 0.02], [0.09, 0.965, -0.05, 0.011]])), both(pull([0.09, 0.695, -0.02], [0.175, 0.71, -0.09], 0.034, { side: [0, 1, 0], tip: 0.25 }))));
      wears?.(P);
    });
    face('head', heads?.[0] ?? coat); if (heads) [-1, 1].forEach((s, i) => P.in({ at: [s * 0.262, 0.045, 0.07], by: 0.76 }, () => face(`head-${i + 1}`, heads[i + 1])));
    const spines = [0.9, 0.62, 0.34].map((t, i) => { const [x, y, z, r] = neck.at(t), h = 0.065 + 0.012 * i; return pull([x, y, z - r * 0.8], [x, y + h * 0.55, z - r - h], 0.046, { side: [1, 0, 0], flat: 0.45, tip: 0.25 }); }).concat([0.06, 0.28, 0.5].map((t, i) => { const [x, y, z, r] = tail.at(t), h = 0.085 - i * 0.008, q = tail.at(t + 0.03); return pull([x, y + r * 0.75, z], [x - (q[0] - x) * 0.6, y + r + h, z - (q[2] - z) * 0.6], 0.046 - i * 0.004, { side: [q[2] - z, 0, x - q[0]], flat: 0.55, tip: 0.3 }); }));
    P.add(horn, [-0.47, 0.06, -0.42, 0.06, 0.82, 0.14], join(0.001, ...spines), { detail: 66 * lean, melt: 0.02 });
    P.add(coat, [-0.35, 0.0, 0.12, -0.1, 0.12, 0.34], pull([-0.27, 0.045, 0.19], [-0.17, 0.05, 0.28], 0.05, { side: [0, 1, 0], flat: 0.5, tip: 0.2 }));
    for (const s of [-1, 1]) {
      const S = [s * 0.08, 0.38, -0.08], L = [s * 0.2, 0.52, -0.17], W = [s * 0.27, 0.74, -0.13], T = [[s * 0.52, 0.69, -0.1], [s * 0.51, 0.47, -0.11], [s * 0.38, 0.31, -0.13]], R = [s * 0.09, 0.27, -0.12];
      P.add(coat, [min(0, s * 0.59), 0.25, -0.26, max(0, s * 0.59), 0.86, 0], join(0.018, roll([[...S, 0.045], [...L, 0.036], [...W, 0.031]], { seed: s + 2 }), ...T.map((t, i) => roll([[...W, 0.026], [mix(W[0], t[0], 0.5), mix(W[1], t[1], 0.5) + 0.03, mix(W[2], t[2], 0.5) + 0.014, 0.02], [...t, 0.013]], { seed: i + s })), pull(W, [W[0] + s * 0.02, 0.815, -0.1], 0.03, { flat: 0.85, tip: 0.4 })), { detail: 56 * lean });
      P.add(wing, [min(0, s * 0.57), 0.22, -0.26, max(0, s * 0.57), 0.79, -0.02], web(W, T, R), { detail: 54 * lean, melt: 0.024, fine: () => drawn(W, 15, 0.006) });
    }
  }, { ...how, shine });
}

// Not long out of the egg: a round belly to sit on, a head too big for it, and wings that will not carry it yet.
export function whelp({ coat, belly, wing = coat, horn = HORN, eye = EYE, shine, late = 0 }, how) {
  const { wide, limb: L, stroke, depth, thumb: t } = rules(late), W = mix(1, wide, 0.6), T = mix(1, L, 0.5);
  return figure((P) => {
    const trunk = join(0.06, ball(0, 0.165, -0.03, 0.15 * W, 0.155, 0.15), ball(0, 0.28, -0.005, 0.108 * W, 0.12, 0.1)), tail = limb([[0, 0.1, -0.13, 0.092 * T], [-0.1, 0.07, -0.25, 0.066 * T], [-0.25, 0.05, -0.22, 0.047], [-0.32, 0.045, -0.08, 0.034], [-0.27, 0.05, 0.02, 0.019]]);
    const thigh = (s) => press([s * 0.14 * W, 0.105, 0.015], [s, 0.05, 0.15], 0.1, 0.066), arm = (s) => roll([[s * 0.09 * W, 0.295, 0.05, 0.047 * T], [s * 0.125 * W, 0.215, 0.115, 0.041 * T], [s * 0.075, 0.185, 0.165, 0.041 * T]], { uneven: 0.03 });
    P.add(coat, [-0.38, 0, -0.34, 0.27, 0.42, 0.29], join(RUB, join(0.05, trunk, tail), ...[-1, 1].flatMap((s) => [thigh(s), arm(s), ...toes(s * 0.165 * W, 0.033, 0.1, 0.05, s * 0.2)])), { detail: 50, fine: () => also(along(tail, [0.9], 0.024, 0.5), strokes(trunk, [-1, 1].flatMap((s) => [2.2, 2.75].map((a) => round([[s * a, 0.34], [s * a, 0.25], [s * a, 0.15]]))), stroke, depth), ...[-1, 1].map((s) => thumb(thigh(s), [s * 0.6, 0.12, 0.02], [-s, 0, 0], t))) });
    P.add(belly, [-0.12, 0.05, 0.02, 0.12, 0.34, 0.18], join(0.012, [0.1, 0.17, 0.235, 0.295].map((y, i) => stuck(trunk, [0, y, 0.5], [0, 0, -1], 0.041, 0.024, { long: [2.1, 2.3, 1.9, 1.5][i], up: [1, 0, 0] }))));
    P.part('head', [0, 0.36, 0], () => {
      const skull = join(0.03, ball(0, 0.475, 0.02, 0.135 * W, 0.115, 0.125), roll([[0, 0.455, 0.08, 0.088], [0, 0.44, 0.165, 0.071]], { uneven: 0 }), both(press([0.036, 0.485, 0.215], [0.3, 0.6, 0.6], 0.029, 0.025)));
      P.add(coat, [-0.2, 0.33, -0.14, 0.2, 0.62, 0.27], minus(0.014, skull, both(ball(0.083, 0.51, 0.125, 0.034))), { detail: 54, ao: 0.6, fine: () => strokes(skull, [-1, 1].map((s) => [[[0, 0.415, 1], [0, 0, -1]], [[s * 0.6, 0.415, 0.16], [-s, 0, 0]], [[s * 0.6, 0.43, 0.08], [-s, 0, 0]]]), 0.0185, 0.6) }); P.eyes([0.082, 0.507, 0.112], [0.0215, 0.0235, 0.0205], eye);
      P.add(shade(coat, 0.72), [-0.16, 0.52, 0.03, 0.16, 0.6, 0.2], both(roll([[0.045, 0.545, 0.143, 0.0155], [0.085, 0.553, 0.115, 0.0185], [0.122, 0.536, 0.075, 0.014]])), { detail: 60, melt: 0.024 });
      P.add(horn, [-0.13, 0.54, -0.1, 0.13, 0.7, 0.05], both(pull([0.062, 0.565, -0.015], [0.088, 0.665, -0.055], 0.034, { flat: 0.9, tip: 0.35 })), { detail: 58, melt: 0.02 });
      P.add(horn, [-0.05, 0.45, -0.19, 0.05, 0.64, 0], join(0.002, [[0.565, -0.085], [0.485, -0.115]].map(([y, z]) => pull([0, y, z + 0.02], [0, y + 0.03, z - 0.05], 0.036, { side: [0, 1, 0], flat: 0.5, tip: 0.3 }))), { detail: 58, melt: 0.02 });
    });
    wings(P, ['bat', wing, 0.62], { y: 0.31, z: -0.1, late });
  }, { ...how, shine });
}
