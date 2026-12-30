// How the treasure room of a class looks (halls/): the clay of its seats, its steps and its floor. What was won changes the building, and what lies on the floor, never whose it is.
import { Color } from 'three';
import { hallOf } from '../halls/index.js';
import { fr, hs, n3, sm, vor } from '../relief.js';

export const GOLD = 0xd9a62e, BOW = [0xd8323c, 0xee7a26, 0xf4c22c, 0x5fb545, 0x22a79a, 0x2f7fd6, 0x5a4fc4, 0xb046b4];
export function looksOf(p) { const h = hallOf(p.who), { wall, trim, metal, floor, statue, glow } = h; return { hall: h, wall: new Color(wall), trim: new Color(trim), metal, tone: floor.tones.map((c) => new Color(c)), inlay: floor.metal, ground: GROUND[floor.ground], statue, glow }; }
// What is laid in the floor. Each gives the tone of the clay there and how high it stands.
export const GROUND = {
  earth: (x, z) => { const v = vor(x / 0.42, z / 0.36, 5), e = sm(0, 0.12, v.e ?? 0.2); return { t: v.id > 0.5 ? 0 : 1, k: 0.7 + 0.3 * e + 0.12 * (v.id - 0.5), h: 0.014 * e }; },
  grid: (x, z) => { const q = 0.32, a = fr(x / q), b = fr(z / q), j = Math.min(a, 1 - a, b, 1 - b) * q, i = Math.floor(x / q), l = Math.floor(z / q), pit = hs(i, l, 3) < 0.16, r = Math.max(Math.abs(a - 0.5), Math.abs(b - 0.5)); return { t: (i + l) & 1, k: j < 0.012 ? 0.75 : pit && r < 0.3 ? 0.62 : 1, h: j < 0.012 ? 0 : pit && r < 0.3 ? 0.002 : 0.01, metal: pit && r > 0.3 && r < 0.36 }; },
  ripple: (x, z, D) => { const w = Math.sin(D * 17 + 1.6 * n3(x * 1.1, z * 1.1, 2, 3)); return { t: w > 0 ? 0 : 1, k: 0.94 + 0.06 * w, h: 0.007 * (1 + w) }; },
  cross: (x, z, D, t) => { const ray = Math.abs(fr(t * 8) - 0.5) * 2 * D, r = fr(D / 0.62); return { t: ray < 0.2 ? 1 : 0, k: r < 0.03 ? 0.75 : 1, h: 0.008, metal: (ray > 0.2 && ray < 0.235) || (r > 0.94) }; },
  checker: (x, z) => { const q = 0.27, a = (x + z) / q / 1.414, b = (x - z) / q / 1.414, j = Math.min(fr(a), 1 - fr(a), fr(b), 1 - fr(b)); return { t: (Math.floor(a) + Math.floor(b)) & 1, k: j < 0.05 ? 0.7 : 1, h: 0.008 * sm(0.02, 0.08, j) }; },
  stars: (x, z, D, t) => { const r = fr(D / 0.8), i = Math.floor(x / 0.34), j = Math.floor(z / 0.34), u = x / 0.34 - i - 0.3 - 0.4 * hs(i, j, 1), v = z / 0.34 - j - 0.3 - 0.4 * hs(i, j, 2), a = Math.atan2(v, u), s = Math.hypot(u, v) < (0.045 + 0.09 * hs(i, j, 5)) * (1 + 0.55 * Math.cos(5 * a)); return { t: Math.floor(D / 0.8) & 1, k: 1, h: s ? 0.012 : 0.006, metal: s || r < 0.03 || (r < 0.12 && fr(t * 48) < 0.12) }; },
  sun: (x, z, D, t) => { const ray = fr(t * 24), w = Math.abs(ray - 0.5) * 2, on = w < 0.62 - 0.2 * Math.sin(D * 3); return { t: on ? 0 : 1, k: 1, h: 0.008, metal: Math.abs(w - (0.62 - 0.2 * Math.sin(D * 3))) < 0.05 && D > 0.8 }; },
  // The rings of a pool that a drop fell in, raked in sand.
  rings: (x, z, D) => { const f = fr(D / 0.24), q = Math.min(f, 1 - f); return { t: Math.floor(D / 0.24) & 1, k: 0.86 + 0.14 * sm(0, 0.2, q), h: 0.014 * sm(0, 0.25, q) }; },
  // The rings of a tree, which are never quite round.
  growth: (x, z, D) => { const r = D * (1 + 0.05 * n3(x * 0.8, z * 0.8, 3, 2)) + 0.05 * n3(x * 1.7, z * 1.7, 1, 4), w = 0.13 + 0.07 * n3(Math.floor(r / 0.16) * 3.7, 1, 1, 1), f = fr(r / 0.16); return { t: f < 0.28 ? 1 : 0, k: 0.95 + 0.5 * w * f, h: f < 0.28 ? 0.002 : 0.01 }; },
  // Mats of straw, two squares long, with a dark hem.
  mats: (x, z) => { const q = 0.72, b = Math.floor(z / q), a = x / q + (b & 1), i = Math.floor(a / 2), u = Math.min(fr(a / 2), 1 - fr(a / 2)) * 2 * q, v = Math.min(fr(z / q), 1 - fr(z / q)) * q; return { t: (i + b) & 1, k: 0.95 + 0.05 * Math.sin(x * 70), h: 0.01 * sm(0, 0.03, Math.min(u, v)), metal: v < 0.05 }; },
  planks: (x, z) => { const q = 0.34, i = Math.floor(x / q), v = z / 1.7 + hs(i, 3, 1), j = Math.min(Math.min(fr(x / q), 1 - fr(x / q)) * q, Math.min(fr(v), 1 - fr(v)) * 1.7); return { t: hs(i, Math.floor(v), 7) > 0.5 ? 1 : 0, k: (0.93 + 0.07 * n3(x * 5, z * 0.7, i, 2)) * (j < 0.016 ? 0.7 : 1), h: 0.012 * sm(0.008, 0.035, j) }; },
};
