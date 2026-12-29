// The hill the finished dungeon stands on, as on the table of a model railway: a terrace for each row of its sections, one behind and above the other, with broken rock
// between them and grass on what is level. A brook comes down one side of it. How high the clay is at any place, and what grows there. No three.js here.
import { cl, hs, n3, sm, vor } from './relief.js';

export const RADIUS = 62, TERRACE = 9.4, RISE = 4.5, BASE = 1.5, SOLE = 0.55;      // how far away the middle of the curve is, from one terrace to the next, and how much higher it is; how far down the hill goes in front; how thick it is below that
const FOOT = 1.75, SLOPE = 2.1, WATER = 0.16, FALLS = 0.4;      // FALLS: where in a cliff's width the brook comes down
// Where a place is: s along the terraces, w up the hill from the front row.
export const along = (x, z) => { const a = Math.atan2(x, RADIUS - z), r = Math.hypot(x, RADIUS - z); return [a * RADIUS, r - RADIUS]; };
export const place = (s, w) => { const a = s / RADIUS, r = RADIUS + w; return [r * Math.sin(a), RADIUS - r * Math.cos(a)]; };

// How far a place is from the nearest thing that stands on the hill.
export function clear(land, x, z) { let best = 9; for (const { x: a, z: b, turn, w, d } of land.spots) { const dx = x - a, dz = z - b; if (Math.abs(dx) > 9 || Math.abs(dz) > 9) continue; const c = Math.cos(turn), t = Math.sin(turn), u = Math.max(0, Math.abs(dx * c - dz * t) - w), v = Math.max(0, Math.abs(dx * t + dz * c) - d); best = Math.min(best, Math.hypot(u, v)); } return best; }
// The brook rises in a spring at the back, falls from terrace to terrace, and ends in a pond at the front. Where its middle is, its two pools, and how wide it is.
export const brook = (land, w) => land.side - 3.3 - 1.3 * (land.rows - 1) + 0.35 * Math.sin(w * 0.55 + land.seed % 7);
export const pools = (land) => [{ w: (land.rows - 1) * TERRACE + 1.4, r: 1.15 }, { w: -land.front + 2.5, r: 1.35 }];
export const HALF_BROOK = 0.62; const stream = (w) => 1 + 0.5 * sm(-3.2, -4.4, w);
export function broad(land, w) { const [a, b] = pools(land), pool = ({ w: c, r }) => Math.sqrt(Math.max(0, r * r - (w - c) ** 2)); return Math.max(w <= a.w && w >= b.w ? HALF_BROOK * stream(w) : 0, pool(a), pool(b)); }
// How far a place is from the middle of it, where HALF_BROOK is its edge.
export function off(land, s, w) { const [a, b] = pools(land), d = s - brook(land, w), pool = ({ w: c, r }) => (Math.hypot(s - brook(land, c), w - c) * HALF_BROOK) / r; return Math.min(w <= a.w && w >= b.w ? Math.abs(d) / stream(w) : 9, pool(a), pool(b)); }

// { y, steep: 0 to 1 how much of a cliff it is, moss, wet, ridge, crack, out }   out: past the edge of the hill
export function ground(land, x, z) {
  const [s, w] = along(x, z), bed = -land.base, far = off(land, s, w), warp = FALLS + (0.5 + 0.5 * n3(s * 0.33, w * 0.1, 3, 2) - FALLS) * sm(1, 1.7, far); let y = bed, cliff = 0;
  for (let r = 0; r < land.rows; r++) { const t = cl((w - (r * TERRACE - FOOT - SLOPE + 0.75 * warp)) / (SLOPE - 0.75 * warp)), h = r ? RISE : land.base; y += h * Math.pow(sm(0, 1, t), 0.9); cliff = Math.max(cliff, 4 * t * (1 - t)); }
  // The edge of it all, round at the corners and never quite straight.
  const mid = (land.back - land.front) / 2, deep = (land.back + land.front) / 2, rc = 3.2, wob = 0.5 * n3(s * 0.22, w * 0.22, 9, 5), qx = Math.abs(s) - (land.side - rc), qz = Math.abs(w - mid) - (deep - rc), edge = Math.hypot(Math.max(0, qx), Math.max(0, qz)) + Math.min(0, Math.max(qx, qz)) - rc + wob, sole = bed - SOLE, lean = 0.9 + 0.3 * (y - sole), fall = cl((edge + lean) / (lean + 0.2));
  const free = clear(land, x, z), apart = sm(0.05, 0.7, free), v = vor(s * 0.72 + 0.3 * n3(s, w, 2, 1), w * 0.9 + 0.12 * y, 11), k = Math.floor(v.id * 991), crack = sm(0, 0.09, v.e), ridge = 1 - 2 * Math.abs(n3(s * 0.8, w * 0.8, 5, 4)), rough = Math.max(cliff, 4 * fall * (1 - fall)) * apart;
  y = y + (sole - y) * sm(0, 1, fall); const wet = sm(0.62, 0.42, far) * (1 - sm(0.2, 0.6, fall)), dry = 1 - sm(0.95, 0.55, far);
  let d = rough * dry * (0.75 * (v.id - 0.55) + 0.7 * ((hs(k, 2) - 0.5) * v.dx + (hs(k, 5) - 0.5) * v.dy) + 0.2 * ridge - 0.14 * (1 - crack)) + apart * dry * (1 - cliff) * (0.09 * n3(s * 0.5, w * 0.5, 7, 3) + 0.03 * n3(s * 2.2, w * 2.2, 4, 3));
  // Layers run through all of the rock.
  if (rough > 0.05 && dry > 0.5) { const q = (y + d) / 0.23, i = Math.floor(q), f = q - i; d += 0.5 * rough * 0.23 * (i + sm(0.25, 0.85, f) - q); }
  const room = land.room && Math.abs(s) < land.room.w + 0.4 && w < 0.5 && w > -land.room.d - 0.6; if (room) d = Math.min(0, d) - 0.03;
  y = Math.max(sole, y + d - 0.012 - WATER * 1.6 * sm(1.05, 0.5, far) * (1 - fall)); return { y, cliff: Math.max(cliff, fall > 0.02 ? 1 : 0), fall, past: edge - 0.2, wet, ridge: 0.6 * ridge + 0.4 * (2 * v.id - 1), crack: 1 - (1 - crack) * rough, out: fall >= 1, s, w, free };
}
// How high the water stands there.
export function water(land, x, z) { const [, w] = along(x, z), long = SLOPE - 0.75 * FALLS; let y = -land.base; for (let r = 0; r < land.rows; r++) y += (r ? RISE : land.base) * Math.pow(sm(0, 1, cl((w - (r * TERRACE - FOOT - long)) / long)), 0.9); return y - WATER * 0.55; }

// What grows on it, for whoever has the models: [{ kind, x, y, z, turn, scale }]. Nothing grows in front of the treasure room.
export function growth(land) {
  const out = [], many = Math.round(land.side * (land.back + land.front) * 0.3); let seed = (Math.abs(land.seed | 0) % 2147483000) + 17; const r = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; for (let k = 0; k < 5; k++) r();
  const flat = (x, z, wide) => { const g = ground(land, x, z); if (g.out || g.cliff > 0.02 || g.wet > 0 || g.free < wide || off(land, g.s, g.w) < 0.8 + wide * 0.4) return null; return g; };
  for (let k = 0; k < many * 5 && out.length < many; k++) { const s = (r() * 2 - 1) * land.side, w = -land.front + r() * (land.front + land.back), [x, z] = place(s, w), q = r(), kind = q < 0.4 ? 'tree' : q < 0.52 ? 'stone' : q < 0.6 ? 'bush' : 'flower', wide = kind === 'tree' ? 0.75 : 0.3; if (w < 0 && Math.abs(s) < (land.room?.w || 5) + 2.2 && kind !== 'flower') continue; if (w < 0 && Math.abs(s) < (land.room?.w || 0) + 1) continue; const g = flat(x, z, wide); if (!g || out.some((o) => Math.hypot(o.x - x, o.z - z) < (kind === 'tree' && o.kind === 'tree' ? 1.15 : 0.45))) continue; out.push({ kind, x, y: g.y, z, turn: r() * 6.28, scale: (kind === 'tree' ? 1.25 : 1) * (0.8 + 0.6 * r()), hue: r() }); }
  return out;
}
