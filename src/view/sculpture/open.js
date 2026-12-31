// A floor of the finished dungeon that is part of the land: a slab, bent over the hill, with the clay around it smeared into its skin (land.js lays the ground over its edges), and what is left of
// a wall behind it. Also the walls round a deep room, in which such floors lie side by side. Like the floors of a tower (storey.js) they are cut in a worker, from plain numbers.
import { Color } from 'three';
import { KINDS } from '../../game/atlas.js';
import { SQUARE, tablet } from '../tablet.js';
import { Dough } from './dough.js';
import { wear } from './fights.js';
import { BACK, FRONT, HALF, HIGH, UNDER, cellOf, rockOf } from './layout.js';
import { PI, cl, fr, hs, n3, sm } from './relief.js';
import { PALER } from './press.js';
import { SHELLS } from './shells.js';
import { SKIN, bend, swayOf } from './slabs.js';
import { FINE, HOT, PALE, carve, layer, liquid, mossOf, pour, swellOf } from './storey.js';
import { faceOf } from './worked.js';

export function cutOpen(job, q = 0) {
  const fine = FINE[q], clay = new Dough(), slab = new Dough(), glaze = new Dough(), s = { ...job, rock: rockOf(job) }, { F, k, back, sky } = job, FL = F - UNDER, g = tablet(job.squares, job.theme, { n: fine.slab, tiles: fine.tiles, laid: layer(job), pale: PALER }), p = g.attributes.position, wet = liquid(job.squares, p), c = g.attributes.color, tone = new Color(), rock = new Color(job.ground.rock), top = new Color(job.ground.top), was = new Color();
  // The skin is pressed about where nobody dug, and takes the colours of the ground the farther it is from what was dug.
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = job.near[cellOf(x, z)], [X, Z] = bend(k, x, z), free = y > 0.05 ? sm(1.2, 4, n) : 0; let v = y; if (KINDS[job.squares[cellOf(x, z)]] === 'wall' && y > 0) v = y * 0.85; else v += swellOf(job, x, z) + free * (0.02 + 0.025 * n3(x * 2.2, z * 2.6, job.id, 4) + 0.015 * n3(x * 6, z * 6, job.id, 2)); p.setXYZ(i, X, FL + swayOf(s, x, z) + v, Z);
    if (free > 0) { const patch = n3(x * 0.9, z * 1.1, job.id % 29, 7) + 0.35 * n3(x * 3.3, z * 3.3, 4, job.id % 17); tone.copy(rock).lerp(top, sm(0.55 - job.ground.cover, 0.9 - job.ground.cover, patch + 0.2)); was.setRGB(c.getX(i), c.getY(i), c.getZ(i)).lerp(tone, sky ? 0.3 * free : 0.75 * sm(0.1, 0.8, free + 0.3 * patch)); c.setXYZ(i, was.r, was.g, was.b); }
  }
  g.computeVertexNormals(); pour(slab, glaze, g, wet); lanes(clay, s, (x, z) => { const [X, Z, t] = bend(k, x, z); return [X, FL + swayOf(s, x, z), Z, t]; });
  if (back) {
    // Only pieces of the wall are left, and none where a lane goes through.
    const seed = job.id * 7 + 3, all = 2 * (FRONT - BACK) + 2 * HALF, side = FRONT - BACK, gone = job.lanes.filter((l) => l.side === 0).map((l) => l.pts.at(-1)[0]), low = -0.12; walled(clay, { W: HALF - 0.05, z0: BACK + 0.06, z1: FRONT, y: FL, k, thick: 0.19, seed, sway: s, high: (u) => { const x = u - side - HALF, e = Math.min(u, all - u), part = sm(-0.02, 0.24, n3(u * 0.42, seed, 2, 3) + 0.05); if (gone.some((v) => Math.abs(v - x) < 0.3)) return low; return low + (back - low + SKIN) * part * sm(side - 1.1 * hs(seed), side + 0.3, e) * cl(0.85 + 0.35 * n3(u * 1.9, seed, 5, 3), 0.4, 1.1); } }, s, fine);
  }
  if (sky) puffs(clay, s, q); wear(clay, glaze, s, q); return { slab: slab.done(), ...(glaze.points && { glaze: glaze.done() }), clay: clay.done(back ? [-2.6, 0, 2.6].map((x) => ({ x, y: F + 0.6, z: BACK + 0.5, power: 0.5, far: 2.2 })) : []) };
}
// The lanes over a floor, from the holes in it to where one goes on: flat stones pressed into it, thin ones where the hero walked, and a step over each wall. at(x, z): where a place on the slab is
const PATH = new Color(0xe6d2aa), WALLS = KINDS.indexOf('wall');
export function lanes(out, s, at) {
  const tone = new Color(); for (const [j, { pts }] of (s.lanes || []).entries()) {
    let left = 0.1, n = 0; for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], long = Math.hypot(bx - ax, bz - az); if (!long) continue; for (; left < long; left += 0.105) {
      const f = left / long, x = ax + (bx - ax) * f, z = az + (bz - az) * f, kind = Math.abs(x) > (s.wide ?? HALF) - 0.2 || z < BACK + 0.1 || z > FRONT - 0.1 ? 0 : s.squares[cellOf(x, z)], y = kind === WALLS ? 0.15 : kind ? 0.004 : SKIN + 0.012, [X, Y, Z, turn] = at(x, z), r = hs(j + s.id, n++, 3), way = Math.atan2(bx - ax, bz - az); tone.copy(PATH).multiplyScalar(0.82 + 0.2 * r); out.block(X, Y + y, Z, (kind ? 0.085 : 0.15) * (0.9 + 0.2 * r), kind ? 0.022 : 0.05, 0.085, tone, way + turn + 0.3 * (r - 0.5));
    } left -= long; }
  }
}
// Clouds come up over the edges of what lies on them.
function puffs(out, s, q) {
  const n = [8, 16, 26][q], c0 = new Color(0xeef2fa), c1 = new Color(0xaebfe0), rim = []; for (let x = -HALF; x <= HALF; x += 0.42) rim.push([x, BACK], [x, FRONT]); for (let z = BACK + 0.4; z < FRONT; z += 0.42) rim.push([-HALF, z], [HALF, z]);
  rim.forEach(([x, z], i) => { const r = 0.2 + 0.2 * hs(i, s.id), X0 = x + 0.16 * (hs(i, 3) - 0.5), Z0 = z + 0.16 * (hs(i, 5) - 0.5); if (s.lanes.some((l) => { const [u, v] = l.pts.at(-1); return Math.hypot(u - X0, v - Z0) < r + 0.2; })) return; const [X, Z] = bend(s.k, X0, Z0), Y = s.F + 0.05 + swayOf(s, x, z), color = new Color(); out.grid(n * 2, n, (a, b, p, c) => { const t = -(a / n) * PI, e = (b / n - 0.5) * PI, lump = 1 + 0.16 * n3(Math.cos(t) * 2 + i, Math.sin(e) * 2, Math.sin(t) * 2, 4), R = r * lump; p.set(X + R * Math.cos(e) * Math.cos(t), Y + R * 0.8 * Math.sin(e), Z + R * Math.cos(e) * Math.sin(t)); color.copy(c0).lerp(c1, 0.4 * (1 - b / n)); c.copy(color); }); });
}
// A wall on three sides, open to the front: inside W to each side, from z0 at the back to z1. high(u): how high it is, u along it from the left end.
// It is bent by k as the slabs are, and goes up and down with `sway`, if there is one.
export function walled(out, { W, z0, z1, y, thick, high, seed, k = 0, sway = null, teeth = false }, s, { ds }) {
  const rc = 0.16, Ls = z1 - z0 - rc, Lb = 2 * (W - rc), q = (rc * PI) / 2, cum = [Ls, Ls + q, Ls + q + Lb, Ls + 2 * q + Lb, 2 * Ls + 2 * q + Lb], long = cum[4], N = Math.round(long / ds), top = Math.max(...Array.from({ length: 60 }, (_, k) => high((k / 59) * long))), M = Math.max(4, Math.round(top / ds / 1.2)), rows = 2 * M + 3, base = new Color(s.theme.wall), E = SHELLS[s.theme.kind][s.outside], faced = s.face !== undefined;      // built of the blocks of the level's own walls, which are drawn on it (worked.js)
  const at = (u) => { if (u < cum[0]) return [-W, z1 - u, 1, 0]; if (u < cum[1]) { const t = (u - cum[0]) / rc; return [-(W - rc) - rc * Math.cos(t), z0 + rc - rc * Math.sin(t), Math.cos(t), Math.sin(t)]; } if (u < cum[2]) return [-(W - rc) + u - cum[1], z0, 0, 1]; if (u < cum[3]) { const t = (u - cum[2]) / rc; return [W - rc + rc * Math.sin(t), z0 + rc - rc * Math.cos(t), -Math.sin(t), Math.cos(t)]; } return [W, z0 + rc + u - cum[3], -1, 0]; };
  out.grid(N, rows, (a, b, p, c) => {
    const u = (long * a) / N, [x, z, nx, nz] = at(u), brick = 0.21, h0 = high(u), h = teeth ? h0 + (fr(u / 0.42) < 0.55 && h0 > 0.5 ? 0.2 : 0) : h0 < 0.22 ? h0 : Math.max(0.1, Math.round(h0 / brick + 0.3 * (hs(Math.floor(u / 0.3), seed) - 0.5)) * brick), inside = b <= M, NONE = { d: 0 }, over = b > M && b < M + 3, t = inside ? b / M : over ? 1 : (rows - b) / M, v = h * t, w = faced ? NONE : inside ? carve(s.rock, s.i, u + 3, cl(v, 0.002, HIGH * 0.98), y + v) : over ? { d: 0 } : E.w(u + 11, 0.02 + (Math.max(0, v) % (HIGH - 0.05)), s.i, 9), e = Math.min(1, Math.min(u, long - u) / 0.05, Math.max(0, (h - v) / 0.05 + 0.35));
    const cap = a === 0 || a === N, off = cap ? -thick / 2 : inside ? cl(w.d, -0.05, 0.14) * e * sm(0, 0.1, v + 0.03) : over ? (b === M + 1 ? -0.02 : -thick + 0.02) : -thick - 0.6 * w.d * e; const px = x + nx * off, pz = z + nz * off, [bx, bz] = sway ? bend(k, px, pz) : [bend(k, px, 0)[0], pz + bend(k, px, 0)[1]]; p.set(bx, y + v + (over ? 0.02 : 0) + (sway ? swayOf(sway, px, pz) : 0), bz); c.copy(base).lerp(PALE, over ? 0.32 : 0.1 + (w.light || 0)).multiplyScalar(1 - (w.dark || 0) * (over ? 0 : 1)); if (w.moss || over) c.lerp(mossOf(s.theme), over ? 0.5 * sm(0.1, 0.4, n3(u * 0.9, seed, 3, 8)) : 0.6 * (w.moss || 0)); if (w.hot) c.lerp(HOT, 0.8 * w.hot);
  }, null, faced ? [1, 0.62, faceOf(s.face), 0] : null);
}
