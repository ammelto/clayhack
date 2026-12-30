// Hair and beards, in the new shapes: a cap of clay laid over the skull, with fingers drawn down it from the crown, and what hangs from it rolled out and rubbed on.
import { round, strokes } from '../form/marks.js';
import { rules } from '../form/rules.js';
import { PI, TAU, abs, ball, both, cos, hypot, join, keep, limb, max, min, minus, mix, pull, roll, side, sin } from '../form/shapes.js';

// open: a crown, which has hair inside it too. within: a high collar, and the hair hangs down inside that.
// brim: how high a hat comes down. Hair stops there, or it would come out through the top.
// ties: [height, radius, half its width] of whatever is tied round the head. It presses the hair in under it. Over a band round the brow it swells out again, and hangs over it except in front: a band that can be seen all round from above is the rim of a bowl.
export function hairdo(P, [style, color, band], { H, R, late, brim = 9, ties = [], open, within }) {
  const { stroke, depth } = rules(late), under = brim < 9, n = Math.round(mix(5, 9, late)), cap = ball(0, H + 0.018, -0.02, R * 1.07, R * 1.05, R * 1.03), tucked = (f) => (within ? keep(0.016, f, within) : f);
  if (style === 'topknot') {      // a shaved head, with one lock tied up on the crown
    if (!under) { P.add(color, [-0.09, H + 0.13, -0.15, 0.09, H + 0.34, 0.05], join(0.012, ball(0, H + 0.185, -0.045, 0.05, 0.032, 0.05), ball(0, H + 0.25, -0.05, 0.055, 0.05, 0.055)), { detail: 56, fine: () => strokes(ball(0, H + 0.25, -0.05, 0.055, 0.05, 0.055), [-1, 0, 1].map((i) => round([[i, H + 0.29], [i, H + 0.25], [i, H + 0.21]], 0, -0.05)), stroke * 0.8, depth) }); if (band) P.add(band, [-0.09, H + 0.17, -0.14, 0.09, H + 0.25, 0.04], limb(Array.from({ length: 9 }, (_, i) => [sin((i / 8) * TAU) * 0.042, H + 0.21, cos((i / 8) * TAU) * 0.042 - 0.048, 0.017])), { detail: 58, melt: 0.014 }); }
    return;
  }
  if (style === 'mohawk') {      // one ridge from the brow to the neck, pulled up a pinch at a time
    const lock = (t, i) => { const s = sin(t), c = cos(t); return pull([0, H + 0.01 + c * 0.16, -0.01 + s * 0.16], [0, H + 0.01 + c * 0.3 + (i % 2) * 0.02, -0.03 + s * 0.285], 0.058, { side: [1, 0, 0], flat: 0.62, tip: 0.4 }); }; if (under) return;
    P.add(color, [-0.09, H - 0.13, -0.36, 0.09, H + 0.36, 0.23], join(0.018, [0.75, 0.3, -0.15, -0.6, -1.05, -1.5].map(lock)), { detail: 52 }); return;
  }
  if (style === 'fringe') {      // bald on top, and a wreath of it from ear to ear
    const tuft = [1.25, 1.75, 2.25, 2.8, 3.48, 4.03, 4.53, 5.03].map((t, i) => ball(sin(t) * R * 0.98, H - 0.01 - (i % 2) * 0.018, cos(t) * R * 0.98 - 0.012, 0.062, 0.068, 0.058)); P.add(color, [-0.27, H - 0.12, -0.28, 0.27, H + 0.1, 0.13], tucked(join(0.02, tuft)), { detail: 50 }); return;
  }
  const cut = (x, y, z) => 0.7 * (z - 0.045 - max(0, y - H - 0.08) * 1.6 + (y < H - 0.03 ? (H - 0.03 - y) * 0.9 : 0)), shell = keep(0.02, keep(0.018, cap, cut), side([0, H - 0.105, 0], [0, -1, 0]));
  const hang = {
    long: () => [both(roll([[0.14, H + 0.05, -0.06, 0.07], [0.185, H - 0.06, -0.05, 0.068], [0.2, H - 0.17, -0.055, 0.055], [0.19, H - 0.245, -0.045, 0.03]], { uneven: 0.05 })), limb([[0, H + 0.03, -0.13, 0.1], [0, H - 0.1, -0.17, 0.1], [0, H - 0.2, -0.185, 0.075], [0, H - 0.27, -0.185, 0.035]])],
    wild: () => { const up = under ? [] : [[0, 1, 0.05], [0.65, 0.85, 0.02], [-0.65, 0.85, 0.02], [0.3, 0.9, -0.55], [-0.3, 0.9, -0.55]], out = [[1, 0.2, -0.25], [-1, 0.2, -0.25], [0.95, -0.35, -0.35], [-0.95, -0.35, -0.35], [0.45, -0.3, -1], [-0.45, -0.3, -1], [0, 0.25, -1.1]]; return [...up, ...out].map(([x, y, z]) => pull([x * 0.13, H + 0.02 + y * 0.13, z * 0.13 - 0.02], [x * 0.25, H + 0.01 + y * 0.255, z * 0.24 - 0.03], 0.068, { flat: 0.75, tip: 0.3 })); },
    bun: () => (under ? [] : [ball(0, H + (ties.length ? 0.24 : 0.2), -0.105, 0.085, 0.076, 0.082)]),
    flame: () => [[0, 0.42, -0.03, 0.075], [0.09, 0.35, 0.0, 0.066], [-0.095, 0.37, -0.02, 0.066], [0.17, 0.24, -0.05, 0.06], [-0.175, 0.25, -0.05, 0.06], [0.06, 0.3, -0.16, 0.066], [-0.07, 0.29, -0.17, 0.066]].filter(([, u]) => !under || u < 0.27).map(([x, u, z, r]) => limb([[x * 0.6, H + 0.09, z * 0.6, r], [x * 1.05 + 0.012, H + mix(0.09, u, 0.5), z, r * 0.8], [x * 1.1 - 0.014, H + u, z - 0.02, 0.0175]])),
    // To the jaw, and turned in there, with a fringe over the brow when no hat is on it.
    bob: () => [both(roll([[0.155, H + 0.05, -0.03, 0.066], [0.193, H - 0.04, -0.005, 0.06], [0.198, H - 0.115, 0.03, 0.052]], { uneven: 0.03 })), limb([[0.12, H, -0.13, 0.085], [0.13, H - 0.1, -0.12, 0.075]]), limb([[-0.12, H, -0.13, 0.085], [-0.13, H - 0.1, -0.12, 0.075]]), limb([[0, H, -0.16, 0.085], [0, H - 0.1, -0.16, 0.075]]), !under && roll([[-0.125, H + 0.098, 0.13, 0.034], [0, H + 0.118, 0.165, 0.038], [0.125, H + 0.098, 0.13, 0.034]])].filter(Boolean),
    curls: () => { const all = [[0, 0.95, 0.3]]; for (const [up, m, k] of [[0.72, 7, 0], [0.2, 8, 0.4], [-0.35, 7, 0]]) for (let i = 0; i < m; i++) { const a = PI + ((i - (m - 1) / 2) / m) * (up > 0.5 ? TAU : 4.4) + k * 0.2, q = Math.sqrt(1 - up * up); all.push([sin(a) * q, up, cos(a) * q]); } return all.filter(([, up]) => !under || up < 0.5).map(([x, y, z]) => ball(x * R * 0.98, H + 0.03 + y * R * 0.98, z * R * 0.98 - 0.022, 0.058)); },
    tail: () => [limb([[0, H + 0.06, -0.19, 0.045], [0, H + 0.075, -0.245, 0.05], [0, H - 0.02, -0.285, 0.056], [0, H - 0.13, -0.275, 0.042], [0, H - 0.2, -0.25, 0.022]])],
  }[style]?.() || [];
  const loose = join(0.016, shell, hang), brow = ties.find(([y]) => y > H + 0.06), pressed = ties.length && style !== 'short' ? minus(0.012, loose, ties.map(([y, r, h]) => (a, b, c) => max(abs(b - y) - h, r - hypot(a, c + 0.01), style === 'tail' ? -c - 0.21 : -9))) : loose, f = brow && !under ? join(0.016, pressed, keep(0.02, ball(0, H + 0.062, -0.03, R * 1.2, R * 0.98, R * 1.16), side([0, brow[0] + 0.004, 0], [0, -1, 0]))) : pressed, wide = { long: 0.29, bob: 0.27, wild: 0.33, curls: 0.27, tail: 0.23 }[style] || 0.23, low = { long: H - 0.33, bob: H - 0.2, wild: H - 0.13, tail: H - 0.25 }[style] ?? H - 0.13, back = { long: 0.3, wild: 0.36, tail: 0.36 }[style] || 0.27;
  const cut_ = under ? keep(0.012, f, side([0, brim, 0], [0, 1, 0])) : f, shorn = tucked(open ? join(0.012, cut_, keep(0.012, ball(0, H + 0.014, -0.012, R * 0.985, R * 1.0, R * 0.985), (x, y, z) => max(cut(x, y, z), brim - 0.03 - y))) : cut_);
  P.add(color, [-wide, low, -back, wide, min(open ? 9 : brim, H + ({ wild: 0.32, flame: 0.46, bun: 0.35 }[style] || 0.25)), 0.19], shorn, { detail: style === 'curls' ? 50 : 48, fine: style === 'curls' ? null : () => strokes(f, Array.from({ length: n }, (_, i) => { const a = PI + (i - (n - 1) / 2) * (2.9 / n); return [[0.5, 0.75], [0.8, 0.35], [0.8, 0], [0.8, -0.3]].map(([q, up]) => { const w = [-sin(a) * q, -up, -cos(a) * q]; return [[-w[0], H + up, -w[2]], w]; }); }), stroke, depth) });
  if (style === 'tail' && band) P.add(band, [-0.09, H, -0.29, 0.09, H + 0.14, -0.16], limb(Array.from({ length: 9 }, (_, i) => [sin((i / 8) * TAU) * 0.045, H + 0.068 + cos((i / 8) * TAU) * 0.045, -0.214, 0.018])), { detail: 58, melt: 0.014 });
  if (style === 'plait') {      // one thick one, over the left shoulder
    const at = (i) => [-0.171 - 0.012 * sin(i * 1.1), H - 0.045 - i * 0.057, 0.055 + i * 0.022, 0.054 - i * 0.003];
    P.add(color, [-0.29, H - 0.38, 0, -0.09, H + 0.03, 0.26], join(0.006, [0, 1, 2, 3, 4].map((i) => ball(...at(i)))), { detail: 50 });
    P.add(band ?? 0xe0ac3a, [-0.29, H - 0.34, 0.05, -0.09, H - 0.2, 0.24], ball(at(4)[0], at(4)[1] + 0.03, at(4)[2] - 0.006, 0.05, 0.02, 0.05), { detail: 58, melt: 0.014, shine: 0.45 });
  }
  if (style === 'braids') {      // three rolls plaited: from the front that is one ball below the other
    const at = (i) => [0.186 + i * 0.006, H - 0.05 - i * 0.056, 0.065 + i * 0.014, 0.047 - i * 0.0025];
    P.add(color, [-0.29, H - 0.36, 0, 0.29, H + 0.02, 0.2], join(0.006, both(join(0.006, [0, 1, 2, 3, 4].map((i) => ball(...at(i)))))), { detail: 48 });
    P.add(band ?? 0xe0ac3a, [-0.29, H - 0.34, 0.05, 0.29, H - 0.24, 0.2], both(ball(at(4)[0], at(4)[1] + 0.03, at(4)[2], 0.047, 0.019, 0.047)), { detail: 58, melt: 0.014, shine: 0.45 });
  }
}

// How far down a beard of length L comes, and how far out it is in front at a height.
const hem = (L, H) => H - 0.12 - L * 0.145, belly = (L, H, y) => { const t = Math.max(0, Math.min(1, (H - 0.1 - y) / (H - 0.1 - hem(L, H)))); return [mix(0.165, 0.2, t), mix(0.088, 0.03, t ** 1.6)]; };
export const beardAt = ([L], H, y) => { if (y < hem(L, H) - 0.03) return 0; const [z, r] = belly(L, H, y); return z + r; };
// It is laid along the jaw, pulled down to a point, and combed with the fingers. The moustache is two rolls that meet under the nose.
export function beard(P, [L, color], { H, late }) {
  const { stroke, depth } = rules(late), low = hem(L, H), n = 5, line = Array.from({ length: n }, (_, i) => { const y = mix(H - 0.1, low, i / (n - 1)), [z, r] = belly(L, H, y); return [0, y, z - r * 0.35, r]; });
  const f = join(0.02, limb(line), both(limb([[0.168, H - 0.01, 0.03, 0.028], [0.165, H - 0.075, 0.065, 0.045], [0.105, H - 0.12, 0.125, 0.056], [0.02, H - 0.13, 0.155, 0.06]]))), tufts = both(roll([[0.012, H - 0.068, 0.206, 0.026], [0.06, H - 0.08, 0.196, 0.027], [0.112, H - 0.108, 0.165, 0.0175]]));
  P.add(color, [-0.22, low - 0.06, -0.01, 0.22, H + 0.03, 0.3], join(0.006, f, tufts), { detail: 52, fine: () => strokes(f, [-2, -1, 0, 1, 2].map((i) => [0, 0.35, 0.7, 1].map((t) => [[i * mix(0.045, 0.012, t), mix(H - 0.12, low + 0.02, t), 0.6], [0, 0, -1]])), stroke, depth) });
}
