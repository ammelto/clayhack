// How the finished dungeon stands as one piece of clay: which floor goes where, what holds it up, and where the stairs run. It is worked out once from the maps, as
// plain numbers, so that a worker can cut the clay from it (storey.js) and a test can ask whether it would stand (test/sculpture.test.js). No three.js here.
//
//   Layout { parts, storeys, joins, ground, top, span, lawn }
//   Join   { from, to, kind, up }                  a way from a floor of one tower to one of the next, through the wall between them
//   Part   { col, x, storeys, y0, y1, on, sky }   a tower of floors that lie one on the other. sky: it is the one with the Planes. on: what its foot stands on: how high that is
//   Storey { id, level, floor, raw, part, x, y0, y1, F, i, out, squares, near, soft, posts, way, stairs, theme, inside, outside }
//      F: how high its floor is, y0 to y1 the room it takes up. raw: clay nobody dug, for floors the hero fell past. out: how far it stands out past the topmost floor
//      near: for each square, how far the nearest thing is that was dug. soft: for each column of squares, the row where the rock behind begins
//
// The rules it keeps, because a real one would be fired:
//   - Every floor lies on the rock at its back, on the sides, and on five posts, which stand on the posts below them as nearly as the rooms let them.
//   - The main dungeon is the tower. A branch is a smaller one joined to its side, and stands on legs of its own that go down to the ground.
//   - A flight of stairs is one square wide, goes along the rock and is solid down to the floor. Nothing hangs in the air.
import { KINDS } from '../../game/atlas.js';
import { COLS, ROWS } from '../../protocol.js';
import { themeFor } from '../themes.js';
import { cl } from './relief.js';
import { SHELLS } from './shells.js';
import { STYLES, shellOf, styleOf } from './styles.js';

export const SQUARE = 0.1, HIGH = 1.5, BAND = 0.5, HALF = 4.17, BACK = -1.18, FRONT = 1.26, UNDER = -0.095, SPAN = 2 * HALF + 1.45, CLOUD = 1.15, REACH = 0.74;      // the slab is HALF to each side, from BACK to FRONT (tablet.js); REACH: how thick the sides are
const TAPER = 0.045, MOST = 0.35, WANT = [-3.1, -1.55, 0, 1.55, 3.1], RIM = 1.17;
export const px = (c) => (c - (COLS - 1) / 2) * SQUARE, pz = (r) => (r - (ROWS - 1) / 2) * SQUARE;
export const cellOf = (x, z) => cl(Math.round(z / SQUARE + (ROWS - 1) / 2), 0, ROWS - 1) * COLS + cl(Math.round(x / SQUARE + (COLS - 1) / 2), 0, COLS - 1);
const NONE = KINDS.indexOf('none'), WALL = KINDS.indexOf('wall');
export const dug = (s, x, z) => { const k = s.squares[cellOf(x, z)]; return k !== NONE && k !== WALL; };
const every = (squares, kind) => { const k = KINDS.indexOf(kind), out = []; squares.forEach((q, i) => { if (q === k) out.push([i % COLS, Math.floor(i / COLS)]); }); return out; };

// The rock stands right behind the rearmost thing dug in each column, or far forward where nothing was.
function survey(squares) {
  const raw = [], near = new Float32Array(COLS * ROWS).fill(5);
  for (let x = 0; x < COLS; x++) { let m = ROWS * 0.62; for (let y = 0; y < ROWS; y++) if (squares[y * COLS + x]) { m = y; break; } raw.push(Math.min(m, ROWS * 0.62)); }
  const wide = raw.map((_, x) => { let m = 99; for (let d = -2; d <= 2; d++) if (raw[x + d] !== undefined) m = Math.min(m, raw[x + d]); return m; });
  const soft = Float32Array.from(wide, (v, x) => { let s = 0, w = 0; for (let d = -5; d <= 5; d++) { const g = Math.exp((-d * d) / 9); s += wide[cl(x + d, 0, COLS - 1)] * g; w += g; } return Math.min(v, s / w); });
  squares.forEach((q, i) => { if (!q) return; const x = i % COLS, y = (i - x) / COLS; for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) { const u = x + a, v = y + b; if (u < 0 || v < 0 || u >= COLS || v >= ROWS) continue; const n = v * COLS + u, d = Math.hypot(a, b); if (d < near[n]) near[n] = d; } });
  return { near, soft };
}
// Where the rock is at x: hug, as far forward as it may come; wall, how far this way of building brings it; run, where stairs go along it.
export function rockOf(s) {
  const S = STYLES[s.theme.kind][s.inside], kind = S.base || 'new', back = { living: 1, works: 0.4, halls: 0.45 }[kind] ?? Math.min(0.5, S.z ?? 0.45), step = { living: 0.1, halls: 0.2, works: 0.31 }[kind] ?? 0.22;
  const hug = (x) => { const c = cl(x / SQUARE + (COLS - 1) / 2, 0, COLS - 1), a = Math.floor(c), b = Math.min(COLS - 1, a + 1), f = c - a; return Math.max(BACK, pz(s.soft[a] * (1 - f) + s.soft[b] * f - 2.3)); }, wall = (x) => BACK + 0.02 + (hug(x) - BACK) * back;
  return { S, kind, hug, wall, run: (x) => Math.min(wall(x) + step, hug(x) + 0.1) };
}

// The five places where posts go down through a tower: raw clay, on as many floors as can be, so that the load goes straight down.
function spots(real) {
  return WANT.map((want) => { let best = null; for (let y = 9; y < ROWS - 1; y++) for (let x = 2; x < COLS - 2; x++) { const far = Math.abs(px(x) - want); if (far > 0.62) continue; const score = real.filter((s) => s.near[y * COLS + x] >= 1.4).length + y * 0.035 - far * 0.5; if (!best || score > best.score) best = { x, y, score }; } return best; });
}
// One that would stand in a room moves over a little, but never far. Where the rooms leave no place at all, it stands on the rim of the slab, in front of them.
function postOf(s, q) {
  let best = null; for (let b = -9; b <= 9; b++) for (let a = -7; a <= 7; a++) { const x = q.x + a, y = q.y + b; if (x < 2 || y < 5 || x > COLS - 3 || y > ROWS - 2) continue; const wide = s.near[y * COLS + x]; if (wide < 1.9) continue; const d = Math.hypot(a, b) + (wide < 2.4 ? 2 : 0); if (!best || d < best.d) best = { x: px(x), z: pz(y), d, free: (wide - 0.72) * SQUARE }; }
  return best || { x: px(q.x), z: RIM, d: 0, free: 0.06, rim: true };
}
// From the way down of one floor to the way up of the next. Where nobody found that one, to the nearest floor below.
function stairsOf(above, s) {
  const dn = every(above.squares, 'down'); if (!dn.length) return null; const far = (p) => (a, b) => Math.hypot(a[0] - p[0], a[1] - p[1]) - Math.hypot(b[0] - p[0], b[1] - p[1]);
  const to = every(s.squares, 'up')[0] || every(s.squares, 'floor').sort(far(dn[0]))[0]; if (!to) return null; const from = dn.sort((a, b) => Math.abs(a[0] - to[0]) - Math.abs(b[0] - to[0]))[0]; return { from, to };
}

// `whole` is what game/whole.js gives, `atlas` has the maps, and `game` is the game's own number.
export function layoutOf(whole, atlas, game = atlas.seed) {
  const mapped = (f) => { const l = f.level !== null && f.level !== undefined && atlas.get(f.level); return l && l.squares.some(Boolean) ? l : null; }, cols = new Map(), rows = new Map(), tops = new Map();
  for (const f of whole.floors) { if (!cols.has(f.col)) cols.set(f.col, []); cols.get(f.col).push(f); rows.set(f.row, rows.get(f.row) || !!mapped(f)); }
  // Every row is as high in one tower as in the next, so that floors meet where they are joined. Rows nobody has seen are one band of raw clay together.
  const order = [...rows.keys()].sort((a, b) => a - b); let y = 0; for (let k = 0; k < order.length;) { if (rows.get(order[k])) { tops.set(order[k], [y, HIGH]); y -= HIGH; k++; continue; } let e = k; while (e < order.length && !rows.get(order[e])) e++; for (let q = k; q < e; q++) { tops.set(order[q], [y, BAND / (e - k)]); y -= BAND / (e - k); } k = e; }
  const step = cols.size > 1 || order.length > 8 ? Math.min(TAPER, MOST / Math.max(1, order.length)) : TAPER, parts = [], storeys = [], byFloor = new Map();
  const raise = (col, x, list, at, sky = false) => {
    const part = { col, x, storeys: [], sky }; let last = null;
    for (const f of list) {
      const l = mapped(f), [y1, high] = at(f); if (!l && last?.raw) { last.y0 = y1 - high; last.F = last.y0; last.floors.push(f); byFloor.set(f, last); continue; }
      const i = part.storeys.length, theme = l && themeFor(l.style, l.name), s = { id: storeys.length, level: l ? f.level : null, floors: [f], raw: !l, part, x, y1, y0: y1 - high, F: y1 - high, i, out: step * (order.indexOf(f.row) < 0 ? 0 : order.indexOf(f.row)), theme, squares: l?.squares || null, items: l?.items || null };
      if (l) { Object.assign(s, survey(l.squares), { inside: styleOf(theme, game), outside: shellOf(theme, game) }); if (last && !last.raw && last.theme.kind === theme.kind && last.outside === s.outside) s.outside = (s.outside + 1) % SHELLS[theme.kind].length; }      // two floors never have the same outside one over the other
      part.storeys.push(s); storeys.push(s); byFloor.set(f, s); last = s;
    }
    const real = part.storeys.filter((s) => !s.raw), at5 = real.length ? spots(real) : []; for (const s of real) { s.posts = at5.map((q) => postOf(s, q)); const over = part.storeys[s.i - 1]; s.stairs = over && !over.raw && !sky ? stairsOf(over, s) : null; s.way = s.stairs && [Math.min(px(s.stairs.from[0]), px(s.stairs.to[0])) - 0.16, Math.max(px(s.stairs.from[0]), px(s.stairs.to[0])) + 0.16]; }
    part.y1 = part.storeys[0].y1; part.y0 = part.storeys.at(-1).y0; parts.push(part); return part;
  };
  for (const [col, list] of [...cols].sort((a, b) => Math.abs(a[0]) - Math.abs(b[0]))) { list.sort((a, b) => a.row - b.row); let from = 0; for (let k = 1; k <= list.length; k++) if (k === list.length || list[k].row > list[k - 1].row + 1) { raise(col, col * SPAN, list.slice(from, k), (f) => tops.get(f.row)); from = k; } }
  const ground = Math.min(0, ...parts.map((p) => p.y0)), lawn = parts.length ? Math.max(...parts.filter((p) => !p.col).map((p) => p.y1), -1e9) : 0;
  // The Planes stand over the grass, on clouds.
  if (whole.sky.length) { const n = whole.sky.length, base = lawn + CLOUD; let k = 0; const part = raise(0, 0, whole.sky, () => { const top = base + (n - k++) * HIGH; return [top, HIGH]; }, true); for (const s of part.storeys) s.out = 0; }
  for (const p of parts) { const below = parts.filter((q) => q !== p && q.col === p.col && q.y1 <= p.y0 + 1e-6).sort((a, b) => b.y1 - a.y1)[0]; p.on = below ? below.y1 : ground; }
  const joins = whole.joins.map((j) => ({ from: byFloor.get(whole.floors[j.from]), to: byFloor.get(whole.floors[j.to]), kind: j.kind, up: j.up })).filter((j) => j.from && j.to && j.from.part !== j.to.part);
  for (const j of joins) { const side = Math.sign(j.to.part.x - j.from.part.x), way = (up) => (j.kind === 'portal' ? 'portal' : up ? 'up' : 'down'); (j.from.doors ||= []).push({ side, kind: way(j.up) }); (j.to.doors ||= []).push({ side: -side, kind: way(!j.up) }); }
  return { parts, storeys, joins, ground, lawn, top: Math.max(0, ...parts.map((p) => p.y1)), x0: Math.min(0, ...parts.map((p) => p.x)) - HALF - REACH, x1: Math.max(0, ...parts.map((p) => p.x)) + HALF + REACH, step, most: Math.max(0, ...storeys.map((q) => q.out)) };
}
