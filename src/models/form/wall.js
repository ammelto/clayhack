// The walls of the dungeon. Each part of it is built in another way that clay can be built, and the way it is built is its outline: loaves patted into rows, earth dug away, coils laid
// round and round. So a place can be told in plain grey. Nothing is strewn over them: every hollow is a joint, or the stroke that made the form.
//
//   wall(name, { join, part, v }) => { f, bounds, paint, detail }
//     join: which sides go on into another wall: o none, e one, s two opposite, l two at a corner, t three, x all. As they stand here an e goes on to +x, an s to both ends of x,
//           an l to +x and +z, a t to both ends of x and +z. The view turns them (`joined`).
//     part: 'head' for one that is seen from above, 'foot' for one that has another on it, and goes a little way up into that
//     name: 'loaf', or 'loaf~swirled' for one from the hand of a certain sculptor (ways.js). What a hand bends is straight again where a wall goes on into the next
//     v: which copy it is. Copies differ only well inside the square, so that any two go on into each other without a seam.
//
// The places at the top of the dungeon have heavy walls, thick at the foot and made of a few big pieces. Further down they are slimmer, and made of more (`late` in themes.js).
import { TAU, abs, cl, cos, floor, hypot, max, min, sin, sm, smax } from './shapes.js';
import { nameOf, wayOf } from './ways.js';

const TALL = 0.78, FLAT = 0.9, SIDES = { o: '', e: 'E', s: 'EW', l: 'ES', t: 'EWS', x: 'EWSN' };
const luck = (a, b = 0, c = 0) => { const n = sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return n - floor(n); };
const bowl = (t) => (abs(t) < 1 ? (1 - t * t) ** 2 : 0), frac = (t) => t - floor(t), smin = (a, b, k) => -smax(-a, -b, k);
const inner = (u) => cos(u * Math.PI) ** 2;      // 1 in the middle of a square and 0 at its sides: how far a copy may go its own way

// Which model a wall takes, and how many quarter turns, from the sides on which it goes on: { E, S, W, N }.
const TURNED = { E: 'N', N: 'W', W: 'S', S: 'E' }, LOOK = new Map(), keyOf = (list) => [...list].sort().join('');
for (const [join, sides] of Object.entries(SIDES)) { let now = [...sides]; for (let turn = 0; turn < 4; turn++) { if (!LOOK.has(keyOf(now))) LOOK.set(keyOf(now), { join, turn }); now = now.map((s) => TURNED[s]); } }
export const joined = (sides) => LOOK.get(keyOf(['E', 'S', 'W', 'N'].filter((s) => sides[s])));
// How many copies there are of each. Straight ones are seen the most.
export const COPIES = { o: 1, e: 1, s: 3, l: 1, t: 1, x: 1 };

// ---- pieces laid in rows ----
// Where the upright joints of a row are. None is at the side of a square: there a piece goes on into the next one.
const joints = (n, row, v, loose) => Array.from({ length: n }, (_, i) => ((i + 0.5) / n - 0.5) * 0.9 + (row % 2 ? 0.24 : -0.24) / n + (luck(i, row, v + 3) - 0.5) * loose);
const nearest = (list, u) => { let d = 9; for (let i = 0; i < list.length; i++) d = min(d, abs(u - list[i])); return d; };
// The lowest row stands on the floor. What a hand cuts under it is kept narrow, or there would be a black line all along the foot of the wall.
const FOOT = 2.2;
// How far a face of rows goes in: 0 on the crown of a piece, `deep` in a joint. wide: how far in from its edge a piece is patted round.
const rows = (lines, { n, v, wide, deep, loose = 0.1 }, W) => { const all = lines.map((_, k) => joints(n, k, v, W.true ? 0 : loose)), much = deep * W.deep; wide = W.own ? wide : min(0.13, wide * W.wide); return (u, y) => { let k = 0; while (k < lines.length - 2 && y > lines[k + 1]) k++; const a = max(0, 1 - nearest(all[k], u) / wide), b = max(0, 1 - min(abs(y - lines[k]) * (k || W.own ? 1 : FOOT), abs(y - lines[k + 1])) / wide), q = min(1, hypot(a, b)); return much * W.face(q); }; };
// A thumb pressed on the top edge, where two pieces meet: it seats the one on the other.
const seat = (u, w, at, size, deep) => deep * bowl(hypot(u - at, (abs(w) - 0.36) * 0.8) / size);

// ---- the ways to build ----
// Each gives: wide(y), how far the face is from the middle; face(u, y), how far in from there it goes; top(w), how high it is, w across; seam(u, w), how far the top goes down along it;
// much: how far a hand may bend it, less where it is full of lines already; from: how high up that begins, above a foot that stands out. soft: how round the edge between them is; paint paint(u, y, w): how much more or less of each colour there is; more(x, y, z): what is added on top.
const FORMS = {
  // Loaves of clay, patted with a palm, each lying on two others.
  loaf: ({ v, head, W }) => {
    const at = joints(1, 1, v, W.true ? 0 : 0.3), face = rows(head ? [-0.06, 0.3, 0.94] : [-0.06, 0.34, 0.72], { n: 1, v: v + (head ? 0 : 7), wide: 0.13, deep: 0.075, loose: 0.3 }, W);
    return { wide: (y) => (head ? 0.49 : 0.52 - 0.04 * y), face, top: (w) => 0.79 - 0.09 * (abs(w) / 0.5) ** 3, seam: (u, w) => 0.085 * max(0, 1 - abs(u - at[0]) / 0.13) ** 2 + seat(u, w, at[0], 0.13, 0.05), soft: 0.1 };
  },
  // Earth that was scooped away with both hands, each stroke from the top right down to the foot, where what came loose was left.
  dug: ({ v, head }) => {
    const way = (u, y) => u * 3 + 0.12 * sin(u * TAU) + 0.1 * inner(u) * sin(y * 5 + v * 2), scoop = (t) => { const s = frac(t) * 2 - 1; return 1 - s * s; };
    return {
      much: 0.7, wide: (y) => (head ? 0.485 - 0.015 * y : 0.5 + 0.06 * sm(0.3, 0, y)), face: (u, y) => 0.075 * scoop(way(u, y)) * (1 + 0.5 * inner(u) * (luck(floor(u * 3), v, 2) - 0.5)) * (head ? sm(0.76, 0.5, y) : sm(0, 0.3, y)),
      top: (w) => 0.8 - 0.13 * (abs(w) / 0.5) ** 2.4, seam: (u, w) => 0.05 * scoop(way(u, 0.7)) * sm(0.2, 0.46, abs(w)) + 0.05 * inner(u) * (0.5 + 0.5 * sin(u * 7 + v * 2.1 + w * 3)), soft: 0.13,
    };
  },
  // Stones from a field, and turf laid over them that hangs down in tongues.
  field: ({ v, head, W }) => {
    const stones = rows(head ? [-0.05, 0.42, 0.9] : [-0.05, 0.36, 0.72], { n: head ? 1 : 2, v: v + (head ? 1 : 5), wide: 0.2, deep: 0.12, loose: 0.22 }, W), hem = (u) => 0.5 - 0.075 * abs(cos(u * TAU)) - 0.04 * inner(u) * luck(v, floor(u * 2 + 2));
    return {
      wide: () => (head ? 0.5 : 0.49), face: head ? (u, y) => { const t = sm(hem(u) + 0.025, hem(u) - 0.025, y); return t * (0.05 + stones(u, y)); } : stones, top: (w) => 0.82 - 0.13 * (abs(w) / 0.5) ** 2.6, seam: (u, w) => 0.06 * abs(sin(u * TAU)) * sm(0.12, 0.45, abs(w)) + 0.03 * inner(u) * (0.5 + 0.5 * sin(u * 9 + v * 2)), soft: 0.12,
      paint: (u, y) => (head && y > hem(u) ? [0.9, 1.06, 0.8] : [1.16, 0.99, 1.24]),
    };
  },
  // Blocks cut from a slab with a wire, all alike, each with a square panel sunk into it.
  block: ({ head }) => {
    const panel = (u, y) => { const a = max(abs(u) - 0.33, abs(y - (head ? 0.36 : 0.38)) - 0.23); return 0.045 * sm(0.02, -0.03, a); }, side = (u) => 0.06 * max(0, 1 - (0.5 - abs(u)) / 0.06);
    return { much: 0.35, wide: () => 0.49, face: (u, y) => max(panel(u, y), side(u), head ? 0 : 0.05 * max(0, 1 - (0.7 - y) / 0.06)), top: () => 0.77, seam: (u, w) => max(side(u), 0.04 * sm(0.02, -0.03, max(abs(u), abs(w)) - 0.33)), soft: 0.05, detail: 26 };
  },
  // Dressed stone with a blind arch in every square, and a coping that stands out over it.
  arch: ({ v, head, W }) => {
    const face = rows([-0.02, 0.26, 0.52, 0.9], { n: 2, v, wide: 0.05, deep: 0.035, loose: 0.08 }, W), at = joints(1, 0, v, 0.2), hollow = (u, y) => { const d = y > 0.36 ? hypot(u, y - 0.36) - 0.26 : abs(u) - 0.26, rim = 0.035 * bowl((d - 0.05) / 0.045); return 0.03 + 0.07 * sm(0.025, -0.025, d) - rim; };
    return { much: 0.3, from: 0.25, wide: (y) => (head ? 0.44 + 0.06 * sm(0.5, 0.56, y) : 0.47 + 0.05 * sm(0.24, 0.18, y)), face: head ? (u, y) => (y < 0.5 ? face(u, y) : 0.04 * bowl((u - at[0]) / 0.045)) : (u, y) => (y < 0.18 ? 0 : hollow(u, y)), top: (w) => 0.79 - 0.05 * sm(0.3, 0.5, abs(w)), seam: (u) => 0.045 * bowl((u - at[0]) / 0.045), soft: 0.035, detail: 26 };
  },
  // Courses of brick between piers, each of which has a cap on it.
  pier: ({ v, head, W }) => {
    const face = rows(head ? [-0.02, 0.24, 0.5, 0.9] : [-0.02, 0.22, 0.46, 0.7], { n: 2, v, wide: 0.055, deep: 0.035, loose: 0.08 }, W), pier = (u) => sm(0.2, 0.16, abs(u));
    return { much: 0.6, wide: () => 0.505, face: (u, y) => (1 - pier(u)) * (head && y > 0.56 ? 0.025 : 0.065 + face(u, y)), top: () => 0.74, seam: (u) => -0.07 * sm(0.24, 0.17, abs(u)), soft: 0.04, detail: 26, tall: 0.92 };
  },
  // Small bricks, and on top of them the teeth of a fort.
  fort: ({ v, head, W }) => {
    const face = rows(head ? [-0.06, 0.12, 0.3, 0.48, 0.9] : [-0.02, 0.18, 0.36, 0.54, 0.72], { n: 2, v, wide: 0.045, deep: 0.035, loose: 0.08 }, W), tooth = (u) => sm(0.31, 0.27, abs(u));
    return { much: 0.55, from: 0.25, wide: (y) => (head ? 0.46 + 0.04 * sm(0.46, 0.5, y) : 0.47 + 0.035 * sm(0.24, 0.18, y)), face: (u, y) => (head && y > 0.48 ? 0 : face(u, y)), top: () => 0.86, seam: (u, w) => 0.2 * (1 - tooth(u)) * sm(0.02, 0.1, 0.46 - abs(w) + 0.1), soft: 0.04, detail: 27, tall: 0.95 };
  },
  // Coils laid round and round, as a pot is built. A thumb has drawn each down over the one below it.
  coil: ({ head }) => {
    const H = 0.14, drawn = (u, k) => bowl((frac(u * 4 + (k % 2 ? 0.5 : 0) + 0.5) - 0.5) / 0.3);
    return {
      much: 0.38, wide: (y) => (head ? 0.485 : 0.505 - 0.02 * y), face: (u, y) => { const k = floor(y / H), t = (y / H - k) * 2 - 1, low = drawn(u, k); return 0.062 * (1 - Math.sqrt(max(0, 1 - t * t * 0.96))) * (1 - 0.7 * low * (t < 0 ? 1 : 0)) + 0.022 * low * bowl((t + 0.5) / 0.75); },
      top: (w) => 0.79 - 0.05 * (abs(w) / 0.5) ** 3, seam: (u, w) => { const t = frac(w / 0.3 + 0.5) * 2 - 1, k = floor(w / 0.3 + 0.5); return 0.055 * (1 - Math.sqrt(max(0, 1 - t * t * 0.96))) + 0.02 * drawn(u, k + 9) * bowl((t - 0.6) / 0.6); }, soft: 0.07, detail: 26,
    };
  },
  // Rock that cooled into columns. They have broken off at different heights.
  basalt: ({ v, head }) => {
    const cut = [-0.5, -0.17, 0.17, 0.5], columns = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) columns.push([(cut[i + 1] + cut[i + 2]) / 2 + (j % 2 ? 0.05 * i : 0), (cut[j + 1] + cut[j + 2]) / 2, head ? 0.62 + 0.25 * luck(i * 1.7 + 1, j * 2.3 + 2, v + 4) : 0.9, 0.1 * luck(i, j, 5), 0.1 * luck(j, i, 8)]);
    return { own: (x, y, z) => { let d = 9; for (let i = 0; i < 9; i++) { const [cx, cz, tall, lx, lz] = columns[i], a = abs(x - cx) - 0.163, b = abs(z - cz) - 0.163, side = max(a, b, (a + b) * 0.7071 + 0.055); if (side < d) d = min(d, smax(side, y - tall - x * lx + z * lz, 0.03)); } return d; }, detail: 27, tall: 0.95 };
  },
  // Ribs that hold up a skin, folded where it hangs between them, and end in points.
  rib: ({ v, head }) => {
    const rib = (u) => bowl((abs(u) - 0.25) / 0.13), points = [-1, 1].flatMap((s) => [-1, 1].map((q) => [s * 0.25, q * 0.33, 0.92 + 0.13 * luck(s + 2, q + 3, v)]));
    return {
      much: 0.45, wide: (y) => (head ? 0.5 - 0.03 * y : 0.515 - 0.02 * y), face: (u, y) => { const r = rib(u); return (1 - r) * (0.085 + 0.03 * (0.5 + 0.5 * sin(y * 27 + 1.3 * cos(u * TAU * 2)))); }, top: (w) => 0.72 - 0.05 * (abs(w) / 0.5) ** 2, seam: (u) => 0.06 * (1 - rib(u)), soft: 0.07, detail: 26, tall: 1.08,
      more: head ? (x, y, z, u, w) => { let d = 9; for (let i = 0; i < 4; i++) { const [a, b, h] = points[i], t = cl((y - 0.6) / (h - 0.6)), bend = b * (1 - 0.35 * t * t); d = min(d, (hypot(u - a, w - bend) - 0.105 * (1 - t) ** 0.8 - 0.012) * 0.8 + max(0, y - h)); } return d; } : null,
    };
  },
  // Fluted, with a roll and a flat stone on top: the work of somebody who has all the time there is.
  flute: ({ head }) => ({
    much: 0.3, from: 0.25, wide: (y) => (head ? (y > 0.6 ? 0.5 : y > 0.44 ? 0.455 + 0.05 * Math.sqrt(max(0, 1 - ((y - 0.52) / 0.08) ** 2)) : 0.455) : 0.455 + 0.055 * sm(0.24, 0.16, y)), face: (u, y) => (head ? sm(0.42, 0.36, y) : sm(0.24, 0.3, y)) * 0.05 * bowl((frac(u * 6) - 0.5) / 0.42), top: () => 0.78, seam: (u, w) => 0.03 * bowl((abs(w) - 0.33) / 0.05), soft: 0.035, detail: 28,
  }),
  plain: () => ({ wide: () => 0.49, face: () => 0, top: () => 0.75, seam: () => 0, soft: 0.08, detail: 18 }),
};
export const WALLS = Object.keys(FORMS);

// Where a place is on a wall that goes on to those sides. d: how far outside it is, if the wall is `w` wide to each side of its middle. u, across: how far along it and across it.
// edge: how far it is from where the wall turns, and what runs one way meets what runs the other.
function plan(sides) {
  const [E, S, W, N] = ['E', 'S', 'W', 'N'].map((s) => sides.includes(s)), out = { d: 0, u: 0, across: 0, edge: 9 };
  return (x, z, w) => {
    const a = abs(x), b = abs(z), goX = x > 0 ? E : W, goZ = z > 0 ? S : N, crook = goX && goZ, alongX = goX === goZ ? (crook ? a > b : b > a) : goX;
    out.d = crook ? min(a, b) - w : goX ? b - w : goZ ? a - w : smax(a - w, b - w, 0.07); out.u = alongX ? x : z; out.across = alongX ? z : x; out.edge = goX === goZ ? abs(a - b) : 9; return out;
  };
}

export function wall(name, { join = 's', part = 'head', v = 0 } = {}) {
  const head = part === 'head', way = wayOf(name), F = (FORMS[nameOf(name)] || FORMS.plain)({ v, head, W: way }), bent = !way.own && way.bend !== wayOf('').bend, much = (u, a) => (F.much ?? 0.8) * sm(0.5, 0.26, abs(u)) * a, at = plan(SIDES[join]), meets = (s) => SIDES[join].includes(s), go = (s) => (meets(s) ? 0.625 : 0.6), E = go('E'), S = go('S'), W = go('W'), N = go('N'), past = (v) => 0.05 * sm(0.55, 0.625, v);      // where it goes on, it runs a little into the next square and down under the wall there, so that no end of it shows
  const f = (x, y, z) => form(x, y, z) + past(max(meets('E') ? x : 0, meets('W') ? -x : 0, meets('S') ? z : 0, meets('N') ? -z : 0)), form = (x, y, z) => {
    if (F.own) return 0.8 * max(F.own(x, y, z), at(x, z, 0.5).d);
    const { d, u, across, edge } = at(x, z, F.wide(cl(y, 0, TALL))), on = sm(0.01, 0.13, edge), [a, b] = bent ? way.bend(u, y - 0.38, v, much(u, sm(F.from || 0.02, (F.from || 0.02) + 0.16, y) * sm(0.72, 0.56, y))) : [u, y - 0.38], body = smax(d + F.face(a, b + 0.38) * on, y - (head ? F.top(across) - F.seam(u, across) * on : FLAT), F.soft); return 0.85 * (F.more ? smin(body, F.more(x, y, z, u, across), 0.05) : body);
  };
  return { f, bounds: [-W, -0.02, -N, E, head ? F.tall || 0.88 : 0.78, S], detail: Math.round((F.detail || 24) * (way.fine > 1.2 ? 1.1 : 1)), paint: F.paint ? (x, y, z) => { const { u, across } = at(x, z, 0.5); return F.paint(u, y, across); } : null };
}
