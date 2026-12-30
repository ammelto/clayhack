// One long roll of clay. A snake is laid round and round on the floor with its front end up; a naga is one with somebody's head on it; a worm comes up out of the ground.
//   coat, belly, thin (thickness), high (where the head is), head (size), eye, cross
//   spots, bands, stripe          colours, of what is pressed on along the back
//   hood, rattle, wings, horns, fangs, gape (the inside of an open mouth), person: { skin, hair, crest }
import { figure } from '../form/figure.js';
import { strokes } from '../form/marks.js';
import { rules } from '../form/rules.js';
import { PI, TAU, abs, ball, both, cos, dot, hypot, join, keep, land, limb, max, min, minus, mix, press, pull, roll, rows, side, sin, sm, sub, unit } from '../form/shapes.js';
import { lateOf } from '../late.js';
import { BONE, INK, shade, wings } from './parts.js';

// A place on the back of it: where, which way it faces, which way it runs.
const back = (f, t) => { const [x, y, z, r] = f.at(t), w = unit(sub(f.at(min(1, t + 0.012)).slice(0, 3), f.at(max(0, t - 0.012)).slice(0, 3))), up = [0, 1, -0.9 * sm(0.8, 0.95, t)], k = dot(up, w), n = unit(up.map((v, i) => v - w[i] * k)); return { at: [x + n[0] * r, y + n[1] * r, z + n[2] * r], n, w, r, across: [n[1] * w[2] - n[2] * w[1], n[2] * w[0] - n[0] * w[2], n[0] * w[1] - n[1] * w[0]] }; };
const patches = (P, f, box, color, from, to, n, shape) => P.add(color, box, join(0.001, Array.from({ length: n }, (_, i) => shape(back(f, mix(from, to, i / (n - 1))), i))), { detail: 50, melt: 0.014 });
// What is paler under its throat: a sheet laid over the front of the neck, with a line pressed across it for every finger's width.
const throat = (P, f, color, high, r) => { const lean = 0.1 / (high * 0.28), low = max(0.25, high * 0.5), back = (x, y, z) => (-0.1 + (y - high * 0.72) * lean - z) * 0.9; P.add(color, [-r, low, -0.16, r, high + 0.02, r + 0.04], keep(0.012, keep(0.014, (x, y, z) => f(x, y, z) - 0.0095, back), keep(0.01, (x, y) => abs(x) - r * 0.74, (x, y, z) => max(low + 0.01 - y, z - 0.13))), { detail: 56, melt: 0.02, fine: () => (x, y) => 0.012 * rows(y / 0.058, 0.17) }); };

export const snake = (name, o) => ({ name, make: (K, spec) => serpent(o, { late: lateOf(name), play: spec?.play }) });
export function serpent(o, { late = 0, play } = {}) {
  return figure((P) => {
    const { limb: L, wide } = rules(late), { coat, belly = coat, thin = 1, high = 0.4, head: hs = 1, eye = INK } = o, T = 0.072 * thin * mix(1, L, 0.4), n = 17, H = high + 0.045, hz = 0.075, R = 0.094 * hs * mix(1, wide, 0.5);
    const lay = Array.from({ length: n }, (_, i) => { const t = i / (n - 1), a = PI - (1 - t) * TAU * 1.62, r = mix(0.36, 0.13, t ** 1.25), q = T * mix(0.3, 1, sm(0, 0.4, t)); return [sin(a) * r, max(q, 0.02) + 0.125 * sm(0.3, 1, t) + (o.rattle ? 0.09 * sm(0.09, 0, t) : 0), cos(a) * r, q]; }), body = limb([...lay, [0.02, mix(0.2, high, 0.35), -0.15, T * 1.02], [0, mix(0.2, high, 0.72), -0.1, T], [0, high, 0.0, T * 0.95]], 46), box = [-0.45, 0, -0.45, 0.45, high + T + 0.02, 0.45], q = (i) => i / (n + 2);
    P.add(coat, box, body, { detail: 42, fine: () => strokes(body, [0.3, 0.42, 0.54, 0.66].slice(0, o.spots || o.bands || o.stripe ? 0 : 4).map((t) => [0, 0.035, 0.07].map((d) => { const b = back(body, t + d); return [b.at.map((v, i) => v + b.across[i] * 0.09 + b.n[i] * 0.02), b.across.map((v, i) => -v - b.n[i] * 0.3)]; })), 0.019, 0.5) });
    if (belly !== coat) throat(P, body, belly, high, T);
    if (o.spots) patches(P, body, box.map((v, i) => (i === 4 ? v + 0.02 : v)), o.spots, 0.2, q(n + 0.6), 15, (b, i) => press(b.at, b.n, min(b.r * 0.62, 0.042) + 0.004 * (i % 2), 0.014, { long: 1.25, up: b.w }));
    if (o.bands) patches(P, body, box.map((v, i) => (i === 4 ? v + 0.02 : v)), o.bands, 0.2, q(n + 0.6), 13, (b) => press(b.at.map((v, i) => v - b.n[i] * b.r * 0.55), b.n, 0.026, b.r * 0.7, { long: (b.r * 1.04) / 0.026, up: b.across }));
    if (o.stripe) P.add(o.stripe, [box[0], 0, box[2], box[3], box[4] + 0.02, box[5]], limb(Array.from({ length: 24 }, (_, i) => { const b = back(body, mix(0.03, 0.985, i / 23)); return [...b.at, min(0.021, b.r * 0.5)]; }), 46), { detail: 46, melt: 0.02 });
    if (o.rattle) { const [x, y, z] = body.at(0.0); P.add(o.rattle, [x - 0.06, 0, z - 0.06, x + 0.06, y + 0.21, z + 0.06], join(0.006, [0, 1, 2, 3].map((i) => ball(x, y + 0.012 + i * 0.042, z, 0.036 - i * 0.0045, 0.026, 0.036 - i * 0.0045))), { detail: 56, melt: 0.014 }); }
    if (o.hood) { const hp = [0, high - 0.045, -0.035], flat = side(hp, [0, 0.12, 1]), hood = keep(0.02, press(hp, [0, 0.12, 1], 0.145 * hs, 0.1, { long: 1.12 }), (x, y, z) => abs(flat(x, y, z)) - 0.026); P.add(o.hood, [-0.2, high - 0.24, -0.12, 0.2, high + 0.15, 0.06], hood, { detail: 52, fine: () => strokes(hood, [-1, 1].flatMap((s) => [0.05, 0.095].map((x) => [0.1, 0.02, -0.07, -0.13].map((y) => [[s * x * (1 - max(0, -y) * 3), high - 0.045 + y, 0.4], [0, 0, -1]]))), 0.0185, 0.45) }); }
    if (o.wings) wings(P, o.wings, { y: high * 0.72, z: -0.12, late });
    if (o.person) { human(P, o.person, high, hs, late, o); return; }
    P.part('head', [0, high - 0.02, 0], () => {
      const gape = o.gape !== undefined, skull = join(0.03, ball(0, H, hz, R, R * 0.72, R * 1.15), limb([[0, H + 0.002, hz + R * 0.4, R * 0.72], [0, H - 0.008, hz + R * 1.35, R * 0.55]])), ex = R * 0.68, ey = H + R * 0.36, ez = hz + R * 0.72;
      P.add(coat, [-R * 1.3, H - R, hz - R * 1.5, R * 1.3, H + R, hz + R * 2.1], minus(0.012, skull, both(ball(ex + 0.008, ey + 0.004, ez + 0.006, 0.029))), { detail: 58, ao: 0.6, fine: () => gape ? null || ((x, y, z) => 0) : strokes(skull, [-1, 1].map((s) => [[[s * 0.004, H - R * 0.2, hz + 0.6], [0, 0, -1]], [[s * 0.5, H - R * 0.22, hz + R * 0.95], [-s, 0, 0]], [[s * 0.5, H - R * 0.12, hz + R * 0.1], [-s, 0, 0]]]), 0.0175, 0.6) });
      P.eyes([ex, ey, ez], [0.0185, 0.0205, 0.018], eye);
      if (o.brow !== null) P.add(o.brow ?? shade(coat, 0.72), [-R * 1.4, ey - 0.01, hz - 0.03, R * 1.4, ey + 0.06, hz + R * 1.8], both(roll([[R * 0.3, ey + (o.cross ? 0.012 : 0.026), ez + R * 0.42, 0.0145], [ex, ey + 0.029, ez + 0.004, 0.0175], [R * 0.84, ey + (o.cross ? 0.032 : 0.02), ez - R * 0.36, 0.013]])), { detail: 60, melt: 0.024 });
      if (gape) { const j = limb([[0, H - R * 0.55, hz + R * 0.1, R * 0.55], [0, H - R * 1.0, hz + R * 0.9, R * 0.46], [0, H - R * 1.15, hz + R * 1.45, R * 0.36]]); P.add(coat, [-R, H - R * 1.9, hz - R * 0.6, R, H, hz + R * 2], j, { detail: 56 }); P.add(o.gape, [-R, H - R * 1.5, hz, R, H - R * 0.1, hz + R * 1.9], limb([[0, H - R * 0.42, hz + R * 0.55, R * 0.46], [0, H - R * 0.72, hz + R * 1.25, R * 0.36]]), { detail: 56, melt: 0.02 }); }
      if (o.fangs) P.add(BONE, [-0.07, H - R * 1.7, hz + R * 0.6, 0.07, H, hz + R * 2.1], both(pull([R * 0.36, H - R * 0.4, hz + R * 1.35], [R * 0.36, H - R * 0.4 - o.fangs, hz + R * 1.42], 0.02, { flat: 0.85, tip: 0.35 })), { detail: 66, melt: 0.012 });
      if (o.crest) P.add(o.crest, [-0.13, H, hz - R * 2.6, 0.13, H + R * 2.3, hz + R * 0.5], join(0.014, [-1, 0, 1].map((i) => pull([i * R * 0.25, H + R * 0.55, hz - R * 0.1], [i * R * 0.85, H + R * 1.9 - abs(i) * R * 0.3, hz - R * 1.3], 0.036, { side: [1, 0, 0], flat: 0.55, tip: 0.35 }))), { detail: 56, melt: 0.024 });
      P.part('tongue', [0, H - R * 0.32, hz + R * 1.75], () => { const z = hz + R * 1.75, y = H - R * 0.32; P.add(o.tongue ?? 0xc23a2e, [-0.06, y - 0.05, z - 0.04, 0.06, y + 0.04, z + 0.13], join(0.008, limb([[0, y, z - 0.03, 0.0165], [0, y - 0.008, z + 0.04, 0.0155]]), both(limb([[0, y - 0.008, z + 0.035, 0.0145], [0.03, y + 0.002, z + 0.085, 0.0125]]))), { detail: 70, melt: 0.01 }); });
    });
  }, { play, shine: o.shine ?? 0.35 });
}
// Somebody's head on the end of a snake: a naga has a face, and hair that hangs down behind.
function human(P, { skin, hair, crest }, high, hs, late, o) {
  const R = 0.128 * hs * mix(1.06, 1, late), H = high + R * 0.86, z = 0.03, dark = shade(hair, 0.7), eye = o.eye ?? INK;
  P.part('head', [0, high - 0.02, 0], () => {
    const skull = join(0.03, ball(0, H, z, R, R * 1.02, R), both(ball(R * 0.5, H - R * 0.36, z + R * 0.6, R * 0.36)), press([0, H - R * 0.22, z + R], [0, 0, 1], R * 0.27, R * 0.3), roll([[0, high - 0.05, 0, 0.062], [0, H - R * 0.6, z - 0.01, 0.058]])), ex = R * 0.42, ey = H + R * 0.12, ez = z + R * 0.89;
    P.add(skin, [-R * 1.6, high - 0.1, z - R * 1.2, R * 1.6, H + R * 1.15, z + R * 1.5], join(0.016, minus(0.014, skull, both(ball(ex, ey, ez + 0.012, 0.03))), both(pull([R * 0.85, H, z - 0.01], [R * 1.5, H + R * 0.5, z - R * 0.4], 0.042, { side: [0, 0, 1], flat: 0.5, tip: 0.3 }))), { detail: 56, ao: 0.6, fine: () => strokes(skull, [round3(-0.36, H - R * 0.62), round3(0.36, H - R * 0.62)].map((s, i) => [[[0, H - R * 0.6, 1], [0, 0, -1]], s]), 0.0165, 0.55) });
    P.eyes([ex, ey, ez - 0.003], [0.0185, 0.0205, 0.016], eye); P.add(dark, [-R, ey, z, R, ey + R * 0.6, z + R * 1.25], both(roll([[ex * 0.45, ey + R * (o.cross ? 0.24 : 0.34), ez + R * 0.08, 0.0145], [ex, ey + R * 0.37, ez - 0.002, 0.0175], [ex * 1.7, ey + R * (o.cross ? 0.4 : 0.22), ez - R * 0.22, 0.013]])), { detail: 60, melt: 0.024 });
    const cap = join(0.03, minus(0.02, ball(0, H + R * 0.08, z - R * 0.1, R * 1.13, R * 1.1, R * 1.1), side([0, H + R * 0.42, z + R * 0.3], [0, 0.72, -1]) && ((x, y, q) => side([0, H + R * 0.5, z + R * 0.35], [0, 1, -0.95])(x, y, q))), limb([[0, H, z - R * 0.8, R * 0.72], [0, H - R * 1.0, z - R * 1.15, R * 0.6], [0, H - R * 1.9, z - R * 1.25, 0.024]]));
    P.add(hair, [-R * 1.3, H - R * 2.2, z - R * 2, R * 1.3, H + R * 1.35, z + R * 1.1], cap, { detail: 52, fine: () => (x, y, q) => 0.009 * rows(Math.atan2(x, -(q - z)) * 2.6, 0.24) * sm(H + R * 1.05, H + R * 0.7, y) });
    if (crest) P.add(crest, [-R * 1.2, H + R * 0.3, z - R * 0.6, R * 1.2, H + R * 2.1, z + R * 1.2], join(0.012, [-1, 0, 1].map((i) => pull([i * R * 0.42, H + R * 0.82, z + R * 0.42], [i * R * 0.75, H + R * (i ? 1.45 : 1.85), z + R * 0.42], 0.036, { flat: 0.6, tip: 0.35 })), roll([[-R * 0.85, H + R * 0.62, z + R * 0.45, 0.02], [0, H + R * 0.75, z + R * 0.85, 0.022], [R * 0.85, H + R * 0.62, z + R * 0.45, 0.02]])), { detail: 58, melt: 0.02, shine: 0.5 });
  });
}
const round3 = (a, y) => [[sin(a), y, cos(a)], [-sin(a), 0, -cos(a)]];

// A worm has rings pressed into it all the way along. mouth: it is all mouth, with six teeth round it. feelers. tail: only the end of one is to be seen.
export const worm = (name, o) => ({ name, make: (K, spec) => { const late = lateOf(name), { coat, size = 1, mouth, feelers } = o; return figure((P) => { const leave = P.enter({ by: size });
  if (o.tail) { const f = limb([[0, 0.05, 0.36, 0.115], [0.05, 0.12, 0.18, 0.112], [-0.04, 0.1, -0.02, 0.1], [-0.12, 0.06, -0.2, 0.075], [-0.02, 0.05, -0.34, 0.05], [0.13, 0.07, -0.37, 0.022]]); P.add(coat, [-0.24, 0, -0.45, 0.2, 0.26, 0.44], keep(0.02, f, side([0, 0.004, 0], [0, -1, 0])), { detail: 46, fine: () => rings(f, 9) }); leave(); return; }
  const f = limb([[0.42, 0.09, -0.42, 0.024], [0.31, 0.06, -0.36, 0.058], [0.15, 0.085, -0.38, 0.085], [-0.05, 0.1, -0.36, 0.1], [-0.2, 0.11, -0.2, 0.11], [-0.14, 0.13, -0.03, 0.12], [0.0, 0.26, 0.0, 0.122], [0.02, 0.43, -0.04, 0.122], [0, 0.56, 0.05, 0.128], [0, 0.585, 0.13, 0.13]], 34), box = [-0.36, 0, -0.5, 0.46, 0.74, 0.29];
  P.add(coat, box, f, { detail: 42, fine: () => rings(f, 17) });
  P.part('head', [0, 0.52, 0.0], () => {
    const lip = join(0.02, ball(0, 0.59, 0.13, 0.145, 0.14, 0.13), mouth && turnedZ(0.59, 0.215, 0.112, 0.036)), skull = mouth ? minus(0.02, lip, ball(0, 0.59, 0.27, 0.088, 0.088, 0.11)) : lip, g = gazeUp(P, skull, mouth ? 0.085 : 0.065, mouth ? 0.7 : 0.62, o);
    P.add(coat, [-0.2, 0.41, -0.03, 0.2, 0.78, 0.31], g.form, { detail: 50, ao: 0.6, fine: mouth ? null : () => strokes(skull, [-1, 1].map((s) => [[[0, 0.545, 1], [0, 0, -1]], [[s * 0.06, 0.55, 1], [0, 0, -1]], [[s * 0.11, 0.575, 1], [0, 0, -1]]]), 0.0185, 0.55) }); g.put();
    if (mouth) { P.add(mouth, [-0.11, 0.48, 0.1, 0.11, 0.7, 0.25], ball(0, 0.59, 0.165, 0.092, 0.092, 0.045), { detail: 50, melt: 0 }); P.add(BONE, [-0.14, 0.45, 0.16, 0.14, 0.73, 0.31], join(0.001, Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * TAU + PI / 6, u = [sin(a), cos(a)]; return pull([u[0] * 0.098, 0.59 + u[1] * 0.098, 0.225], [u[0] * 0.05, 0.59 + u[1] * 0.05, 0.272], 0.027, { side: [u[1], -u[0], 0], flat: 0.8, tip: 0.35 }); })), { detail: 58, melt: 0.014 }); }
    if (feelers) P.add(feelers, [-0.2, 0.66, 0.02, 0.2, 0.92, 0.3], both(limb([[0.05, 0.69, 0.12, 0.024], [0.085, 0.79, 0.13, 0.021], [0.135, 0.85, 0.2, 0.0235]])), { detail: 56, melt: 0.02 });
  }); leave();
}, { play: spec?.play, shine: 0.35 }); } });
const rings = (f, n) => (x, y, z) => { if (f(x, y, z) > 0.02) return 0; return 0.013 * rows(f.where(x, y, z).t * n, 0.17); };
const turnedZ = (y, z, r, t) => (a, b, c) => hypot(hypot(a, b - y) - r, c - z) - t;
const gazeUp = (P, f, x, y, o) => { const list = [-1, 1].map((s) => land(f, [s * x, y, 0.9], [0, 0, -1])); return { form: minus(0.014, f, list.map(({ at, way }) => ball(...at.map((v, i) => v + way[i] * 0.01), 0.033))), put: () => { for (const { at, way } of list) P.eye(at.map((v, i) => v - way[i] * 0.005), [0.021, 0.023, 0.02], o.eye ?? INK); } }; };
