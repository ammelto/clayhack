// The ways on: doors, stairs and ladders. The frame of a door and the sides of some stairs are made as the walls of that place are (wall.js), so that they belong to it. But what they are
// is the same everywhere: a door is brown wood that fills its frame, or stands open at a right angle to it; where there is none, there are two broken posts with nothing over them. Stairs up are pale
// steps that climb away from whoever looks, and stairs down are a hole in the floor, with steps that go into the dark. Those that lead off to another part of the dungeon have two posts with gold on them.
//
//   door(P, look, { open })          a frame from x = -0.5 to 0.5, looked at along z. open: true, false, or null where there is only a frame
//   gap(P, look, { alone })          a doorway without a door. alone: nobody has seen yet which way it goes, so it has no posts
//   stairs(P, look, { up, branch }), ladder(P, look, { up, branch })
//     look: from lookOf('loaf/8f82b0/d6b48c'): the way the walls are built, and the colours of walls and floors
//
// What goes down is in a hole that the floor tile leaves open (`holed`), and the slab is dug deeper there (WELL).
import { IRON, GOLD, WOOD, box } from './ornament.js';
import { TAU, abs, ball, cl, floor, hypot, join, limb, line, max, min, mix, roll, saw, sin, sm, smax, turned } from './shapes.js';

export const WELL = -0.62, UP = 0.42, DOWN = -0.09;      // how deep the slab is dug under what goes down, and how high the middle steps of what goes up and down are, where the hero stands
const DEEP = -0.56, HALL = 0.34;           // how far down a well is to be seen, and half as wide as a way through is
export const luck = (a, b = 0) => { const n = sin(a * 127.1 + b * 311.7) * 43758.5453; return n - floor(n); };
const bowl = (t) => (abs(t) < 1 ? (1 - t * t) ** 2 : 0);

const parts = (c) => [16, 8, 0].map((b) => (c >> b) & 255), whole = (l) => l.reduce((n, v) => (n << 8) | cl(Math.round(v), 0, 255), 0);
export const blend = (a, b, t) => { const q = parts(b); return whole(parts(a).map((v, i) => mix(v, q[i], t))); }, dark = (c, k) => whole(parts(c).map((v) => v * k));

// ---- the openings, as how far outside of them a place in the plane of the door is ----
const flat = (h) => (x, y) => smax(abs(x) - HALL, y - h, 0.03);
const round = (s, r = HALL) => (x, y) => (y > s ? hypot(x, y - s) - r : abs(x) - r);
const point = (s, R) => (x, y) => (y > s ? hypot(abs(x) + R - HALL, y - s) - R : abs(x) - HALL);
// Wider in the middle than at the foot, like the mouth of a burrow.
const burrow = (s, r) => (x, y) => (y > s ? hypot(x, y - s) - r : abs(x) - r + 0.09 * sm(s, 0, y));

// ---- how each place builds ----
// mouth: the opening. frame(P, wall, mouth): what is round it. leaf: the wood: how many boards, its colour, and what holds them together.
// steps: how many there are to climb, and to go down. edge: what runs along their sides: { half as wide, how high it is at a place t along it and w across, what else there is to it }.
const shell = (mouth, thick, deep, soft, more = () => 0) => (x, y, z) => { const m = mouth(x, y); return 0.9 * smax(smax(m - thick, -m, soft), abs(z) - deep + more(x, y, m), soft); };
const slab = (mouth, top, deep, soft, more = () => 0) => (x, y, z) => 0.9 * smax(smax(max(abs(x) - 0.505, y - top(x)), -mouth(x, y), soft), abs(z) - deep + more(x, y), soft);
const both = (f) => (x, y, z, most) => f(abs(x), y, z, most);
const WAYS = {
  // Loaves, two to a post, and a long one laid over them.
  loaf: {
    mouth: flat(0.9), leaf: { boards: 2, color: 0xb4733a, bars: 'wood' }, steps: [3, 3], edge: [0.08, (t, w) => 0.09 - 0.045 * abs(saw(t * 2.2 + 0.5) * 2 - 1) ** 4 - 0.05 * (w / 0.08) ** 2, 0.05],
    frame(P, c) { P.add(c, [0.3, 0, -0.18, 0.54, 0.95, 0.18].map((v, i) => (i === 0 ? -0.54 : v)), both((x, y, z) => box(0.425, 0.45, 0, 0.095, 0.5, 0.13, 0.07)(x, y, z) * 0.9 + 0.035 * line(y - 0.46, 0.09)), { detail: 34 }); P.add(c, [-0.6, 0.84, -0.22, 0.6, 1.14, 0.22], (x, y, z) => 0.85 * box(0, 0.99 - 0.1 * x * x, 0, 0.56, 0.1, 0.145, 0.085)(x, y, z), { detail: 34 }); },
  },
  // Props as in a mine, with the bark still on, and a log across.
  dug: {
    mouth: flat(0.88), leaf: { boards: 3, color: 0xa8703c, bars: 'brace' }, steps: [3, 3], edge: [0.075, (t, w) => 0.035 + Math.sqrt(max(0, 0.0056 - w * w)) * (1 + 0.12 * sin(t * 9)), 0.02, WOOD], logs: true,
    frame(P) { const w = blend(WOOD, 0x5a3a24, 0.35); for (const s of [-1, 1]) P.add(w, [s * 0.42 - 0.12, 0, -0.13, s * 0.42 + 0.12, 0.98, 0.13], roll([[s * 0.44, -0.04, 0, 0.095], [s * 0.42, 0.45, 0, 0.08], [s * 0.41, 0.92, 0, 0.085]], { seed: s + 3 }), { detail: 34 }); P.add(w, [-0.62, 0.84, -0.14, 0.62, 1.1, 0.14], roll([[-0.57, 0.96, 0, 0.095], [0, 0.985, 0, 0.085], [0.57, 0.965, 0, 0.1]], { seed: 6 }), { detail: 34 }); },
  },
  // Field stones in an arch, with turf grown over the top.
  field: {
    mouth: round(0.52), leaf: { boards: 3, color: 0xa87440, bars: 'wood' }, steps: [3, 3], edge: [0.08, (t, w) => 0.09 - 0.06 * abs(saw(t * 3.2 + 0.2) * 2 - 1) ** 3 - 0.05 * (w / 0.08) ** 2, 0.05], turf: true,
    frame(P, c, mouth) {
      const stone = blend(c, 0xc8b8ac, 0.45), along = (x, y) => (y > 0.52 ? 2.6 + Math.atan2(y - 0.52, abs(x)) * 2.2 : y * 5);
      P.add(stone, [-0.54, 0, -0.18, 0.54, 1.06, 0.18], shell(mouth, 0.17, 0.155, 0.06, (x, y) => 0.05 * line(saw(along(x, y)) - 0.5, 0.16)), { detail: 36 });
      P.add(c, [-0.54, 0.72, -0.2, 0.54, 1.18, 0.2], (x, y, z) => 0.8 * smax(smax(hypot(x * 0.86, y - 0.52) - 0.55, 0.445 + 0.03 * sin(x * 23) - hypot(x * 0.9, y - 0.52), 0.05), max(abs(z) - 0.175, 0.76 + 0.03 * sin(x * 17) - y), 0.06), { detail: 34 });
    },
  },
  // Cubes, all alike.
  block: {
    mouth: flat(0.88), leaf: { boards: 1, color: 0xb4733a, bars: 'panel' }, steps: [3, 3], edge: [0.075, (t) => 0.085 - 0.05 * line(saw(t * 3.26 + 0.5) - 0.5, 0.12), 0.02],
    frame(P, c, mouth) { P.add(c, [-0.54, 0, -0.18, 0.54, 1.1, 0.18], slab(mouth, () => 1.06, 0.155, 0.03, (x, y) => 0.045 * max(line(saw(y / 0.2 + 0.35) - 0.5, 0.13) * (y < 0.88 ? 1 : 0), line(saw(x / 0.21 + 0.5) - 0.5, 0.12) * (y > 0.86 ? 1 : 0))), { detail: 36 }); },
  },
  // A pointed arch with a moulding round it, and a knob where its stones meet.
  arch: {
    mouth: point(0.42, 0.62), leaf: { boards: 4, color: 0x9c6638, bars: 'strap' }, steps: [5, 4], edge: [0.06, (t, w) => 0.075 + 0.015 * sm(0.045, 0.03, abs(w)), 0.015],
    frame(P, c, mouth) { P.add(c, [-0.54, 0, -0.18, 0.54, 1.18, 0.18], shell(mouth, 0.15, 0.13, 0.025, (x, y, m) => -0.03 * bowl((m - 0.04) / 0.055) + 0.03 * bowl((m - 0.1) / 0.045)), { detail: 40 }); P.add(blend(c, 0xffffff, 0.25), [-0.08, 1.06, -0.08, 0.08, 1.26, 0.08], ball(0, 1.17, 0, 0.055, 0.065), { detail: 40 }); },
  },
  // Two piers with caps on them, and a gable.
  pier: {
    mouth: flat(0.88), leaf: { boards: 4, color: 0xa66c38, bars: 'strap' }, steps: [5, 4], edge: [0.06, (t) => 0.05 + 0.07 * sm(0.34, 0.37, abs(t)), 0.02],
    frame(P, c, mouth) { P.add(c, [-0.54, 0, -0.2, 0.54, 1.28, 0.2], slab(mouth, (x) => (abs(x) > 0.5 ? 0.9 : 1.22 - 0.5 * abs(x)), 0.125, 0.025, (x, y) => (y < 0.8 ? 0.03 * line(saw(y / 0.17) - 0.5, 0.12) : y < 0.94 ? -0.05 : 0.024 * sm(-0.01, 0.05, 1.13 - 0.5 * abs(x) - y))), { detail: 38 }); },
  },
  // Small bricks, and three teeth on top.
  fort: {
    mouth: round(0.6, HALL), leaf: { boards: 4, color: 0x94602e, bars: 'studs' }, steps: [4, 4], edge: [0.065, (t) => 0.05 + 0.075 * sm(0.31, 0.27, abs(saw(t * 3.3 + 0.5) - 0.5)), 0.02],
    frame(P, c, mouth) { P.add(c, [-0.54, 0, -0.18, 0.54, 1.26, 0.18], slab(mouth, (x) => 1.02 + 0.17 * sm(0.31, 0.27, abs(saw(x * 2.7 + 0.5) - 0.5)), 0.145, 0.03, (x, y) => (y > 0.98 ? 0 : 0.034 * max(line(saw(y / 0.2 + 0.4) - 0.5, 0.17), line(saw(x / 0.24 + (floor(y / 0.2 + 0.4) % 2 ? 0.5 : 0)) - 0.5, 0.14)))), { detail: 40 }); },
  },
  // Two coils led round a mouth like that of a burrow. Their ends curl up at its feet.
  coil: {
    mouth: burrow(0.5, 0.36), leaf: { boards: 0, color: 0xa86a44, bars: 'whorl' }, steps: [4, 4], edge: [0.075, (t, w) => 0.025 + Math.sqrt(max(0, 0.0052 - w * w)), 0.02], coils: true,
    frame(P, c, mouth) {
      const ring = (at, r, z = 0) => (x, y, q) => 0.88 * (hypot(mouth(x, y) - at, max(0, abs(q) - z)) - r); P.add(c, [-0.56, 0, -0.17, 0.56, 1.06, 0.17], ring(0.075, 0.08, 0.07), { detail: 36 }); P.add(blend(c, 0xffffff, 0.14), [-0.6, 0, -0.13, 0.6, 1.16, 0.13], ring(0.185, 0.06, 0.04), { detail: 36 });
      for (const s of [-1, 1]) P.add(c, [s * 0.44 - 0.13, 0, -0.2, s * 0.44 + 0.13, 0.24, 0.2], (x, y, z) => { const u = x - s * 0.44, v = y - 0.11, r = hypot(u, v); return 0.8 * smax(r - 0.115 + 0.028 * line(saw(r / 0.055 + Math.atan2(v, u * s) / TAU) - 0.5, 0.2), abs(z) - 0.17, 0.05); }, { detail: 40 });
    },
  },
  // Columns that broke off at different heights, and a slab that came to rest on the shorter ones.
  basalt: {
    mouth: flat(0.88), leaf: { boards: 5, color: 0x8c6242, bars: 'strap' }, steps: [5, 4], edge: [0.07, (t) => 0.03 + 0.12 * luck(floor(t * 6.5 + 9), 3), 0.02], columns: true,
    frame(P, c) {
      const column = (cx, cz, r, h, lean) => (x, y, z) => { const a = abs(x - cx), b = abs(z - cz); return 0.85 * smax(max(a * 0.866 + b * 0.5, b) - r, y - h - lean * (x - cx), 0.02); };
      for (const [s, h, k] of [[-1, 1.18, 0.4], [1, 1.02, -0.5]]) P.add(c, [s * 0.45 - 0.14, 0, -0.24, s * 0.45 + 0.14, 1.28, 0.24], join(0.012, column(s * 0.42, 0.07, 0.085, 0.92, 0), column(s * 0.46, -0.09, 0.09, h, k), column(s * 0.5, 0.1, 0.07, 0.66 + 0.1 * s, k)), { detail: 40 });
      P.add(blend(c, 0xffffff, 0.12), [-0.56, 0.84, -0.12, 0.56, 1.1, 0.22], (x, y, z) => box(0, 0.965 + 0.05 * x, 0.05, 0.53, 0.065, 0.135, 0.02)(x, y, z) + 0.014 * line(saw(x * 3.3 + z) - 0.5, 0.12), { detail: 38 });
    },
  },
  // Two ribs that cross over it, and end in horns.
  rib: {
    mouth: point(0.36, 0.7), leaf: { boards: 5, color: 0x7e4630, bars: 'bone' }, steps: [5, 4], edge: [0.06, (t, w) => { const u = (saw(t * 4.3) - 0.5) * 2; return 0.025 + 0.15 * max(0, 1 - hypot(u * 0.9, w / 0.06)) ** 1.2; }, 0.02],
    frame(P, c, mouth) {
      P.add(c, [-0.5, 0, -0.1, 0.5, 1.1, 0.1], shell(mouth, 0.1, 0.07, 0.03), { detail: 38 });
      for (const s of [-1, 1]) P.add(blend(c, 0xf0dcc4, 0.35), [-0.58, 0, -0.17, 0.58, 1.36, 0.17], limb([[s * 0.45, -0.03, s * 0.02, 0.1], [s * 0.47, 0.3, s * 0.03, 0.082], [s * 0.36, 0.68, s * 0.035, 0.072], [s * 0.08, 0.98, s * 0.05, 0.06], [s * -0.16, 1.14, s * 0.05, 0.042], [s * -0.26, 1.3, s * 0.03, 0.012]]), { detail: 40, horn: true });
    },
  },
  // Two fluted columns, a roll on each, and a cornice.
  flute: {
    mouth: flat(0.88), leaf: { boards: 2, color: 0xd8ac68, bars: 'panel', metal: GOLD }, steps: [5, 4], edge: [0.055, (t, w) => 0.05 + 0.035 * bowl(w / 0.055) , 0.015], gilt: true,
    frame(P, c) {
      const pale = blend(c, 0xffffff, 0.3), post = turned([[0, 0.105], [0.07, 0.105], [0.1, 0.078], [0.74, 0.07], [0.78, 0.095], [0.84, 0.095], [0.88, 0.08], [0.92, 0.105]], { swell: (a, y) => (y > 0.12 && y < 0.72 ? -0.012 * (0.5 + 0.5 * Math.cos(a * 8)) : 0) });
      for (const s of [-1, 1]) P.add(pale, [s * 0.42 - 0.12, 0, -0.12, s * 0.42 + 0.12, 0.94, 0.12], (x, y, z) => post(x - s * 0.42, y, z), { detail: 44 });
      P.add(pale, [-0.58, 0.88, -0.2, 0.58, 1.12, 0.2], (x, y, z) => box(0, 1, 0, 0.5 + 0.05 * sm(1, 1.05, y), 0.09, 0.12 + 0.05 * sm(1, 1.05, y), 0.02)(x, y, z), { detail: 38 }); P.add(GOLD, [-0.56, 0.92, -0.18, 0.56, 1.02, 0.18], (x, y, z) => box(0, 0.965, 0, 0.51, 0.022, 0.135, 0.018)(x, y, z), { detail: 38, shine: 0.7 });
    },
  },
};
WAYS.plain = WAYS.loaf;
export const LOOKS = Object.keys(WAYS);

// Trim is a little lighter than the wall it is in, so that the way through is seen in it. Steps are pale in every place.
export function lookOf(form = 'loaf/8f82b0/d6b48c') { const [name, wall, ground] = form.split('/'), way = WAYS[name] || WAYS.loaf, c = parseInt(wall, 16), f = parseInt(ground, 16); return { ...way, name: WAYS[name] ? name : 'loaf', wallColor: c, trim: blend(c, 0xfff4e6, 0.24), step: blend(f, 0xfff0d8, 0.42) }; }

// ---- doors ----
// The leaf is as wide and high as the opening, and hangs from its left side. In here it is looked at as if it were shut; `turn` opens it.
function leaf(P, { mouth, leaf: { boards, color, bars, metal = IRON } }, open) {
  const X = 0.05 - (mouth(HALL, 0.03) > 0.01 ? HALL - 0.09 : HALL), turn = open ? (f) => (x, y, z) => f(-HALL + z + 0.15, y, X - x) : (f) => f, at = open ? (b) => [X - b[5], b[1], b[0] + HALL - 0.15, X - b[2], b[4], b[3] + HALL - 0.15] : (b) => b, fit = (x, y) => mouth(x, y) + 0.012;
  const add = (c, b, f, o) => P.add(c, at(b), turn(f), { detail: 40, ...o, ...(o?.paint && { paint: turn(o.paint) }) }), T = 0.05, n = max(1, boards), wide = (2 * HALL) / n, board = (x) => floor((x + HALL) / wide), grooved = (x) => (n > 1 ? 0.024 * line(saw((x + HALL) / wide + 0.5) - 0.5, 0.028 / wide) : 0);
  const groove = bars === 'whorl' ? (x, y) => { const r = hypot(x, y - 0.46); return 0.022 * line(saw(r / 0.1 - Math.atan2(y - 0.46, x) / TAU) - 0.5, 0.22); } : bars === 'panel' ? (x, y) => { const a = max(abs(n > 1 ? abs(x) - HALL / 2 : x) - (n > 1 ? 0.1 : 0.22), abs(abs(y - 0.45) - 0.2) - 0.14); return 0.022 * sm(0.02, -0.01, a) + (n > 1 ? grooved(x) : 0); } : grooved;
  add(color, [-0.38, 0.01, -0.08, 0.38, 1, 0.08], (x, y, z) => 0.9 * smax(max(fit(x, y), 0.02 - y), abs(z) - T + groove(x, y), 0.02), { paint: (x, y) => { const k = board(cl(x, -HALL + 0.001, HALL - 0.001)); return dark(color, 0.92 + 0.16 * luck(k, 4) + 0.03 * sin(y * 11 + k * 2)); } });
  const inside = (f, r = 0.03) => (x, y, z) => smax(f(x, y, z), fit(x, y) + 0.01, r), bar = (y, h, c, o) => add(c, [-0.36, y - h - 0.02, -0.1, 0.36, y + h + 0.02, 0.1], inside((x, q, z) => box(0, y, 0, 0.33, h, T + 0.028, 0.02)(x, q, z)), o), shine = { shine: 0.45 };
  if (bars === 'wood' || bars === 'brace') { const c = dark(color, 0.78); bar(0.2, 0.052, c); bar(0.68, 0.052, c); if (bars === 'brace') add(c, [-0.34, 0.16, -0.095, 0.34, 0.72, 0.095], inside((x, y, z) => { const u = (x * 0.8 + (y - 0.44) * 0.6), v = -x * 0.6 + (y - 0.44) * 0.8; return box(0, 0, 0, 0.36, 0.045, T + 0.022, 0.02)(u, v, z); })); }
  if (bars === 'strap' || bars === 'studs') for (const y of [0.22, 0.64]) { bar(y, 0.036, metal, shine); if (bars === 'studs') for (const x of [-0.21, 0, 0.21]) add(GOLD, [x - 0.05, y - 0.05, -0.13, x + 0.05, y + 0.05, 0.13], (a, b, z) => hypot(a - x, b - y, abs(z) - T - 0.026) - 0.032, { shine: 0.6 }); }
  if (bars === 'bone') for (const y of [0.24, 0.48, 0.7]) add(0xe8d8bc, [-0.36, y - 0.1, -0.11, 0.36, y + 0.12, 0.11], inside((x, q, z) => hypot(q - y - 0.05 * Math.cos(x * 4), max(0, abs(z) - T + 0.005)) - 0.032));
  // What one takes hold of, on both sides.
  const hx = mouth(HALL, 0.45) > 0 ? 0.2 : 0.235; add(bars === 'strap' ? metal : GOLD, [hx - 0.1, 0.34, -0.15, hx + 0.1, 0.54, 0.15], (x, y, z) => (bars === 'strap' || bars === 'studs' ? hypot(hypot(x - hx, y - 0.43) - 0.055, abs(z) - T - 0.028) - 0.02 : hypot(x - hx, y - 0.45, abs(z) - T - 0.03) - 0.048), { shine: 0.65 });
}
export function door(P, look, { open = false } = {}) {
  const add = P.add, frame = []; P.add = (c, b, f, o) => { if (b[3] - b[0] > 0.2 && !o.horn) frame.push(f); add(c, b, f, o); }; look.frame(P, look.trim, look.mouth); P.add = add; if (open === null) return; leaf(P, look, open);
  // The top of a shut door shows in the top of its frame. In a wall that runs away from whoever looks that is all there is to see of it, and it tells it from one that is open.
  if (!open) { const c = dark(look.leaf.color, 1.12); P.add(c, [-0.38, 0.86, -0.09, 0.38, 1.32, 0.09], (x, y, z) => { let d = 9; for (const f of frame) d = min(d, f(x, y, z)); return smax(max(d - 0.03, 0.88 - y), max(abs(x) - 0.36, abs(z) - 0.075), 0.02); }, { detail: 38, paint: (x) => dark(c, 0.94 + 0.12 * luck(floor((x + HALL) / (0.68 / max(1, look.leaf.boards))), 4)) }); }
}

// What is left of a frame: its posts, broken off below the shoulder of whoever goes through, and the sill between them.
export function gap(P, look, { alone = false } = {}) {
  if (alone) { for (const s of [-1, 1]) P.add(look.trim, [-0.46, 0, s * 0.36 - 0.1, 0.46, 0.09, s * 0.36 + 0.1], (x, y, z) => box(0, 0.025, s * 0.36, 0.42, 0.035, 0.06, 0.03)(x, y, z), { detail: 30 }); return; }
  const add = P.add, top = (x) => (x < 0 ? 0.52 : 0.36) + 0.3 * (abs(x) - 0.42) + 0.03 * sin(x * 40);
  P.add = (c, b, f, o) => { if (b[1] < 0.3) add(c, [...b.slice(0, 4), min(b[4], 0.62), b[5]], (x, y, z) => smax(f(x, y, z), 0.8 * (y - top(x) - 0.12 * z), 0.03), o); };
  look.frame(P, look.trim, look.mouth); P.add = add; P.add(look.trim, [-0.4, 0, -0.15, 0.4, 0.06, 0.15], (x, y, z) => box(0, 0.01, 0, 0.38, 0.032 - 0.01 * bowl(x / 0.3), 0.12, 0.02)(x, y, z), { detail: 34 });
}

// ---- stairs ----
// The holes that are left in a floor for what goes down into it. How far inside it a place is.
const HOLES = { well: [0, -0.055, 0.42, 0.405], hatch: [0, -0.2, 0.31, 0.24] };
// Those of traps (terrain/snares.js) are the round one of a pit, the square one under a trap door, and one where the floor fell in.
const EDGES = { ...Object.fromEntries(Object.entries(HOLES).map(([k, [cx, cz, w, d]]) => [k, (x, z) => max(abs(x - cx) - w, abs(z - cz) - d)])), pit: (x, z) => hypot(x, z) - 0.375, trap: (x, z) => max(abs(x), abs(z)) - 0.35, gap: (x, z) => { const a = Math.atan2(x, z); return 0.85 * (hypot(x, z) - 0.345 - 0.035 * sin(a * 3 + 1) - 0.022 * sin(a * 7 + 0.5)); } };
export const HOLED = Object.keys(EDGES), edgeOf = (name) => EDGES[name], PIT = -0.2, SHAFT = DEEP;      // PIT: how far down the bottom of a pit is, where one stands in it
export const holed = (f, name) => { const e = EDGES[name]; return (x, y, z) => smax(f(x, y, z), -e(x, z), 0.02); };

const newels = (P, z, y0) => { for (const s of [-1, 1]) { P.add(WOOD, [s * 0.43 - 0.07, y0, z - 0.07, s * 0.43 + 0.07, y0 + 0.36, z + 0.07], (x, y, q) => smax(hypot(x - s * 0.43, q - z) - 0.042 - 0.012 * bowl((y - y0 - 0.06) / 0.06), y - y0 - 0.34, 0.02), { detail: 40 }); P.add(GOLD, [s * 0.43 - 0.09, y0 + 0.28, z - 0.09, s * 0.43 + 0.09, y0 + 0.48, z + 0.09], ball(s * 0.43, y0 + 0.38, z, 0.068), { detail: 40, shine: 0.6 }); } };
// What runs along the sides: at x, as high as rise(z) and what the place puts on it, from z0 to z1.
const side = (P, { edge: [half, high, soft, own], trim }, x, z0, z1, rise, foot = 0) => P.add(own ?? trim, [x - half - 0.02, foot, z0 - 0.02, x + half + 0.02, max(rise(z0), rise(z1)) + 0.24, z1 + 0.02], (a, y, z) => 0.72 * smax(max(abs(a - x) - half, z0 - z, z - z1), y - rise(z) - high(z, a - x), soft), { detail: 38 });

export function stairs(P, look, { up = true, branch = false } = {}) {
  const { step, trim } = look, turf = look.turf && blend(step, 0xa9bd80, 0.55), n = look.steps[up ? 0 : 1];
  if (up) {
    // The middle one is right in the middle of the square, whether there are three or five.
    const Z0 = 0.45, d = 0.9 / n, odd = n % 2, h = UP / (odd ? (n + 1) / 2 : n / 2 + 0.5), r = look.logs || look.turf || n === 3 ? 0.045 : 0.022, tops = Array.from({ length: n }, (_, i) => h * (i + 1));
    const which = (z) => cl(floor((Z0 - z) / d + 0.04), 0, n - 1), worn = (x, y, t) => 0.016 * bowl(x / 0.32) * sm(t - 0.1, t, y);
    const f = join(0.008, ...tops.flatMap((t, i) => { const z = Z0 - d * (i + 0.5); if (look.columns) return [-1, 0, 1].map((k) => { const q = t + 0.026 * (luck(k + 5, i) - 0.5); return box(k * 0.25 + 0.03 * (i % 2 ? 1 : -1) * (1 - abs(k)), q / 2, z - 0.01 + 0.02 * (luck(i, k + 3) - 0.5), 0.122 + 0.02 * abs(k), q / 2, d / 2 + 0.014, 0.022); }); const b = box(0, t / 2, z - 0.01, 0.38, t / 2, d / 2 + 0.012, r); return (x, y, q) => 0.92 * (b(x, y, q) + worn(x, y, t)); }));
    P.add(step, [-0.4, 0, -0.47, 0.4, tops.at(-1) + 0.03, 0.47], f, { detail: 44, paint: (x, y, z) => { const t = tops[which(z)]; return turf && y > t - 0.04 ? turf : dark(step, 0.74 + 0.28 * sm(-0.07, -0.015, y - t)); } });
    for (let i = 0; i < n; i++) {
      const y = tops[i], z = Z0 - d * i;
      if (look.logs) P.add(WOOD, [-0.4, y - 0.12, z - 0.09, 0.4, y + 0.03, z + 0.05], roll([[-0.36, y - 0.045, z - 0.025, 0.05], [0, y - 0.05, z - 0.025, 0.046], [0.36, y - 0.045, z - 0.025, 0.05]], { seed: i + 2 }), { detail: 38 });
      if (look.coils) P.add(trim, [-0.4, y - 0.1, z - 0.07, 0.4, y + 0.03, z + 0.05], (a, b, c) => max(hypot(b - y + 0.032, c - z + 0.025) - 0.042, abs(a) - 0.38), { detail: 38 });
      if (look.gilt) P.add(GOLD, [-0.36, y - 0.05, z - 0.03, 0.36, y + 0.01, z + 0.04], (a, b, c) => box(0, y - 0.022, z, 0.34, 0.018, 0.022, 0.014)(a, b, c), { detail: 40, shine: 0.6 });
    }
    const slope = (z) => cl(((Z0 - z) / 0.9) * tops.at(-1) + h * 0.45, 0, tops.at(-1)); for (const s of [-1, 1]) side(P, look, s * 0.43, -0.46, 0.47, slope); if (branch) newels(P, 0.4, h * 0.6); return;
  }
  // Down: a box let into the floor, open to the front, with the steps cut into it. The deeper it goes the less light there is.
  const Z0 = 0.33, Z1 = -0.4, END = -0.25, d = (Z0 - END) / n, tops = Array.from({ length: n }, (_, i) => -0.04 - (0.18 * i) / (n - 1)), shade = (t) => 0.94 * sm(-0.06, -0.4, t), pale = blend(step, 0xffffff, 0.2);
  // None is so much lower than the one before that it would be hidden by it, and behind the last there is only the dark. A step is as dark as it is deep, and darker in front than on top, so
  // that one is told from the next.
  const gloom = (c) => (x, y) => blend(c, 0x17111c, shade(y)), steps = join(0.006, ...tops.map((t, i) => { const z = Z0 - d * (i + 0.5); return box(0, (t + DEEP) / 2, z, 0.38, (t - DEEP) / 2, d / 2 + 0.004, 0.022); }));
  P.add(step, [-0.39, DEEP, END - 0.02, 0.39, 0, Z0 + 0.01], steps, { detail: 42, melt: 0, sunk: true, paint: (x, y, z) => { const t = tops[cl(floor((Z0 - z) / d + 0.04), 0, n - 1)]; return dark(blend(pale, 0x17111c, shade(t)), (t === tops[0] ? 1 : 0.9) * (0.5 + 0.5 * sm(-0.05, -0.012, y - t))); } });
  P.add(dark(trim, 0.8), [-0.46, DEEP, -0.48, 0.46, 0.03, Z0 + 0.03], (x, y, z) => max(smax(max(abs(x) - 0.445, -0.47 - z, z - Z0 - 0.012), -max(abs(x) - 0.365, Z1 + 0.005 - z), 0.012), y - 0.015), { detail: 34, melt: 0, sunk: true, paint: gloom(dark(trim, 0.8)) });
  for (let i = 0; i < n; i++) { const y = tops[i], z = Z0 - d * i; if (look.logs) P.add(WOOD, [-0.36, y - 0.09, z - 0.07, 0.36, y + 0.03, z + 0.05], roll([[-0.32, y - 0.03, z - 0.02, 0.042], [0.32, y - 0.03, z - 0.02, 0.042]], { seed: i + 2 }), { detail: 36, melt: 0, sunk: true, paint: gloom(WOOD) }); if (look.gilt) P.add(GOLD, [-0.36, y - 0.05, z - 0.03, 0.36, y + 0.01, z + 0.04], box(0, y - 0.02, z, 0.335, 0.018, 0.018, 0.012), { detail: 40, melt: 0, sunk: true, paint: gloom(GOLD), shine: 0.5 }); }
  for (const s of [-1, 1]) side(P, look, s * 0.425, -0.47, 0.38, () => 0); const [half, high, soft, own] = look.edge;
  P.add(own ?? trim, [-0.5, 0, -0.52, 0.5, 0.24, -0.35], (x, y, z) => 0.72 * smax(max(abs(z + 0.44) - half * 0.85, abs(x) - 0.48), y - high(x, z + 0.44), soft), { detail: 38 }); if (branch) newels(P, 0.38, 0);
}

export function ladder(P, look, { up = true, branch = false } = {}) {
  const heavy = look.steps[0] === 3, r = heavy ? 0.05 : 0.04, n = heavy ? 4 : 5, wood = blend(WOOD, look.leaf.color, 0.5), [a, b, w] = up ? [[0, 0.2], [1.08, -0.24], 0.24] : [[-0.56, 0.02], [0.38, -0.32], 0.2];      // the foot and the head of it: how high, and how far forward
  const paint = up ? null : (x, y) => blend(wood, 0x17111c, 0.92 * sm(0, DEEP + 0.14, y)), at = (t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)], o = { detail: 40, paint, sunk: !up };
  for (const s of [-1, 1]) P.add(wood, [s * w - 0.09, a[0], b[1] - 0.08, s * w + 0.09, b[0] + 0.07, a[1] + 0.08], roll([[s * w, a[0] - 0.02, a[1], r], [s * w, ...at(0.5), r], [s * w * 0.96, b[0], b[1], r]], { seed: s + 4 }), o);
  for (let i = 0; i < n; i++) { const [y, z] = at((i + 0.7) / (n + 0.25)); P.add(dark(wood, 1.08), [-w - 0.08, y - 0.06, z - 0.06, w + 0.08, y + 0.06, z + 0.06], roll([[-w - 0.05, y, z + 0.015, r * 0.78], [w + 0.05, y, z + 0.015, r * 0.78]], { seed: i }), o); }
  if (up) { P.add(look.trim, [-0.4, 0, 0.08, 0.4, 0.1, 0.34], (x, y, z) => box(0, 0.02, 0.21, 0.36, 0.05, 0.1, 0.03)(x, y, z), { detail: 34 }); if (branch) newels(P, 0.21, 0.03); return; }
  const wall = dark(look.trim, 0.8), gloom = (x, y) => blend(wall, 0x17111c, 0.96 * sm(0, DEEP + 0.14, y));
  P.add(wall, [-0.36, DEEP, -0.49, 0.36, 0.03, 0.09], (x, y, z) => max(smax(max(abs(x) - 0.35, abs(z + 0.2) - 0.28), -max(abs(x) - 0.275, abs(z + 0.2) - 0.205, DEEP + 0.03 - y), 0.012), y - 0.015), { detail: 34, melt: 0, sunk: true, paint: gloom });
  for (const [x, z, l, turn] of [[-0.32, -0.2, 0.3, 1], [0.32, -0.2, 0.3, 1], [0, -0.45, 0.4, 0], [0, 0.06, 0.4, 0]]) P.add(wood, turn ? [x - 0.07, 0, z - l, x + 0.07, 0.09, z + l] : [x - l, 0, z - 0.07, x + l, 0.09, z + 0.07], turn ? box(x, 0.02, z, 0.05, 0.045, l - 0.01, 0.02) : box(x, 0.026, z, l - 0.01, 0.05, 0.05, 0.02), { detail: 36 });
  if (branch) newels(P, 0.06, 0.03);
}
