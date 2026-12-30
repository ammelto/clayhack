// The clay of the treasure room, cut by the numbers in a worker (cutter.js) from its plan (plan.js): the floor and what is laid in it, the vault, the great arch, the rows of seats, the steps it
// stands on, the bed the treasure lies on, and the rock all round. `k` is how fine: 1 is the finest.
import { Color, SRGBColorSpace } from 'three';
import { lump } from '../../../models/bodies/lump.js';
import { Dough } from '../dough.js';
import { BACK as Z0, HALF as X } from '../measures.js';
import { cl, fr, n3, sm, vor } from '../relief.js';
import { groundAt } from '../scenes.js';
import { SEAT, shapeOf } from './plan.js';
import { BOW, GOLD, GROUND, STRIPES, looksOf } from './types.js';

const { PI, abs, asin, atan2, cos, floor, hypot, max, min, round, sin, sqrt } = Math, WHITE = new Color(0xffffff), CREAM = new Color(0xf2e4cf), HOT = new Color(0xff7a20), BLUE = new Color(0x3d5f8f), PALE = new Color(0xfff6e6), DUST = new Color(0xc9bcae);
export const PARTS = ['floor', 'vault', 'arch', 'seats', 'steps', 'hoard', 'rock'];

export function cutRoom({ part, plan, land }, q = 0) {
  const s = shapeOf(plan), looks = looksOf(plan, s.seg), out = { clay: new Dough(), floor: new Dough(), glaze: new Dough() }, c2 = new Color();
  // Where two segments meet, the clay of one is smeared over the other.
  const smear = (c, i, j, v) => (plan.kept.all ? c.set(GOLD) : c.copy(looks.list[i].wall).lerp(looks.list[j].wall, v > 0 ? 0.85 : 0.15).lerp(CREAM, 0.18));
  CUT[part](out, { ...plan, ...s, list: looks.list, one: looks.one, ornate: looks.ornate, smear, c2, land }, [0.3, 0.55, 1][q], q);
  return Object.fromEntries(Object.entries(out).map(([name, d]) => [name, d.done()]));
}
const CUT = { floor: ground, vault, arch: front, seats, steps: foot, hoard, rock };
const stoneOf = ({ one }, t, a = 1) => one.wall.clone().lerp(one.trim, t).multiplyScalar(a);

function ground({ clay, floor: under }, R, k) {
  const { W, Zf, F, hx, hz, seg, grade, rainbow, wedge, list, one, smear, xe, inner, zA } = R, NU = round(900 * k), NV = round(460 * k), z0 = Z0 - 0.05, z1 = Zf + 0.05;
  (rainbow ? under : clay).grid(NU, NV, (i, j, p, c) => {
    const x = (i / NU - 0.5) * (2 * W + 0.24), z = z1 + ((z0 - z1) * j) / NV, e = min(W + 0.12 - abs(x), z1 - z), D = hypot(x - hx, z - hz); let h = 0; if (hid(x, z)) { p.set(x, F, z); c.copy(one.wall); return; }
    const w = seg && wedge(x, z), { L, metal, tone } = w ? list[w.i] : one;
    if (seg) {
      const q = GROUND[L.ground](x, z, D, atan2(z - hz, x - hx) / (2 * PI) + 0.5); c.copy(tone[q.t]).multiplyScalar(q.k); h = q.h; if (q.metal) c.set(metal); if (q.hot) c.lerp(HOT, q.hot); if (e > 0.08 && e < 0.16) { c.set(metal); h = 0.012; }
      if (rainbow) { const v = (D - 0.86) / 0.29, b = floor(v), f = v - b; if (b >= 0 && b < 7) { c.set(STRIPES[b]).lerp(WHITE, 0.04); h = 0.012 * sqrt(max(0, 1 - (2 * f - 1) ** 6)); } }
      if (w.e < 0.075) { const pr = 0.5 + 0.5 * cos(D * 42), wide = 0.044 + 0.01 * pr; if (w.e < wide) { smear(c, w.i, w.j, n3(x * 9, z * 9, 3, 2) + (w.e - 0.012) * 14 * (n3(x * 5, z * 5, 1, 1) > 0 ? 1 : -1)); h = 0.004 + 0.016 * sqrt(1 - (w.e / wide) ** 2) - 0.007 * pr; } else { c.multiplyScalar(0.62); h = -0.004; } }
    } else if (!grade) { const q = 0.3, s = x / q + 0.5 * n3(x * 2, z * 2, 1, 2), b = z / q + 0.5 * n3(x * 2, z * 2, 7, 2), jn = min(fr(s), 1 - fr(s), fr(b), 1 - fr(b)), id = n3(floor(s) * 3.1, floor(b) * 5.3, 2, 1), gone = id < -0.28; c.copy(tone[id > 0 ? 0 : 1]).multiplyScalar(gone ? 0.62 : jn < 0.06 ? 0.72 : 1 + 0.2 * id); h = gone ? -0.02 : 0.012 * sm(0.03, 0.1, jn) + 0.012 * id; }
    else { const t = atan2(z - hz, x - hx) / (2 * PI) + 0.5, ring = max(0, floor(D / 0.32)), many = max(8, round(((ring + 0.5) * 6.3) / 8) * 8), s = t * many, jn = (min(fr(s), 1 - fr(s)) * 2 * PI * D) / many, f = fr(D / 0.32), jr = min(f, 1 - f) * 0.32, J = min(jn, jr); c.copy(tone[(floor(s) + ring) & 1]); if (J < 0.014) c.multiplyScalar(0.78); h = 0.008 * sm(0.005, 0.03, J); if (grade === 2 && ((ring % 4 === 3 && jr > 0.02 && f < 0.3) || (e > 0.08 && e < 0.17))) { c.set(metal); h = 0.011; } }
    p.set(x, F + h - 0.03 * sm(0.05, 0, e), z);
  }, (i, j) => !hid((i / NU - 0.5) * (2 * W + 0.24), z1 + ((z0 - z1) * (j + 1)) / NV));
  function hid(x, z) { return z < zA - 0.1 && (abs(x) > xe + 0.2 || z < R.rowZ(inner, x) - 0.15); }      // under the seats, and behind the wall
}

// A wall that goes round in a horseshoe, and half a dome on it whose ribs all meet at the crown of the arch.
function vault({ clay }, R, k) {
  const { seg, NS, long, hs, up, d, zA, F, high, ribs, rib, n, grade, wall: foot, segU, list, one, ornate, smear } = R, NU = round(900 * k), NV = round((90 * high + 90) * k), cell = long / ribs, cuts = seg ? seg.ends.slice(1, -1).map((e) => e * long) : [], at = [];
  if (seg) seg.list.forEach((_, i) => { const s0 = seg.ends[i] * long, w = (seg.ends[i + 1] - seg.ends[i]) * long, m = max(1, round(w / (cell * 1.25))); for (let j = 1; j < m; j++) at.push(s0 + (w * j) / m); if (!i) at.push(0); if (i === NS - 1) at.push(long); });
  clay.grid(NU, NV, (i, j, p, c) => {
    const s = long * (1 - i / NU), v = j / NV, [x0, z0] = foot(s), wall = v < 0.25, ph = wall ? 0 : ((v - 0.25) / 0.75) * (PI / 2), q = cos(ph), y0 = wall ? (v / 0.25) * hs : hs + up * sin(ph), w = fr(s / cell), near = max(q, 0.02) * (seg ? min(...at.map((b) => abs(b - s))) : min(w, 1 - w) * cell), si = seg ? segU(s / long) : 0, { L, wall: base, trim, metal } = seg ? list[si] : one, on = sm(rib, rib * 0.55, near), line = sm(rib * 0.3, rib * 0.2, near);
    let e = (0.05 + 0.006 * n) * on, dark = 0, tr = 0.35 * on, art = null, seam = null; const hy = wall ? y0 : hs + ph * (up + d) * 0.5;
    if (seg) { const top = hs + (PI / 2) * (up + d) * 0.5, sc = L.night ? 1 : max(1, (top / 1.5) * 0.8), yy = cl(hy / sc, 0.002, L.night ? 99 : 1.49), fade = sm(0.04, 0.2, q) * (1 - on); art = L.night && hy > hs + 0.75 * up ? { d: 0, dark: 0, light: 0, c: L.night } : L.relief(s / sc + 3, yy, 1); e += min(0.2, (art.d || 0) * min(sc, 1.6)) * fade; dark = (art.dark || 0) * fade; tr = on > 0.5 ? (line > 0.5 ? 1.5 : 0.5) : 0.9 * (art.light || 0); }
    else if (!grade) e += 0.09 * n3(x0 * 1.3, hy * 1.9, z0, 6) * (1 - on) + 0.03 * n3(x0 * 4, hy * 4, z0 * 4, 3);
    else { const row = fr(hy / 0.5), into = sm(rib + 0.03, rib + 0.055, near) * sm(0.1, 0.16, row) * sm(0.9, 0.84, row) * (q > 0.16 ? 1 : 0); e -= 0.045 * into; dark = grade === 2 ? 0 : 0.2 * into; tr = max(tr, (1 - into) * 0.45); if (grade === 2) { if (on > 0.5 && line > 0.5) tr = 1.5; if (into > 0.6) tr = -1; } }
    const ledge = sm(hs - 0.06, hs - 0.045, y0) * sm(hs + 0.045, hs + 0.03, y0); if (ledge > 0.2 && (grade || seg)) { e = max(e, 0.07 * ledge); tr = ornate ? 1.5 : 0.8; dark = 0; art = null; }
    if (cuts.length) {
      let ds = 99, b = 0; cuts.forEach((u, m) => { const v1 = abs(u - s) * max(q, 0); if (v1 < ds) { ds = v1; b = m; } }); e += 0.022 * ((si * 5) % 3); const pr = 0.5 + 0.5 * cos(hy * 34 + b), wide = (0.088 + 0.018 * pr) * cl(q * 2.2, 0.35, 1);
      if (ds < wide) { e = 0.075 + 0.07 * sqrt(1 - (ds / wide) ** 2) - 0.032 * pr * (1 - (ds / wide) ** 2); seam = [b, 1]; } else if (ds < wide + 0.03) { e -= 0.02; seam = [b, 0]; } else if (ds < wide + 0.1) { const cut = min(fr((hy + ds) / 0.05), fr((hy - ds) / 0.05)); if (cut < 0.2) { e -= 0.012; dark = max(dark, 0.32); } }
    }
    if (i === 0 || i === NU) e = -0.03;      // its front edge comes out to the arch, or one could see past it
    const P = [x0 * q, y0 - hs * 0.6, -z0 * q], l = hypot(...P) || 1, f = 1 - e / l; p.set(P[0] * f, F + hs * 0.6 + P[1] * f, zA + P[2] * f); c.copy(base); if (L.sky && !wall) c.lerp(R.c2.set(L.sky), sm(0, 0.5, ph));
    if (tr < 0) c.lerp(BLUE, 0.8); else if (tr > 1) c.set(metal); else c.lerp(grade === 2 ? PALE : trim, tr); if (art?.c && on < 0.5) c.set(art.c); c.multiplyScalar(1 - dark); if (art?.hot && on < 0.5) c.lerp(HOT, cl(art.hot)); if (seam) { if (seam[1]) smear(c, seam[0], seam[0] + 1, (s < cuts[seam[0]] ? -1 : 1) * 0.25 + n3(hy * 5, s * 6, 2, 3)); else c.multiplyScalar(0.55); }
  });
}

// The great arch, that holds up everything over it, in blocks as wide as the load is heavy.
function front({ clay }, R, k) {
  const { a, hs, up, H, F, zA, thick, n, seg, NS, segU, list, one, ornate, grade, rainbow, arch } = R, NX = round(1000 * k), NY = round(220 * k), WX = X + 0.08, ring = thick * 0.82, many = 19 + 2 * round(6 - n * 0.4);
  clay.grid(NX, NY, (i, j, p, c) => {
    const x = (i / NX - 0.5) * 2 * WX, lo = arch(x), y = lo + (H + 0.02 - lo) * (j / NY), ax = abs(x), v = max(0, y - hs), f = hypot(x / a, v / up), gr = hypot(x / (a * a), v / (up * up)) / max(f, 1e-6), D = y < hs ? ax - a : (f - 1) / gr, on = sm(ring + 0.012, ring - 0.012, D), an = atan2(v / up, x / a), sg = y < hs ? y / 0.3 : (an / PI) * many, jn = min(fr(sg), 1 - fr(sg)), key = abs(an - PI / 2) < PI / many / 2 && y > hs, top = y > H - 0.09;
    const u = y < hs ? (x > 0 ? 0 : 1) : (floor(sg) + 0.5) / many, { wall, trim, metal } = !seg || key || top ? one : list[on > 0.5 ? segU(u) : x > 0 ? 0 : NS - 1]; let e = 0.09 * on + (key ? 0.05 * on : 0) - 0.03 * on * sm(0.09, 0.03, jn) + (grade ? 0 : 0.05 * n3(x * 3, y * 3, 2, 4)), t = 0.25 * on;
    if (!on && grade) { const b = fr(x / 0.36 + (floor(y / 0.17) % 2) * 0.5), h = fr(y / 0.17); if (min(b, 1 - b) * 0.36 < 0.012 || min(h, 1 - h) * 0.17 < 0.012) e -= 0.014; } if (top) { e = max(e, 0.12); t = 0.6; }
    p.set(x, F + y, zA + 0.02 + e); c.copy(wall).lerp(trim, t).multiplyScalar(on && jn < 0.06 ? 0.75 : 1 + 0.06 * on * n3(floor(sg) * 7, 1, 1, 1)); if (ornate && ((on > 0.5 && (D < 0.035 || D > ring - 0.03)) || key || top)) c.set(metal);
    if (rainbow && on > 0.5 && !key && !top) { const b = cl(D / ring, 0, 0.999) * 7, g = b - floor(b); c.set(STRIPES[floor(b)]).multiplyScalar(jn < 0.05 || g < 0.08 || g > 0.92 ? 0.8 : 1); p.z += 0.03 * sqrt(max(0, 1 - (2 * g - 1) ** 2)); }
  });
  const NS2 = round(400 * k); clay.grid(NS2, 4, (i, j, p, c) => { const t = i / NS2, x = t < 0.1 ? -a : t > 0.9 ? a : -a * cos(((t - 0.1) / 0.8) * PI), y = t < 0.1 ? (t / 0.1) * hs : t > 0.9 ? ((1 - t) / 0.1) * hs : hs + up * sin(((t - 0.1) / 0.8) * PI), q = seg ? list[segU(1 - t)] : one; p.set(x, F + y, zA - 0.04 + (j / 4) * 0.14); c.copy(q.wall).lerp(q.trim, 0.3); });
}

// The rows, one behind the other, with a flight of steps up the middle that is one square wide.
function seats({ clay }, R, k, q) {
  const { rows, xe, F, zc, seg, wedge, list, one, ornate, grade, smear, kept } = R, NX = round(420 * k), M = [8, 14, 26][q];
  rows.forEach(({ rad, y }, i) => {
    const last = i === rows.length - 1, low = last ? 0 : rows[i + 1].y, line = []; for (let b = 0; b <= M; b++) line.push([0, low - 0.03 + ((y + 0.005 - low) * b) / M]); line.push([-0.004, y - 0.012], [-0.013, y - 0.004], [-0.026, y], [-0.12, y], [-SEAT - 0.12, y]);
    clay.grid(NX, line.length - 1, (u, b, p, c) => {
      const x = -xe + (2 * xe * u) / NX, [back, h] = line[b], t = asin(x / rad); let e = 0, m = 0.2; if (last && (grade || seg) && h > 0.03 && h < y - 0.05 && !back) { const wd = 0.3, v = (fr((t * rad) / wd + 0.5) - 0.5) * wd, sp = y - 0.19, far = h < sp ? abs(v) : hypot(v, h - sp), hole = sm(0.1, 0.088, far); e = 0.03 * hole; m = far > 0.1 && far < 0.122 ? 0.8 : 0.2 - 0.5 * hole; }
      const r = rad - back + e, px = r * sin(t), pz = zc - r * cos(t), w = seg && wedge(px, pz), l = w ? list[w.i] : one; p.set(px, F + h + (w && w.e < 0.035 && back < 0 ? 0.008 : 0), pz); c.copy(l.wall).lerp(l.trim, max(0, m)).multiplyScalar((m < 0 ? 0.75 : 1) * (grade ? 1 : 0.95 + 0.12 * n3(x * 2, h * 6, i, 2)));
      if (ornate && back <= 0 && back > -0.02 && h > y - 0.05) c.set(l.metal); if (w && w.e < 0.06) { if (w.e < 0.045) smear(c, w.i, w.j, n3(px * 9, h * 9, pz * 9, 2)); else c.multiplyScalar(0.6); }
    });
    for (const s of [-1, 1]) { const t = asin((s * xe) / rad), end = [[0, low - 0.03], [0, y - 0.01], [-SEAT - 0.12, y - 0.01], [-SEAT - 0.12, low - 0.03]].map(([back, h]) => [(rad - back) * sin(t), F + h, zc - (rad - back) * cos(t)]), l = seg ? list[s > 0 ? 0 : R.NS - 1] : one; const o = s > 0 ? [0, 3, 2, 0, 2, 1] : [0, 1, 2, 0, 2, 3]; clay.loose(o.map((v) => end[v]), l.wall.clone().lerp(l.trim, 0.2)); }
    if (!kept.all && !kept.garden) { const h = y - low, z0 = R.rowZ(rad, 0), step = stoneOf(R, 0.75); for (let j = 1; j < 4; j++) clay.block(0, F + low + (h * j) / 8 - 0.01, z0 - 0.01 + 0.0275 * (4 - j), 0.14, (h * j) / 4 + 0.02, 0.055 * (4 - j) + 0.02, step); }
  });
}

// What it stands on: the steps, with room on the lowest for what is written there, and what the hero stands on.
function foot({ clay, glaze }, R, k, q) {
  const { W, F, Zf, o, steps, WORD, foot: deep, kept, burst, R0, rings, hx, hz, one, grade, ornate } = R, step = [0.3, 0.14, 0.07][q], put = (to, g, color) => { to.geometry(g, { color }); g.dispose(); };
  for (let i = 0; i <= steps; i++) { const e = 0.18 * i + 0.04, y = F - 0.13 * i, last = i === steps; put(kept.all ? glaze : clay, lump(-W - 0.14 - e, W + 0.14 + e, y - 0.17 - (last ? WORD + deep + 0.5 : 0), y - (i ? 0.012 : 0.035), Z0 - 0.3 - o - e, Zf + e, 0.05, { step, flat: last }), kept.all ? new Color(i % 2 ? GOLD : 0xfffaf2) : stoneOf(R, i % 2 ? 0.35 : 0.08, i % 2 ? 1 : 0.94)); }
  if (burst) { const g = lump(-R0, R0, F - 0.02, F + 0.085, hz - R0 * 0.75, hz + R0 * 0.75, 0.03, { step: max(0.05, step * 0.6) }), p = g.attributes.position; for (let j = 0; j < p.count; j++) { const x = p.getX(j), z = p.getZ(j); p.setX(j, x + 0.05 * n3(x * 3, z * 3, 1, 1)); p.setZ(j, z + 0.05 * n3(x * 3, z * 3, 4, 1)); } g.computeVertexNormals(); put(clay, g, DUST); return; }
  const N = [40, 64, 96][q]; for (let i = 0; i < rings; i++) { const r = R0 - i * 0.085 + 0.04, line = [[r, -0.01], [r + 0.012, 0.02], [r + 0.012, 0.065], [r + 0.004, 0.08], [r - 0.012, 0.085], [r * 0.5, 0.085], [0, 0.085]], shiny = kept.all || (i % 2 && ornate), color = kept.all ? new Color(i === rings - 1 ? 0xffffff : BOW[i]) : i % 2 && grade + ornate ? new Color(one.metal) : one.wall.clone().lerp(WHITE, 0.2); (shiny ? glaze : clay).grid(N, line.length - 1, (u, b, p, c) => { const t = -(u / N) * 2 * PI, [l, h] = line[b]; p.set(hx + cos(t) * l, F + i * 0.085 + h, hz + sin(t) * l); c.copy(color); }); }
}

// The bed of the treasure. What lies on it is put there by the page (hoard.js).
function hoard({ clay }, R, k) {
  if (!R.seg) return; const { W, Zf, zA, F, field, lies, rainbow, kaleido } = R, NU = round(420 * k), NV = round(210 * k), x1 = W + 0.12, zb = zA - 1.4, zf = Zf + 0.05, N = NU + 1, deep = new Float32Array(N * (NV + 1)), at = (i, j) => [(i / NU - 0.5) * 2 * x1, zf + ((zb - zf) * j) / NV]; for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { const [x, z] = at(i, j), on = i && j && i < NU && j < NV && lies(x, z) ? field(x, z).h : 0; deep[j * N + i] = on > 0.004 ? on : 0; }
  const gold = new Color(0xd99a20), dim = new Color(0x6a4a78); clay.grid(NU, NV, (i, j, p, c) => { const [x, z] = at(i, j), h = deep[j * N + i]; p.set(x, h ? F + h - 0.012 : F - 0.05, z); if (rainbow) c.set(BOW[kaleido(x, z)]); else c.copy(h && field(x, z).kind === 'gem' ? dim : gold); c.multiplyScalar(0.8); }, (i, j) => deep[j * N + i] || deep[j * N + i + 1] || deep[(j + 1) * N + i] || deep[(j + 1) * N + i + 1]);
}

// The room is dug into the rock: it goes up on both sides and over the top, and is broken off in blocks round the arch. Without any land it is a plain block.
function rock({ clay }, R, k) {
  const { H, F, zA, land, wide, back } = R, top = F + H; if (!land) { for (const s of [-1, 1]) { const g = lump(min(s * (X - 0.02), s * (X + 0.74)), max(s * (X - 0.02), s * (X + 0.74)), F - 0.02, top, Z0 - 0.1, zA + 0.02, 0.03, { step: 0.1, flat: true }); clay.geometry(g, { color: stoneOf(R, 0.1) }); } return; }
  const foot = wide + 0.55, head = X + 0.75, path = [[-foot - 0.35, -0.7], [-foot, 0.15], [-foot + (foot - head) * 0.45, top * 0.42], [-head - 0.1, top * 0.8], [-head + 0.35, top + 0.02], [-head + 1.2, top + 0.1]], pts = [...path, [0, top + 0.12], ...path.map(([x, y]) => [-x, y]).reverse()], run = [0]; for (let i = 1; i < pts.length; i++) run.push(run[i - 1] + hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const all = run.at(-1), NU = round((all / 0.05) * k * 0.8), long = zA - back + 0.9, NB = round((long / 0.05) * k * 0.8), NF = round(26 * k) + 3;
  const on = (s) => { let i = 1; while (i < run.length - 1 && run[i] < s) i++; const t = (s - run[i - 1]) / (run[i] - run[i - 1]); return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t]; }, tones = new Map(), S = 0.5, tone = (x, z) => { const i = round(x / S), j = round(z / S), key = i * 4096 + j; let v = tones.get(key); if (!v) { const g = groundAt(land, i * S, j * S), rgb = ([r, g1, b]) => new Color().setRGB(r, g1, b, SRGBColorSpace); tones.set(key, (v = { ...g, rock: rgb(g.rock), top: rgb(g.top) })); } return v; };
  // First from the back to the front over the top, and then in, down to the arch.
  clay.grid(NU, NB + NF, (i, j, p, c) => {
    const s = (1 - i / NU) * all, [x0, y0] = on(s), over = sm(head + 0.1, head - 0.6, abs(x0)), edge = j - NB, t = cl(edge / NF), z0 = zA + 0.12 - long * (1 - min(1, j / NB)), v = vor(s * 0.62 + 0.3 * n3(s, z0, 3, 2), (edge > 0 ? z0 + t * 1.4 : z0) * 0.8, 41), face = sm(0, 0.12, v.e), rough = (0.34 * (v.id - 0.35) * face * (1 - over) + 0.09 * n3(s * 1.6, z0 * 1.6 + t, 7, 3) + 0.03 * n3(s * 6, z0 * 6 + t * 2, 2, 5)), side = x0 < 0 ? -1 : 1;
    const x = x0 + side * rough * (1 - over), y = y0 + rough * over * 0.8 + 0.12 * over * (0.5 + 0.5 * n3(x0 * 0.9, z0 * 0.9, 5, 1)); if (edge <= 0) p.set(x, y, z0 - 0.22 * (1 - over) * v.id * sm(0.5, 0, zA + 0.12 - z0)); else { const X1 = X + 0.03, xi = cl(x, -X1, X1), yi = abs(x) > X1 ? cl(y, F - 0.3, top - 0.03) : top - 0.03, b = Math.pow(t, 0.8); p.set(x + (xi - x) * b, y + (yi - y) * b, zA + 0.12 - 0.22 * (1 - over) * v.id * (1 - t) - 0.13 * t + 0.1 * sin(PI * t) * (0.5 + n3(s * 1.4, t * 2, 3, 3))); }
    const g = tone(p.x, p.z), flat = over * (1 - sm(0.05, 0.5, t)), moss = flat * sm(0.4 - g.cover, 0.8 - g.cover, n3(p.x * 0.6, p.z * 0.6, 6, 2) * 0.7 + 0.2); c.copy(g.rock).lerp(CREAM, 0.12 * v.id).multiplyScalar((0.74 + 0.26 * face) * (0.94 + 0.1 * n3(p.x * 2, p.y * 2, p.z * 2, 4))); R.c2.copy(g.top).offsetHSL(0.02 * n3(p.x * 0.3, p.z * 0.3, 2, 8), 0.03, 0.045 * n3(p.x * 1.3, p.z * 1.3, 2, 6)); c.lerp(R.c2, 0.9 * moss);
  });
}
