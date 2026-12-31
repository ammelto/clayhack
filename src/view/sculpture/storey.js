// One floor of a castle, a mountain or whatever else the levels are in (bodies/), cut from clay: its slab, and if it is a room and not a court also the rock behind and over it, and the posts.
// What it looks like from outside is the business of the body it is in. All of it is worked out from the layout (layout.js) and the styles (styles.js, shells.js) alone, as coarse or as fine as it is going to be seen, and it needs no page: cutter.js runs it in workers.
import { BufferGeometry, Color, Float32BufferAttribute } from 'three';
import { KINDS } from '../../game/atlas.js';
import { EDGE } from '../dig.js';
import { SQUARE, standing, tablet } from '../tablet.js';
import { Dough } from './dough.js';
import { wear } from './fights.js';
import { BACK, FRONT, HALF, HIGH, UNDER, cellOf, rockOf } from './layout.js';
import { PI, cl, fr, joint, laid as course, n3, sm } from './relief.js';
import { offHalf } from './halves.js';
import { landBy } from './land.js';
import { lanes } from './open.js';
import { PALER, laid } from './press.js';
import { cellAt, onLane } from './slabs.js';
import { SHAFTS } from './styles.js';
import { skinOf } from './worked.js';
import { humpOf, otherOf } from '../heaps.js';
import { rise, slope } from '../swell.js';

// How fine it is cut. ds: along the outside, wall: along the back, rows: how many up one floor, slab: to a square of the map, tiles: to a floor tile, post: round a post and up it.
export const FINE = [
  { ds: 0.12, rows: 13, wall: 84, up: 13, slab: 1, post: [8, 9], brow: 60, step: 0.11 },
  { ds: 0.045, rows: 34, wall: 240, up: 40, slab: 2, tiles: 6, post: [16, 26], brow: 200, step: 0.04 },
  { ds: 0.0155, rows: 96, wall: 640, up: 130, slab: 4, tiles: 10, post: [44, 90], brow: 640, step: 0.014 },
];
// Moss is of the colour of whatever grows there, and snow where it snows.
const MOSS = new Map(); export const mossOf = ({ moss = 0x6f9a4a }) => { let c = MOSS.get(moss); if (!c) MOSS.set(moss, (c = new Color(moss))); return c; };
export const PALE = new Color(0xf0dcc4);
export const HOT = new Color(0xff8a2c);
const rnd = (s) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
// Planes of air and water have no clay of their own to take a colour from.
export const wallOf = (th) => (th.slab === false ? (th.kind === 'Water' ? 0x3f8fb4 : 0xb9cfe8) : th.wall);

// What a worker is told of a floor: plain numbers, and no way back to the rest of the layout.
export function jobOf(layout, s) {
  const theme = s.theme || s.part.storeys.find((o) => o.theme)?.theme;
  return { id: s.id, wide: s.wide, half: s.half, whole: s.half ? s.whole : null, raw: s.raw, yard: s.yard, i: s.i, F: s.F, y1: s.y1, theme: { kind: theme.kind, wall: wallOf(theme), floor: theme.floor, accents: theme.accents, floors: theme.floors, walls: theme.walls, motif: theme.motif, accent: theme.accent, seed: theme.seed, moss: s.part.sky ? 0xd8dce8 : s.ground.top }, squares: s.squares, near: s.near, soft: s.soft, posts: s.posts, doors: s.doors || [], tower: !!s.part.turret, marks: s.marks, inside: s.inside, outside: s.outside, open: s.open, back: s.back, k: s.k, sway: s.sway, sky: s.part.sky, lanes: s.lanes, world: s.world, items: s.items, on: s.at, land: s.open && !s.part.sky ? landBy(layout.land, s.at.x - 7, s.at.z - 7, 14, 14) : null, ground: s.part.sky ? { rock: 0xb4b8cc, top: 0xd8dce8, cover: 0.8 } : { rock: s.ground.rock, top: s.ground.top, cover: s.ground.cover } };
}

export function cutStorey(job, q = 0) {
  if (job.raw) return {}; const fine = FINE[q], clay = new Dough(), slab = new Dough(), glaze = new Dough(), F = job.F, s = { ...job, rock: rockOf(job), r: rnd(job.id * 131 + 911) }; floor(slab, glaze, s, fine); lanes(clay, s, (x, z) => [x, F - UNDER, z, 0]); wear(clay, glaze, s, q);
  if (!job.yard) { rock(clay, s, fine); for (const side of [-1, 1]) flank(clay, s, side, fine); for (const h of s.posts) post(clay, s, h, fine, q); if (q) rubble(clay, s, q); }
  const lamps = job.yard ? [-1, 1].map((x) => ({ x: x * job.wide * 0.6, y: F + 1.2, z: BACK + 0.4, power: 0.5, far: 2.6 })) : [...[-1.3, 1.3].map((x) => ({ x, y: F + HIGH - 0.4, z: FRONT - 0.3, power: 1.5, far: 4.4 })), { x: 0, y: F + HIGH - 0.45, z: BACK + 1.15, power: 1.5, far: 3.6 }];
  return { slab: slab.done(lamps), clay: clay.done(lamps), ...(glaze.points && { glaze: glaze.done(lamps) }) };
}

// How far the clay of a slab has been drawn up or pressed in, where nobody dug. Not where a lane goes over it.
export const swellOf = (s, x, z) => { if (!s.world) return 0; const [a, b] = s.half ? offHalf(s.half, ...cellAt(x, z)) : cellAt(x, z), n = s.near[cellOf(x, z)]; let h = rise(a, b, s.world) * sm(1.4, 4.6, n); if (s.lies) for (const l of s.lies) if (l.h) h += humpOf(l, a, b) * slope((n - 1.1) / 1.1); return SQUARE * Math.max(-0.38, Math.min(0.68, h)) * sm(0, 0.2, Math.min(s.wide - Math.abs(x), z - BACK, FRONT - z)) * sm(0.1, 0.34, onLane(s.lanes, x, z)); };
// Water and lava are glaze once a slab is fired, and lie in it apart from its clay. liquid: which points of it are theirs, found while it still lies flat. pour: each part to its own lump.
export function liquid(squares, p) { const y = standing('water'), out = new Uint8Array(p.count); let any = false; for (let i = 0; i < p.count; i++) if (Math.abs(p.getY(i) - y) < 1e-5 && /water|lava/.test(KINDS[squares[cellOf(p.getX(i), p.getZ(i))]])) out[i] = any = 1; return any ? out : null; }
export function pour(slab, glaze, g, wet, how = {}) {
  if (!wet) { slab.geometry(g, how); return; } const a = g.attributes, ix = g.index.array, dry = [], pool = [], to = new Map(); for (let i = 0; i < ix.length; i += 3) { const t = [ix[i], ix[i + 1], ix[i + 2]]; if (t.every((k) => wet[k])) pool.push(...t.map((k) => { if (!to.has(k)) to.set(k, to.size); return to.get(k); })); else dry.push(...t); }
  slab.geometry({ attributes: a, index: { array: dry } }, how); if (!pool.length) return; const part = (from) => { const array = new Float32Array(to.size * 3); for (const [k, n] of to) array.set(from.array.subarray(k * 3, k * 3 + 3), n * 3); return { array, count: to.size }; };
  glaze.geometry({ attributes: { position: part(a.position), normal: part(a.normal), color: part(a.color) }, index: { array: pool } }, how);
}
// Whether the ground is worked with the other tool there, where small things were pressed together (../heaps.js).
const reworked = (s, x, z) => { if (!s.lies?.length) return false; const [a, b] = s.half ? offHalf(s.half, ...cellAt(x, z)) : cellAt(x, z); return s.lies.some((l) => l.g && Math.hypot(l.x - a, l.z - b) < l.r - 0.1 + 0.2 * n3(a * 1.6, b * 1.6, 7, 3)); };
// Its tiles and walls are laid as they were in play, and its skin is worked as it was there.
export const layer = (s) => laid({ stamps: s.stamps, bed: (x, z) => { const c = cellOf(x, z); return [x / SQUARE + 40, z / SQUARE + 40, reworked(s, x, z) ? -(1 + otherOf(s.theme.kind)) : skinOf(s.theme.kind), s.squares[c] ? 0 : Math.min(9, s.near[c])]; } });
export function floor(out, glaze, s, { slab: n, tiles }) {
  const X1 = s.wide, sills = s.half ? s.doors : [], g = tablet(s.squares, s.theme, { n, tiles, laid: layer(s), pale: PALER, half: s.half ? X1 : null }), p = g.attributes.position, wet = liquid(s.squares, p), b = EDGE.bevel * SQUARE + 1e-4, y0 = s.F - UNDER;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), c = cellOf(x, z), rim = x < -X1 + b || x > X1 - b || z < BACK + b || z > FRONT - b; let v = y; if (rim && y > 0 && sills.some((d) => d.side * x > 0 && Math.abs(z - (d.z ?? 0.2)) < 0.12)) v = 0; if (!rim && KINDS[s.squares[c]] === 'wall' && y > 0) v = y * 0.85; if (!rim && y > 0.09) v += swellOf(s, x, z) + sm(1.4, 4, s.near[c]) * (0.012 * n3(x * 2.2, z * 2.6, s.i, 4) + 0.014 * n3(x * 6, z * 6, s.i, 2)); p.setY(i, v); }
  g.computeVertexNormals(); pour(out, glaze, g, wet, { y: y0 });
}

// How far the back wall stands out at a point of it (d), and how dark or light the clay is there.
const BRICK = (x, y, i) => { const o = joint(course(x, y, 0.1, 0.2, i, 0.06), (q) => 0.045 + 0.02 * q.id, 0.016, 0.4), gone = sm(0.02, -0.06, n3(x * 0.8, y * 1.1 + i * 4, i, 8) + 0.34 - 0.32 * Math.max(0, y / HIGH - 0.55)); return { d: o.d * (1 - gone) + 0.13 * (1 - gone), dark: o.dark * (1 - gone) + 0.14 * gone, light: 0.02 + o.light * (1 - gone) }; };
export function carve({ S, kind }, i, x, y, Y) {
  if (S.w) return S.w(x + i * 2.3, Math.max(0.001, y), i); if (kind === 'works') return BRICK(x + 5, y, i);
  if (kind === 'halls') {      // two rows of small blind arches, one above the other, with a ledge over each. Shallow, with a back to them, so that none looks like a way out
    const ruin = sm(0.05, 0.3, n3(x * 0.55, i * 3.3, 2, 6) + 0.66), row = 0.56, base = 0.12, v = (y - base) / row, k = Math.floor(v), Y0 = (v - k) * row, P = [0.44, 0.52, 0.4, 0.48, 0.42][i % 5], q = x / P + (k % 2) * 0.5, u = (fr(q) - 0.5) * P, a = P * 0.31, sp = 0.44 - a - 0.06, far = Y0 < sp ? Math.abs(u) : Math.hypot(u, Y0 - sp), up = y > base && Y0 > 0.03 && k < 2 ? 1 : 0;
    const arch = up * sm(a + 0.012, a - 0.012, far), ring = up * sm(a + 0.045, a + 0.03, far), pil = up * sm(P / 2 - 0.04, P / 2 - 0.028, Math.abs(u)) * sm(0.44, 0.42, Y0), led = y > base && k < 2 ? sm(0.44, 0.455, Y0) * sm(0.545, 0.53, Y0) : 0, den = up && Y0 > 0.41 && Y0 < 0.445 && fr(x / 0.07) < 0.5 ? 1 : 0;
    const d = 0.03 + 0.03 * ring - 0.1 * arch + 0.03 * pil + 0.075 * led + 0.04 * den, bare = 0.12 + 0.12 * n3(x * 1.4, Y * 2, 3, 6) + 0.04 * n3(x * 5, Y * 5, 1, 2); return { d: d * ruin + bare * (1 - ruin) * 1.3, dark: 0.42 * arch * ruin, light: (0.34 * led + 0.24 * ring + 0.2 * pil) * ruin };
  }
  const band = Math.sin(Y * 13 + 2.2 * n3(x * 0.7, Y * 0.9, 1, 5) + x * 0.25), bare = 0.09 * n3(x * 1.3, Y * 1.8, i, 6) + 0.045 * n3(x * 4, Y * 4.5, 2, 3) + 0.022 * band; let fo = 0, fd = 0;
  for (const [fx, fy, r] of [[-2.9 + (i % 5) * 1.31, 0.72, 0.2], [2.2 - (i % 6) * 0.83, 0.86, 0.15]]) { const dx = x - fx, dy = y - fy, q = Math.hypot(dx, dy); if (q < r) { const w = Math.cos(((q / r) * 3 - Math.atan2(dy, dx) / 6.283) * 6.283); fo += 0.028 * (1 + w) * sm(1, 0.85, q / r); fd += 0.05 * (1 - w); } }      // shells in the stone
  return { d: bare + fo, dark: 0.12 * (band > 0.35 ? 1 : 0) + fd, light: band < -0.45 ? 0.22 : 0 };
}
const inner = (s) => new Color(s.theme.wall);
// The rock at the back, and the ceiling, which it runs into.
function rock(out, s, { wall: all, up: NY }) {
  const NX = Math.round((all * s.wide) / HALF);
  const { rock: K, i, F, wide } = s, base = inner(s), CUT = 0.72, n = Math.round(NY * 1.35), tone = K.kind === 'halls' ? 1.02 : K.kind === 'works' ? 0.84 : 0.94;
  out.grid(NX, n, (a, b, p, c) => {
    const x = (a / NX - 0.5) * 2 * (wide + 0.1), t = b / n, q = Math.min(1, t / CUT), y = q * HIGH, zz = K.wall(x), e = sm(wide - 0.55, wide + 0.1, Math.abs(x)), yy = Math.min(y, HIGH * 0.985), w = carve(K, i, x, yy, F + yy), cove = Math.pow(cl((q - 0.8) / 0.2), 2), { d } = w; let Y, z;
    if (t <= CUT) { Y = y; z = zz + d * sm(0, 0.06, q) + 0.24 * cove + 0.225 * e * e * (FRONT - zz); } else { const f = (t - CUT) / (1 - CUT); z = zz + 0.24 + d + (FRONT - 0.1 - zz - 0.24) * f; Y = HIGH - 0.03 - 0.07 * (1 + n3(x * 1.2, z * 1.6, i, 4)) * (1 - 0.95 * sm(0.45, 0.95, f)) - 0.25 * e * e - 0.12 * (1 - sm(0, 0.25, f)); }
    p.set(x, F + Y, z); c.copy(base).lerp(PALE, (K.kind === 'new' ? 0.17 : 0.06) + (w.light || 0)).multiplyScalar((1 - (w.dark || 0)) * tone); if (w.hot) c.lerp(HOT, w.hot * 0.8);
  });
}
// The inside of one side. Where there is a wall with a porch before it, and no tower, one can see out through its doors.
function flank(out, s, side, { up, ds }) {
  const doors = s.doors.filter((d) => d.side === side), of = (d) => d.z ?? 0.2, z0 = BACK - 0.02, deep = FRONT + 0.15 - z0, nz = Math.round(deep / ds / 0.9), base = inner(s).offsetHSL(0, -0.02, -0.04);
  out.grid(nz, up, (a, b, p, c) => { const f = side > 0 ? a / nz : 1 - a / nz, z = z0 + f * deep, y = (b / up) * HIGH, k = 0.24 * Math.pow(Math.abs(y / HIGH - 0.5) * 2, 2.2), w = carve(s.rock, s.i, z + 9, cl(y, 0.001, HIGH * 0.985), s.F + y), door = doors.length ? doors.reduce((m, d) => (Math.abs(of(d) - z) < Math.abs(of(m) - z) ? d : m)) : null, o = door && doorway(door, z - of(door), y + UNDER, k), d = o ? o.d * o.on + cl(w.d, 0, 0.1) * (1 - k / 0.26) * (1 - o.on) : cl(w.d, 0, 0.1) * (1 - k / 0.26);
    p.set(side * (s.wide + 0.02 - k - d * sm(1, 0.97, f)), s.F + y, z); c.copy(base).lerp(PALE, 0.14 + (w.light || 0)).multiplyScalar(1 - (w.dark || 0)); if (w.hot) c.lerp(HOT, 0.8 * w.hot); if (o?.on) { c.lerp(o.ring ? PALE : base, o.on).multiplyScalar(1 - o.dark * o.on); if (o.glow) c.lerp(o.glow, o.on); }
  }, s.tower ? null : (a, b) => { const z = z0 + (side > 0 ? (a + 0.5) / nz : 1 - (a + 0.5) / nz) * deep, y = ((b + 0.5) / up) * HIGH + UNDER; return !doors.some((d) => y > 0.02 && y < DOOR.leg + DOOR.wide && (y < DOOR.leg ? Math.abs(z - of(d)) : Math.hypot(z - of(d), y - DOOR.leg)) < DOOR.wide); });
}
// The way through to the stairs: an arch, dark behind if they are in a tower. u, y: along the wall and up from the floor.
export const DOOR = { wide: 0.23, leg: 0.44 };
const MAGIC = [new Color(0xa050e8), new Color(0x58d0f0)], whirl = new Color();
function doorway({ kind }, u, y, k) {
  const { wide: w, leg } = DOOR, off = y < leg ? Math.abs(u) : Math.hypot(u, y - leg), hole = sm(w + 0.012, w - 0.012, off) * (y > 0 ? 1 : 0), ring = y > -0.02 && y < leg + w + 0.09 ? sm(w + 0.085, w + 0.07, off) : 0; if (!ring) return null;
  if (kind === 'portal') { const r = Math.hypot(u, y - leg * 0.75), t = 0.5 + 0.5 * Math.sin(Math.atan2(y - leg * 0.75, u) * 2 + r * 34); whirl.copy(MAGIC[0]).lerp(MAGIC[1], t); return { on: 1, ring: hole < 0.5, d: 0.06 - k * 0.8 - hole * (0.13 - 0.03 * t), dark: 0, glow: hole > 0.5 ? whirl : null }; }
  const step = Math.floor(y / 0.075), deep = kind === 'up' ? Math.min(0.5, 0.06 + 0.075 * step) : 0.5; return { on: 1, ring: hole < 0.5, d: 0.06 - k * 0.8 - hole * deep, dark: hole * (kind === 'up' ? Math.min(0.72, 0.13 * step) : 0.78 - 0.3 * sm(0.06, 0, y)) };
}
// Turned on a wheel: r(t, a, k) is how thick it is at each height.
export function turned(out, x, y, z, h, r, seed, bare, free, [around0, up], color) {
  out.grid(around0, up, (i, b, p, c) => { const t = b / up, a = -(i / around0) * 2 * PI, q = Math.min(r(t, a, seed) * (1 + bare * n3(Math.cos(a) * 1.4, t * 3.4, Math.sin(a) * 1.4, seed)), free + 0.6 * Math.max(0, t - 0.22)); p.set(x + Math.cos(a) * q + bare * 0.1 * n3(t * 2, seed, 1, 4), y + t * h, z + Math.sin(a) * q); c.copy(color); });
}
const { living: LIVING, halls: COLUMN } = SHAFTS;
function post(out, s, h, fine, q) {
  const { S, kind } = s.rock, foot = s.F - UNDER + 0.06, H = s.y1 - foot - 0.07, base = inner(s), stone = base.clone().lerp(PALE, 0.34), r = s.r, seed = h.x * 3 + s.i;
  if (h.rim) { turned(out, h.x, foot, h.z, H, (t) => 0.05 + 0.05 * Math.pow(Math.abs(t - 0.5) * 2, 3), seed, 0.1, 0.2, fine.post, stone); return; }      // thin, but short, and there are five of them
  if (kind === 'living') turned(out, h.x, foot, h.z, H, LIVING, h.x + s.i * 7, 0.34, h.free, fine.post, base.clone().lerp(PALE, 0.12)); else if (kind === 'halls') turned(out, h.x, foot, h.z, H, COLUMN, 1, 0.05, h.free, fine.post, stone); else if (typeof S.p === 'function') turned(out, h.x, foot, h.z, H, S.p, seed, 0.07, h.free, fine.post, stone);
  else {
    // Laid in courses, two one way and two the other, or one block on another.
    const { h: bh, w, bars, one, jit = 0, spin = 0, wild = 0 } = S.p?.crib || { h: 0.072, w: 0.2 }, W = Math.min(w, h.free * 1.6); if (!q) { turned(out, h.x, foot, h.z, H, (t, a) => (W / 2) * 1.2 * Math.min(1.2, 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)))), 1, 0, 0.3, fine.post, stone); return; }
    for (let c = 0, many = Math.floor(H / bh); c <= many; c++) { const y = foot + 0.02 + (c + 0.5) * bh, up = many - c, a = W * (1 + wild * (r() - 0.5) * 4) + (up < 1 ? 0.09 : up < 2 && bh < 0.12 ? 0.045 : 0) + (S.p ? 0 : c === 0 ? 0.08 : up < 3 ? 0.05 : 0), t = (r() - 0.5) * jit + c * spin, col = () => stone.clone().offsetHSL((r() - 0.5) * 0.02, 0, (r() - 0.5) * 0.09); if (one) { out.block(h.x, y, h.z, a, bh * 0.94, a, col(), t); continue; } const k = bars ? 0.4 : 0.48, off = (a / 4) * (bars ? 1.2 : 1); for (const o of [-1, 1]) if (c % 2) out.block(h.x + o * off, y, h.z, a * k, bh * 0.92, a, col(), t); else out.block(h.x, y, h.z + o * off, a, bh * 0.92, a * k, col(), t); }
  }
}
// What building leaves behind, at the foot of the rock: scree, or a pile of bricks. Never where somebody could walk.
function rubble(out, s, q) {
  const { kind, S, wall } = s.rock, r = s.r, top = s.F - UNDER + 0.1, base = inner(s).lerp(PALE, 0.2); if (kind === 'halls' || (kind === 'new' && (S.z || 0) < 0.8)) return;
  for (let k = 0; k < 5; k++) { const x = (-3.3 + k * 1.65) * (s.wide / HALF) + (r() - 0.5) * 0.8, z = wall(x) + 0.24; if ([-0.3, 0, 0.3].some((o) => s.near[cellOf(x + o, z + 0.08)] < 1.6)) continue;
    if (kind === 'works') { for (let c = 0; c < 4; c++) for (let e = 0; e < 4 - (c >> 1); e++) out.block(x - 0.24 + e * 0.165 + (c % 2) * 0.03, top + 0.05 + c * 0.068, z, 0.155, 0.064, 0.1, base.clone().offsetHSL(0, 0, (r() - 0.5) * 0.08), (r() - 0.5) * 0.12); continue; }
    for (let e = 0; e < 16; e++) { const a = r() * 2 - 1, f = r(), g = 0.035 + r() * 0.045, col = base.clone().offsetHSL(0, 0, (r() - 0.6) * 0.12), n = q > 1 ? 9 : 5, sx = x + a * 0.34, sy = top + 0.02 + (1 - Math.abs(a)) * 0.13 * (1 - f), sz = z - 0.06 + f * 0.2; out.grid(n, n - 2, (i, b, p, c) => { const u = -(i / n) * 2 * PI, v = (b / (n - 2) - 0.5) * PI, X = Math.cos(v) * Math.cos(u), Y = Math.sin(v), Z = Math.cos(v) * Math.sin(u), w = g * (1 + 0.3 * n3(X * 1.5, Y * 1.5, Z * 1.5, e)); p.set(sx + X * w, sy + Y * w * 0.75, sz + Z * w); c.copy(col); }); } }
}

// For tests and the gallery: a finished piece as three.js has it.
export function geometryOf({ position, normal, color, lamp, index }) { const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(position, 3)); g.setAttribute('normal', new Float32BufferAttribute(normal, 3)); g.setAttribute('color', new Float32BufferAttribute(color, 3)); g.setAttribute('lamp', new Float32BufferAttribute(lamp, 1)); g.setIndex(Array.from(index)); return g; }
