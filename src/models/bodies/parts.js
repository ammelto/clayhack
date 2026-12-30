// What monsters have and heroes do not: horns, wings, tails, claws, and noses and ears of every kind. In the new shapes (models/form), for anybody who walks on two legs or on four.
// Each is made in one go by a pair of hands: rolled out, pulled to a point, or pressed on flat.
import { rules } from '../form/rules.js';
import { PI, TAU, abs, atan2, ball, both, cl, cos, hypot, join, keep, land, limb, max, min, minus, mix, press, pull, roll, rows, side, sin, sm, tri, turned } from '../form/shapes.js';

export const BONE = 0xf0e2c0, GOLD = 0xe0ac3a, STEEL = 0xc4ccd6, INK = 0x35303d;
// The same colour, darker (below 1) or lighter.
export const shade = (c, k) => [16, 8, 0].reduce((all, b) => all | (min(255, Math.round(((c >> b) & 255) * k)) << b), 0);

// On a head whose middle is H high and R wide. Small ones are pinched, long ones rolled out and bent.
const HORNS = {
  small: (H) => [pull([0.092, H + 0.14, 0.05], [0.125, H + 0.265, 0.045], 0.042, { flat: 0.9, tip: 0.35 })],
  up: (H) => [roll([[0.105, H + 0.12, 0.02, 0.048], [0.185, H + 0.2, 0.01, 0.041], [0.2, H + 0.29, 0.01, 0.029], [0.165, H + 0.365, 0.02, 0.0165]], { uneven: 0.04 })],
  side: (H) => [roll([[0.13, H + 0.09, 0, 0.055], [0.245, H + 0.105, 0, 0.048], [0.315, H + 0.16, 0.01, 0.034], [0.325, H + 0.255, 0.03, 0.0175]], { uneven: 0.04 })],
  ram: (H) => [limb([[0.09, H + 0.14, 0.01, 0.056], [0.2, H + 0.175, -0.05, 0.055], [0.275, H + 0.075, -0.075, 0.05], [0.265, H - 0.04, -0.01, 0.042], [0.235, H - 0.025, 0.085, 0.032], [0.225, H + 0.045, 0.1, 0.02]])],
  long: (H) => [roll([[0.075, H + 0.13, 0.02, 0.045], [0.115, H + 0.25, -0.03, 0.037], [0.135, H + 0.36, -0.09, 0.027], [0.12, H + 0.45, -0.17, 0.0165]], { uneven: 0.04 })],
  one: (H) => [roll([[0, H + 0.12, 0.13, 0.048], [0, H + 0.23, 0.18, 0.034], [0, H + 0.36, 0.22, 0.0175]], { uneven: 0.03 })],
};
const ROOM = { small: [0.2, 0.3], up: [0.27, 0.42], side: [0.38, 0.32], ram: [0.36, 0.27], long: [0.2, 0.5], one: [0.08, 0.42] };
export function horns(P, [kind, color = BONE], { H, late = 0 }) { const [w, up] = ROOM[kind], [f] = HORNS[kind](H), n = 7; P.add(color, [-w, H - 0.11, -0.22, w, H + up, 0.27], kind === 'one' ? f : both(f), { detail: 52, melt: 0.024, fine: late > 0.35 && f.where ? () => (x, y, z) => { const q = f(abs(x), y, z); return q > 0.02 ? 0 : 0.008 * rows(f.where(abs(x), y, z).t * n, 0.22); } : null }); }

// Ears, for the head they belong to: they are the same clay as it is.
// low: under the brim of a hat.
export const ears = (kind, { H, R, low }) => ({
  round: () => both(press([R * 0.97, H - 0.012, -0.005], [0.8, 0, 0.5], 0.036, 0.028, { long: 1.25 })), none: () => null,
  point: () => both(pull([R * 0.84, H - 0.005, 0], [R * 1.72, H + (low ? -0.02 : 0.115), -0.055], 0.058, { side: [0, 0, 1], flat: 0.62, tip: 0.42 })),
  big: () => both(join(0.02, pull([R * 0.8, H + 0.01, 0], [R * 2.0, H + 0.07, -0.06], 0.092, { side: [0, 0, 1], flat: 0.42, tip: 0.36 }), pull([R * 0.8, H - 0.03, 0], [R * 1.6, H - 0.02, -0.04], 0.06, { side: [0, 0, 1], flat: 0.5, tip: 0.3 }))),
  // An elf's sweep back, low enough to go under the brim of a hat. A gnome's stand out like the handles of a cup.
  leaf: () => both(pull([R * 0.84, H - 0.02, 0], [R * 2.02, H + (low ? -0.02 : 0.045), -0.085], 0.058, { side: [0, 0, 1], flat: 0.62, tip: 0.4 })),
  cup: () => both(minus(0.014, press([R * 1.13, H - 0.018, -0.01], [0.35, 0, 1], 0.063, 0.036, { long: 1.12 }), ball(R * 1.17, H - 0.018, 0.03, 0.03, 0.036, 0.022))),
  up: () => both(pull([0.1, H + 0.115, -0.02], [0.155, H + 0.295, -0.03], 0.072, { side: [0, 0, 1], flat: 0.55, tip: 0.36 })),
  bear: () => both(press([0.135, H + 0.148, -0.015], [0.1, 0.1, 1], 0.058, 0.032)), fin: () => both(join(0.012, pull([R * 0.85, H + 0.01, -0.02], [R * 1.7, H + 0.13, -0.08], 0.05, { side: [0, 0, 1], flat: 0.6, tip: 0.44 }), pull([R * 0.85, H - 0.03, -0.02], [R * 1.6, H - 0.03, -0.08], 0.045, { side: [0, 0, 1], flat: 0.6, tip: 0.46 }))),
})[kind]();
export const EARS = { round: [0.25, 0.21], none: [0.25, 0.21], point: [0.36, 0.21], leaf: [0.42, 0.21], cup: [0.31, 0.21], big: [0.42, 0.21], up: [0.25, 0.32], bear: [0.25, 0.24], fin: [0.35, 0.21] };

// Noses that are more than a button. The first list is of the head's own clay; `more` is pressed on it in another.
export function nose(P, kind, { H, R, skin, color }) {
  switch (kind) {
    case 'big': return { of: [press([0, H - 0.028, 0.19], [0, 0, 1], 0.068, 0.064)] };
    case 'button': return { of: [ball(0, H - 0.02, 0.2, 0.053, 0.05, 0.05)] };
    case 'long': return { of: [roll([[0, H + 0.02, 0.15, 0.036], [0, H - 0.02, 0.215, 0.041], [0, H - 0.062, 0.262, 0.043], [0, H - 0.092, 0.276, 0.03]], { uneven: 0.03 })] };
    case 'none': return { of: [] };
    case 'skull': return { of: [], cut: [join(0.01, both(ball(0.014, H - 0.045, 0.19, 0.019, 0.026, 0.03)))] };
    case 'snout': return { of: [roll([[0, H - 0.035, 0.1, 0.102], [0, H - 0.05, 0.19, 0.084], [0, H - 0.055, 0.265, 0.066]], { uneven: 0.02 })], more: () => P.add(color ?? shade(skin, 0.45), [-0.06, H - 0.07, 0.25, 0.06, H + 0.03, 0.37], press([0, H - 0.024, 0.313], [0, 0.35, 1], 0.036, 0.03, { long: 0.8 }), { detail: 60, melt: 0.014 }) };
    case 'ape': return { of: [], more: () => P.add(color, [-0.15, H - 0.16, 0.02, 0.15, H + 0.04, 0.27], minus(0.01, join(0.03, ball(0, H - 0.062, 0.115, 0.118, 0.078, 0.1), press([0, H - 0.005, 0.16], [0, 0, 1], 0.05, 0.045)), both(ball(0.024, H - 0.012, 0.214, 0.0175))), { detail: 54, melt: 0.024 }) };
    case 'muzzle': return { of: [ball(0, H - 0.055, 0.135, 0.112, 0.078, 0.1)], more: () => P.add(color ?? shade(skin, 0.4), [-0.07, H - 0.06, 0.18, 0.07, H + 0.04, 0.3], press([0, H - 0.014, 0.225], [0, 0.4, 1], 0.045, 0.032, { long: 0.75 }), { detail: 60, melt: 0.014 }) };
    case 'pig': return { of: [minus(0.012, keep(0.02, roll([[0, H - 0.035, 0.1, 0.078], [0, H - 0.035, 0.235, 0.069]], { uneven: 0 }), side([0, 0, 0.243], [0, 0.1, 1])), both(ball(0.027, H - 0.034, 0.25, 0.0185, 0.024, 0.026)))] };
    case 'beak': return { of: [], more: () => P.add(color ?? 0xe09a35, [-0.1, H - 0.17, 0.09, 0.1, H + 0.05, 0.4], join(0.02, limb([[0, H - 0.01, 0.13, 0.07], [0, H - 0.025, 0.225, 0.058], [0, H - 0.065, 0.305, 0.036], [0, H - 0.115, 0.335, 0.0185]]), limb([[0, H - 0.075, 0.13, 0.05], [0, H - 0.085, 0.215, 0.033]])), { detail: 54, melt: 0.02 }) };
    default: throw new Error(`no nose called ${kind}`);
  }
}
// Two teeth are enough: tusks stand up from the jaw, fangs hang down from under the nose.
export const teeth = (P, kind, { H }) => P.add(BONE, [-0.12, H - 0.18, 0.1, 0.12, H + 0.04, 0.27], both(kind === 'tusks' ? pull([0.062, H - 0.108, 0.176], [0.08, H - 0.012, 0.215], 0.029, { flat: 0.9, tip: 0.35 }) : pull([0.046, H - 0.077, 0.18], [0.043, H - 0.15, 0.198], 0.025, { flat: 0.85, tip: 0.3 })), { detail: 64, melt: 0.014 });

// Wings grow from the back at y. A bat's is skin hung between fingers from the wrist, a bird's is long pellets laid one over the other, an insect's is clay pressed as thin as it goes.
export function wings(P, [kind, color, size = 1], { y, z = -0.09, late = 0 }) {
  const n = size, { stroke, depth } = rules(late);
  if (kind === 'bat') {
    const S = [0.06, y, z], W = [0.2 * n, y + 0.3 * n, z - 0.07], T = [[0.48 * n, y + 0.21 * n, z - 0.05], [0.44 * n, y - 0.02 * n, z - 0.06], [0.29 * n, y - 0.16 * n, z - 0.07]], R = [0.06, y - 0.13, z - 0.02], all = [...T, R], box = [-0.5 * n - 0.05, y - 0.2 * n - 0.05, z - 0.16, 0.5 * n + 0.05, y + 0.36 * n + 0.05, z + 0.06];
    const web = join(0.02, all.slice(1).flatMap((b, i) => { const a = all[i], m = [0, 1, 2].map((k) => mix((a[k] + b[k]) / 2, W[k], 0.24)); m[2] -= 0.025; return [tri(W, a, m, 0.0165), tri(W, m, b, 0.0165)]; }).concat([tri(S, W, R, 0.0165)]));
    P.add(shade(color, 1.18), box, both(web), { detail: 47, melt: 0.024, fine: () => (x, u, w) => 0.006 * rows((atan2(u - W[1], abs(x) - W[0]) / TAU) * 15, 0.3) * sm(0.05, 0.14, hypot(abs(x) - W[0], u - W[1])) });
    P.add(color, box, both(join(0.016, roll([[...S, 0.043], [0.15 * n, y + 0.12 * n, z - 0.08, 0.035], [...W, 0.031]], { uneven: 0.04 }), T.map((t) => roll([[...W, 0.026], [mix(W[0], t[0], 0.5), mix(W[1], t[1], 0.5) + 0.025, mix(W[2], t[2], 0.5) + 0.012, 0.0205], [...t, 0.0165]], { uneven: 0.03 })), pull(W, [W[0] + 0.02, W[1] + 0.075, W[2] + 0.03], 0.031, { flat: 0.85, tip: 0.4 }))), { detail: 50 });
  } else if (kind === 'bug') {
    const leaf = (a, b, r) => { const m = a.map((v, i) => (v + b[i]) / 2), up = b.map((v, i) => v - a[i]), l = hypot(...up), n = [0.25, 0.85, 0.35], f = press(m, n, r, r * 0.8, { long: l / 2 / r, up }), a_ = side(m, n); return keep(0.014, f, (x, u, w) => abs(a_(x, u, w)) - 0.0185); };
    P.add(color, [-0.52 * n, y - 0.12, z - 0.42 * n, 0.52 * n, y + 0.26 * n, z + 0.12], both(join(0.012, limb([[0.03, y - 0.05, z, 0.029], [0.06, y + 0.005, z - 0.01, 0.026], [0.12 * n, y + 0.045 * n, z - 0.035, 0.0185]]), leaf([0.03, y, z], [0.42 * n, y + 0.17 * n, z - 0.12 * n], 0.085 * n), leaf([0.03, y - 0.01, z - 0.03], [0.3 * n, y + 0.05 * n, z - 0.31 * n], 0.07 * n))), { detail: 50, melt: 0.02, shine: 0.5 });
  } else {
    const feather = (a, b, r) => pull(a, b, r, { side: [0, 0, 1], flat: 0.42, tip: 0.55 }), far = [[0.46, 0.33], [0.485, 0.2], [0.45, 0.07], [0.38, -0.045], [0.29, -0.13]], box = [-0.54 * n - 0.03, y - 0.18 * n - 0.06, z - 0.19, 0.54 * n + 0.03, y + 0.38 * n + 0.06, z + 0.06];
    const long = far.map(([x, u], i) => feather([0.1 * n + 0.02, y + (0.09 - i * 0.035) * n, z - 0.05], [x * n, y + u * n, z - 0.115 + i * 0.006], 0.062 * mix(1, n, 0.5))), short = far.slice(0, 4).map(([x, u], i) => feather([0.07, y + (0.08 - i * 0.035) * n, z - 0.02], [x * 0.6 * n, y + (u * 0.6 + 0.02) * n, z - 0.055], 0.055 * mix(1, n, 0.5)));
    P.add(color, box, both(join(0.006, long)), { detail: 47, melt: 0.024 }); P.add(shade(color, 0.9), box, both(join(0.006, [...short, roll([[0.05, y, z + 0.005, 0.05], [0.14 * n, y + 0.13 * n, z - 0.03, 0.045], [0.27 * n, y + 0.21 * n, z - 0.06, 0.034]], { uneven: 0.04 })])), { detail: 47, melt: 0.024 });
  }
}

// A tail hangs from its own joint, so that whoever stings can swing it.
export function tail(P, [kind, color, tip], { y = 0.2, z = -0.16, late = 0 }) {
  P.part('tail', [0, y, z], () => {
    const { stroke, depth } = rules(late), L = rules(late).limb ** 0.5, fat = kind === 'thick' ? 0.085 : 0.044, f = kind === 'thick' ? limb([[0, y, z + 0.04, fat * L], [0.02, y - 0.05, z - 0.09, 0.075 * L], [0.1, 0.075, z - 0.17, 0.058 * L], [0.22, 0.06, z - 0.16, 0.042], [0.31, 0.07, z - 0.08, 0.024]]) : limb([[0, y, z + 0.03, fat], [0.02, y - 0.05, z - 0.09, 0.037], [0.1, y - 0.06, z - 0.16, 0.031], [0.2, y + 0.02, z - 0.17, 0.027], [0.25, y + 0.12, z - 0.14, 0.022]]);
    P.add(color, [-0.12, 0, z - 0.27, kind === 'thick' ? 0.36 : 0.3, y + 0.17, z + 0.14], kind === 'spade' ? join(0.012, f, pull([0.245, y + 0.1, z - 0.142], [0.275, y + 0.24, z - 0.12], 0.066, { side: [0, 0, 1], flat: 0.42, tip: 0.2 })) : f, { detail: 50, fine: kind === 'thick' ? () => (x, u, w) => { const q = f(x, u, w); return q > 0.02 ? 0 : 0.009 * rows(f.where(x, u, w).t * 7, 0.2); } : null });
    if (kind === 'tuft') P.add(tip ?? shade(color, 0.6), [0.14, y + 0.03, z - 0.24, 0.36, y + 0.28, z - 0.03], join(0.016, pull([0.245, y + 0.09, z - 0.14], [0.27, y + 0.24, z - 0.125], 0.05, { tip: 0.3, flat: 0.8 }), pull([0.245, y + 0.1, z - 0.14], [0.31, y + 0.2, z - 0.13], 0.04, { tip: 0.3, flat: 0.8 })), { detail: 52 });
  });
}
// Three claws, from the knuckles of a hand at c, r big.
export const claws = (P, color, s, c, r) => P.add(color, [c[0] - r * 1.7, c[1] - r * 1.6, c[2] - 0.01, c[0] + r * 1.7, c[1] + r * 1.4, c[2] + r * 2.7], join(0.001, [-1, 0, 1].map((i) => pull([c[0] + i * r * 0.55, c[1], c[2] + r * 0.7], [c[0] + i * r * 0.72, c[1] - r * 0.5, c[2] + r * 2.1], r * 0.36, { flat: 0.85, tip: 0.35 }))), { detail: 58, melt: 0.014 });
// No legs: what is under the belt runs out into a curl of mist, smoke or slime.
export const mist = (W, low = 0.2) => join(0.05, turned([[0.12, 0.085], [0.17, 0.13 * W], [low + 0.05, 0.185 * W], [0.33, 0.18 * W]], { sz: 0.9, k: 0.05 }), limb([[0, 0.2, 0, 0.13 * W], [0.035, 0.12, -0.03, 0.1 * W], [-0.03, 0.065, -0.05, 0.066], [-0.12, 0.045, -0.01, 0.043], [-0.17, 0.05, 0.075, 0.024]]));
// A snake from the waist down: one roll of clay, laid round and round and up into the middle.
export const coils = (P, color, W) => { const f = limb(Array.from({ length: 22 }, (_, i) => { const t = i / 21, a = t * TAU * 1.5 + 2.4, r = t < 0.86 ? mix(0.36, 0.2, t) : mix(0.2, 0, (t - 0.86) / 0.14); return [sin(a) * r, 0.08 + 0.17 * sm(0.15, 1, t), cos(a) * r, mix(0.026, 0.105, sm(0, 0.55, t))]; }), 44); P.add(color, [-0.47, 0, -0.47, 0.47, 0.36, 0.47], f, { detail: 40 }); };
// A collar that stands up behind the head, pinched to a point on each side. It flares, so that hair and ears have room in it; hair that hangs goes down inside it.
const FLARE = (W, y) => mix(0.16 * W, max(0.305, 0.18 * W), cl((y - 0.45) / 0.28) ** 0.7);
export const inCollar = (W) => (x, y, z) => (y > 0.73 ? -1 : (hypot(x, z + 0.01) - FLARE(W, y) + 0.026) * 0.75);
export const collar = (P, color, { W, on }) => P.add(color, [-0.36 * max(1, W), 0.4, -0.37 * max(1, W), 0.36 * max(1, W), 0.8, 0.13], join(0.02, keep(0.018, (x, y, z) => (abs(hypot(x, z + 0.01) - FLARE(W, y)) - 0.021) * 0.75, (x, y, z) => { const a = atan2(abs(x), -z - 0.01); return max((a - mix(1.7, 1.04, cl((y - 0.45) / 0.28))) * 0.2, (y - 0.61 - 0.125 * sm(0.35, 0.98, a)) * 0.7, 0.44 - y); }), limb([1.05, 1.7, 2.4, PI, 3.88, 4.58, 5.23].map((a) => [...on(a, 0.468, 0.008), 0.0255]))), { detail: 50 });

// A crown: a strip bent into a ring, with five points pinched out of it. at: the middle of it.
export const crown = (P, [x, y, z], r = 0.075, color = GOLD) => P.add(color, [x - r - 0.04, y - 0.04, z - r - 0.04, x + r + 0.04, y + 0.12, z + r + 0.04], join(0.012, (a, b, c) => max(abs(hypot(a - x, c - z) - r) - 0.0165, abs(b - y) - 0.024) - 0.002, Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * TAU, u = [sin(a), cos(a)]; return pull([x + u[0] * r, y + 0.01, z + u[1] * r], [x + u[0] * r * 1.15, y + 0.095, z + u[1] * r * 1.15], 0.029, { side: [u[1], 0, -u[0]], flat: 0.65, tip: 0.4 }); })), { detail: 60, melt: 0.014, shine: 0.5 });
// Eyes for whatever has no head to speak of: beads pushed into a form where a line from the front meets it. at: [[x, y], …].
// Gives the form with its hollows (cut() makes the same ones in another), and put() sets the beads. brow: a colour, for a roll laid over each; cross: they frown.
export function gaze(P, f, at, { r = 0.021, color = 0x2a1c18, brow = null, cross = false } = {}) {
  const list = at.map(([x, y, k = 1]) => ({ ...land(f, [x, y, 0.9], [0, 0, -1]), x, r: r * k }));
  const cut = (g) => minus(0.014, g, list.map(({ at: a, way: n, r: q }) => ball(...a.map((v, i) => v + n[i] * q * 0.45), q * 1.6)));
  return { form: cut(f), cut, put() {
    for (const { at: a, way: n, r: q, x } of list) {
      P.eye(a.map((v, i) => v - n[i] * q * 0.35), [q, q * 1.1, q * 0.9], color); if (brow === null) continue; const s = Math.sign(x) || 1, on = (u, v) => { const g = land(f, [a[0] + u, a[1] + v, 0.9], [0, 0, -1]); return g.at.map((c, i) => c + g.way[i] * 0.006); };
      P.add(brow, [a[0] - q * 3.4, a[1], a[2] - 0.1, a[0] + q * 3.4, a[1] + q * 4.5, a[2] + 0.09], roll([[...on(-s * q * 1.5, q * (cross ? 1.7 : 2.3)), 0.0155], [...on(0, q * 2.25), 0.0185], [...on(s * q * 1.7, q * (cross ? 2.9 : 1.9)), 0.014]]), { detail: 60, melt: 0.024 });
    }
  } };
}
// Tongues of fire, each rolled to a point and set down at [x, y, z], h high.
export const flames = (P, color, list, w = 0.055) => { const x = list.map((q) => q[0]), y = list.map((q) => q[1]), z = list.map((q) => q[2]); P.add(color, [min(...x) - w * 2.2, min(...y) - w, min(...z) - w * 2.8, max(...x) + w * 2.2, max(...list.map((q) => q[1] + q[3])) + 0.03, max(...z) + w * 1.3], join(0.018, list.map(([a, b, c, h], i) => { const s = i % 2 ? 0.024 : -0.024; return limb([[a, b, c, w], [a + s, b + h * 0.5, c - 0.02, w * 0.8], [a - s * 0.6, b + h, c - 0.05, 0.0175]]); })), { detail: 50, melt: 0.024, shine: 0.4 }); };
