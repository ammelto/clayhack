// What there is of the finished dungeon besides its floors: the hill it all stands on, the turrets between its sections with the stairs that wind up in them, the bridges, what is on
// top of a section, and the clouds under the Planes. Like the floors (storey.js) it is cut in a worker from plain numbers, each thing as it lies in its own section.
import { Color } from 'three';
import { Dough } from './dough.js';
import { RADIUS, RISE, SOLE, broad, brook, ground, off, place, pools, water } from './land.js';
import { BACK, FRONT, HIGH } from './layout.js';
import { PI, cl, fr, hs, n3, sm, vor } from './relief.js';
import { SHELLS } from './shells.js';
import { FINE, GREEN, PALE, around, cutStorey, turned, wallOf } from './storey.js';

const DEEP = [BACK - 0.15, FRONT + 0.15], ZM = (DEEP[0] + DEEP[1]) / 2, CLOUD = new Color(0xeef2fa), DUSK = new Color(0xaebfe0), SLATE = new Color(0x5d6a80), STONE = new Color(0x8b8580), BLUE = new Color(0x3f8fc4), FOAM = new Color(0xe8f6fa), TILE = 13;
export const TURRET = { rx: 1.12, rz: 1.62, room: 0.8, zc: 0.52, newel: 0.5, tread: 0.68, rise: 0.075, spire: 2.9 };      // its half width and depth, the round room for the stairs and where the middle of that is, the pillar they wind round, how far out they go

const toneOf = (p, last) => { const real = p.storeys.filter((s) => s.theme), s = last ? real.at(-1) : real[0]; return s && { kind: s.theme.kind, wall: wallOf(s.theme), accents: s.theme.accents, outside: s.outside }; };
// Each has `on`: the section or turret it is part of.
export function restOf(layout) {
  const out = [], { parts, turrets, bridges, land } = layout, hill = { x: 0, z: 0, turn: 0 };
  for (const p of parts) { const top = toneOf(p, false); if (!top) continue; if (p.sky) out.push({ what: 'clouds', on: p, y0: p.on, y1: p.y0 }); if (!p.lawn) out.push({ what: p.walk ? 'deck' : 'crag', on: p, y1: p.y1, y0: p.y1 - 0.1, wide: around(p.storeys[0].out).A, theme: top, sky: p.sky, seed: p.n * 3 + 1 }); }
  turrets.forEach((t, n) => { const tall = [...t.by].sort((a, b) => b.y1 - a.y1)[0]; out.push({ what: 'turret', on: t, y0: t.y0, y1: t.y1, doors: t.doors, theme: toneOf(tall, false) || toneOf(tall, true), seed: n * 5 + 2 }); });
  for (const b of bridges) out.push({ what: 'bridge', on: b, y0: b.y0, y1: b.y1, long: b.long, theme: toneOf(b.of, true) });
  // The hill, in tiles.
  const wide = land.side * ((RADIUS + Math.max(0, land.back)) / RADIUS) + 0.6, most = land.front + 0.6 + (wide * wide) / 2 / RADIUS, z0 = -land.back - 0.6, nx = Math.ceil((2 * wide) / TILE), nz = Math.ceil((most - z0) / TILE), dx = (2 * wide) / nx, dz = (most - z0) / nz;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x0 = -wide + i * dx, z1 = most - j * dz, near = land.spots.filter((q) => Math.abs(q.x - x0 - dx / 2) < dx / 2 + 9 && Math.abs(q.z - z1 + dz / 2) < dz / 2 + 9); out.push({ what: 'hill', on: hill, box: [x0, z1 - dz, x0 + dx, z1], y0: -land.base - SOLE, y1: (land.rows - 1) * RISE + 0.5, land: { ...land, spots: near } }); }
  return out.map((o, n) => ({ ...o, id: layout.storeys.length + n }));
}
export function cutRest(job, q = 0) { const out = new Dough(); const wet = new Dough(), lamps = ({ hill, bridge, deck, crag, clouds, turret })[job.what](out, job, FINE[q], q, wet); return { clay: out.done(lamps || []), glaze: wet.done() }; }
// Everything a worker may be asked for. The place it goes to is not its business.
export const cut = (job, q) => (job.what ? cutRest(job, q) : cutStorey(job, q));

// ---- the hill ----
function hill(out, { box: [x0, z0, x1, z1], land }, { ds }, q, wet) {
  const d = [0.2, 0.085, 0.045][q], N = Math.round((x1 - x0) / d), M = Math.round((z1 - z0) / d), at = (a, b) => [x0 + ((x1 - x0) * a) / N, z1 + ((z0 - z1) * b) / M], G = Array.from({ length: (N + 3) * (M + 3) }, (_, i) => ground(land, ...at((i % (N + 3)) - 1, Math.floor(i / (N + 3)) - 1))), get = (a, b) => G[(b + 1) * (N + 3) + a + 1], sole = -land.base - SOLE;
  const lies = (a, b) => [0, 1].some((i) => [0, 1].some((j) => !get(a + i, b + j).out)), leaf = new Color();
  out.grid(N, M, (a, b, p, c) => {
    const g = get(a, b), [x, z] = at(a, b), gx = (get(a + 1, b).y - get(a - 1, b).y) / (2 * d), gz = (get(a, b - 1).y - get(a, b + 1).y) / (2 * d), steep = Math.hypot(gx, gz); p.set(x, g.y, z);
    // The rim runs along the edge of the hill, not along the squares it is cut in.
    if (g.past > 0) { const ex = get(a + 1, b).past - get(a - 1, b).past, ez = get(a, b - 1).past - get(a, b + 1).past, e = Math.hypot(ex, ez) || 1, far = Math.min(g.past, 1.4 * d); p.x -= (ex / e) * far; p.z -= (ez / e) * far; }
    // A cliff is broken off in blocks that stand out of it by different amounts, one course over another.
    let block = 1; if (steep > 0.8 && !g.wet) { const course = g.y / 0.85 + 0.25 * n3(g.s * 0.5, g.y * 0.4, 1, 7), v = vor(g.s * 0.6 + 0.2 * n3(g.s, g.y, 8, 3), course, 23), k = sm(0.8, 2, steep) * sm(0.1, 0.9, g.free) * sm(sole, sole + 0.6, g.y) * sm(1.0, 1.7, off(land, g.s, g.w)), face = sm(0, 0.12, v.e), far = k * (0.75 * (v.id - 0.35) * face + 0.12 * n3(g.s * 2.4, g.y * 2.4, 9, 4)); p.x -= (gx / steep) * far; p.z -= (gz / steep) * far; block = 1 - k * (0.45 * (1 - face) + 0.22 * (0.5 - v.id)); }
    const moss = sm(1.0, 0.3, steep) * sm(-0.35, 0.1, n3(g.s * 0.7, g.w * 0.7, 6, 2) + 0.35 * (1 - g.cliff)) * (g.y > sole + 0.12 ? 1 : 0), bank = sm(1.0, 0.65, off(land, g.s, g.w));
    c.copy(STONE).lerp(PALE, 0.06 + 0.3 * Math.max(0, g.ridge)).lerp(SLATE, 0.4 * sm(0.2, -0.6, g.ridge)).multiplyScalar((0.6 + 0.4 * g.crack) * block); leaf.copy(GREEN).offsetHSL(0.03 * n3(g.s * 0.3, g.w * 0.3, 2, 8), 0.05, 0.05 * n3(g.s * 1.3, g.w * 1.3, 2, 6)); c.lerp(leaf, 0.86 * moss * (1 - bank)); if (g.wet) c.multiplyScalar(0.7);
  }, lies);
  // The brook: thick glaze in its bed, white where it falls.
  const [spring, pond] = pools(land), n = Math.round(1.6 / d), w0 = pond.w - pond.r, w1 = spring.w + spring.r, long = Math.round((w1 - w0) / d), inside = (a, b) => { const [x, z] = place(brook(land, w0 + ((w1 - w0) * b) / long), w0 + ((w1 - w0) * b) / long); return x >= x0 && x < x1 && z >= z0 && z < z1; };
  wet.grid(n, long, (a, b, p, c) => { const w = w0 + ((w1 - w0) * b) / long, u = (a / n - 0.5) * 2, s = brook(land, w) + u * broad(land, w), [x, z] = place(s, w), drop = cl(Math.abs(water(land, ...place(s, w + 0.1)) - water(land, ...place(s, w - 0.1))) / 0.5), wave = n3(u * 2.2 + 0.3 * Math.sin(w * 2), w * (2.6 - 2 * drop), 3, 4); p.set(x, water(land, x, z) + 0.02 * wave - 0.12 * Math.pow(Math.abs(u), 6) + 0.05 * drop * (1 - u * u), z); c.copy(BLUE).lerp(FOAM, cl(0.75 * drop * sm(-0.3, 0.5, wave) + 0.25 * sm(0.35, 0.6, wave))); }, inside);
}
// Arches over the terrace below, from one turret to the other, with a wall on both sides of the way.
function bridge(out, { y0, y1, long, theme }, { ds }) {
  const L = long - 2.2, W = 0.42, base = new Color(theme.wall).lerp(STONE, 0.45), pale = base.clone().lerp(PALE, 0.35), many = Math.max(2, Math.round(L / 2.3)), P = L / many, r = P / 2 - 0.24, foot = y0 - 0.35, crown = y1 - 0.3, N = many * Math.max(8, Math.round(P / ds)), xs = (a) => -L / 2 + (L * a) / N, spring = crown - r;
  const under = (x) => { const u = Math.abs((fr((x + L / 2) / P) - 0.5) * P); return u >= r ? foot : spring + Math.sqrt(Math.max(0, r * r - u * u)); }, M = Math.max(4, Math.round((y1 - foot) / ds / 1.4));
  for (const f of [1, -1]) out.grid(N, M, (a, b, p, c) => { const x = f * xs(a), lo = under(x), y = lo + ((y1 + 0.02 - lo) * b) / M, u = Math.abs((fr((x + L / 2) / P) - 0.5) * P), far = y > spring ? Math.hypot(u, y - spring) - r : u - r, ring = sm(0.17, 0.14, far), j = Math.min(fr(y / 0.19), fr(x / 0.36 + (Math.floor(y / 0.19) % 2) * 0.5)) < 0.09 ? 1 : 0; p.set(x, y, f * (W + 0.04 * ring - 0.014 * j * (1 - ring))); c.copy(base).lerp(PALE, 0.1 + 0.25 * ring).multiplyScalar(j && !ring ? 0.75 : 1); });
  out.grid(N, 4, (a, b, p, c) => { const x = xs(a); p.set(x, under(x), W * (b / 2 - 1)); c.copy(base).multiplyScalar(0.8); });
  out.grid(N, 2, (a, b, p, c) => { p.set(xs(a), y1 + 0.02, W * (1 - b)); c.copy(pale); }); for (const s of [-1, 1]) { out.block(0, y1 + 0.1, s * (W - 0.05), L, 0.17, 0.12, pale); for (let k = 0; k <= many * 2; k++) out.block(-L / 2 + (L * k) / (many * 2), y1 + 0.17, s * (W - 0.05), 0.17, 0.32, 0.17, pale); }
}

// ---- on top of a section ----
// Rough rock with moss on it, higher behind than in front.
function crag(out, { y1, wide: A, theme, seed, sky }, { ds }) {
  const base = sky ? CLOUD : new Color(theme.wall), D = (DEEP[1] - DEEP[0]) / 2 + 0.05, N = Math.round((2 * A) / ds / 1.4), M = Math.round((2 * D) / ds / 1.4);
  out.grid(N, M, (a, b, p, c) => { const x = (a / N - 0.5) * 2 * A, z = (0.5 - b / M) * 2 * D, e = cl(Math.min(A - Math.abs(x), D - Math.abs(z)) / 0.5), n = n3(x * 0.6, z * 0.8, seed, 2), ridge = 1 - 2 * Math.abs(n3(x * 0.9, z * 1.1, seed, 5)), y = -0.12 + (0.3 + 0.16 * n + 0.6 * Math.max(0, -z / D) * (0.6 + 0.4 * n3(x * 0.8, 1, seed, 1)) + (sky ? 0 : 0.14 * ridge) + 0.05 * n3(x * 3, z * 3, seed, 7)) * Math.sqrt(e); p.set(x, y1 + y, ZM + z); c.copy(base).lerp(PALE, 0.1 + 0.25 * Math.max(0, y) + 0.06 * n); if (!sky) c.lerp(GREEN, 0.7 * sm(-0.1, 0.35, n3(x * 0.8, z, seed, 9)) * sm(0.75, 0.2, ridge)); });
}
// A way over the roof, between two walls with teeth.
function deck(out, { y1, wide: A, theme }, { ds }) {
  const base = new Color(theme.wall), pale = base.clone().lerp(PALE, 0.35), D = (DEEP[1] - DEEP[0]) / 2 + 0.08, N = Math.round((2 * A) / ds / 1.4), M = Math.round((2 * D) / ds / 1.4);
  out.grid(N, M, (a, b, p, c) => { const x = (a / N - 0.5) * 2 * A, z = (0.5 - b / M) * 2 * D, q = 0.42, j = Math.min(fr(x / q), 1 - fr(x / q), fr(z / q), 1 - fr(z / q)) * q; p.set(x, y1 + (Math.min(A - Math.abs(x), D - Math.abs(z)) < 0.02 ? -0.12 : 0.05 + 0.015 * sm(0, 0.03, j)), ZM + z); c.copy(base).lerp(PALE, 0.2 + 0.1 * hs(Math.floor(x / q), Math.floor(z / q), 3)).multiplyScalar(j < 0.02 ? 0.7 : 1); });
  for (const s of [-1, 1]) { const z = ZM + s * (D - 0.1); out.block(0, y1 + 0.11, z, 2 * A - 0.04, 0.22, 0.17, pale); for (let k = 0, many = Math.round(A / 0.24); k < many; k++) out.block(((k + 0.5) / many - 0.5) * 2 * (A - 0.05), y1 + 0.29, z, 0.23, 0.17, 0.17, pale); }
}
// Clouds are clay too, so they are piled up from the ground to what they carry.
function clouds(out, { y0, y1 }, { post: [round, up] }) {
  const H = y1 - y0 + 0.5, color = new Color(); for (const [k, x] of [-3.6, -1.8, 0, 1.8, 3.6].entries()) for (const z of [-0.55, 0.6]) { const s = k * 3 + (z > 0 ? 1 : 0), R = 0.72 + 0.14 * hs(s); out.grid(round * 2, up, (i, b, p, c) => { const t = b / up, a = -(i / (round * 2)) * 2 * PI, X1 = Math.cos(a), Z1 = Math.sin(a), puff = 0.5 + 0.5 * Math.abs(n3(X1 * 1.6 + s, t * 3.2, Z1 * 1.6, 4)) + 0.3 * n3(X1 * 3 + s, t * 6, Z1 * 3, 6), r = R * (0.78 + 0.5 * Math.pow(Math.abs(t - 0.5) * 2, 2)) * (0.75 + 0.5 * puff); p.set(x + X1 * r, y0 - 0.25 + t * H, z + Z1 * r * 0.85); color.copy(CLOUD).lerp(DUSK, 0.4 * (1 - puff)); c.copy(color); }); }
}

// ---- the turret ----
// Round behind, and open in front where stairs wind up round a pillar. Without stairs it is closed all round. Its roof is laid with scales of clay.
function turret(out, { y0, y1, doors, theme, seed }, { ds, post: [round] }, q) {
  const { rx, rz, room, zc, newel, tread, rise, spire } = TURRET, open = doors.length > 0, h = y1 - y0, base = new Color(theme.wall).offsetHSL(0, -0.03, -0.02), pale = base.clone().lerp(PALE, 0.35), E = SHELLS[theme.kind][theme.outside], a0 = open ? 0.78 : 0, edge = [rx * Math.sin(a0), ZM + rz * Math.cos(a0)], up = Math.max(6, Math.round(h / ds / 1.3)), oval = (a, r = 0) => [(rx + r) * Math.sin(a), ZM + (rz + r) * Math.cos(a)];
  const course = (y) => { const v = Math.abs(((y - y0) % HIGH) - (HIGH - 0.09)); return sm(0.075, 0.055, v); }, NS = Math.max(16, Math.round(6.6 / ds)), skin = (s, y, c, e = 1) => { const w = E.w(s + 60, 0.02 + ((y - y0) % (HIGH - 0.03)), seed & 15, 9), r = course(y); c.copy(base).lerp(PALE, r > 0.5 ? 0.3 : 0.08 + (w.light || 0)).multiplyScalar(r > 0.5 ? 1 : 1 - (w.dark || 0)); if (w.moss && r < 0.5) c.lerp(GREEN, 0.6 * w.moss); return Math.max(cl(w.d, -0.05, 0.13), 0.1 * r) * e; };
  out.grid(NS, up, (a, b, p, c) => { const t = a0 + (2 * (PI - a0) * a) / NS, y = y0 + (h * b) / up, e = open ? sm(0, 0.1, Math.min(t - a0, 2 * PI - a0 - t)) : 1, [x, z] = oval(t, skin(t * 1.15, y, c, e)); p.set(x, b ? y : y - 0.05, z); });
  if (open) {
    // The room for the stairs, with the doors to both sides in it.
    const line = edge[1] - zc, arc = PI * room, all = 2 * line + arc, NI = Math.max(12, Math.round(all / ds)), side = (s) => { if (s < line) { const f = s / line; return [-(edge[0] + (room - edge[0]) * f), edge[1] + (zc - edge[1]) * f, 1, 0]; } if (s > line + arc) { const f = (all - s) / line; return [edge[0] + (room - edge[0]) * f, edge[1] + (zc - edge[1]) * f, -1, 0]; } const b = ((s - line) / arc - 0.5) * PI; return [room * Math.sin(b), zc - room * Math.cos(b), -Math.sin(b), Math.cos(b)]; }, where = { [-1]: line + arc * 0.13, 0: line + arc / 2, 1: line + arc * 0.87 };
    out.grid(NI, up, (a, b, p, c) => { const s = (all * a) / NI, y = y0 + (h * b) / up, [x, z, nx, nz] = side(s); let d = 0.012 * n3(s * 3, y * 3, seed, 4), dark = 0.1, ring = 0; const k = Math.floor(y / 0.17), j = Math.min(fr(s / 0.34 + (k % 2) * 0.5), 1 - fr(s / 0.34 + (k % 2) * 0.5)) * 0.34; if (Math.min(j, fr(y / 0.17) * 0.17) < 0.014) { d -= 0.014; dark = 0.3; } for (const o of doors) { if (!(o.side in where)) continue; const u = s - where[o.side], v = y - o.y - 0.09, far = v < 0.42 ? Math.abs(u) : Math.hypot(u, v - 0.42); if (v < 0 || v > 0.75) continue; const hole = sm(0.2, 0.18, far); if (hole) { d = -0.1 * hole; dark = 0.1 + 0.72 * hole; } else if (far < 0.27) { d = 0.03; ring = 1; } } p.set(x + nx * d, y, z + nz * d); c.copy(ring ? pale : base).lerp(PALE, 0.12).multiplyScalar(ring ? 1 : 1 - dark); });
    // Bands across the front hold it together, one to every other floor, and a lintel under the roof.
    const band = (ya, yb) => { const n = Math.max(6, Math.round(1.1 / ds)), at = (k, back) => { const t = -a0 + (2 * a0 * k) / n, [x, z] = oval(t, 0.05); return [x, back ? z - 0.2 : z]; }, m = Math.max(2, Math.round((yb - ya) / ds)), arch = (k) => 0.1 * Math.pow(Math.abs(k / n - 0.5) * 2, 2.5); out.grid(n, m, (a, b, p, c) => { const [x, z] = at(a), y = ya - arch(a) + ((yb - ya + arch(a)) * b) / m; p.set(x, y, z); skin(x, y, c); c.lerp(PALE, 0.18); }); out.grid(n, 1, (a, b, p, c) => { const [x, z] = at(a, !b); p.set(x, ya - arch(a), z); c.copy(base).multiplyScalar(0.8); }); out.grid(n, 1, (a, b, p, c) => { const [x, z] = at(a, b); p.set(x, yb, z); c.copy(pale); }); out.grid(n, 1, (a, b, p, c) => { const [x, z] = at(n - a, true); p.set(x, b ? yb : ya - arch(n - a), z); c.copy(base).multiplyScalar(0.8); }); };
    for (let y = y0 + 2 * HIGH; y < y1 - 1.2; y += 2 * HIGH) band(y - 0.18, y); band(y1 - 0.34, y1);
    turned(out, 0, y0, zc, h, (t, a) => newel * (1 + 0.07 * Math.sin(3 * a + t * h * 7)), seed, 0.02, 1, [q ? round : 10, Math.max(8, Math.round(h / ds / (q ? 1.5 : 1)))], pale);
    stairs(out, { doors, zc, newel, tread, rise, room }, base.clone().lerp(PALE, 0.4), q); disc(out, y0 + 0.03, 1); disc(out, y1 - 0.3, -1);
  }
  function disc(o, y, way) { const n = 28; o.grid(n, 2, (a, b, p, c) => { const t = way * (a / n) * 2 * PI, r = 1 - b / 2; p.set(rx * 0.92 * r * Math.sin(t), y, ZM + rz * 0.92 * r * Math.cos(t)); c.copy(base).multiplyScalar(way > 0 ? 0.95 : 0.75); }); }
  // The roof: an eave that stands out, and rows of scales up to a ball at the top.
  const slate = new Color(theme.accents[seed % theme.accents.length]).lerp(SLATE, 0.55), N = Math.max(24, Math.round(7 / ds)), M = Math.max(14, Math.round((spire * 1.15) / ds)), wide = (t) => Math.pow(1 - t, 0.94) * (1.14 + 0.12 * Math.pow(1 - t, 6)), H = 0.155;
  out.grid(N, M, (a, b, p, c) => { const t = b / M, g = -(a / N) * 2 * PI + PI, l = t * spire * 1.1, k = Math.floor(l / H), f = fr(l / H), many = Math.max(5, Math.round((wide((k * H) / spire / 1.1) * 7.2) / 0.2)), u = fr((a / N) * many + (k % 2) * 0.5) - 0.5, round1 = f - 0.35 * (1 - Math.sqrt(Math.max(0, 1 - 4 * u * u))), d = 0.05 * (1 - cl(round1)) * (t < 0.97 ? 1 : 0), id = hs(Math.floor((a / N) * many + (k % 2) * 0.5) % many, k, seed), w = wide(t); p.set(-(rx * w + d) * Math.sin(g), y1 - 0.06 + t * spire, ZM + (rz * w * (1 - 0.25 * t) + d) * Math.cos(g)); c.copy(slate).offsetHSL(0, 0, 0.1 * (id - 0.4)).multiplyScalar(round1 < 0.06 || Math.abs(u) > 0.46 ? 0.68 : 1); });
  out.grid(N, 2, (a, b, p, c) => { const g = (a / N) * 2 * PI, w = b / 2; p.set(rx * (wide(0) * (1 - w) + 0.5 * w) * Math.sin(-g), y1 - 0.06 - 0.02 * w, ZM + rz * (wide(0) * (1 - w) + 0.5 * w) * Math.cos(-g)); c.copy(slate).multiplyScalar(0.6); });
  turned(out, 0, y1 + spire - 0.24, ZM, 0.42, (t) => (t < 0.35 ? 0.05 : 0.105 * Math.sqrt(Math.max(0, 1 - ((t - 0.66) / 0.34) ** 2))), seed, 0, 1, [q ? 24 : 8, q ? 20 : 8], pale);
  return open ? Array.from({ length: Math.ceil(h / 2.2) }, (_, k) => ({ x: 0, y: y0 + 0.9 + k * 2.2, z: zc + 0.75, power: 0.9, far: 2.6 })) : [];
}
// Steps let into the pillar at one end and into the wall at the other. They begin at the lowest door and end at the highest, and there is a landing at each.
function stairs(out, { doors, zc, newel, tread, rise, room }, color, q) {
  const list = [...doors].sort((a, b) => a.y - b.y), low = list[0], high = list.at(-1), side = (s) => (s === 0 ? PI : s === 2 ? 0 : s * PI * 0.74), y0 = low.y + 0.09, n = Math.max(1, Math.round((high.y - low.y) / rise)), want = side(high.side) - side(low.side), turn = 2 * PI * Math.round(((n * PI) / 9 - want) / (2 * PI)) + want, each = turn / n, soup = [], at = (a, r, y) => [r * Math.sin(a), y, zc + r * Math.cos(a)], quad = (a, b, c, d) => soup.push(a, b, c, a, c, d);
  const wedge = (a, b, top, deep, r1) => { const r0 = newel - 0.03, cuts = Math.max(1, Math.round(Math.abs(b - a) / (q ? 0.18 : 0.4))); if (b < a) [a, b] = [b, a]; for (let k = 0; k < cuts; k++) { const u = a + ((b - a) * k) / cuts, v = a + ((b - a) * (k + 1)) / cuts; quad(at(u, r0, top), at(u, r1, top), at(v, r1, top), at(v, r0, top)); quad(at(u, r1, top - deep), at(v, r1, top - deep), at(v, r1, top), at(u, r1, top)); if (q) quad(at(u, r1, top - deep), at(u, r0, top - deep), at(v, r0, top - deep), at(v, r1, top - deep)); } quad(at(a, r0, top - deep), at(a, r1, top - deep), at(a, r1, top), at(a, r0, top)); quad(at(b, r1, top - deep), at(b, r0, top - deep), at(b, r0, top), at(b, r1, top)); };
  for (let k = 0; k < n; k++) wedge(side(low.side) + each * k, side(low.side) + each * (k + 1.08), y0 + (k + 1) * ((high.y - low.y) / n), 0.17, tread); for (const o of list) wedge(side(o.side) - 0.42, side(o.side) + 0.42, o.y + 0.09, 0.15, room + 0.02);
  out.loose(soup, color);
}
