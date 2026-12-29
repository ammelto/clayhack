// What there is of the finished dungeon besides its floors: the rock it all stands on, the turrets between its sections with the stairs that wind up in them, what is on
// top of a section, and the clouds under the Planes. Like the floors (storey.js) it is cut in a worker from plain numbers, each thing as it lies in its own section.
import { Color } from 'three';
import { Dough } from './dough.js';
import { BACK, FRONT, HALF, HIGH, REACH, SPAN } from './layout.js';
import { PI, cl, fr, hs, n3, sm, vor } from './relief.js';
import { SHELLS } from './shells.js';
import { FINE, GREEN, PALE, around, cutStorey, turned, wallOf } from './storey.js';

const DEEP = [BACK - 0.15, FRONT + 0.15], ZM = (DEEP[0] + DEEP[1]) / 2, CLOUD = new Color(0xeef2fa), DUSK = new Color(0xaebfe0), SLATE = new Color(0x5d6a80), STONE = new Color(0x8b8580);
export const TURRET = { rx: 1.12, rz: 1.62, room: 0.8, zc: 0.52, newel: 0.5, tread: 0.68, rise: 0.075, spire: 2.9 };      // its half width and depth, the round room for the stairs and where the middle of that is, the pillar they wind round, how far out they go

const toneOf = (p, last) => { const real = p.storeys.filter((s) => s.theme), s = last ? real.at(-1) : real[0]; return s && { kind: s.theme.kind, wall: wallOf(s.theme), accents: s.theme.accents, outside: s.outside }; };
// Each has `on`: the section or turret it is part of.
export function restOf(layout) {
  const out = [], { parts, turrets, base } = layout, last = parts.length - 1;
  for (const p of parts) {
    const low = toneOf(p, true), top = toneOf(p, false); if (!low) continue; if (p.sky) out.push({ what: 'clouds', on: p, y0: p.on, y1: p.y0 });
    if (!p.room) out.push({ what: 'rock', on: p, n: p.n, y1: 0, y0: -base, ends: [p.n === 0, p.n === last] });
    if (!p.lawn) out.push({ what: p.walk ? 'deck' : 'crag', on: p, y1: p.y1, y0: p.y1 - 0.1, wide: around(p.storeys[0].out).A, theme: top, sky: p.sky, seed: p.n * 3 + 1 });
  }
  for (const t of turrets) { const a = parts[t.n], b = parts[t.n + 1], tall = a.sky ? b : b.sky ? a : a.y1 > b.y1 ? a : b; out.push({ what: 'turret', on: t, y0: t.y0, y1: t.y1, doors: t.doors, theme: toneOf(tall, false) || toneOf(tall, true), seed: t.n * 5 + 2 }); }
  return out.map((o, n) => ({ ...o, id: layout.storeys.length + n }));
}
export function cutRest(job, q = 0) { const out = new Dough(); const lamps = ({ rock, deck, crag, clouds, turret })[job.what](out, job, FINE[q], q); return { clay: out.done(lamps || []) }; }
// Everything a worker may be asked for. The place it goes to is not its business.
export const cut = (job, q) => (job.what ? cutRest(job, q) : cutStorey(job, q));

// ---- the base ----
// Craggy rock, level under the section and falling away in front and behind, and at the ends of the row to the side as well. Moss lies where it is not too steep.
function rock(out, { n: k, y0, ends }, { ds }) {
  const base = STONE, x0 = -SPAN / 2 - (ends[0] ? 2.4 : 0.35), x1 = SPAN / 2 + (ends[1] ? 2.4 : 0.35), z0 = DEEP[0] - 2.1, z1 = DEEP[1] + 2.9, d = Math.max(0.035, ds * 1.5), N = Math.round((x1 - x0) / d), M = Math.round((z1 - z0) / d), side = HALF + REACH + 0.5, X0 = k * SPAN;
  const at = (x, z) => {
    const u = X0 + x, ex = Math.max(ends[0] ? -side - x : 0, ends[1] ? x - side : 0, 0), ez = Math.max(DEEP[0] - 0.12 - z, z - DEEP[1] - 0.12, 0), e = Math.hypot(ex, ez), t = cl((e * (1 + 0.45 * n3(u * 0.4, z * 0.4, 3, 2))) / 2.1), on = sm(0.05, 0.5, e);
    // Broken off in blocks: cells of rock, each with a slope and a height of its own, and layers that run through all of them.
    const v = vor(u * 0.75 + 0.3 * n3(u, z, 2, 1), z * 0.95, 11), tilt = (hs(Math.floor(v.id * 991), 2) - 0.5) * v.dx + (hs(Math.floor(v.id * 991), 5) - 0.5) * v.dy, crack = sm(0, 0.09, v.e), ridge = 1 - Math.abs(n3(u * 0.8, z * 0.8, 5, 4)) * 2, raw = y0 * Math.pow(sm(0, 1, t), 0.9) + on * (1 - t) * (0.5 * (v.id - 0.62) + 0.55 * tilt + 0.16 * ridge) - on * 0.12 * (1 - crack), layer = 0.21, k1 = Math.floor(raw / layer), f = raw / layer - k1, y = -0.012 + raw + on * 0.55 * (layer * (k1 + sm(0.25, 0.85, f)) - raw) + on * 0.035 * n3(u * 5, z * 5, 2, 9);
    return [Math.max(y0, Math.min(y, e < 0.4 ? 0.02 : 0.3)), ridge * 0.6 + 0.4 * (2 * v.id - 1), crack];
  };
  out.grid(N, M, (a, b, p, c) => { const x = x0 + ((x1 - x0) * a) / N, z = z1 + ((z0 - z1) * b) / M, rim = !a || !b || a === N || b === M, [y, ridge, crack] = at(x, z), [yx] = at(x + 0.05, z), [yz] = at(x, z + 0.05), steep = Math.hypot(yx - y, yz - y) / 0.05; p.set(x, rim ? y0 : y, z); const moss = sm(1.0, 0.35, steep) * sm(-0.25, 0.25, n3((X0 + x) * 0.9, z * 0.9, 6, 2) + 0.2); c.copy(base).lerp(PALE, 0.08 + 0.3 * Math.max(0, ridge)).lerp(SLATE, 0.35 * sm(0.2, -0.6, ridge)).multiplyScalar(0.62 + 0.38 * crack).lerp(GREEN, 0.8 * moss); });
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
    const line = edge[1] - zc, arc = PI * room, all = 2 * line + arc, NI = Math.max(12, Math.round(all / ds)), side = (s) => { if (s < line) { const f = s / line; return [-(edge[0] + (room - edge[0]) * f), edge[1] + (zc - edge[1]) * f, 1, 0]; } if (s > line + arc) { const f = (all - s) / line; return [edge[0] + (room - edge[0]) * f, edge[1] + (zc - edge[1]) * f, -1, 0]; } const b = ((s - line) / arc - 0.5) * PI; return [room * Math.sin(b), zc - room * Math.cos(b), -Math.sin(b), Math.cos(b)]; }, where = [line + arc * 0.13, line + arc * 0.87];
    out.grid(NI, up, (a, b, p, c) => { const s = (all * a) / NI, y = y0 + (h * b) / up, [x, z, nx, nz] = side(s); let d = 0.012 * n3(s * 3, y * 3, seed, 4), dark = 0.1, ring = 0; const k = Math.floor(y / 0.17), j = Math.min(fr(s / 0.34 + (k % 2) * 0.5), 1 - fr(s / 0.34 + (k % 2) * 0.5)) * 0.34; if (Math.min(j, fr(y / 0.17) * 0.17) < 0.014) { d -= 0.014; dark = 0.3; } for (const o of doors) { const u = s - where[o.side < 0 ? 0 : 1], v = y - o.y - 0.09, far = v < 0.42 ? Math.abs(u) : Math.hypot(u, v - 0.42); if (v < 0 || v > 0.75) continue; const hole = sm(0.2, 0.18, far); if (hole) { d = -0.1 * hole; dark = 0.1 + 0.72 * hole; } else if (far < 0.27) { d = 0.03; ring = 1; } } p.set(x + nx * d, y, z + nz * d); c.copy(ring ? pale : base).lerp(PALE, 0.12).multiplyScalar(ring ? 1 : 1 - dark); });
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
  const list = [...doors].sort((a, b) => a.y - b.y), low = list[0], high = list.at(-1), side = (s) => s * PI * 0.74, y0 = low.y + 0.09, n = Math.max(1, Math.round((high.y - low.y) / rise)), want = side(high.side) - side(low.side), turn = 2 * PI * Math.round(((n * PI) / 9 - want) / (2 * PI)) + want, each = turn / n, soup = [], at = (a, r, y) => [r * Math.sin(a), y, zc + r * Math.cos(a)], quad = (a, b, c, d) => soup.push(a, b, c, a, c, d);
  const wedge = (a, b, top, deep, r1) => { const r0 = newel - 0.03, cuts = Math.max(1, Math.round(Math.abs(b - a) / (q ? 0.18 : 0.4))); if (b < a) [a, b] = [b, a]; for (let k = 0; k < cuts; k++) { const u = a + ((b - a) * k) / cuts, v = a + ((b - a) * (k + 1)) / cuts; quad(at(u, r0, top), at(u, r1, top), at(v, r1, top), at(v, r0, top)); quad(at(u, r1, top - deep), at(v, r1, top - deep), at(v, r1, top), at(u, r1, top)); if (q) quad(at(u, r1, top - deep), at(u, r0, top - deep), at(v, r0, top - deep), at(v, r1, top - deep)); } quad(at(a, r0, top - deep), at(a, r1, top - deep), at(a, r1, top), at(a, r0, top)); quad(at(b, r1, top - deep), at(b, r0, top - deep), at(b, r0, top), at(b, r1, top)); };
  for (let k = 0; k < n; k++) wedge(side(low.side) + each * k, side(low.side) + each * (k + 1.08), y0 + (k + 1) * ((high.y - low.y) / n), 0.17, tread); for (const o of list) wedge(side(o.side) - 0.42, side(o.side) + 0.42, o.y + 0.09, 0.15, room + 0.02);
  out.loose(soup, color);
}
