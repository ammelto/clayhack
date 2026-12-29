// The ground the finished dungeon stands on, as on the table of a model railway: broken rock, meadows and ash, by what lies near, with level places where something stands, roads from
// one part to the next, a brook and lakes. How high the clay is at any place, and what grows there. It is all worked out from plain numbers. No three.js here.
//
//   Land { seed, pads: [{ x, z, y, kind }], spots: [{ x, z, turn, w, d, y, sunk }], mesas, fronts, lakes: [{ x, z, rx, rz, turn, y, kind }], ways: [{ kind, pts: [[x, y, z, air]] }], belts, margin, block, wild, room, country, regions }      the last two: what the land is like, and what has happened to it (scenes.js)
//      spots: where the ground has to be level. One with `slab`, { F, k, near, lanes, id, sway, wall }, is a level that is part of the land (slabs.js). fronts: { x, z, turn, w, y } what is open to the front, so that no hill may stand before it. air: the road is on a bridge there. belts: { x0, z0, x1, z1, r } where
//      the table goes on between two things
import { COLS, ROWS } from '../../protocol.js';
import { cl, hs, n3, sm } from './relief.js';
import { growsAt } from './scenes.js';
import { MID, SKIN, cellAt, floorAt, onLane, unbend } from './slabs.js';

export const SOLE = 1.5, ROAD = 0.24, STREAM = 0.5;      // how thick the ground is at the front, and how wide a road and a brook are to each side
const CELL = 1.9;

const local = (o, x, z) => { const dx = x - o.x, dz = z - o.z, c = Math.cos(o.turn || 0), t = Math.sin(o.turn || 0); return [dx * c - dz * t, dx * t + dz * c]; };
const turns = new WeakMap(), local2 = (o) => { let t = turns.get(o); if (!t || t[2] !== o.turn) turns.set(o, (t = [Math.cos(o.turn || 0), Math.sin(o.turn || 0), o.turn])); return t; };
const inside = (o, x, z) => { const [c, s] = local2(o), dx = x - o.x, dz = z - o.z, u = dx * c - dz * s, v = dx * s + dz * c; if (!o.slab) return [u, v]; const q = unbend(o.slab.k, u, v); q[1] -= MID; return q; };
export const away = (o, x, z) => { const [u, v] = inside(o, x, z); return Math.hypot(Math.max(0, Math.abs(u) - o.w), Math.max(0, Math.abs(v) - o.d)); };
// How high the ground lies on a slab, or beside it: over its edges, and over what nobody dug, in lumps, and under it where somebody did. lap: how much it covers, room: how many squares it is to
// what was dug.
function over(o, x, z) {
  const { slab: s } = o, [u, v] = inside(o, x, z), U = cl(u, -o.w, o.w), V = cl(v, -o.d, o.d), [a, b] = cellAt(U, V + MID), X = cl(a, 0, COLS - 1.001), Z = cl(b, 0, ROWS - 1.001), i = Math.floor(X), j = Math.floor(Z), f = X - i, g = Z - j, n = (p, q) => s.near[q * COLS + p], out = Math.hypot(u - U, v - V), room = Math.min(9, (n(i, j) * (1 - f) + n(i + 1, j) * f) * (1 - g) + (n(i, j + 1) * (1 - f) + n(i + 1, j + 1) * f) * g + Math.hypot(a - X, b - Z)) + 30 * out;
  const from = Math.max(0.9, 1.7 + 1.5 * n3(x * 1.1, z * 1.1, s.id % 23, 6) + 0.5 * n3(x * 4, z * 4, s.id % 23, 2)), lap = sm(from, from + 1.2, room), lane = onLane(s.lanes, u, v + MID), top = floorAt(s, U, V + MID) + SKIN, bump = 0.03 + sm(from, from + 5, room) * (0.1 + 0.17 * n3(x * 0.9, z * 0.9, s.id % 19, 3) + 0.05 * n3(x * 3, z * 3, 4, s.id % 13)), y = top + bump, low = top - 0.03; return { y: (lane < 0.32 ? low + (y - low) * sm(0.09, 0.32, lane) : y) * lap + (top - 0.42) * (1 - lap), lap, room, seam: sm(from + 5, from + 0.5, room), out };
}
const inLake = (o, x, z) => { const [u, v] = local(o, x, z), a = Math.atan2(v / o.rz, u / o.rx); return Math.hypot(u / o.rx, v / o.rz) / (1 + (o.even ? 0 : 0.07 * Math.sin(3 * a + o.x) + 0.05 * Math.sin(5 * a + o.z))); };      // 1 at the shore
// No nearer than this, which is quicker to say than how far it is.
const spans = new WeakMap(), least = (o, x, z) => { let r = spans.get(o); if (r === undefined) spans.set(o, (r = Math.hypot(o.w, o.d) + (o.slab ? 1.7 : 0))); return Math.hypot(x - o.x, z - o.z) - r; };
export const clear = (land, x, z) => { let best = 99; for (const o of land.spots) if (least(o, x, z) < best) best = Math.min(best, away(o, x, z)); return best; };

// How high the land is by itself, before anything is done to it: what stands near, and mountains where nothing does.
function lie(land, x, z, near = clear(land, x, z)) {
  let sum = 0, all = 0; for (const o of land.pads) { const q = (x - o.x) ** 2 + (z - o.z) ** 2 + 6, w = 1 / (q * Math.sqrt(q)); sum += o.y * w; all += w; }
  const wild = sm(1.5, 5.5, near) * land.wild * (0.55 + 0.75 * n3(x * 0.16, z * 0.16, land.seed % 97, 3)); return (all ? sum / all : 0) + Math.max(-0.4, wild) + 0.35 * n3(x * 0.3, z * 0.3, land.seed % 89, 5);
}
// The land breaks in blocks: which one a place is in, and which is the next.
function blocks(land, x, z, keep) {
  const u = x / CELL + 0.35 * n3(x * 0.5, z * 0.5, 4, 1), v = z / CELL + 0.35 * n3(x * 0.5, z * 0.5, 9, 1), X = Math.floor(u), Z = Math.floor(v); let a = null, b = null; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const cx = X + i + 0.5 + 0.8 * (hs(X + i, Z + j, 3) - 0.5), cz = Z + j + 0.5 + 0.8 * (hs(X + i, Z + j, 7) - 0.5), d = Math.hypot(u - cx, v - cz), c = { d, cx, cz, i: X + i, j: Z + j }; if (!a || d < a.d) { b = a; a = c; } else if (!b || d < b.d) b = c; }
  const high = (c) => { const key = c.i * 4096 + c.j; let h = keep.get(key); if (h === undefined) { const px = c.cx * CELL, pz = c.cz * CELL; h = lie(land, px, pz) + 0.7 * (hs(c.i, c.j, 11) - 0.45); for (const m of land.mesas) { const d = away(m, px, pz); if (d < 1.1) h = Math.max(h, m.y + 0.5 * hs(c.i, c.j, 13) - d * 0.4); } keep.set(key, h); } return h; };
  const h1 = high(a), h2 = high(b), e = b.d - a.d; return { y: h1 + (h2 - h1) * 0.5 * (1 - sm(0, 0.36, e)), e, id: hs(a.i, a.j, 17), drop: Math.abs(h1 - h2) };
}
// The nearest place on a road or a brook: how far off it is, how high it is there, how far along. Null where it is farther off than `most`. Eight pieces of a way at a time are passed over where
// they are too far away.
const lots = new WeakMap(), lotsOf = (pts) => { let out = lots.get(pts); if (!out) { out = []; for (let a = 1; a < pts.length; a += 8) { const list = pts.slice(a - 1, a + 8), xs = list.map((p) => p[0]), zs = list.map((p) => p[2]); out.push([a, Math.min(a + 8, pts.length), Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]); } lots.set(pts, out); } return out; };
export function onWay({ pts }, x, z, most = 1e9) {
  let off = most * most, k0 = 0, t0 = 0; for (const [a, b, x0, x1, z0, z1] of lotsOf(pts)) { const ex = Math.max(0, x0 - x, x - x1), ez = Math.max(0, z0 - z, z - z1); if (ex * ex + ez * ez >= off) continue; for (let k = a; k < b; k++) { const p = pts[k - 1], q = pts[k], dx = q[0] - p[0], dz = q[2] - p[2], t = cl(((x - p[0]) * dx + (z - p[2]) * dz) / (dx * dx + dz * dz || 1e-9)), ux = x - p[0] - t * dx, uz = z - p[2] - t * dz, d = ux * ux + uz * uz; if (d < off) { off = d; k0 = k; t0 = t; } } }
  if (!k0) return null; const p = pts[k0 - 1], q = pts[k0], L = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1e-9; return { off: Math.sqrt(off), y: p[1] + t0 * (q[1] - p[1]), at: (p[4] || 0) + t0 * L, air: p[3] && q[3], steep: Math.abs(q[1] - p[1]) / L };
}

// { y, slab: what `over` says or null, seam: how much of the clay of the slab beside it is smeared into it, and tone: its colour, wet: 0 to 1, hot, road: { off, at, steep, wide, kind } or null, free, crack, id, past, fall, out }   past: how far over the edge of the table. keep: a Map, for one lump of clay
export function ground(land, x, z, keep = new Map(), roads = true) {
  const free = clear(land, x, z), b = blocks(land, x, z, keep), soft = lie(land, x, z, free); let y = soft + (b.y - soft) * land.block, wet = 0, hot = false, road = null, shore = 9, bank = -9;
  for (const m of land.mesas) if (away(m, x, z) < 1.4) y = Math.max(y, soft + (b.y - soft)); y += 0.05 * n3(x * 1.6, z * 1.6, 3, 8);
  // No hill stands in front of what is open to the front.
  for (const f of land.fronts) { const [u, v] = local(f, x, z); const far = f.far || 5; if (v < -0.2 || v > far) continue; const k = sm(f.w + 1.6 + v * 0.25, f.w + 0.4 + v * 0.1, Math.abs(u)) * sm(far, far * 0.7, v); if (k > 0) y += (Math.min(y, f.y + 0.05 + 0.03 * v) - y) * k; }
  for (const o of land.lakes) { if (Math.hypot(x - o.x, z - o.z) > 1.9 * Math.max(o.rx, o.rz)) continue; const e = inLake(o, x, z), m = Math.min(o.rx, o.rz); if (e > 1.6) continue; const far = (e - 1) * m; if (far < 1.2) y += (Math.max(o.y + 0.16, Math.min(y, o.y + 0.3 + 0.5 * Math.max(0, far))) - y) * sm(1.2, 0.5, far); if (far < 0.35) y += (o.y - 0.75 * sm(0.25, -0.7, far) + 0.1 * sm(-0.1, 0.3, far) - y) * sm(0.35, 0.05, far); shore = Math.min(shore, far); if (far > 0.04 && far < 0.95) bank = Math.max(bank, o.y + 0.1); if (far < 0.02) { wet = 1; hot = o.kind === 'lava'; } }
  let slab = null, seam = 0, tone = 0; if (free < 1.3) { let sum = 0, all = 0, tight = 9; for (const o of land.spots) { if (least(o, x, z) > 1.3) continue; const d = away(o, x, z); if (d < 1.3) { const w = 1 / (d + 0.02) ** 3; let at = o.y; if (o.slab) { const q = over(o, x, z); at = q.y + 0.035; if (!slab || d < slab.d) slab = { ...q, d }; if (q.seam > seam) { seam = q.seam; tone = o.slab.wall; } } sum += at * w; all += w; tight = Math.min(tight, o.hug ? d * 2.6 : d); } } const k = sm(1.25, 0.3, tight + 0.18 * n3(x * 1.2, z * 1.2, 2, 6)), flat = sum / all - 0.035; y += (flat - y) * (free < 0.04 ? 1 : k); if (free < 0.3) wet = 0; }
  let level = 0, much = 0, most = 0; if (roads) for (const w of land.ways) {
    const water = w.kind === 'brook', steps = w.kind === 'steps', wide = water ? STREAM : w.wide || ROAD, o = onWay(w, x, z, wide + 1.5); if (!o) continue; if (o.air) continue; if (free < 0.02 && !water) continue;
    const k = sm(wide + (water ? 1.1 : 0.85), wide + 0.04, o.off + 0.1 * n3(x * 1.7, z * 1.7, 5, 4)); if (water) { const b = sm(0.05, 0.4, free); if (!b) continue; y += (o.y - y) * k * b; if (o.off < wide + 0.12) { y -= 0.24 * b * sm(wide + 0.12, wide - 0.25, o.off); if (o.off < wide) { wet = 1; hot = !!w.hot; } } shore = Math.min(shore, o.off - wide); }
    else if (steps) { if (o.off < wide + 0.5) y = Math.min(y, o.y - 0.1 + 0.9 * Math.max(0, o.off - wide)); } else { const tread = o.steep > 0.24 ? Math.floor(o.y / 0.11) * 0.11 + 0.11 * sm(0.75, 1, o.y / 0.11 - Math.floor(o.y / 0.11)) : o.y, m = 1 / (o.off + 0.05) ** 3; level += (o.off < wide + 0.05 ? tread : o.y) * m; much += m; most = Math.max(most, k); if (o.off < wide + 0.12 && !(road && road.off < o.off)) { road = { ...o, wide, kind: w.kind }; wet = 0; } }
  }
  if (much) y += (level / much - y) * most;      // where two roads meet they are as high as each other
  if (free > 0.3) y = Math.max(y, bank); let past = free - land.margin; for (const o of land.lakes) past = Math.min(past, (inLake(o, x, z) - 1) * Math.min(o.rx, o.rz) - 1.3); for (const o of land.belts) { const dx = o.x1 - o.x0, dz = o.z1 - o.z0, t = cl(((x - o.x0) * dx + (z - o.z0) * dz) / (dx * dx + dz * dz || 1)); past = Math.min(past, Math.hypot(x - o.x0 - t * dx, z - o.z0 - t * dz) - o.r + 1); } if (past > -3) for (const w of land.ways) { const o = onWay(w, x, z, 6); if (o) past = Math.min(past, o.off - 1.3); }
  past += 0.7 * n3(x * 0.2, z * 0.2, 9, 5) + 0.15 * n3(x * 0.9, z * 0.9, 9, 5); const sole = -SOLE, lean = 0.9 + 0.22 * (y + SOLE), fall = cl(past / lean); y += (sole - y) * sm(0, 1, fall); if (fall > 0.15) wet = 0;
  return { y: Math.max(sole, y), slab, seam, tone, fall, past: past - lean, out: fall >= 1, wet, hot, road, free, shore, bank, id: b.id, crack: sm(0, 0.1, b.e) };
}
// What grows on it or lies about, for whoever has the models: [{ kind, x, y, z, turn, scale, hue }]. Nothing grows on a road, or in front of the treasure room.
export function growth(land, { x0, x1, z0, z1 }) {
  const out = [], many = Math.min(1100, Math.round((x1 - x0) * (z1 - z0) * 0.34)); let seed = (Math.abs(land.seed | 0) % 2147483000) + 17; const r = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }, keep = new Map(); for (let k = 0; k < 5; k++) r();
  for (let k = 0; k < many * 3 && out.length < many; k++) {
    const x = x0 + (x1 - x0) * r(), z = z0 + (z1 - z0) * r(), pick = r(), turn = r() * 6.28, size = r(), hue = r(), thick = 0.5 + 0.9 * n3(x * 0.17, z * 0.17, 5, 2); if (land.room && z > land.room.z && Math.abs(x) < land.room.w + 1) continue; const g = ground(land, x, z, keep); if (g.fall > 0.05 || g.wet || g.road || g.shore < 0.35) continue;
    const tale = growsAt(land, x, z, r()), list = Object.entries(tale.grow || land.country.grow), all = list.reduce((a, q) => a + q[1], 0); let t = pick * all, kind = list[0][0]; for (const [name, w] of list) { t -= w; if (t <= 0) { kind = name; break; } } const big = /tree|pillar|horns|spikes/.test(kind); const on = g.slab && g.free < 0.35; if (on ? big || g.slab.room < 4.5 || hue > 0.6 : g.free < (big ? 0.6 : 0.35) || (big && hue > thick)) continue;
    const e = 0.22, steep = Math.hypot(ground(land, x + e, z, keep).y - ground(land, x - e, z, keep).y, ground(land, x, z + e, keep).y - ground(land, x, z - e, keep).y) / (2 * e); if (steep > (big ? 0.5 : 0.8)) continue;
    // Nothing tall hides what is behind it.
    if (big && land.fronts.some((f) => { const [u, v] = local(f, x, z); return v > 0 && v < 4 && Math.abs(u) < f.w; })) continue; if (out.some((o) => Math.hypot(o.x - x, o.z - z) < (big && /tree|pillar|horns|spikes/.test(o.kind) ? 0.78 : 0.42))) continue; out.push({ kind, x, y: g.y, z, turn, scale: 0.8 + 0.6 * size, hue, leaves: tale.leaves === undefined ? land.country.leaves : tale.leaves, crown: tale.crown || land.country.crown });
  } return out;
}
