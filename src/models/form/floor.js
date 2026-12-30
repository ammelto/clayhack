// The floors of the dungeon, a square at a time. Like its walls (wall.js) they are laid in another way in each part of it. The squares stay easy to count: a joint goes round each of them.
//
//   floorOf(name, v) => { f, detail }      v: which copy it is, 0 to 2
// The top is at y = 0.25 and nothing stands up from it, for whatever does on a floor is a thing.
import { abs, cl, floor, hypot, max, min, sin, sm, smax } from './shapes.js';

export const TOP = 0.25;
const luck = (a, b = 0, c = 0) => { const n = sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return n - floor(n); };
// The square itself, h wide to each side of its middle. down: how far the top has gone down there.
const square = (h, down, soft = 0.07, r = 0.05) => (x, y, z) => { const a = abs(x) - h + r, b = abs(z) - h + r; return 0.86 * smax(hypot(max(a, 0), max(b, 0)) + min(0, max(a, b)) - r, y - TOP + down(x, z), soft); };
// Stones set side by side: around each of `seeds` is all that is nearest to it. How far a place is from the joint between two.
const cells = (seeds) => (x, z) => { let a = 9, b = 9, who = 0; for (let i = 0; i < seeds.length; i++) { const d = hypot(x - seeds[i][0], z - seeds[i][1]); if (d < a) { b = a; a = d; who = i; } else if (d < b) b = d; } cells.who = who; return (b - a) / 2; };
const joint = (d, wide, deep) => { const t = max(0, 1 - d / wide); return deep * t * t; };
const jumble = (n, v, loose) => Array.from({ length: n * n }, (_, i) => { const a = i % n, b = floor(i / n); return [((a + 0.5 + (b % 2 ? 0.22 : -0.22)) / n - 0.5) * 0.98 + (luck(i, v, 1) - 0.5) * loose, ((b + 0.5) / n - 0.5) * 0.98 + (luck(i, v, 2) - 0.5) * loose]; });

const FORMS = {
  slab: () => ({ f: square(0.475, (x, z) => 0.012 * (1 - cl(hypot(x, z) / 0.5)), 0.06), detail: 17 }),
  // Big stones, patted down at their edges. Most squares are one of them, and the rest two or three.
  flag: (v) => { const d = [() => 9, (x, z) => abs(z - 0.07 - 0.06 * x), (x, z) => min(abs(z + 0.08 - 0.05 * x), z < -0.08 + 0.05 * x ? abs(x - 0.1) : 9)][v]; return { f: square(0.485, (x, z) => joint(d(x, z), 0.085, 0.1) + 0.014 * (1 - cl(hypot(x, z) / 0.5)), 0.1, 0.08), detail: 19 }; },
  // Stepping stones, and what grows between them.
  step: (v) => { const d = cells(jumble(2, v, 0.16)); return { f: square(0.49, (x, z) => joint(min(d(x, z), 0.53 - max(abs(x), abs(z))), 0.1, 0.075), 0.08, 0.12), detail: 21, paint: (x, y, z) => { const t = sm(0.06, 0.005, min(d(x, z), 0.51 - max(abs(x), abs(z)))); return [1 - 0.42 * t, 1 - 0.14 * t, 1 - 0.5 * t]; } }; },
  // Earth, trodden flat. A heel went over it twice, one way and back.
  earth: (v) => ({ f: square(0.493, (x, z) => { const s = [0.35, -0.3, 0.12][v], t = z + s * x; return 0.022 * (cl(1 - ((t - 0.2) / 0.21) ** 2) + cl(1 - ((t + 0.22) / 0.21) ** 2)); }, 0.07, 0.06), detail: 17 }),
  // Coils laid side by side and rolled flat.
  bands: (v) => ({ f: square(0.485, (x) => { const w = 0.243, t = x / w + (v % 2 ? 0 : 0.5); return joint(abs(t - Math.round(t)) * w, 0.06, 0.055); }, 0.08, 0.07), detail: 20 }),
  // The tops of columns.
  shard: (v) => { const d = cells(jumble(3, v, 0.09)); return { f: square(0.488, (x, z) => { const q = d(x, z); return joint(q, 0.035, 0.05) + 0.022 * luck(cells.who, v, 6); }, 0.04, 0.04), detail: 24 }; },
  // A crust that dried too fast: its plates have curled up at the edges.
  plate: (v) => { const d = cells(jumble(2, v, 0.3)); return { f: square(0.49, (x, z) => { const q = min(d(x, z), 0.5 - max(abs(x), abs(z))); return joint(q, 0.05, 0.12) + 0.03 * sm(0.05, 0.24, q); }, 0.05, 0.05), detail: 23 }; },
  // Bricks in pairs, one pair across the next.
  brick: () => ({ f: square(0.488, (x, z) => { const w = 0.488, i = x > 0 ? 1 : 0, j = z > 0 ? 1 : 0, a = abs(abs(x) - w / 2), b = abs(abs(z) - w / 2); return joint(min(abs(x), abs(z), (i + j) % 2 ? a : b), 0.04, 0.05); }, 0.045, 0.04), detail: 23 }),
};
export const FLOORS = Object.keys(FORMS);
export const floorOf = (name, v = 0) => { const o = (FORMS[name] || FORMS.slab)(v); return { paint: null, bounds: [-0.55, -0.02, -0.55, 0.55, 0.3, 0.55], ...o }; };
