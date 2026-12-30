// A level is a slab of clay, and the land of the diorama is built from such slabs: each is bent a little and laid over the hill, and the ground is pressed up over its edges, so that only what
// the hero dug out of it stays clear. Here is how it is bent, and the lanes on it: from every way in and way out that is on its map to where the way goes on. Plain numbers only.
import { KINDS } from '../../game/atlas.js';
import { COLS, ROWS } from '../../protocol.js';
import { BACK, FRONT, HALF, SQUARE, UNDER } from './measures.js';
import { n3 } from './relief.js';

export const MID = (BACK + FRONT) / 2, SKIN = 0.125;      // the middle of a slab, and how much higher than its floors the clay is that nobody dug
export const cellAt = (u, v) => [u / SQUARE + (COLS - 1) / 2, v / SQUARE + (ROWS - 1) / 2], placeOf = (c) => [((c % COLS) - (COLS - 1) / 2) * SQUARE, (Math.floor(c / COLS) - (ROWS - 1) / 2) * SQUARE];
// Bent along its length into part of a ring: k says how much, and to which side. [where it is, how far it is turned there]
export function bend(k, u, v) { if (!k) return [u, v, 0]; const a = u * k, r = 1 / k - v; return [r * Math.sin(a), 1 / k - r * Math.cos(a), -a]; }
export function unbend(k, x, z) { if (!k) return [x, z]; const s = Math.sign(k), a = Math.atan2(x * s, (1 / k - z) * s); return [a / k, 1 / k - s * Math.hypot(x, 1 / k - z)]; }
// It is not flat either, as it lies on a hill. s: { sway, id }
export const swayOf = (s, u, v) => (s.sway ? s.sway * n3(u * 0.3 + (s.id % 53) * 3.1, v * 0.3, (s.id % 31) + 2) : 0);
// How high its floors are there, and the skin of it.
export const floorAt = (s, u, v) => s.F - UNDER + swayOf(s, u, v);

const kindsOf = (names) => names.map((n) => KINDS.indexOf(n)), NONE = KINDS.indexOf('none'), WALL = KINDS.indexOf('wall'), WET = KINDS.indexOf('water'), HOT = KINDS.indexOf('lava');
// The first of these kinds of hole there is on a map: its square, or null.
export function holeOf(squares, names) { for (const k of kindsOf(names)) { const c = squares.indexOf(k); if (c >= 0) return c; } return null; }
// The easiest way from a hole to the rim of the slab, along what was dug as far as that goes. goal(u, v, side) says what it costs to leave there: side is -1 left, 1 right, 0 behind, 2 in front.
// Where the hole was never found it begins at the nearest floor. { pts: [[u, v]] from the hole to just past the rim, side }
// wide: how far the slab goes to each side.
export function laneOf(squares, hole, goal, wide = HALF) {
  const lo = Math.round((HALF - wide) / SQUARE), hi = COLS - 1 - lo;
  const n = COLS * ROWS, cost = new Float64Array(n).fill(Infinity), back = new Int32Array(n).fill(-1), heap = [], push = (c, i) => { let k = heap.length; heap.push([c, i]); while (k) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } }, pop = () => { const top = heap[0], end = heap.pop(); if (heap.length) { heap[0] = end; let k = 0; for (;;) { let c = 2 * k + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[k][0] <= heap[c][0]) break; [heap[k], heap[c]] = [heap[c], heap[k]]; k = c; } } return top; };
  const start = (i) => { cost[i] = 0; push(0, i); }; if (hole !== null) start(hole); else { for (let i = 0; i < n; i++) if (![NONE, WALL, WET, HOT].includes(squares[i])) start(i); if (!heap.length) start(Math.floor(ROWS / 2) * COLS + Math.floor(COLS / 2)); }
  let best = null; while (heap.length) {
    const [c, i] = pop(); if (c > cost[i]) continue; if (best && c >= best.cost) break; const x = i % COLS, y = (i - x) / COLS, [u, v] = placeOf(i); for (const [on, side] of [[x <= lo + (lo ? 0 : 1), -1], [x === hi, 1], [!y, 0], [y === ROWS - 1, 2]]) if (on) { const all = c + goal(u, v, side); if (all < Infinity && (!best || all < best.cost)) best = { cost: all, i, side }; }
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const X = x + a, Y = y + b; if ((!a && !b) || X < lo || Y < 0 || X > hi || Y >= ROWS) continue; const j = Y * COLS + X, k = squares[j], w = cost[i] + Math.hypot(a, b) * (k === WALL ? 9 : k === NONE ? 1.25 : k === WET ? 5 : k === HOT ? 7 : 1); if (w < cost[j]) { cost[j] = w; back[j] = i; push(w, j); } }
  }
  if (!best) return null; const list = []; for (let i = best.i; i >= 0; i = back[i]) list.push(i); let pts = list.reverse().map(placeOf); for (let t = 0; t < 2; t++) pts = pts.map((p, i) => (!i || i === pts.length - 1 ? p : [0, 1].map((q) => (pts[i - 1][q] + 2 * p[q] + pts[i + 1][q]) / 4)));
  const [u, v] = pts.at(-1), rim = { [-1]: [-wide - 0.1, v], 1: [wide + 0.1, v], 0: [u, BACK - 0.1], 2: [u, FRONT + 0.1] }[best.side]; return { pts: [...pts, rim], side: best.side };
}
export const onLane = (lanes, u, v) => { let best = 9; for (const { pts } of lanes || []) for (let k = 1; k < pts.length; k++) { const [a, b] = pts[k - 1], [c, d] = pts[k]; if (Math.min(a, c) - best > u || Math.max(a, c) + best < u) continue; const ex = c - a, ez = d - b, t = Math.max(0, Math.min(1, ((u - a) * ex + (v - b) * ez) / (ex * ex + ez * ez || 1))); best = Math.min(best, Math.hypot(u - a - t * ex, v - b - t * ez)); } return best; };
