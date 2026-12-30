// The marks of the fights on the floors of the finished dungeon (game/deeds.js has what happened where). Glaze ran over the squares where blows were struck. Where the hero's health fell into
// the yellow or the red there are claw marks, torn while the clay was wet, and the first of each kind that they slew stands where it fell. A bead is pressed in where something was picked up.
// Plain numbers and clay; the figures are models, so whoever shows the floor puts them there (cave.js).
import { Color } from 'three';
import { KINDS } from '../../game/atlas.js';
import { COLS, ROWS } from '../../protocol.js';
import { SQUARE } from '../tablet.js';
import { px, pz } from './layout.js';
import { cl, hs, n3 } from './relief.js';
import { bend, floorAt } from './slabs.js';

const FLAT = new Set(['floor', 'hall', 'door', 'doorway', 'ice', 'bridge', 'air', 'cloud'].map((k) => KINDS.indexOf(k))), WET = new Set([...FLAT, KINDS.indexOf('grave'), KINDS.indexOf('sink')]), GLAZE = new Color(0x18a5b5);
const SCAR = { yellow: { hot: new Color(0xffd21f), deep: new Color(0x6b3c08), many: 2, long: 0.27 }, red: { hot: new Color(0xd42a2a), deep: new Color(0x4a0d12), many: 3, long: 0.38 } }, BEADS = [0xf0b429, 0xd9483b, 0x4a90d9, 0x57ab5a, 0xa866c9, 0xf2f0ea, 0xe98a3a, 0x3fb8a8].map((c) => new Color(c));
const cell = (x, y) => y * COLS + x, inside = (x, y) => x > 0 && y > 0 && x < COLS - 1 && y < ROWS - 1;

// Where each mark goes on a level: { glaze: [[x, y]], scars: [{ x, y, how, turn, long }], firsts: [{ x, y, name, letter, color }], taken: [{ x, y, item }] }. Every figure, scar and bead has a square to
// itself, and none is on stairs or on anything else there is to see: one that would be moves to the nearest free place. squares: the map. deeds: what Deeds.get gives. seed: any number of the level's own.
// under(x, y): whether something of the building stands there.
export function marksOf(squares, deeds, seed = 0, under = () => false) {
  if (!deeds) return null; const used = new Map(), free = (x, y, gap) => inside(x, y) && FLAT.has(squares[cell(x, y)]) && !under(x, y) && [...used.values()].every(([a, b, g]) => Math.hypot(a - x, b - y) >= Math.max(gap, g) - 1e-6);
  const spot = (x, y, gap, most) => { let best = null, far = Infinity; for (let b = -most; b <= most; b++) for (let a = -most; a <= most; a++) { const d = Math.hypot(a, b); if (d < far && d <= most && free(x + a, y + b, gap)) { far = d; best = [x + a, y + b]; } } if (best) used.set(cell(...best), [...best, gap]); return best; };
  const put = (list, gaps, more = () => ({})) => list.flatMap((o) => { for (const [gap, most] of [...gaps.map((g) => [g, 6]), [1, COLS]]) { const at = spot(o.x, o.y, gap, most); if (at) return [{ ...o, x: at[0], y: at[1], ...more(at, o) }]; } return []; });
  // A scar is longer than its square. It lies the way there is most floor for it, and is cut short before a wall or something that stands there.
  const clear = (x, y, turn, s) => { const c = Math.cos(turn), z = -Math.sin(turn); let r = 0; for (let t = 0.05; t <= SCAR[s.how].long / 2 + 0.01; t += 0.02) { for (const e of [-1, 1]) for (const f of [-0.045, 0.045]) { const q = squares[cell(x + Math.round((e * t * c + f * z) / SQUARE), y + Math.round((e * t * z - f * c) / SQUARE))]; if (!FLAT.has(q)) return r; } r = t; } return r; };
  const scars = put([...deeds.scars].sort((a, b) => (a.how === 'red' ? 0 : 1) - (b.how === 'red' ? 0 : 1)), [2.6, 1.9], ([x, y], s) => { const from = hs(x, y, seed) * Math.PI; let best = 0, turn = from; for (let k = 0; k < 8; k++) { const t = from + (k * Math.PI) / 8, r = clear(x, y, t, s); if (r > best + 0.005) { best = r; turn = t; } } return { turn, long: Math.max(0.12, Math.min(SCAR[s.how].long, best * 2 + 0.02)) }; });
  return { scars, firsts: put(deeds.firsts, [2, 1.5]), taken: put(deeds.taken, []), glaze: deeds.glaze.filter(([x, y]) => inside(x, y) && WET.has(squares[cell(x, y)])) };
}

// Where the stairs down from the floor above and the posts of a tower stand: on nobody's mark.
export function underOf(s) {
  const { stairs, posts = [], soft } = s, near = (a, b) => Math.abs(a - b) <= 1; return (x, y) => posts.some((o) => Math.hypot(o.x - px(x), o.z - pz(y)) < 0.17) || (!!stairs && ([stairs.from, stairs.to].some(([a, b]) => near(a, x) && y <= b + 1) || (x >= Math.min(stairs.from[0], stairs.to[0]) && x <= Math.max(stairs.from[0], stairs.to[0]) && y <= (soft?.[x] ?? 0) + 3)));
}

// Cuts them, on a floor as it is cut (storey.js, open.js). clay: for what is torn. glaze: for what shines.
export function wear(clay, glaze, s, q) {
  const { marks } = s; if (!marks) return; pools(glaze, s, marks.glaze, [2, 4, 8][q]); for (const m of marks.scars) scar(clay, s, m, [12, 34, 90][q]);
  for (const { x, y, item } of marks.taken) { const u = px(x), v = pz(y), n = [6, 10, 18][q], r = 0.021, [X, Z] = bend(s.k, u, v), Y = floorAt(s, u, v), c = BEADS[item % BEADS.length]; glaze.grid(n, n >> 1, (a, b, p, col) => { const t = -(a / n) * 2 * Math.PI, h = (b / (n >> 1)) * 0.5 * Math.PI; p.set(X + Math.cos(t) * Math.cos(h) * r, Y + Math.sin(h) * r * 0.8, Z + Math.sin(t) * Math.cos(h) * r); col.copy(c); }); }
}
// Glaze that ran together: a drop on every square, and one skin over all that touch.
function pools(out, s, list, fine) {
  if (!list.length) return; const step = SQUARE / fine, wet = new Set(list.map(([x, y]) => cell(x, y))), pos = [], index = [], seen = new Set(), known = new Map();
  const deep = (u, v) => { const x = Math.round(u / SQUARE + (COLS - 1) / 2), y = Math.round(v / SQUARE + (ROWS - 1) / 2); let f = 0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (wet.has(cell(x + a, y + b))) f += Math.exp(-((px(x + a) - u) ** 2 + (pz(y + b) - v) ** 2) / 0.0052); return f - 0.42 + 0.22 * n3(u * 9, v * 9, s.id % 31, 3); };
  const at = (i, j) => { const key = i * 4096 + j; let n = known.get(key); if (n === undefined) { const u = i * step, v = j * step, f = deep(u, v), [X, Z] = bend(s.k, u, v); n = pos.length / 3; pos.push(X, floorAt(s, u, v) + (f > 0 ? 0.004 + 0.012 * Math.sqrt(Math.min(1, f)) : 0.004 + 0.024 * Math.max(-1, f * 3)), Z); known.set(key, n); } return n; };
  for (const [x, y] of list) { const [u, v] = [px(x), pz(y)], i0 = Math.floor((u - 0.13) / step), i1 = Math.ceil((u + 0.13) / step), j0 = Math.floor((v - 0.13) / step), j1 = Math.ceil((v + 0.13) / step); for (let i = i0; i < i1; i++) for (let j = j0; j < j1; j++) { const key = i * 4096 + j; if (seen.has(key)) continue; seen.add(key); const a = at(i, j), b = at(i, j + 1), c = at(i + 1, j + 1), d = at(i + 1, j); index.push(a, b, c, a, c, d); } }
  const col = new Float32Array(pos.length); for (let i = 0; i < col.length; i += 3) GLAZE.toArray(col, i); out.take(Float32Array.from(pos), col, Uint32Array.from(index));
}
// Two or three claws, side by side, each with the clay it threw up on both sides.
function scar(out, s, { x, y, how, turn, long }, n) {
  const { hot, deep, many } = SCAR[how], w = long + 0.1, c = Math.cos(turn), d = Math.sin(turn), X0 = px(x), Z0 = pz(y), tight = Math.min(1, long / 0.24);
  out.grid(n, n, (i, j, p, col) => {
    const u = (i / n - 0.5) * w, v = (0.5 - j / n) * w; let best = 9, tap = 0; for (let k = 0; k < many; k++) { const v0 = ((k - (many - 1) / 2) * 0.066 + ((0.16 * u * u) / long) * (k % 2 ? 1 : -1) + 0.008 * n3(u * 30, k, x, 2)) * tight, L = long / 2 - 0.03 * tight * ((k + x) % 3), t = Math.sqrt(cl(1 - (u / L) ** 2)), e = Math.abs(v - v0) / Math.max(0.001, 0.021 * tight * t); if (e < best) { best = e; tap = t; } }
    const rim = Math.exp(-(((best - 1.05) / 0.42) ** 2)) * tap, h = best > 2 ? -0.03 : 0.007 + 0.013 * rim * (1 + 0.5 * n3(u * 40, v * 40, 1, 1)) - (best > 1.6 ? (0.03 * (best - 1.6)) / 0.4 : 0), a = X0 + u * c + v * d, b = Z0 - u * d + v * c, [X, Z] = bend(s.k, a, b); p.set(X, floorAt(s, a, b) + h, Z); col.copy(best < 0.98 ? deep : hot);
  });
}
