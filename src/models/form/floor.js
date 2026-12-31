// The floors of the dungeon, a square at a time. Like its walls (wall.js) they are laid in another way in each part of it. The squares stay easy to count: a joint goes round each of them.
//
//   floorOf(name, v) => { f, detail }      v: which copy it is, 0 to 2. name: 'flag', or 'flag~swirled' for one from the hand of a certain sculptor (ways.js)
// The top is at y = 0.25 and nothing stands up from it, for whatever does on a floor is a thing.
import { abs, cl, floor, hypot, max, min, sin, sm, smax } from './shapes.js';
import { by, handIn, nameOf, wayOf } from './ways.js';

export const TOP = 0.25;
const luck = (a, b = 0, c = 0) => { const n = sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return n - floor(n); };
// Stones set side by side: around each of `seeds` is all that is nearest to it. How far a place is from the joint between two.
const cells = (seeds) => (x, z) => { let a = 9, b = 9, who = 0; for (let i = 0; i < seeds.length; i++) { const d = hypot(x - seeds[i][0], z - seeds[i][1]); if (d < a) { b = a; a = d; who = i; } else if (d < b) b = d; } cells.who = who; return (b - a) / 2; };
const jumble = (n, v, loose) => Array.from({ length: n * n }, (_, i) => { const a = i % n, b = floor(i / n); return [((a + 0.5 + (b % 2 ? 0.22 : -0.22)) / n - 0.5) * 0.98 + (luck(i, v, 1) - 0.5) * loose, ((b + 0.5) / n - 0.5) * 0.98 + (luck(i, v, 2) - 0.5) * loose]; });
const far = (x, z) => max(abs(x), abs(z));

// What a form is divided by is looked for at x, z, which the hand has bent, and X, Z is where that is on the tile. Each gives, for its copy v and that hand:
//   down(x, z, X, Z, cut)    how far the top has gone down there. cut(d, wide, deep): a joint, at d from the middle of it
//   half, soft, r            how wide it is to each side of its middle, how round the edge of its top is, and how round its corners are
//   much                     how far the hand may bend it: less if its stones are small
//   paint(x, z)              how much more or less of each colour there is
const FORMS = {
  slab: () => ({ half: 0.475, soft: 0.06, down: (x, z, X, Z) => 0.012 * (1 - cl(hypot(X, Z) / 0.5)), detail: 17 }),
  // Big stones, patted down at their edges. Most squares are one of them, and the rest two or three.
  flag: (v, { true: straight }) => {
    const q = straight ? 0 : 1, d = [() => 9, (x, z) => abs(z - 0.07 - 0.06 * q * x), (x, z) => min(abs(z + 0.08 - 0.05 * q * x), z < -0.08 + 0.05 * q * x ? abs(x - 0.1) : 9)][v];
    return { half: 0.485, soft: 0.1, r: 0.08, down: (x, z, X, Z, cut) => cut(d(x, z), 0.085, 0.1) + 0.014 * (1 - cl(hypot(X, Z) / 0.5)), detail: 19 };
  },
  // Stepping stones, and what grows between them.
  step: (v, { true: straight }) => { const d = cells(jumble(2, v, straight ? 0 : 0.16)); return { half: 0.49, soft: 0.08, r: 0.12, down: (x, z, X, Z, cut) => cut(min(d(x, z), 0.53 - far(X, Z)), 0.1, 0.075), detail: 21, paint: (x, z, X, Z) => { const t = sm(0.06, 0.005, min(d(x, z), 0.51 - far(X, Z))); return [1 - 0.42 * t, 1 - 0.14 * t, 1 - 0.5 * t]; } }; },
  // Earth, trodden flat. A heel went over it twice, one way and back.
  earth: (v, { true: straight }) => ({ half: 0.493, r: 0.06, down: (x, z) => { const s = straight ? 0 : [0.35, -0.3, 0.12][v], t = z + s * x; return 0.022 * (cl(1 - ((t - 0.2) / 0.21) ** 2) + cl(1 - ((t + 0.22) / 0.21) ** 2)); }, detail: 17 }),
  // Coils laid side by side and rolled flat.
  bands: (v) => ({ half: 0.485, much: 0.5, soft: 0.08, r: 0.07, down: (x, z, X, Z, cut) => { const w = 0.243, t = x / w + (v % 2 ? 0 : 0.5); return cut(abs(t - Math.round(t)) * w, 0.06, 0.055); }, detail: 20 }),
  // The tops of columns.
  shard: (v, { true: straight }) => { const d = cells(jumble(3, v, straight ? 0 : 0.09)); return { half: 0.488, soft: 0.04, r: 0.04, much: 0.55, down: (x, z, X, Z, cut) => { const q = d(x, z); return cut(q, 0.035, 0.05) + 0.022 * luck(cells.who, v, 6); }, detail: 24 }; },
  // A crust that dried too fast: its plates have curled up at the edges.
  plate: (v, { true: straight }) => { const d = cells(jumble(2, v, straight ? 0.1 : 0.3)); return { half: 0.49, soft: 0.05, down: (x, z, X, Z, cut) => { const q = min(d(x, z), 0.5 - far(X, Z)); return cut(q, 0.05, 0.12) + 0.03 * sm(0.05, 0.24, q); }, detail: 23 }; },
  // Bricks in pairs, one pair across the next.
  brick: () => ({ half: 0.488, much: 0.6, soft: 0.045, r: 0.04, down: (x, z, X, Z, cut) => { const w = 0.488, i = x > 0 ? 1 : 0, j = z > 0 ? 1 : 0, a = abs(abs(x) - w / 2), b = abs(abs(z) - w / 2); return cut(min(abs(x), abs(z), (i + j) % 2 ? a : b), 0.04, 0.05); }, detail: 23 }),
};
export const FLOORS = Object.keys(FORMS);
// The form that is under a pattern (models/bodies/marks.js): a plain slab from the same hand, or nobody could make the pattern out.
export const underOf = (name, mark) => (!mark || mark === 'checker' ? name : by('slab', handIn(name)));
export function floorOf(name, v = 0) {
  const W = wayOf(name), F = (FORMS[nameOf(name)] || FORMS.slab)(v, W), { half: h, much = 1, paint, detail } = F, { bend, rim } = W, soft = max(0.03, (F.soft ?? 0.07) + W.soft), r = max(0.02, (F.r ?? 0.05) + W.round);
  let s = 1; const cut = (d, wide, deep) => { const t = 1 - d / (min(max(wide, 0.105), wide * W.wide) * s); return t > 0 ? deep * W.deep * W.cut(t) : 0; }, down = (X, Z) => { const [x, z, near] = bend(X, Z, v, much); s = near; return F.down(x, z, X, Z, cut); };
  return {
    bounds: [-0.55, -0.02, -0.55, 0.55, 0.3, 0.55], detail: Math.round(detail * W.fine), paint: paint ? (X, y, Z) => { const [x, z] = bend(X, Z, v, much); return paint(x, z, X, Z); } : null,
    f: (x, y, z) => { const a = abs(x) - h + r + (rim ? rim(z, x > 0 ? 0 : 1) : 0), b = abs(z) - h + r + (rim ? rim(x, z > 0 ? 2 : 3) : 0); return 0.86 * smax(hypot(max(a, 0), max(b, 0)) + min(0, max(a, b)) - r, y - TOP + down(x, z), soft); },
  };
}
