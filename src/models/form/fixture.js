// What stands in a room for good: fountains, altars, thrones, graves, sinks, trees, iron bars and drawbridges. What a thing is shows in its outline and its colours, which are the same everywhere: a
// round basin with water welling up, a table with a cloth and two candles, a high golden seat with a red cushion. How it is built goes by the place, as its doors and walls do (way.js, wall.js).
//
//   fountain, altar, throne, grave, tree (P, look, …)      look: from lookOf('loaf/8f82b0/d6b48c')
//   sink(P)                                      the same everywhere: nobody knows how it got there
//   bars(P, look, { along, tall }), bridge(P, { along, up })      along: whether it goes on away from whoever looks, and not from left to right
// How high one stands on each of them is in TOP in view/terrain.js.
import * as THREE from 'three';
import { GOLD, IRON, WOOD, box } from './ornament.js';
import { TAU, abs, ball, cl, floor, hypot, join, limb, line, max, min, roll, saw, sin, sm, smax, sqrt, turned } from './shapes.js';
import { blend, dark, luck } from './way.js';

const bowl = (t) => (abs(t) < 1 ? (1 - t * t) ** 2 : 0), at2 = Math.atan2;
const oct = (x, z) => max(abs(x), abs(z), (abs(x) + abs(z)) * 0.7071), hex = (x, z) => max(abs(x) * 0.866 + abs(z) * 0.5, abs(z)), square = (x, z) => max(abs(x), abs(z));

// ---- how each place builds ----
// head(x, y, w, h): the outline of something that stands upright, w to each side and h high, as how far outside of it a place is: a headstone, or the back of a throne.
// carve(a, y): how deep the joints are, a along a side and y up it. soft: how far edges are rounded off. plan: what a basin looks like from above. wide(y, a): how far out it goes.
// rim(x, z): how much lower its edge is there. stand(P, add): what carries the top of an altar. knob: what is set on the highest place of a head.
const FIX = {
  // Loaves laid on each other.
  loaf: {
    soft: 0.06, head: (x, y, w, h) => smax(abs(x) - w, y - h, 0.22), carve: (a, y) => 0.034 * max(line(saw(y / 0.17) - 0.5, 0.2), line(saw(a / 0.3 + (floor(y / 0.17) % 2 ? 0.5 : 0)) - 0.5, 0.13)), wide: () => 0.45,
    stand: (add) => { add(box(0, 0.13, 0, 0.29, 0.1, 0.2, 0.08)); add(box(0, 0.3, 0, 0.25, 0.1, 0.17, 0.08)); },
  },
  // Rough boards, and staves held by hoops.
  dug: {
    soft: 0.03, wood: true, head: (x, y, w, h) => smax(abs(x) - w + 0.012 * sin(y * 21 + 1), y - h + 0.5 * abs(x + 0.03), 0.03), carve: (a) => 0.024 * line(saw(a / 0.15) - 0.5, 0.16), wide: (y) => 0.4 + 0.045 * bowl((y - 0.15) / 0.26), hoops: [0.08, 0.22],
    stand: (add) => { for (const s of [-1, 1]) for (const t of [-1, 1]) add(roll([[s * 0.3, 0, t * 0.17, 0.055], [s * 0.26, 0.42, t * 0.13, 0.05]], { seed: s + t * 2 }), WOOD); add(box(0, 0.2, 0, 0.27, 0.035, 0.13, 0.02), WOOD); },
  },
  // Field stones, fitted together as they were found.
  field: {
    soft: 0.06, turf: true, head: (x, y, w, h) => { const q = h - w * 0.95; return y > q ? hypot(x, (y - q) * 1.05) - w * (1 + 0.05 * sin(at2(x, y - q) * 5 + 1)) : abs(x) - w * (1 + 0.05 * sin(y * 17)); }, wide: (y, a) => 0.44 - 0.02 * bowl((y - 0.27) / 0.09) + 0.01 * sin(a * 7),
    carve: (a, y) => { const r = floor(y / 0.15); return 0.04 * max(line(saw(y / 0.15) - 0.5, 0.22), line(saw(a / 0.21 + luck(r, 5)) - 0.5, 0.17)); },
    stand: (add) => { for (const s of [-1, 1]) add((x, y, z) => box(s * 0.23, 0.2, 0, 0.1 + 0.02 * sin(y * 13 + s), 0.21, 0.17, 0.075)(x, y, z)); },
  },
  // Cubes.
  block: {
    soft: 0.022, plan: square, head: (x, y, w, h) => smax(abs(x) - w, y - h, 0.02), carve: (a, y) => 0.036 * max(line(saw(y / 0.17) - 0.5, 0.13), line(saw(a / 0.205 + 0.5) - 0.5, 0.11)), wide: () => 0.42,
    stand: (add) => { for (const s of [-1, 1]) { add(box(s * 0.2, 0.13, 0, 0.125, 0.115, 0.16, 0.022)); add(box(s * 0.2, 0.31, 0, 0.1, 0.09, 0.135, 0.022)); } },
  },
  // Pointed panels, sunk into it all round.
  arch: {
    soft: 0.02, plan: oct, head: (x, y, w, h) => { const q = h - w * 1.42; return y > q ? hypot(abs(x) + w * 0.5, y - q) - w * 1.5 : abs(x) - w; }, wide: (y) => 0.4 + 0.045 * sm(0.2, 0.24, y) + 0.045 * sm(0.075, 0.04, y), knob: true,
    carve: (a, y) => { const u = abs(saw(a / 0.2) - 0.5) * 0.2; return 0.026 * sm(0.012, -0.012, y < 0.2 ? max(u - 0.062, 0.085 - y) : hypot(u + 0.06, y - 0.2) - 0.122); },
    stand: (add, carve) => { add(carve(box(0, 0.22, 0, 0.27, 0.2, 0.17, 0.02))); add(box(0, 0.37, 0, 0.32, 0.03, 0.215, 0.018)); },
  },
  // Piers with caps on them, and a gable.
  pier: {
    soft: 0.022, plan: oct, head: (x, y, w, h) => smax(smax(abs(x) - w, y - h + 0.6 * abs(x), 0.02), -max(abs(abs(x) - w - 0.01) - 0.025, abs(y - h + 0.6 * w + 0.07) - 0.018), 0.015), carve: (a, y) => 0.028 * line(saw(y / 0.15 + 0.1) - 0.5, 0.13), wide: (y) => 0.415 + 0.03 * sm(0.21, 0.24, y),
    stand: (add, carve) => { for (const s of [-1, 1]) { add(carve(box(s * 0.23, 0.2, 0, 0.085, 0.2, 0.15, 0.02))); add(box(s * 0.23, 0.36, 0, 0.115, 0.032, 0.185, 0.015)); } },
  },
  // Small bricks, and teeth on top.
  fort: {
    soft: 0.022, head: (x, y, w, h) => smax(abs(x) - w, y - h + 0.1 * sm(0.24, 0.3, abs(saw(x / (w * 0.8) + 0.5) - 0.5)), 0.02), carve: (a, y) => 0.026 * max(line(saw(y / 0.12) - 0.5, 0.17), line(saw(a / 0.2 + (floor(y / 0.12) % 2 ? 0.5 : 0)) - 0.5, 0.1)), wide: () => 0.44, rim: (a) => 0.055 * sm(0.24, 0.3, abs(saw((a / TAU) * 8) - 0.5)),
    stand: (add, carve) => { add(carve(box(0, 0.21, 0, 0.26, 0.21, 0.17, 0.02))); for (const s of [-1, 1]) add(carve(box(s * 0.25, 0.18, 0, 0.07, 0.18, 0.2, 0.02))); },
  },
  // Coils, laid round and round.
  coil: {
    soft: 0.03, head: (x, y, w, h) => { const q = h - w; return y > q ? hypot(x, y - q) - w : min(hypot(x, y - q) - w, abs(x) - w * 0.78); }, whorl: true, carve: (a, y) => 0.045 * (1 - sqrt(max(0, 1 - (2 * saw(y / 0.1) - 1) ** 2))), wide: (y) => 0.45 - 0.05 * bowl((y - 0.12) / 0.13),
    stand: (add) => { for (const s of [-1, 1]) add((x, y, z) => 0.8 * smax(hypot(x - s * 0.2, z) - 0.15 + 0.035 * sin(cl(y / 0.4) * 3.14) + 0.045 * (1 - sqrt(max(0, 1 - (2 * saw(y / 0.1) - 1) ** 2))), y - 0.41, 0.02)); },
  },
  // Columns of six sides, each broken off where it would.
  basalt: {
    soft: 0.018, plan: hex, head: (x, y, w, h) => min(...[0.8, 1, 0.66].map((t, i) => max(abs(x - (i - 1) * w * 0.667) - w * 0.33, y - h * t - 0.2 * (x - (i - 1) * w * 0.667)))), carve: (a) => 0.026 * line(saw(a / 0.155) - 0.5, 0.13), wide: () => 0.41, rim: (a) => 0.06 * luck(floor((a / TAU) * 9 + 9), 2),
    stand: (add) => { for (const [x, z, r, h] of [[-0.25, 0.02, 0.1, 0.42], [-0.08, -0.07, 0.1, 0.42], [0.09, 0.03, 0.105, 0.42], [0.26, -0.03, 0.095, 0.42], [-0.12, 0.12, 0.08, 0.3], [0.22, 0.13, 0.075, 0.22]]) add((a, y, c) => 0.85 * smax(hex(a - x, c - z) - r, y - h, 0.018)); },
  },
  // Ribs that come up out of the ground, and end in horns.
  rib: {
    soft: 0.025, claws: true, head: (x, y, w, h) => smax(abs(x) - w + 0.12 * w * sin(cl(y / h) * 3.14), y - h + 0.79 * max(0, w - abs(x)) ** 0.8, 0.025), carve: (a) => 0.03 * (1 - bowl((saw(a / 0.17) - 0.5) * 2.1)), wide: (y) => 0.4 + 0.03 * sm(0.2, 0.27, y),
    stand: (add, carve, bone) => { add(carve(box(0, 0.22, 0, 0.17, 0.21, 0.11, 0.03))); for (const s of [-1, 1]) for (const t of [-1, 1]) add(limb([[s * 0.36, -0.02, t * 0.23, 0.035], [s * 0.36, 0.14, t * 0.21, 0.05], [s * 0.27, 0.31, t * 0.15, 0.052], [s * 0.3, 0.42, t * 0.18, 0.04]]), bone); },
  },
  // Fluted columns, with gold where they meet what they carry.
  flute: {
    soft: 0.016, gilt: true, head: (x, y, w, h) => smax(abs(x) - w, y - h + 0.13 * sm(w * 0.6, w * 0.66, abs(x)), 0.018), carve: (a, y) => 0.016 * (0.5 + 0.5 * Math.cos((a * TAU) / 0.112)) * sm(0.05, 0.08, y), wide: (y) => 0.35 + 0.09 * sm(0.13, 0.24, y) + 0.07 * sm(0.09, 0.03, y), knob: true,
    stand: (add) => { for (const s of [-1, 1]) { const c = turned([[0, 0.12], [0.05, 0.12], [0.08, 0.085], [0.33, 0.078], [0.37, 0.115], [0.42, 0.115]], { swell: (a, y) => (y > 0.1 && y < 0.32 ? -0.012 * (0.5 + 0.5 * Math.cos(a * 8)) : 0) }); add((x, y, z) => c(x - s * 0.22, y, z)); } },
  },
};
FIX.plain = FIX.loaf;
export const FITTED = Object.keys(FIX);
const manner = (look) => FIX[look.name] || FIX.loaf;
// The joints on the sides of something square: along x in front and behind, along z at its sides.
const cut = (m, w, d, much = 1) => (f) => (x, y, z) => f(x, y, z) + much * m.carve(abs(x) / w > abs(z) / d ? z : x, y);
// Something upright in that outline, t thick to each side, at z. more(x, y): what is carved into its face.
const upright = (m, w, h, z0, t, more = () => 0) => (x, y, z) => 0.82 * smax(m.head(x, y, w, h), abs(z - z0) - t + (z > z0 ? more(x, y) : 0), min(0.03, m.soft));
const whorl = (h, w) => (x, y) => { const r = hypot(x, y - h + w); return r > w ? 0 : 0.028 * line(saw(r / 0.085 - at2(y - h + w, x) / TAU) - 0.5, 0.24); };

// ---- fountains ----
// Inside, the basin is round and as wide everywhere, for the water in it to fit (bodies/spout.js, view/liquid.js). Above the water it is dark and damp.
export function fountain(P, look) {
  const m = manner(look), plan = m.plan || hypot, stone = m.wood ? blend(WOOD, look.trim, 0.25) : blend(look.trim, 0xb5aeb8, 0.35), damp = blend(dark(stone, 0.5), 0x3a4470, 0.4), top = 0.3, S = 0.52;
  const paint = (x, y, z) => blend(stone, damp, sm(0.375, 0.33, hypot(x, z)) * sm(0.33, 0.29, y)), rim = m.rim || (() => 0);
  P.add(stone, [-0.49, 0, -0.49, 0.49, top + 0.03, 0.49], (x, y, z) => { const a = at2(x, z), r = hypot(x, z), out = plan(x, z) - m.wide(y, a) + (y < top - 0.045 || !m.hoops ? m.carve(plan === square ? (abs(x) > abs(z) ? z : x) : a * 0.42, y) : 0) * sm(0.36, 0.4, plan(x, z) + 0.02); return 0.84 * smax(smax(out, y - top + rim(a) * sm(0.35, 0.37, r), m.soft), -max(r - 0.326, 0.15 - y), 0.02); }, { detail: 38, paint });
  for (const y of m.hoops || []) P.add(IRON, [-0.5, y - 0.04, -0.5, 0.5, y + 0.04, 0.5], (a, b, c) => hypot(max(0, abs(hypot(a, c) - m.wide(y) + 0.004) - 0.006), max(0, abs(b - y) - 0.012)) - 0.012, { detail: 42, shine: 0.45 });
  if (m.gilt) P.add(GOLD, [-S, top - 0.05, -S, S, top + 0.03, S], (x, y, z) => hypot(hypot(x, z) - 0.43, y - top + 0.012) - 0.024, { detail: 42, shine: 0.7 });
  if (m.turf) P.add(blend(look.wallColor, 0x7aa850, 0.4), [-0.5, 0, 0.16, 0.5, 0.12, 0.5], join(0.05, ball(-0.31, 0.02, 0.33, 0.1, 0.06, 0.08), ball(-0.2, 0.02, 0.41, 0.08, 0.05, 0.06), ball(0.36, 0.02, 0.27, 0.08, 0.06, 0.08)), { detail: 36 });
  if (m.claws) for (let i = 0; i < 6; i++) { const a = ((i + 0.5) / 6) * TAU, s = sin(a), c = Math.cos(a); P.add(blend(look.trim, 0xf0dcc4, 0.45), [s * 0.4 - 0.1, 0, c * 0.4 - 0.1, s * 0.4 + 0.1, 0.46, c * 0.4 + 0.1], limb([[s * 0.42, -0.02, c * 0.42, 0.045], [s * 0.44, 0.16, c * 0.44, 0.048], [s * 0.42, 0.3, c * 0.42, 0.036], [s * 0.36, 0.43, c * 0.36, 0.01]]), { detail: 42 }); }
}

// ---- altars ----
// color: whose altar it is, which NetHack tells by it.
export function altar(P, look, { color = 0xc8c0d8 } = {}) {
  const m = manner(look), stone = blend(look.trim, 0xefe6d8, 0.45), under = dark(stone, 0.93), O = { detail: 38 }, B = [-0.44, 0, -0.32, 0.44, 0.47, 0.32], rough = m.turf ? (x, z) => 0.012 * sin(x * 9 + 1) + 0.01 * sin(z * 12) : () => 0;
  const groups = new Map(), add = (f, c = under) => { if (!groups.has(c)) groups.set(c, []); groups.get(c).push(f); }; m.stand(add, cut(m, 0.27, 0.17), blend(look.trim, 0xf0dcc4, 0.45)); for (const [c, list] of groups) P.add(c, B, join(0.014, ...list), O);
  P.add(stone, [-0.42, 0, -0.32, 0.42, 0.12, 0.32], (x, y, z) => box(0, 0.035, 0, 0.36, 0.045, 0.26, min(0.04, m.soft))(x, y, z), { detail: 32 });
  P.add(m.wood ? blend(WOOD, 0xd8a870, 0.3) : stone, [-0.48, 0.36, -0.36, 0.48, 0.54, 0.36], (x, y, z) => box(0, 0.445 + rough(x, z), 0, 0.42 + rough(z, x), 0.055, 0.29, min(0.05, m.soft + 0.01))(x, y, z) + (m.wood ? 0.02 * line(saw(z / 0.19 + 0.5) - 0.5, 0.12) * sm(0.44, 0.48, y) : 0), O);
  if (m.gilt) P.add(GOLD, [-0.46, 0.36, -0.33, 0.46, 0.43, 0.33], box(0, 0.395, 0, 0.405, 0.018, 0.278, 0.015), { detail: 42, shine: 0.7 });
  // The cloth lies over it, hangs down in front, and its hem is pinched into points.
  P.add(color, [-0.24, 0.16, -0.34, 0.24, 0.56, 0.37], (x, y, z) => { const w = 0.17 + 0.012 * sm(0.45, 0.2, y), over = box(0, 0.506, 0, w, 0.018, 0.315, 0.016)(x, y, z), hem = 0.235 + 0.045 * abs(saw(x / 0.114 + 0.5) - 0.5) * 2, hang = 0.85 * smax(max(abs(x) - w, hem - y, y - 0.51), abs(z - 0.312) - 0.018 + 0.008 * line(saw(x / 0.114) - 0.5, 0.2) * sm(0.45, 0.3, y), 0.014); return min(over, hang); }, { detail: 48 });
  for (const s of [-1, 1]) {
    P.add(0xf6f0e4, [s * 0.31 - 0.08, 0.47, -0.08, s * 0.31 + 0.08, 0.66, 0.08], (x, y, z) => { const r = hypot(x - s * 0.31, z); return 0.85 * smax(r - 0.036 - 0.03 * sm(0.53, 0.5, y) - 0.008 * bowl((y - 0.6) / 0.03), max(y - 0.625, 0.48 - y), 0.014); }, { detail: 48 });
    P.add(0xffb040, [s * 0.31 - 0.06, 0.6, -0.06, s * 0.31 + 0.06, 0.8, 0.06], limb([[s * 0.31, 0.655, 0, 0.032], [s * 0.31 + 0.008, 0.7, 0, 0.026], [s * 0.31 - 0.006, 0.76, 0, 0.006]]), { detail: 56, shine: 1, melt: 0 });
  }
}

// ---- thrones ----
export function throne(P, look) {
  const m = manner(look), gold = blend(0xf0c04a, look.trim, 0.1), red = 0xc0405a, O = { detail: 40, shine: 0.55 }, w = 0.3, h = 1.06, carve = cut(m, 0.3, 0.27, 0.7);
  P.add(gold, [-0.4, 0, -0.32, 0.4, 0.38, 0.32], carve(box(0, 0.165, 0.01, 0.3, 0.17, 0.265, min(0.05, m.soft))), O);
  P.add(gold, [-0.42, 0, -0.34, 0.42, 1.16, -0.1], upright(m, w, h, -0.215, 0.068, m.whorl ? whorl(h, w) : undefined), O);
  P.add(gold, [-0.42, 0.2, -0.24, 0.42, 0.58, 0.36], join(0.02, ...[-1, 1].flatMap((s) => [box(s * 0.29, 0.38, 0.03, 0.055, 0.12, 0.235, min(0.04, m.soft + 0.01)), ball(s * 0.29, 0.5, 0.25, 0.072)])), O);
  if (m.knob) P.add(blend(gold, 0xffffff, 0.3), [-0.1, 1, -0.3, 0.1, 1.24, -0.1], ball(0, 1.12, -0.215, 0.062), O);
  // Where it is leant on and sat on it is padded, and the padding is held down by buttons.
  if (!m.whorl) P.add(red, [-0.25, 0.36, -0.2, 0.25, 1, -0.08], (x, y, z) => 0.8 * smax(max(m.head(x, y, w - 0.085, h - 0.13 - (m.claws ? 0.1 : 0)), 0.38 - y), abs(z + 0.14) - 0.026 + 0.02 * (bowl(hypot(abs(x) - 0.1, y - 0.68) / 0.05) + bowl(hypot(x, abs(y - 0.68) - 0.13) / 0.05)), 0.025), { detail: 46 });
  P.add(red, [-0.28, 0.28, -0.2, 0.28, 0.5, 0.34], (x, y, z) => box(0, 0.36 + 0.03 * (1 - (x / 0.23) ** 2) * (1 - ((z - 0.05) / 0.25) ** 2), 0.05, 0.222, 0.05, 0.225, 0.045)(x, y, z), { detail: 42 });
}

// ---- graves ----
export function grave(P, look) {
  const m = manner(look), stone = m.wood ? blend(WOOD, 0x9a7a58, 0.35) : blend(0xaaa5b0, look.wallColor, 0.35), w = 0.235, h = 0.74, earth = m.turf ? 0x7f9a58 : blend(0x8a6242, look.wallColor, 0.12);
  // Somebody wrote on it. How it reads is for the game to say, so here it is only lines.
  const words = (x, y) => { let d = 0; for (const [q, l] of m.whorl ? [[0.2, 0.11], [0.12, 0.08]] : [[0.44, 0.12], [0.35, 0.14], [0.26, 0.09]]) d = max(d, 0.024 * bowl((y - q) / 0.026) * sm(l + 0.02, l - 0.01, abs(x + 0.01))); return d; }, ring = m.whorl ? whorl(h, w) : () => 0;
  P.add(stone, [-0.34, 0, -0.34, 0.34, h + 0.06, -0.08], (x, y, z) => { const lean = z + 0.22 + 0.06 * (y - 0.3); return 0.82 * smax(m.head(x + 0.03 * (y - 0.2), y, w, h), abs(lean) - 0.066 + (lean > 0 ? words(x, y) + ring(x, y) : 0), min(0.03, m.soft)); }, { detail: 46 });
  if (m.knob) P.add(m.gilt ? GOLD : blend(stone, 0xffffff, 0.2), [-0.12, h - 0.04, -0.36, 0.1, h + 0.13, -0.16], ball(-0.016, h + 0.035, -0.25, 0.05), { detail: 44, shine: m.gilt ? 0.6 : 0.2 });
  // The earth was thrown up with a spade and patted down with the back of it, from the head to the foot.
  P.add(earth, [-0.36, 0, -0.2, 0.36, 0.2, 0.48], (x, y, z) => ball(0, 0, 0.14, 0.29, 0.13, 0.32)(x, y, z) + 0.016 * line(saw((z + 0.35 * x + 0.05) / 0.23) - 0.5, 0.17) * sm(0.02, 0.06, y) - 0.02 * bowl(hypot(x + 0.09, z - 0.28) / 0.13) - 0.018 * bowl(hypot(x - 0.11, z - 0.05) / 0.14), { detail: 38 });
}

// ---- sinks ----
export function sink(P) {
  const white = 0xeef0f2, metal = 0xaeb0b8, foot = turned([[0, 0.17], [0.05, 0.165], [0.1, 0.09], [0.24, 0.075], [0.33, 0.13]]);
  P.add(white, [-0.4, 0, -0.32, 0.4, 0.62, 0.32], join(0.05, foot, (x, y, z) => { const r = hypot(max(0, abs(x) - 0.14), z * 1.12); return 0.82 * smax(smax(r - 0.19 - 0.05 * sm(0.28, 0.46, y), max(y - 0.47, 0.26 - y), 0.05), -ball(0, 0.5, 0.02, 0.27, 0.17, 0.17)(x, y, z), 0.04); }, box(0, 0.5, -0.235, 0.3, 0.09, 0.045, 0.04)), { detail: 42, shine: 0.5 });
  P.add(metal, [-0.07, 0.48, -0.28, 0.07, 0.8, 0.06], limb([[0, 0.54, -0.22, 0.036], [0, 0.68, -0.21, 0.034], [0, 0.74, -0.12, 0.034], [0, 0.7, -0.03, 0.034], [0, 0.64, -0.015, 0.04]]), { detail: 50, shine: 0.7 });
  for (const [s, c] of [[-1, 0xc84a3c], [1, 0x4a7ac8]]) P.add(c, [s * 0.18 - 0.09, 0.54, -0.31, s * 0.18 + 0.09, 0.68, -0.14], (x, y, z) => { const a = at2(x - s * 0.18, z + 0.225); return 0.8 * smax(hypot(x - s * 0.18, z + 0.225) - 0.052 - 0.012 * Math.cos(a * 4), abs(y - 0.61) - 0.024, 0.02); }, { detail: 48, shine: 0.4 });
  P.add(0x5a5464, [-0.06, 0.32, -0.04, 0.06, 0.39, 0.08], ball(0, 0.34, 0.02, 0.042, 0.018), { detail: 48 });
}

// ---- trees ----
// A few big handfuls of leaves early on, and more and smaller ones further down. Each hangs over the one below, with leaves pressed into it in rows.
export function tree(P, look) {
  const early = look.steps[0] === 3, lobes = early ? [[0, 0.86, -0.02, 0.27], [-0.2, 0.67, 0.06, 0.2], [0.21, 0.65, 0.03, 0.21], [0.02, 0.62, 0.2, 0.17]] : [[0, 1.0, -0.02, 0.19], [-0.17, 0.86, 0.02, 0.17], [0.17, 0.83, -0.03, 0.18], [0.02, 0.76, 0.17, 0.16], [-0.26, 0.64, 0.06, 0.15], [0.27, 0.62, 0.05, 0.155], [0.02, 0.7, -0.18, 0.18], [0.08, 0.58, 0.2, 0.13]];
  const bark = blend(0x8a5a36, look.wallColor, 0.1), trunk = join(0.05, limb([[0.02, -0.02, 0, early ? 0.14 : 0.115], [-0.015, 0.2, 0, early ? 0.105 : 0.08], [0.01, 0.45, 0, early ? 0.095 : 0.07], [0, 0.66, 0, 0.07]]), ...[0.4, 2.3, 4.1, 5.3].map((a) => limb([[sin(a) * 0.05, 0.13, Math.cos(a) * 0.05, 0.07], [sin(a) * 0.17, 0.045, Math.cos(a) * 0.17, 0.045], [sin(a) * 0.28, 0, Math.cos(a) * 0.28, 0.022]])));
  P.add(bark, [-0.33, 0, -0.33, 0.33, 0.7, 0.33], (x, y, z) => trunk(x, y, z) + 0.012 * line(saw((at2(x, z) / TAU) * 6 + y * 1.1) - 0.5, 0.2) * sm(0.05, 0.12, y), { detail: 42 });
  const leaves = (x, y, z, [cx, cy, cz, r]) => { const v = (y - cy) / 0.085, row = floor(v), u = saw((at2(x - cx, z - cz) / TAU) * Math.round((r * TAU) / 0.13) + (row & 1 ? 0.5 : 0)) - 0.5; return 0.02 * line(saw(v) - 0.12 - 0.9 * u * u * 1.6, 0.2) * sm(r * 0.98, r * 0.5, abs(y - cy)); };
  P.add(0x5c9c4c, [-0.48, 0.38, -0.42, 0.48, 1.24, 0.44], (x, y, z) => { let d = 9, who = lobes[0]; for (const l of lobes) { const e = hypot(x - l[0], (y - l[1]) * 1.12, z - l[2]) - l[3]; if (e < d) { d = e; who = l; } } return 0.8 * (d + leaves(x, y, z, who)); }, { detail: 38, paint: (x, y, z) => blend(0x4c8a44, 0x79b45a, sm(0.5, 1.1, y)) });
}

// ---- iron bars ----
// They fill a gap in a wall, so they go the way it goes, and from one side of the square to the other to meet the next ones.
const turnedBy = (P, along, make) => { if (!along) { make(P); return; } const o = new THREE.Group(); o.rotation.y = Math.PI / 2; P.hang(o); P.apart(o, () => make(P)); };
export function bars(P, look, { along = false, tall = false } = {}) {
  const H = tall ? 1.42 : 0.86, rails = tall ? [0.2, 0.75, 1.28] : [0.2, 0.66], iron = blend(IRON, 0x7a8cb0, 0.4);
  turnedBy(P, along, () => {
    P.add(look.trim, [-0.52, 0, -0.14, 0.52, 0.1, 0.14], (x, y, z) => box(0, 0.02, 0, 0.51, 0.05, 0.11, 0.03)(x, y, z), { detail: 32 });
    P.add(iron, [-0.44, 0, -0.08, 0.44, H + 0.1, 0.08], (x, y, z) => { const q = (saw(x / 0.25 + 0.5) - 0.5) * 0.25, k = abs(x) - 0.44, r = hypot(q, z), tip = H - 0.02; return 0.85 * max(smax(r - 0.042 * (tall || y < tip - 0.12 ? 1 : 1 + 0.35 * bowl((y - tip + 0.06) / 0.06) - sm(tip - 0.06, tip + 0.08, y)), y - H - 0.05, 0.02), k); }, { detail: 42, shine: 0.4 });
    P.add(dark(iron, 0.9), [-0.52, 0.1, -0.09, 0.52, H, 0.09], join(0.004, ...rails.map((h) => (x, y, z) => 0.9 * smax(max(abs(y - h) - 0.032, abs(z) - 0.034), abs(x) - 0.51, 0.018) - 0.012 * bowl((saw(x / 0.25 + 0.5) - 0.5) / 0.26))), { detail: 42, shine: 0.4 });
  });
}

// ---- drawbridges ----
// Let down it is a way across, with its boards laid from one side of the way to the other. Drawn up it stands on end and fills the gate.
export function bridge(P, { along = false, up = false } = {}) {
  const n = 4, wood = (k) => dark(0xb4733a, 0.9 + 0.2 * luck(k, 7)), iron = { detail: 42, shine: 0.45 };
  turnedBy(P, along, () => {
    if (!up) {
      P.add(0xb4733a, [-0.52, -0.03, -0.51, 0.52, 0.1, 0.51], (x, y, z) => { const k = saw(x / 0.255 + 0.5) - 0.5; return 0.86 * smax(max(abs(x) - 0.505, abs(z) - 0.48 + 0.02 * luck(floor(x / 0.255 + 0.5), 3)), abs(y - 0.005) - 0.045 + 0.04 * line(abs(k) - 0.5, 0.13), 0.02); }, { detail: 36, paint: (x) => wood(floor(x / 0.255 + 0.5)) });
      for (const s of [-1, 1]) { P.add(IRON, [-0.52, 0, s * 0.34 - 0.06, 0.52, 0.09, s * 0.34 + 0.06], (x, y, z) => 0.9 * smax(max(abs(z - s * 0.34) - 0.036, abs(x) - 0.51), abs(y - 0.045) - 0.018, 0.012) - 0.018 * bowl(hypot((saw(x / 0.255 + 0.5) - 0.5) * 0.255, z - s * 0.34) / 0.036) * sm(0.03, 0.05, y), iron); } return;
    }
    P.add(0xb4733a, [-0.52, 0, -0.1, 0.52, 1.1, 0.1], (x, y, z) => { const k = saw(x / 0.255 + 0.5) - 0.5; return 0.86 * smax(max(abs(x) - 0.505, y - 1.02 + 0.03 * luck(floor(x / 0.255 + 0.5), 3)), abs(z) - 0.05 + 0.04 * line(abs(k) - 0.5, 0.13), 0.022); }, { detail: 36, paint: (x) => wood(floor(x / 0.255 + 0.5)) });
    for (const h of [0.2, 0.78]) P.add(IRON, [-0.52, h - 0.07, -0.11, 0.52, h + 0.07, 0.11], (x, y, z) => 0.9 * smax(max(abs(y - h) - 0.042, abs(x) - 0.51), abs(z) - 0.066, 0.012) - 0.02 * bowl(hypot((saw(x / 0.255 + 0.5) - 0.5) * 0.255, y - h) / 0.04) * sm(0.05, 0.07, abs(z)), iron);
    // The chains it hangs by.
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = s * 0.38, y = 0.86 + i * 0.085; P.add(dark(IRON, 1.15), [x - 0.07, y - 0.08, 0.02, x + 0.07, y + 0.08, 0.16], (a, b, c) => { const u = i % 2 ? c - 0.09 : a - x, v = i % 2 ? a - x : c - 0.09; return hypot(hypot(u, max(0, abs(b - y) - 0.018)) - 0.036, v) - 0.018; }, { detail: 52, shine: 0.5, melt: 0 }); }
  });
}
