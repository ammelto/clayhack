// One floor of the finished dungeon, cut from clay: its slab, the rock behind and over it, the posts, the stairs that come down to it, and its outside. All of it is
// worked out from the layout (layout.js) and the styles (styles.js, shells.js) alone, as coarse or as fine as it is going to be seen, and it needs no page: cutter.js runs it in workers.
import { BufferGeometry, Color, Float32BufferAttribute, Vector3 } from 'three';
import { KINDS } from '../../game/atlas.js';
import { EDGE } from '../dig.js';
import { SQUARE, tablet } from '../tablet.js';
import { Dough } from './dough.js';
import { wear } from './fights.js';
import { BACK, FRONT, HALF, HIGH, REACH, UNDER, cellOf, dug, px, pz, rockOf } from './layout.js';
import { PI, ball, cl, fr, laid, joint, n3, sm } from './relief.js';
import { offHalf } from './halves.js';
import { landBy } from './land.js';
import { lanes } from './open.js';
import { SHELLS } from './shells.js';
import { cellAt, onLane } from './slabs.js';
import { rise } from '../swell.js';

// How fine it is cut. ds: along the outside, wall: along the back, rows: how many up one floor, slab: to a square of the map, post: round a post and up it.
export const FINE = [
  { ds: 0.12, rows: 13, wall: 84, up: 13, slab: 1, post: [8, 9], brow: 60, step: 0.11 },
  { ds: 0.045, rows: 34, wall: 240, up: 40, slab: 2, post: [16, 26], brow: 200, step: 0.04 },
  { ds: 0.0155, rows: 96, wall: 640, up: 130, slab: 4, post: [44, 90], brow: 640, step: 0.014 },
];
// Moss is of the colour of whatever grows there, and snow where it snows.
const MOSS = new Map(); export const mossOf = ({ moss = 0x6f9a4a }) => { let c = MOSS.get(moss); if (!c) MOSS.set(moss, (c = new Color(moss))); return c; };
export const PALE = new Color(0xf0dcc4);
export const HOT = new Color(0xff8a2c);
const GILD = new Color(0xe0a020), CREAM = new Color(0xf6e6cc), RAW = { corner: 'none', top: 'none', w: (s, y, i) => ({ d: 0.1 + 0.1 * n3(s * 0.9, y * 1.6, i, 3) + 0.05 * n3(s * 3, y * 4, i, 5) + 0.02 * Math.sin(y * 22 + 3 * n3(s, y, i, 1)), dark: 0.1 * Math.max(0, n3(s * 2, y * 3, 4, i)), light: 0.05 }) };
const lay = (v) => (fr(v / 0.21) > 0.07 ? 1 : 0), rnd = (s) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
// Planes of air and water have no clay of their own to take a colour from.
export const wallOf = (th) => (th.slab === false ? (th.kind === 'Water' ? 0x3f8fb4 : 0xb9cfe8) : th.wall);

// What a worker is told of a floor: plain numbers, and no way back to the rest of the layout.
export function jobOf(layout, s) {
  const { storeys } = s.part, { above: up, below: down } = s, side = (o) => o && { raw: o.raw, wide: o.wide, kind: o.theme?.kind, outside: o.outside }, near = up && !up.raw ? up : down && !down.raw ? down : null, theme = s.theme || near?.theme || storeys.find((o) => o.theme)?.theme;
  return { id: s.id, wide: s.wide, body: s.body, half: s.half, whole: s.half ? s.whole : null, raw: s.raw, i: s.i, F: s.F, y1: s.y1, high: s.y1 - s.y0, out: s.out, step: layout.step, theme: { kind: theme.kind, wall: wallOf(theme), floor: theme.floor, accents: theme.accents, moss: s.part.sky ? 0xd8dce8 : s.ground.top }, squares: s.squares, near: s.near, soft: s.soft, posts: s.posts, doors: s.doors || [], way: s.way, stairs: s.stairs, marks: s.marks, inside: s.inside, outside: s.outside, up: side(up), down: side(down), last: !down, open: s.open, back: s.back, k: s.k, sway: s.sway, sky: s.part.sky, lanes: s.lanes, world: s.world, items: s.items, on: s.at, land: s.open && !s.part.sky ? landBy(layout.land, s.at.x - 7, s.at.z - 7, 14, 14) : null, ground: s.part.sky ? { rock: 0xb4b8cc, top: 0xd8dce8, cover: 0.8 } : { rock: s.ground.rock, top: s.ground.top, cover: s.ground.cover } };
}
const shellFor = (o) => (!o ? null : o.raw ? RAW : SHELLS[o.kind][o.outside]);

export function cutStorey(job, q = 0) {
  const fine = FINE[q], clay = new Dough(), slab = new Dough(), look = { wide: job.wide, body: job.body, over: job.up?.wide ?? job.wide, under: job.down?.wide ?? 0, th: job.theme, i: job.i, F: job.F, high: job.high, out: job.out, step: job.step, E: shellFor({ ...job, kind: job.theme.kind }), up: shellFor(job.up), down: shellFor(job.down), last: job.last };
  shell(clay, look, fine); if (job.raw) { closed(clay, look, fine); return { clay: clay.done([]) }; }
  const s = { ...job, rock: rockOf(job), r: rnd(job.id * 131 + 911) }; floor(slab, s, fine); rock(clay, s, fine); for (const side of [-1, 1]) flank(clay, s, side, fine); brow(clay, s, job.up ? look.up : look.E, fine); for (const h of s.posts) post(clay, s, h, fine, q); if (q) rubble(clay, s, q); lanes(clay, s, (x, z) => [x, s.F - UNDER, z, 0]); if (s.stairs) stairs(clay, s, fine, q); const glaze = new Dough(); wear(clay, glaze, s, q);
  const F = job.F, lamps = [...(job.half ? [-1.3, 1.3] : [-2.7, 0, 2.7]).map((x) => ({ x, y: F + HIGH - 0.4, z: FRONT - 0.3, power: 1.5, far: 4.4 })), ...(job.half ? [0] : [-1.9, 1.9]).map((x) => ({ x, y: F + HIGH - 0.45, z: BACK + 1.15, power: 1.5, far: 3.6 }))];
  return { slab: slab.done(lamps), clay: clay.done(lamps), ...(glaze.points && { glaze: glaze.done(lamps) }) };
}

// How far the clay of a slab has been drawn up or pressed in, where nobody dug. Not where a lane goes over it.
export const swellOf = (s, x, z) => { if (!s.world) return 0; const [a, b] = s.half ? offHalf(s.half, ...cellAt(x, z)) : cellAt(x, z), n = s.near[cellOf(x, z)]; return SQUARE * rise(a, b, s.world) * sm(1.4, 4.6, n) * sm(0, 0.2, Math.min(s.wide - Math.abs(x), z - BACK, FRONT - z)) * sm(0.1, 0.34, onLane(s.lanes, x, z)); };
export function floor(out, s, { slab: n }) {
  const X1 = s.wide, sills = s.half ? s.doors : [], g = tablet(s.squares, s.theme, { n, half: s.half ? X1 : null }), p = g.attributes.position, b = EDGE.bevel * SQUARE + 1e-4, y0 = s.F - UNDER;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), c = cellOf(x, z), rim = x < -X1 + b || x > X1 - b || z < BACK + b || z > FRONT - b; let v = y; if (rim && y > 0 && sills.some((d) => d.side * x > 0 && Math.abs(z - (d.z ?? 0.2)) < 0.12)) v = 0; if (!rim && KINDS[s.squares[c]] === 'wall' && y > 0) v = y * 0.85; if (!rim && y > 0.09) v += swellOf(s, x, z) + sm(1.4, 4, s.near[c]) * (0.012 * n3(x * 2.2, z * 2.6, s.i, 4) + 0.014 * n3(x * 6, z * 6, s.i, 2)); p.setY(i, v); }
  g.computeVertexNormals(); out.geometry(g, { y: y0 });
}

// The outside of a floor, all the way round: from one edge of the opening, along the side, the back and the other side, to the other edge. out: how far it stands out.
const ROUND = 0.14;
// wide: how far the opening goes to each side, body: how far the widest one of this tower does.
export function around(o, wide = HALF, body = wide) {
  const A = body + REACH + o, zf = FRONT + 0.15 + o, zb = BACK - 0.15 - o, rc = ROUND, arc = (rc * PI) / 2, Lf = A - rc - wide, Ls = zf - zb - 2 * rc, Lb = 2 * (A - rc), cum = [Lf, arc, Ls, arc, Lb, arc, Ls, arc, Lf].reduce((a, v) => [...a, a.at(-1) + v], [0]), turn = (cx, cz, a) => [cx + rc * Math.cos(a), cz + rc * Math.sin(a), Math.cos(a), Math.sin(a)];
  return { long: cum.at(-1), corners: [1, 3, 5, 7].map((k) => cum[k] + arc / 2), A, zf, Lf, at: (s) => {
    let k = 0; while (k < 8 && s > cum[k + 1]) k++; const t = s - cum[k];
    return k === 0 ? [-(wide + t), zf, 0, 1, t] : k === 1 ? turn(-(A - rc), zf - rc, PI / 2 + t / rc) : k === 2 ? [-A, zf - rc - t, -1, 0] : k === 3 ? turn(-(A - rc), zb + rc, PI + t / rc) : k === 4 ? [-(A - rc) + t, zb, 0, -1] : k === 5 ? turn(A - rc, zb + rc, -PI / 2 + t / rc) : k === 6 ? [A, zb + rc + t, 1, 0] : k === 7 ? turn(A - rc, zf - rc, t / rc) : [A - rc - t, zf, 0, 1, Lf - t];
  } };
}
// th: { wall, accents, gild }. E: the way it is worked. up, down: those of the floors over and under it, if any.
export function shell(out, { th, i, F, high = HIGH, out: o, step, E, up, down, last, wide, body, over: above, under }, { ds, rows }) {
  const R = around(o, wide, body), L = R.long, NS = Math.round(L / ds), base = new Color(th.wall).offsetHSL(0, -0.02, -0.02), acc = new Color(th.accents[i % th.accents.length]), same = down?.corner === E.corner, need = new Float32Array(NS + 1), k0 = high / HIGH;
  // What stands out at the foot of the floor above is carried by a ledge that grows out of this one.
  if (up) {
    const over = Array.from({ length: NS + 1 }, (_, a) => { const s1 = (a / NS) * (L - 8 * step) + wide - above + (i - 1) * 1.7, dc = Math.min(...R.corners.map((c) => Math.abs(c - (a / NS) * L))), t = up.corner === 'tower' ? ball(0.27, dc) * 0.85 : up.corner === 'prow' ? 0.36 * Math.max(0, 1 - dc / 0.36) : up.corner === 'square' ? 0.14 * sm(0.2, 0.185, dc) : 0; return Math.max(t, up.w(s1, 0.14, i - 1, 9).d, up.w(s1, 0.26, i - 1, 9).d); }), w = Math.max(1, Math.round(0.09 / ds));
    const most = over.map((_, a) => { let v = 0; for (let d = -w; d <= w; d++) v = Math.max(v, over[cl(a + d, 0, NS)]); return v; }); for (let a = 0; a <= NS; a++) { let v = 0; for (let d = -w; d <= w; d++) v += most[cl(a + d, 0, NS)]; need[a] = cl(v / (2 * w + 1) + 0.015 - step, 0, 0.4); }
  }
  const spots = Array.from({ length: NS + 1 }, (_, a) => { const s = (a / NS) * L; return { s, S: R.at(s), dc: Math.min(...R.corners.map((c) => Math.abs(c - s))), edge: Math.min(s, L - s) }; });
  // Two more rows go in over the top, to meet the floor above. Seen from outside, the way round from the left edge of the opening goes to the left.
  out.grid(NS, rows + 2, (a, b, p, c) => {
    const { s, S, dc, edge } = spots[NS - a], y = Math.min(b / rows, 1) * HIGH, k = 0.24 * Math.pow(Math.abs(y / HIGH - 0.5) * 2, 2.2), w = E.w(s + i * 1.7, Math.max(0.001, y), i, dc), grow = last || same ? 1 : sm(0, 0.45, y); let d = w.d * (last ? 1 : sm(0, 0.12, y)), light = w.light || 0, dark = w.dark || 0, tint = w.acc || 0, moss = w.moss || 0, hot = w.hot || 0;
    if (E.corner === 'tower') { const t = ball(0.27, dc) * 0.85 * grow; if (t > d) { d = t + w.d * 0.6; light += 0.08; } } else if (E.corner === 'square') { const on = sm(0.2, 0.185, dc) * grow, q = lay(y); d = Math.max(d, on * (0.12 + 0.02 * q)); if (on > 0.5) { light = 0.24; dark = q ? 0 : 0.2; } } else if (E.corner === 'prow') { const t = 0.3 * Math.max(0, 1 - dc / 0.36) * grow * (1.2 - 0.5 * (y / HIGH)); if (t > d) d = t + w.d * 0.25; }
    if (E.top !== 'none') { const y0 = 1.3, r = sm(y0 - 0.1, y0, y); let on = 0; if (E.top === 'slab') on = y > y0 ? 1 : 0.55 * r; else if (E.top === 'round') on = Math.max(ball(0.075, y - 1.41) / 0.075, y > 1.41 ? 0.9 : 0); else if (E.top === 'teeth') on = y > 1.4 ? 1 : y > 1.27 && fr(s / 0.14) < 0.55 ? 0.72 : 0.2 * r; else on = y > 1.42 ? 1 : y > 1.22 ? (Math.hypot((fr(s / 0.16) - 0.5) * 0.16, y - 1.29) > 0.058 || y > 1.36 ? 0.7 : 0.1) * sm(1.2, 1.3, y) : 0; const v = 0.14 * on; if (v > d) { d = v; dark = 0; light = 0.22; tint = moss = hot = 0; } }
    if (need[NS - a]) { const v = need[NS - a] * sm(1.02, 1.42, y); if (v > d) { d = v + 0.2 * w.d * sm(1.4, 1.2, y); dark *= 0.4; } }
    d *= sm(0, 0.07, edge); let X1 = S[0] + S[2] * d, Z = S[1] + S[3] * d, Y = F + y * k0 + (b === 0 ? -0.02 : 0) - (up ? 0 : 0.1 * sm(1.25, 1.5, y));
    if (S.length > 4) X1 = Math.sign(S[0]) * (Math.abs(S[0]) + 0.02 - k * Math.max(0, 1 - S[4] / Math.min(0.6, R.Lf))); if (b > rows) { const q = b - rows === 1 ? 0.12 : 0.45; X1 -= S[2] * q; Z -= S[3] * q; Y += up ? 0.004 : -0.12; }
    p.set(X1, Y, Z); c.copy(base).lerp(PALE, 0.08 + light); if (tint) c.lerp(acc, tint); if (moss) c.lerp(mossOf(th), 0.6 * moss); c.multiplyScalar(1 - dark); if (hot) c.lerp(HOT, hot); if (th.gild) { c.set(0xfffcf6).multiplyScalar(1 - 0.35 * dark); c.lerp(GILD, Math.max(sm(0.028, 0.04, w.d), y > 1.3 ? 1 : 0)); }
  });
  // Where the opening under it is wider than its own, the foot of its front is to be seen from below.
  if (under > wide) for (const e of [-1, 1]) out.grid(4, 3, (a, b, p, c) => { const x = wide + ((under + 0.1 - wide) * (e > 0 ? a : 4 - a)) / 4; p.set(e * x, F - 0.015, R.zf - 0.4 + (0.42 * b) / 3); c.copy(base).multiplyScalar(0.85); });
}
// Clay nobody dug has no opening: its front is closed.
function closed(out, { th, i, F, high, out: o, E, body }, { ds, rows }) {
  const wide = body + 0.3, z = FRONT + 0.15 + o, base = new Color(th.wall).offsetHSL(0, -0.02, -0.02), n = Math.max(3, Math.round((rows * high) / HIGH));
  out.grid(Math.round((2 * wide) / ds), n, (a, b, p, c) => { const x = (a / Math.round((2 * wide) / ds) - 0.5) * 2 * wide, y = (b / n) * high, w = E.w(x + 31, y, i, 9), e = sm(0, 0.1, Math.min(wide - Math.abs(x), y + 0.05, high - y + 0.05)); p.set(x, F + y, z - 0.1 + (0.1 + w.d) * e); c.copy(base).lerp(PALE, 0.08 + w.light).multiplyScalar(1 - w.dark); });
}

// How far the back wall stands out at a point of it (d), and how dark or light the clay is there.
const BRICK = (x, y, i) => { const o = joint(laid(x, y, 0.1, 0.2, i, 0.06), (q) => 0.045 + 0.02 * q.id, 0.016, 0.4), gone = sm(0.02, -0.06, n3(x * 0.8, y * 1.1 + i * 4, i, 8) + 0.34 - 0.32 * Math.max(0, y / HIGH - 0.55)); return { d: o.d * (1 - gone) + 0.13 * (1 - gone), dark: o.dark * (1 - gone) + 0.14 * gone, light: 0.02 + o.light * (1 - gone) }; };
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
  const { rock: K, i, F, way, wide } = s, base = inner(s), CUT = 0.72, n = Math.round(NY * 1.35), room = (x) => (way ? Math.max(0.01, K.run(x) - K.wall(x) - 0.045) + 3 * Math.max(0, way[0] - x, x - way[1]) : 9), tone = K.kind === 'halls' ? 1.02 : K.kind === 'works' ? 0.84 : 0.94;
  out.grid(NX, n, (a, b, p, c) => {
    const x = (a / NX - 0.5) * 2 * (wide + 0.1), t = b / n, q = Math.min(1, t / CUT), y = q * HIGH, zz = K.wall(x), e = sm(wide - 0.55, wide + 0.1, Math.abs(x)), yy = Math.min(y, HIGH * 0.985), w = carve(K, i, x, yy, F + yy), cove = Math.pow(cl((q - 0.8) / 0.2), 2), d = Math.min(w.d, room(x)); let Y, z;
    if (t <= CUT) { Y = y; z = zz + d * sm(0, 0.06, q) + 0.24 * cove + 0.225 * e * e * (FRONT - zz); } else { const f = (t - CUT) / (1 - CUT); z = zz + 0.24 + d + (FRONT - 0.1 - zz - 0.24) * f; Y = HIGH - 0.03 - 0.07 * (1 + n3(x * 1.2, z * 1.6, i, 4)) * (1 - 0.95 * sm(0.45, 0.95, f)) - 0.25 * e * e - 0.12 * (1 - sm(0, 0.25, f)); }
    p.set(x, F + Y, z); c.copy(base).lerp(PALE, (K.kind === 'new' ? 0.17 : 0.06) + (w.light || 0)).multiplyScalar((1 - (w.dark || 0)) * tone); if (w.hot) c.lerp(HOT, w.hot * 0.8);
  });
}
// The inside of one side.
function flank(out, s, side, { up, ds }) {
  const doors = s.doors.filter((d) => d.side === side), of = (d) => d.z ?? 0.2, z0 = BACK - 0.02, deep = FRONT + 0.15 + s.out - z0, nz = Math.round(deep / ds / 0.9), base = inner(s).offsetHSL(0, -0.02, -0.04);
  out.grid(nz, up, (a, b, p, c) => { const f = side > 0 ? a / nz : 1 - a / nz, z = z0 + f * deep, y = (b / up) * HIGH, k = 0.24 * Math.pow(Math.abs(y / HIGH - 0.5) * 2, 2.2), w = carve(s.rock, s.i, z + 9, cl(y, 0.001, HIGH * 0.985), s.F + y), door = doors.length ? doors.reduce((m, d) => (Math.abs(of(d) - z) < Math.abs(of(m) - z) ? d : m)) : null, o = door && doorway(door, z - of(door), y + UNDER, k), d = o ? o.d * o.on + cl(w.d, 0, 0.1) * (1 - k / 0.26) * (1 - o.on) : cl(w.d, 0, 0.1) * (1 - k / 0.26);
    p.set(side * (s.wide + 0.02 - k - d * sm(1, 0.97, f)), s.F + y, z); c.copy(base).lerp(PALE, 0.14 + (w.light || 0)).multiplyScalar(1 - (w.dark || 0)); if (w.hot) c.lerp(HOT, 0.8 * w.hot); if (o?.on) { c.lerp(o.ring ? PALE : base, o.on).multiplyScalar(1 - o.dark * o.on); if (o.glow) c.lerp(o.glow, o.on); }
  });
}
// The way through to the tower beside this one: an arch, with the first steps of its stairs in it, or with the whirl of a portal. u, y: along the wall and up from the floor.
const MAGIC = [new Color(0xa050e8), new Color(0x58d0f0)], whirl = new Color();
function doorway({ kind }, u, y, k) {
  const w = 0.23, leg = 0.44, off = y < leg ? Math.abs(u) : Math.hypot(u, y - leg), hole = sm(w + 0.012, w - 0.012, off) * (y > 0 ? 1 : 0), ring = y > -0.02 && y < leg + w + 0.09 ? sm(w + 0.085, w + 0.07, off) : 0; if (!ring) return null;
  if (kind === 'portal') { const r = Math.hypot(u, y - leg * 0.75), t = 0.5 + 0.5 * Math.sin(Math.atan2(y - leg * 0.75, u) * 2 + r * 34); whirl.copy(MAGIC[0]).lerp(MAGIC[1], t); return { on: 1, ring: hole < 0.5, d: 0.06 - k * 0.8 - hole * (0.13 - 0.03 * t), dark: 0, glow: hole > 0.5 ? whirl : null }; }
  const step = Math.floor(y / 0.075), deep = kind === 'up' ? Math.min(0.5, 0.06 + 0.075 * step) : 0.5; return { on: 1, ring: hole < 0.5, d: 0.06 - k * 0.8 - hole * deep, dark: hole * (kind === 'up' ? Math.min(0.72, 0.13 * step) : 0.78 - 0.3 * sm(0.06, 0, y)) };
}
// The edge of the ceiling, in front, where the floor above ends. E: how that one is worked outside.
function brow(out, s, E, { brow: all, rows }) {
  const N = Math.round((all * s.wide) / HALF), rim = s.rock.S.rim || 'round', y0 = s.y1 + (s.up ? 0.05 : 0.02), i = s.i, base = inner(s).offsetHSL(0, -0.02, -0.02), acc = new Color(s.theme.accents[i % s.theme.accents.length]), held = s.posts.filter((h) => h.z > FRONT - 0.75), R = Math.max(5, Math.round(rows / 3)), W = s.wide + 0.08;
  const fall = (d) => { const q = Math.max(0, 1 - Math.max(0, d - 0.07) / 0.6); return rim === 'point' ? 0.42 * Math.pow(q, 1.15) : rim === 'step' ? 0.32 * (Math.floor(Math.pow(q, 1.3) * 4.99) / 4) : rim === 'flat' ? (d < 0.2 ? 0.16 : d < 0.3 ? 0.08 : 0) : 0.3 * Math.pow(q, 2.4); };
  if (s.half) for (const e of [-1, 1]) out.block(e * (s.wide - 0.06), s.y1 - 0.11, FRONT + 0.05, 0.36, 0.3, 0.19, base);      // the corner is filled, as the floors over and under it are not as wide
  // Up the back of it, under it and up the front: three strips in one.
  out.grid(N, R + 5, (a, b, p, c) => {
    const x = (a / N - 0.5) * 2 * W, u = Math.abs(x) / s.wide, dr = (rim === 'drip' ? 0.2 * Math.pow(Math.max(0, n3(x * 5, i * 3, 2, 5)), 1.5) : 0) + 0.1 + 0.07 * (1 + n3(x * 1.1, i * 2.7, 1, 3)) + 0.4 * Math.pow(cl((u - 0.74) / 0.26), 2) + held.reduce((m, h) => Math.max(m, fall(Math.abs(x - h.x)) * (h.rim ? 0.5 : 1)), 0), f = b > 3 ? 1 : 0, t = b < 3 ? b / 2 : b === 3 ? 1 : 1 - (b - 4) / (R + 1), zz = b < 3 ? -0.085 : b === 3 ? 0.03 : 0.085;
    const e = E.w(x + 20, Math.max(0.01, 0.85 - t * dr), i, 9); p.set(x, y0 + 0.03 * n3(x * 2, i, 8, 1) - t * dr, FRONT - 0.03 + zz * (1 - 0.5 * t) + f * Math.min(0.09, 0.6 * e.d) * sm(0, 0.12, t) * sm(1, 0.9, t));
    c.copy(base).lerp(PALE, 0.05 + (e.light || 0) * f); if (e.acc && f) c.lerp(acc, e.acc); if (e.moss && f) c.lerp(mossOf(s.theme), 0.6 * e.moss); c.multiplyScalar(1 - (e.dark || 0) * f); if (e.hot && f) c.lerp(HOT, e.hot);
  });
}

// Turned on a wheel: r(t, a, k) is how thick it is at each height.
export function turned(out, x, y, z, h, r, seed, bare, free, [around0, up], color) {
  out.grid(around0, up, (i, b, p, c) => { const t = b / up, a = -(i / around0) * 2 * PI, q = Math.min(r(t, a, seed) * (1 + bare * n3(Math.cos(a) * 1.4, t * 3.4, Math.sin(a) * 1.4, seed)), free + 0.6 * Math.max(0, t - 0.22)); p.set(x + Math.cos(a) * q + bare * 0.1 * n3(t * 2, seed, 1, 4), y + t * h, z + Math.sin(a) * q); c.copy(color); });
}
const LIVING = (t) => 0.085 + 0.24 * Math.pow(Math.abs(t - 0.42) * 1.8, 2.6), COLUMN = (t) => (t < 0.1 ? 0.135 - 0.03 * sm(0.05, 0.07, t) : t < 0.13 ? 0.115 : t > 0.93 ? 0.2 : t > 0.8 ? 0.085 + 0.1 * Math.pow((t - 0.8) / 0.13, 1.6) : t > 0.77 ? 0.1 : 0.088 - 0.012 * t);
function post(out, s, h, fine, q) {
  const { S, kind } = s.rock, foot = s.F - UNDER + 0.06, H = s.y1 - foot + (s.up ? 0.04 : -0.07), base = inner(s), stone = base.clone().lerp(PALE, 0.34), r = s.r, seed = h.x * 3 + s.i;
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

// ---- the stairs that come down from the floor above ----
// They go through the floor, along the rock, and out to where the stairs of this level are. One square wide.
function stairs(out, s, fine, q) {
  const { from, to } = s.stairs, K = s.rock, F = s.F, A = new Vector3(px(from[0]), s.y1 - 0.02, pz(from[1])), B = new Vector3(px(to[0]), F - UNDER + 0.05, pz(to[1])), base = inner(s);
  if (Math.hypot(A.x - B.x, A.z - B.z) < 1) {      // one right under the other: a ladder, leaning on the floor above
    const m = base.clone().lerp(new Color(0xa8703f), 0.6), d = B.clone().sub(A), L = d.length(), at = (k, side) => A.clone().addScaledVector(d, k).add(new Vector3(side * 0.05, 0, 0)), bar = (a, b, r) => { const u = b.clone().sub(a), l = u.length(), w = new Vector3(0, 0, 1).cross(u).normalize(), v = u.clone().cross(w).normalize(); out.grid(6, 1, (i, e, p, c) => { const t = (i / 6) * 2 * PI; p.copy(a).addScaledVector(u, e).addScaledVector(w, Math.cos(t) * r).addScaledVector(v, -Math.sin(t) * r); c.copy(m); }); return l; };
    for (const side of [-1, 1]) bar(at(-0.04, side), at(1, side), 0.016); if (q) for (let t = 0.06; t < L; t += 0.085) bar(at(t / L, -1), at(t / L, 1), 0.012); return;
  }
  const n = Math.max(3, Math.round(Math.abs(B.x - A.x) / 0.12)), pts = [new Vector3(A.x, 0, A.z)]; for (let j = 0; j <= n; j++) { const x = A.x + ((B.x - A.x) * j) / n; pts.push(new Vector3(x, 0, K.run(x))); } pts.push(new Vector3(B.x, 0, B.z));
  for (let k = 0; k < 2; k++) for (let j = 2; j < pts.length - 2; j++) pts[j].z = (pts[j].z * 2 + pts[j - 1].z + pts[j + 1].z) / 4; const l0 = pts[0].distanceTo(pts[1]); let l1 = 0; for (let j = 1; j < pts.length; j++) l1 += pts[j].distanceTo(pts[j - 1]); l1 -= pts.at(-1).distanceTo(pts.at(-2));
  flight(out, { s, path: pts, y0: A.y + 0.03, y1: B.y + 0.01, wall: [l0, l1, K.wall], color: base.clone().lerp(CREAM, 0.3), step: fine.step, q });
}
// A flight of steps that stands on the ground: the clay goes down from the treads to the floor all the way, with an arch wherever there is a room or a hallway under it.
// path: points on the floor plan. wall: how far back the clay goes to join the rock, from where to where along it.
function flight(out, { s, path, y0, y1, wall, color, step, q }) {
  const { S, kind } = s.rock, F = s.F; let line = path; for (let k = 0; k < 3; k++) line = line.flatMap((p, j) => (j === line.length - 1 ? [p] : j === 0 ? [p, p.clone().lerp(line[1], 0.75)] : [p.clone().lerp(line[j + 1], 0.25), p.clone().lerp(line[j + 1], 0.75)]));
  const len = [0]; for (let j = 1; j < line.length; j++) len.push(len[j - 1] + line[j].distanceTo(line[j - 1])); const L = len.at(-1), steps = Math.max(Math.round((y0 - y1) / 0.055), Math.round(L / 0.14)), run = L / steps, rise = (y0 - y1) / steps, side = Math.sign(line.at(-1).x - line[0].x) || 1;
  const at = (l) => { let lo = 1; while (lo < len.length - 1 && len[lo] < l) lo++; const f = cl((l - len[lo - 1]) / Math.max(1e-6, len[lo] - len[lo - 1])), P = line[lo - 1].clone().lerp(line[lo], f), t = line[Math.min(line.length - 1, lo + 2)].clone().sub(line[Math.max(0, lo - 3)]).normalize(); return { P, n: new Vector3(-t.z * side, 0, t.x * side) }; };
  const tread = (l) => y0 - rise * Math.min(steps, Math.floor(l / run + 1e-6)), N = Math.ceil(L / Math.min(step, run)), M = Array.from({ length: N + 1 }, (_, k) => { const l = (L * k) / N, { P, n } = at(l), open = [-0.07, 0, 0.07].some((o) => dug(s, P.x + n.x * o, P.z + n.z * o)), ground = F + (open ? 0.085 : 0.16); return { s: l, P, n, open, ground, top: tread(Math.min(l, L - 1e-4)) }; });
  // Where there is a room underneath, an arch goes over it. Where the style has rows of them, there are arches all the way.
  const arches = []; let from = null; for (let k = 0; k <= N + 1; k++) { const m = M[k], on = m && m.open && m.top - m.ground > 0.2; if (on && from === null) from = k; if (!on && from !== null) { arches.push([M[from].s - 0.03, M[Math.min(N, k - 1)].s + 0.03]); from = null; } }
  for (let k = arches.length - 1; k > 0; k--) if (arches[k][0] - arches[k - 1][1] < 0.09) { arches[k - 1][1] = arches[k][1]; arches.splice(k, 1); }
  if (kind === 'halls' || S.s === 'row' || S.s === 'point') { const gaps = []; let a = 0; for (const [b, c] of [...arches, [L, L]]) { if (b - a > 0.3) gaps.push([a, b]); a = c; } for (const [b, c] of gaps) { const n = Math.floor((c - b) / 0.34); for (let k = 0; k < n; k++) { const w = (c - b) / n, u = b + k * w + 0.045, v = b + (k + 1) * w - 0.045, m = M[cl(Math.round((v / L) * N), 0, N)]; if (m.top - m.ground > 0.26) arches.push([u, v]); } } }
  const inside = arches.map(([a, b]) => { const mine = M.filter((m) => m.s >= a && m.s <= b); if (!mine.length) return { crown: 0, g: 1 }; const low = Math.min(...mine.map((m) => m.top)), g = Math.max(...mine.map((m) => m.ground)); return { a, b, c: (a + b) / 2, r: (b - a) / 2, g, crown: low - 0.11 }; }).filter((m) => m.crown - m.g > 0.1);
  for (const m of M) { m.under = m.ground - 0.1; for (const o of inside) if (m.s > o.a && m.s < o.b) { const h = Math.sqrt(1 - ((m.s - o.c) / o.r) ** 2), tall = o.crown - o.g, leg = Math.max(0, tall - o.r * 1.15); m.under = Math.min(m.top - 0.07, o.g - 0.02 + leg + (tall - leg) * (S.s === 'point' ? Math.pow(1 - Math.abs((m.s - o.c) / o.r), 0.7) : h)); m.arch = true; } }
  if (wall[0] > 0.22) { const a = wall[0] + 0.02, g = Math.max(...M.filter((m) => m.s <= a).map((m) => m.ground)); for (const m of M) if (m.s < a) { const tall = m.top - 0.1 - g; m.under = Math.min(m.top - 0.09, g - 0.06 + tall * Math.pow(1 - Math.pow(m.s / a, 2.6), 0.5)); m.arch = true; } }
  // It is thicker at the foot, but only as far as leaves every floor beside it free.
  const free = 0.068; for (const m of M) { m.give = 0; for (let d = 0.01; d <= 0.14; d += 0.01) { if (dug(s, m.P.x + m.n.x * (free + d), m.P.z + m.n.z * (free + d))) break; m.give = d; } } const w = Math.ceil(0.12 / step), give = M.map((_, k) => { let v = 9; for (let j = -w; j <= w; j++) if (M[k + j]) v = Math.min(v, M[k + j].give); return v; }); M.forEach((m, k) => { m.give = Math.max(0, give[k] - 0.01); });
  const rows = q > 1 ? (S.w ? 40 : 9) : q ? 10 : 2, soup = [], quad = (a, b, c, d) => soup.push(a, b, c, a, c, d), W = (m, k) => { if (k) return m.P.clone().addScaledVector(m.n, free); const on = sm(0.1, 0.45, Math.min(m.s - wall[0], wall[1] - m.s)); return m.P.clone().addScaledVector(m.n, -free).lerp(new Vector3(m.P.x, 0, wall[2](m.P.x) - 0.06), on); }, pt = (m, k, y) => { const p = W(m, k); return [p.x, y, p.z]; };
  const face = (m, k, j) => { const y = m.under + ((m.top - m.under) * j) / rows, p = W(m, k); if (k && kind === 'living') { const low = cl((m.top - y) / 1.2), b = j === rows || (m.arch && j === 0) ? 0 : 1; p.addScaledVector(m.n, Math.min(m.give, b * (0.1 * low + 0.03 * n3(m.s * 5, y * 5, s.i, 4)))); } else if (k && (S.w || kind === 'works') && j < rows - 1 && j > 0) p.addScaledVector(m.n, Math.min(m.give, 0.05, 0.5 * carve(s.rock, s.i, m.s + 0.7, Math.max(0.01, y - F), y).d)); return [p.x, y, p.z]; };
  for (let k = 0; k < N; k++) { const a = M[k], b = M[k + 1], hop = Math.abs(a.top - b.top) > 1e-6, B = hop ? { ...b, top: a.top } : b; quad(pt(a, 0, a.top), pt(a, 1, a.top), pt(B, 1, a.top), pt(B, 0, a.top)); if (hop) quad(pt(b, 0, a.top), pt(b, 1, a.top), pt(b, 1, b.top), pt(b, 0, b.top)); for (let j = 0; j < rows; j++) quad(face(a, 1, j), face(B, 1, j), face(B, 1, j + 1), face(a, 1, j + 1)); quad(pt(a, 0, a.under), pt(B, 0, B.under), pt(B, 0, a.top), pt(a, 0, a.top)); if (a.arch || b.arch) quad(pt(a, 0, a.under), pt(b, 0, b.under), pt(b, 1, b.under), pt(a, 1, a.under)); }
  for (const m of [M[0], M[N]]) quad(pt(m, 0, m.under), pt(m, 1, m.under), pt(m, 1, m.top), pt(m, 0, m.top));
  // Which way round a piece is depends on where the stairs go. Those that face away from the open side of the flight are turned over.
  const u = new Vector3(), v = new Vector3(), up = new Vector3(); for (let k = 0; k < soup.length; k += 3) { const [a, b, c] = [soup[k], soup[k + 1], soup[k + 2]]; u.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); v.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]); up.crossVectors(u, v); if (Math.abs(up.y) > Math.abs(up.x) + Math.abs(up.z) ? up.y < 0 : up.z < 0) [soup[k + 1], soup[k + 2]] = [c, b]; }
  out.loose(soup, color);
}

// For tests and the gallery: a finished piece as three.js has it.
export function geometryOf({ position, normal, color, lamp, index }) { const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(position, 3)); g.setAttribute('normal', new Float32BufferAttribute(normal, 3)); g.setAttribute('color', new Float32BufferAttribute(color, 3)); g.setAttribute('lamp', new Float32BufferAttribute(lamp, 1)); g.setIndex(Array.from(index)); return g; }
