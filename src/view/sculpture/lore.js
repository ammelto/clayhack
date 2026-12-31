// What the sculptors made of a game on the land between its levels, each game another way: a village on the road by every level the hero went through, with houses nobody else has (models/form/bespoke.js), its fields
// and its orchard; a row of standing stones, one for each creature that was slain there for the first time, the great ones taller; what was carried off, stacked in rows behind a fence; and a broken wall among
// dead trees for each time it nearly ended there. The more happened on a level, the more people have come to live by it.
//
// Things are set out as a potter sets out a tray: in rows, at even distances, along something, with room left between one group and the next. It comes from the game's own number, from where the levels are and from
// the deeds, all of which are in a link already (game/deeds.js). It is worked out once, when the sculpture is laid out (layout.js), and never asks for a number that anything else is made from. Plain numbers only.
import { ROLES, nameOf, reachOf } from '../../models/form/bespoke.js';
import { BITS } from '../diorama.js';
import { HOLDS, SIZES } from '../holds.js';
import { SQUARE } from './measures.js';
import { clear, ground, landBy } from './land.js';
import { whoseAt } from './scenes.js';

const FINE = 0.04, HOUSE = 0.25, HALL = 0.42, BIG = 5, MORE = 1.7;      // how far out they go here, in units of the sculpture, and how many times as large as they were modelled they are, in squares: larger than on a slab, for they are seen from farther off. MORE: the same for the rest
const GREAT = /[DLV&PHTJ@A;]/;      // whose letters are those of creatures one tells of
const CROPS = [{ what: 'bush', every: 0.23, k: 1.25 }, { what: 'flowers', every: 0.2, k: 1.4 }, { what: 'reeds', every: 0.2, k: 1.15 }, { what: 'tree', every: 0.36, k: 1.6 }], BARE = [{ what: 'boulders', every: 0.28, k: 1.1 }, { what: 'needles', every: 0.34, k: 1.1 }];
const STORED = { weapon: 'barrels', armor: 'barrels', potion: 'pots', scroll: 'urn', spellbook: 'urn', coin: 'gold-heap', gem: 'crystals', ring: 'gold-heap', amulet: 'gold-heap', food: 'barrels', tool: 'pots', wand: 'crystals' };
const dice = (n) => { let s = (Math.abs(Math.floor(n)) % 2147483000) + 41; const r = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; for (let k = 0; k < 4; k++) r(); return r; };

// places: [{ x, z, r, kind, firsts: [{ letter }], scars: [how], taken: [what] }], the levels and what happened there. land: as land.js has it, with its roads.
//   Lore { things: [{ own or what, x, z, turn, k, r, kind }], fields: [{ x, z, turn, w, d }] }      own: the name of a building. what: one of BITS. k: how much larger than most. r: how far out it goes
export function loreOf(land, places) {
  const things = [], fields = [], keep = new Map(), seed = land.seed % 9973, roads = land.ways.filter((w) => w.kind === 'road' && w.pts.length > 3);
  // The land near the level that is being seen to, and what is known of it by now: asked for in steps of a finger's breadth, and only of what might do.
  let here = land, known = new Map(); const at = (x, z) => { const i = Math.round(x / FINE), j = Math.round(z / FINE), key = i * 65536 + j; let g = known.get(key); if (!g) known.set(key, (g = ground(here, i * FINE, j * FINE, keep))); return g; }, front = (x, z) => land.room && z > land.room.z - 0.2 && Math.abs(x) < land.room.w + 0.9;
  // Whether something that goes out so far can stand there: on dry level ground, clear of the roads, the levels and all the rest.
  const free = (x, z, r) => { if (front(x, z) || clear(here, x, z) < r + 0.06) return false; const g = at(x, z); return !(g.wet || g.fall > 0.02 || g.shore < r + 0.1 || (g.road && g.road.off < g.road.wide + r)) && !things.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + r); };      // the same, more quickly: only by its middle
  const fits = (x, z, r, steep = 0.4) => {
    if (front(x, z) || things.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + r + 0.015)) return false; if (clear(here, x, z) < r + 0.06) return false; const g = at(x, z); if (g.wet || g.fall > 0.02 || g.free < r + 0.06 || g.shore < r + 0.1 || (g.road && g.road.off < g.road.wide + r)) return false;
    let low = g.y, high = g.y; for (const [a, b] of [[r, 0], [-r, 0], [0, r], [0, -r]]) { const y = at(x + a, z + b).y; low = Math.min(low, y); high = Math.max(high, y); } return high - low < 2 * r * steep;
  };
  const rough = (x, z, r) => { const ys = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => at(x + a * r * 0.8, z + b * r * 0.8).y); return Math.max(...ys) - Math.min(...ys) > 0.9 * r; };
  const put = (o, steep) => fits(o.x, o.z, o.r, steep) && things.push(o), bit = (what, x, z, turn, k, kind, steep = 0.8) => put({ what, x, z, turn, k, kind, r: BITS[what][1] * k * SQUARE * 0.8 }, steep), inField = (x, z, r) => fields.some((f) => { const c = Math.cos(f.turn), s = Math.sin(f.turn), dx = x - f.x, dz = z - f.z; return Math.abs(dx * c - dz * s) < f.w + r && Math.abs(dx * s + dz * c) < f.d + r; });
  places.forEach((place, n) => {
    const far = place.r + 7; here = landBy(land, place.x - far, place.z - far, 2 * far, 2 * far); known = new Map();
    const r = dice(seed * 61 + n * 7919 + 5), { kind } = place, deeds = place.firsts.length + place.scars.length + Math.min(6, place.taken.length / 2), want = Math.min(14, 4 + Math.round(deeds * 1.2));
    // The village stands where a road that goes by has the most room on both sides.
    let best = null; for (const w of roads) for (let i = 3; i < w.pts.length - 3; i += 4) { const [x, , z, air] = w.pts[i], far = Math.hypot(x - place.x, z - place.z); if (air || far > place.r + 4.5 || things.some((o) => o.own && Math.hypot(o.x - x, o.z - z) < 2)) continue; const a = w.pts[i - 2], b = w.pts[i + 2], turn = Math.atan2(b[0] - a[0], b[2] - a[2]); const luck = 2 * r() - 0.8 * Math.max(0, far - place.r); if (best && 12 + luck <= best.score) continue; let room = 0; for (const s of [-1, 1]) for (const v of [-0.7, 0, 0.7]) for (const u of [0.55, 0.95]) if (free(x + s * u * Math.cos(turn) + v * Math.sin(turn), z - s * u * Math.sin(turn) + v * Math.cos(turn), HOUSE)) room++; const score = room + luck; if (room > 3 && (!best || score > best.score)) best = { w, i, x, z, turn, score }; }
    if (best) {
      const { pts } = best.w, line = []; let gone = 0; for (let i = best.i; i < pts.length - 1 && gone < 3.2; i++) { line.push([pts[i], pts[i + 1], gone]); gone += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][2] - pts[i][2]); } gone = 0; for (let i = best.i; i > 0 && gone < 3.2; i--) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][2] - pts[i - 1][2]); gone += l; line.push([pts[i - 1], pts[i], -gone]); }
      const along = (s) => { const q = line.find(([a, b, from]) => s >= from && s <= from + Math.hypot(b[0] - a[0], b[2] - a[2])); if (!q) return null; const [a, b, from] = q, l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, t = (s - from) / l; return { x: a[0] + (b[0] - a[0]) * t, z: a[2] + (b[2] - a[2]) * t, dx: (b[0] - a[0]) / l, dz: (b[2] - a[2]) / l, air: a[3] || b[3] }; };
      // side: which side of the road, off: how far from its middle. Everything there looks at the road.
      const by = (s, side, off, f) => { const p = along(s); return p && !p.air ? f(p.x + side * p.dz * off, p.z - side * p.dx * off, Math.atan2(-side * p.dz, side * p.dx)) : false; }, wide = best.w.wide || 0.24, who = whoseAt(land, best.x, best.z), own = (role) => (role === 'hall' && who ? HOLDS[who].great : nameOf(who || kind, seed, role)), size = (role) => (role === 'hall' && who ? SIZES[own(role)][0] : reachOf(own(role))) , big = (role) => (role === 'hall' ? HALL / SQUARE / size(role) : BIG), out = (role) => size(role) * big(role) * SQUARE;
      const home = (role, s, side, more = 0) => by(s, side, wide + 0.04 + out(role) + more, (x, z, turn) => put({ own: own(role), role, x, z, turn, k: big(role), kind, r: out(role), who }, 0.5));
      // The hall in the middle, across from it the well, and at one end the tower; and the houses go out from there on both sides.
      const main = r() < 0.5 ? -1 : 1, end = r() < 0.5 ? -1 : 1; home('hall', 0, main); by(0, -main, wide + 0.12, (x, z, turn) => put({ plot: 'well', x, z, turn, k: 2.2, kind, r: 0.11 }));
      // Each stands as far from the one before it as both need, on each of the four ways out from the middle.
      let built = 0; const rows = [[1, main, HALL + 0.03], [-1, main, HALL + 0.03], [1, -main, 0.2], [-1, -main, 0.2]].map(([e, side, from]) => ({ e, side, from, n: 0 }));
      for (let k = 0; k < 6; k++) for (const row of rows) { if (built >= want) break; const role = k === 2 && row.e === end && row.side === main ? 'tower' : ROLES[Math.floor(r() * 4)], o = out(role), s = row.from + o + 0.05 * r(); row.from = s + o + 0.03; if (home(role, row.e * s, row.side, 0.07 * r())) built++; }
      if (built >= 9) for (const { e, side } of rows) { const role = ROLES[Math.floor(r() * 4)]; home(role, e * (0.35 + 0.5 * r()), side, side === main ? 0.75 : 0.6); }      // a second row behind the first
      const step = 0.52;
      for (let k = -4; k <= 4; k++) by(k * step + step / 2, k % 2 ? 1 : -1, wide + 0.035, (x, z, turn) => bit('lamp', x, z, turn, 1.9, kind));
      // The fields behind the houses: rows of one thing, all as far apart, and a fence along two sides.
      const crop = CROPS[Math.floor(r() * CROPS.length)], other = CROPS[(CROPS.indexOf(crop) + 1 + Math.floor(r() * 3)) % CROPS.length]; let laid = 0; for (const [side, e, more] of [0, 0.6, 1.2].flatMap((q) => [[main, 1, q], [-main, -1, q], [-main, 1, q], [main, -1, q]])) {
        if (laid > 1 + (want > 8 ? 1 : 0)) break; const s0 = e * (0.5 + 1.4 * more + 0.3 * r()), w = 0.6 + 0.3 * r(), d = 0.42 + 0.2 * r(), p = along(s0); if (!p) continue; for (const off of [0.45, 0.95, 1.4, 1.8]) {
          const x = p.x + side * p.dz * (off + d), z = p.z - side * p.dx * (off + d), turn = Math.atan2(-side * p.dz, side * p.dx), c = Math.cos(turn), t = Math.sin(turn), spot = (u, v) => [x + u * c + v * t, z - u * t + v * c]; if (inField(x, z, Math.max(w, d)) || ![[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0]].every(([a, b]) => free(...spot(a * w, b * d), 0.07)) || things.some((o) => { const X = o.x - x, Z = o.z - z; return Math.abs(X * c - Z * t) < w + o.r && Math.abs(X * t + Z * c) < d + o.r; }) || (() => { const ys = [-1, 0, 1].flatMap((a) => [-1, 0, 1].map((b) => at(...spot(a * w, b * d)).y)); return Math.max(...ys) - Math.min(...ys) > 0.36; })()) continue;
          const q = place.bare ? BARE[laid % 2] : laid ? other : crop, rows = Math.max(2, Math.floor((2 * d - 0.06) / q.every)), many = Math.max(3, Math.floor((2 * w - 0.06) / q.every)); fields.push({ x, z, turn, w, d }); for (let i = 0; i < rows; i++) for (let j = 0; j < many; j++) if (r() > 0.06) { const [a, b] = spot((-0.5 + (j + 0.5) / many) * 2 * (w - 0.03), (-0.5 + (i + 0.5) / rows) * 2 * (d - 0.03)); bit(q.what, a, b, r() * 6.28, q.k * (0.92 + 0.16 * r()), kind); }
          for (let u = -w + 0.1; u <= w - 0.08; u += 0.2) { const [a, b] = spot(u, -d - 0.04); bit('fence', a, b, turn, 1.35, kind); } laid++; break;
        }
      }
    }
    // Round the level itself: where there is room for a whole group, the nearer the better.
    const group = (need, f) => { let to = null; for (let k = 0; k < 70; k++) { const a = r() * Math.PI * 2, off = place.r * (0.35 + 0.5 * Math.abs(Math.sin(a))) + need + 2.4 * r(), x = place.x + Math.sin(a) * off, z = place.z + Math.cos(a) * off; const score = off - (z > place.z ? 0.8 : 0); if ((to && score >= to.score) || clear(here, x, z) < need || inField(x, z, need) || !free(x, z, need * 0.9) || ![[1, 0], [-1, 0], [0, 1], [0, -1]].every(([u, v]) => free(x + u * need * 0.8, z + v * need * 0.8, 0.08)) || rough(x, z, need)) continue; to = { x, z, score }; } if (to) f(to.x, to.z); };
    // One stone for each of a kind that was slain here first, in a bow, and a brazier before them.
    const slain = place.firsts.slice(0, 13); if (slain.length) { const R = Math.max(0.36, slain.length * 0.1); group(R + 0.08, (x, z) => { slain.forEach(({ letter }, i) => { const a = Math.PI + ((i + 0.5) / slain.length - 0.5) * Math.PI * 1.15, big = GREAT.test(letter || ''); put({ plot: 'obelisk', x: x + Math.sin(a) * R, z: z + Math.cos(a) * R, turn: a, k: MORE * (big ? 1.7 : 1.1), kind, r: MORE * (big ? 0.062 : 0.045) }, 0.8); }); put({ plot: 'tomb', x, z, turn: 0, k: 2.1, kind, r: 0.14 }, 0.8); }); }
    // What was carried off, set out in rows by what it was.
    const had = place.taken.map((c) => STORED[c] || 'pots').sort().slice(0, 20); if (had.length > 1) { const many = Math.ceil(Math.sqrt(had.length * 1.6)), e = 0.17, w = (many * e) / 2, rows = Math.ceil(had.length / many), d = (rows * e) / 2; group(Math.max(w, d) + 0.1, (x, z) => { had.forEach((what, i) => bit(what, x - w + ((i % many) + 0.5) * e, z - d + (Math.floor(i / many) + 0.5) * e, 0.2 * (r() - 0.5), 1.15 * MORE, kind)); for (let u = -w; u <= w + 0.01; u += 0.2) bit('fence', x + u, z - d - 0.1, 0, 1.35, kind); }); }
    for (const how of place.scars.slice(0, 3)) group(0.42, (x, z) => { const turn = r() * 6.28; put({ plot: 'ruin', x, z, turn, k: MORE * (how === 'red' ? 1.6 : 1.2), kind, r: MORE * (how === 'red' ? 0.16 : 0.12) }, 0.9); const many = how === 'red' ? 6 : 4; for (let i = 0; i < many; i++) { const a = turn + (i / many) * 6.28, o = MORE * (how === 'red' ? 0.27 : 0.21); bit('needles', x + Math.sin(a) * o, z + Math.cos(a) * o, a, 1.05, kind); } });
  });
  return { things, fields };
}
