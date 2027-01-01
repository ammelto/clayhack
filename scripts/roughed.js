// Any creature, roughed out of the lump of clay that the page begins with (first-clay.js). A sculptor has the mass of it first, then the limbs, then the edges, and that is what one gets by taking the finished figure, softening it until it is
// no more than a lump, and softening it less and less. There is as much clay in every step: where it is drawn out further, it gets thinner elsewhere.
import * as THREE from 'three';
import { cl, hypot, mix, noise3, sm } from '../src/models/form/shapes.js';

const H = 0.0125, LOW = [-0.8, 0, -0.7], NX = 128, NY = 100, NZ = 112, N = NX * NY * NZ, at = (i, j, k) => i + NX * (j + NY * k);
export const ROOM = [LOW[0], 0, LOW[2], LOW[0] + NX * H, NY * H, LOW[2] + NZ * H];
const place = (n) => [LOW[0] + ((n % NX) + 0.5) * H, ((Math.floor(n / NX) % NY) + 0.5) * H, LOW[2] + (Math.floor(n / (NX * NY)) + 0.5) * H];
const sum = (a) => { let n = 0; for (let i = 0; i < N; i++) n += a[i]; return n * H ** 3; };

// How full of clay every little cube of the room is, from 0 to 1. For a figure: along every line from the back to the front, where it goes into the clay and where it comes out.
export function filled(o) {
  o.updateMatrixWorld(true); const lines = Array.from({ length: NX * NY }, () => []), p = [0, 1, 2].map(() => new THREE.Vector3());
  o.traverse((m) => {
    if (!m.isMesh || !m.visible) return; const pos = m.geometry.attributes.position, ix = m.geometry.index, n = Math.min(ix ? ix.count : pos.count, m.geometry.drawRange.count);
    for (let t = 0; t + 2 < n; t += 3) {
      p.forEach((v, c) => v.fromBufferAttribute(pos, ix ? ix.getX(t + c) : t + c).applyMatrix4(m.matrixWorld)); const [a, b, c] = p, area = (b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y); if (Math.abs(area) < 1e-12) continue;
      const cell = (v, low) => (v - low) / H - 0.5 - 1.7e-4, i0 = Math.max(0, Math.ceil(cell(Math.min(a.x, b.x, c.x), LOW[0]))), i1 = Math.min(NX - 1, Math.floor(cell(Math.max(a.x, b.x, c.x), LOW[0]))), j0 = Math.max(0, Math.ceil(cell(Math.min(a.y, b.y, c.y), 0))), j1 = Math.min(NY - 1, Math.floor(cell(Math.max(a.y, b.y, c.y), 0)));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const x = LOW[0] + (i + 0.50017) * H, y = (j + 0.50017) * H, u = ((x - a.x) * (c.y - a.y) - (c.x - a.x) * (y - a.y)) / area, v = ((b.x - a.x) * (y - a.y) - (x - a.x) * (b.y - a.y)) / area;
        if (u >= 0 && v >= 0 && u + v < 1) lines[i + NX * j].push([a.z + u * (b.z - a.z) + v * (c.z - a.z), (area < 0 ? 1 : -1) * Math.sign(m.matrixWorld.determinant())]);
      }
    }
  });
  const full = new Float32Array(N);
  lines.forEach((l, n) => { l.sort((a, b) => a[0] - b[0]); let deep = 0; for (let q = 0; q + 1 < l.length; q++) { deep += l[q][1]; if (deep <= 0) continue; const a = (l[q][0] - LOW[2]) / H, b = (l[q + 1][0] - LOW[2]) / H; for (let k = Math.max(0, Math.floor(a)); k < Math.min(NZ, b); k++) full[n + NX * NY * k] = Math.min(1, full[n + NX * NY * k] + Math.min(k + 1, b) - Math.max(k, a)); } });
  return full;
}
const sampled = (f) => { const full = new Float32Array(N); for (let n = 0; n < N; n++) full[n] = cl(0.5 - f(...place(n)) / H, 0, 1); return full; };

// Softened: every cube gets some of what is round it. The table is a mirror, so that it goes on sitting on it instead of melting into it.
function soft(full, size) {
  const s = size / H; if (s < 0.3) return full; const R = Math.ceil(3 * s), w = Array.from({ length: 2 * R + 1 }, (_, i) => Math.exp(-((i - R) ** 2) / (2 * s * s))), all = w.reduce((a, b) => a + b); let from = full;
  for (const [many, step, mirror] of [[NX, 1, 0], [NY, NX, 1], [NZ, NX * NY, 0]]) {
    const to = new Float32Array(N), line = new Float32Array(many + 2 * R);
    for (let n = 0; n < N; n++) { if (Math.floor(n / step) % many) continue; line.fill(0); let any = false; for (let i = 0; i < many; i++) { const v = from[n + i * step]; if (v) any = true; line[R + i] = v; } if (!any) continue; if (mirror) for (let i = 0; i < R && i < many; i++) line[R - 1 - i] = line[R + i]; for (let i = 0; i < many; i++) { let v = 0; for (let r = 0; r <= 2 * R; r++) v += line[i + r] * w[r]; to[n + i * step] = v / all; } }
    from = to;
  }
  return from;
}
// How far every cube is from the skin, less than nothing inside the clay: the light in the folds goes by it. Right at the skin it is measured, and from there on carried through the room, there and back along every axis.
function distance(a, skin) {
  const d = new Float32Array(N).fill(9), P = NX * NY, full = (n) => a[n] >= skin;
  for (let k = 0; k < NZ; k++) for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const n = at(i, j, k); let t = 0; for (const [step, low, high] of [[1, i > 0, i < NX - 1], [NX, j > 0, j < NY - 1], [P, k > 0, k < NZ - 1]]) { let m = 9; if (low && full(n - step) !== full(n)) m = Math.abs((a[n] - skin) / (a[n] - a[n - step])); if (high && full(n + step) !== full(n)) m = Math.min(m, Math.abs((a[n] - skin) / (a[n] - a[n + step]))); if (m < 9) t += 1 / Math.max(m, 0.02) ** 2; } if (t) d[n] = H / Math.sqrt(t);
  }
  const sure = Uint8Array.from(d, (v) => (v < 9 ? 1 : 0));
  for (let way = 0; way < 8; way++) for (let kk = 0; kk < NZ; kk++) for (let jj = 0; jj < NY; jj++) for (let ii = 0; ii < NX; ii++) {
    const i = way & 1 ? NX - 1 - ii : ii, j = way & 2 ? NY - 1 - jj : jj, k = way & 4 ? NZ - 1 - kk : kk, n = at(i, j, k); if (sure[n]) continue;
    const x = Math.min(i > 0 ? d[n - 1] : 9, i < NX - 1 ? d[n + 1] : 9), y = Math.min(j > 0 ? d[n - NX] : 9, j < NY - 1 ? d[n + NX] : 9), z = Math.min(k > 0 ? d[n - P] : 9, k < NZ - 1 ? d[n + P] : 9), lo = Math.min(x, y, z), hi = Math.max(x, y, z), mid = x + y + z - lo - hi; if (lo >= 9) continue;
    let v = lo + H; if (v > mid) { v = (lo + mid + Math.sqrt(Math.max(0, 2 * H * H - (lo - mid) ** 2))) / 2; if (v > hi) { const b = lo + mid + hi, c = lo * lo + mid * mid + hi * hi - H * H; v = (b + Math.sqrt(Math.max(0, b * b - 3 * c))) / 3; } } if (v < d[n]) d[n] = v;
  }
  for (let n = 0; n < N; n++) if (full(n)) d[n] = -d[n]; return d;
}
// How thick a skin has to be taken off or put on, for there to be just so much clay in it.
function kept(d, clay) { let a = -0.15, b = 0.15; for (let t = 0; t < 14; t++) { const m = (a + b) / 2; let n = 0; for (let i = 0; i < N; i++) n += cl(0.5 - (d[i] + m) / H, 0, 1); if (n * H ** 3 > clay) a = m; else b = m; } const m = (a + b) / 2; for (let i = 0; i < N; i++) d[i] += m; return d; }
// Which lump each full cube belongs to, and the biggest of them.
function lumps(a, skin) {
  const of = new Int32Array(N), todo = []; let best = 0, most = 0, id = 0;
  for (let s = 0; s < N; s++) { if (of[s] || a[s] < skin) continue; of[s] = ++id; todo.push(s); let many = 0; while (todo.length) { const n = todo.pop(), i = n % NX, j = Math.floor(n / NX) % NY, k = Math.floor(n / (NX * NY)); many++; for (const [m, ok] of [[n - 1, i > 0], [n + 1, i < NX - 1], [n - NX, j > 0], [n + NX, j < NY - 1], [n - NX * NY, k > 0], [n + NX * NY, k < NZ - 1]]) if (ok && !of[m] && a[m] >= skin) { of[m] = id; todo.push(m); } } if (many > most) { most = many; best = id; } }
  return { of, best, id };
}
// Only what hangs together, and sitting on the board: nothing floats in the air. What is still a lump is set down on it firmly, as clay is, and does not stand on a point (firm).
function whole(a, skin, firm) {
  const { of, best } = lumps(a, skin), on = new Uint32Array(NY); for (let n = 0; n < N; n++) if (of[n]) { if (of[n] === best) on[Math.floor(n / NX) % NY]++; else a[n] = Math.min(a[n], skin * 0.5); }
  let low = on.findIndex((v) => v); if (firm) for (let t = 0; t < 6 && on[low] < 150; t++) low++; if (!low) return a;
  const b = new Float32Array(N); for (let n = 0; n < N; n++) { const j = Math.floor(n / NX) % NY; if (j >= low) b[n - low * NX] = a[n]; } return b;
}
// Where there are crumbs, which are left when a finger goes right through something thin. fs: the same step in every way they have hold of it. What one of them loses is missing in all, or it would come and go.
function crumbs(fs) {
  const off = new Float32Array(N); let any = false; for (const f of fs) { const { of, best, id } = lumps(sampled(f), 0.8); if (id < 2) continue; any = true; for (let n = 0; n < N; n++) if (of[n] && of[n] !== best) off[n] = 1; } return any ? soft(off, 0.012) : null;
}
const read = (a, x, y, z) => {
  const u = cl((x - LOW[0]) / H - 0.5, 0, NX - 1.001), v = cl(y / H - 0.5, 0, NY - 1.001), w = cl((z - LOW[2]) / H - 0.5, 0, NZ - 1.001), i = u | 0, j = v | 0, k = w | 0, n = at(i, j, k), p = u - i, q = v - j, r = w - k, P = NX * NY;
  return mix(mix(mix(a[n], a[n + 1], p), mix(a[n + NX], a[n + NX + 1], p), q), mix(mix(a[n + P], a[n + P + 1], p), mix(a[n + P + NX], a[n + P + NX + 1], p), q), r);
};

// Where the fingers go in: where the clay has changed most, on either side of it as one sees it, and where there is enough of it to take hold of. Four places: two for the fingers and two for when they have it from the other side.
const TIP = 0.085, apart = (a, b) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
function grips(now, was, skin, yaw) {
  const news = new Float32Array(N); for (let n = 0; n < N; n++) news[n] = Math.abs(now[n] - was[n]); const change = soft(news, 0.05), thick = soft(Float32Array.from(now, (v) => (v >= skin ? 1 : 0)), 0.045), side = [Math.cos(yaw), Math.sin(yaw)], sides = [[], []];
  for (let k = 1; k < NZ - 1; k += 2) for (let j = 3; j < NY - 1; j += 2) for (let i = 1; i < NX - 1; i += 2) {
    const n = at(i, j, k); if (now[n] < skin || (now[n - 1] >= skin && now[n + 1] >= skin && now[n - NX * NY] >= skin && now[n + NX * NY] >= skin)) continue;
    const g = [now[n - 1] - now[n + 1], now[n - NX] - now[n + NX], now[n - NX * NY] - now[n + NX * NY]], l = hypot(...g) || 1, across = (g[0] * side[0] + g[2] * side[1]) / l, near = (-g[0] * side[1] + g[2] * side[0]) / l; if (near < 0.1 || Math.abs(across) < 0.25) continue;
    sides[across > 0 ? 0 : 1].push({ p: place(n), much: (change[n] + 0.01) * thick[n] ** 2 * (0.5 + near), deep: Math.max(0.15, sm(0.2, 0.5, thick[n])) });
  }
  const best = (l, not) => l.filter(({ p }) => not.every((q) => apart(p, q.p) > 0.16)).reduce((a, b) => (!a || b.much > a.much ? b : a), null), a = sides.map((l) => best(l, [])), b = sides.map((l) => best(l, a.filter(Boolean))); return [a, b.map((v, i) => v || a[i])];
}

// o: the finished figure, standing in the room. lump: the form all of them begin as, and rows: in how many steps it gets there. yaw: how far it is turned away from whoever looks.
// What comes back has the form for every step, as a figure is sculpted from it: how deep the fingers are in it, and whether they have it from the other side.
export function roughed(o, lump, rows, yaw) {
  const end = filled(o), start = sampled(lump), from = distance(start, 0.5), [all, left] = [sum(start), sum(end)], steps = [], inside = (d) => Float32Array.from(d, (v) => cl(0.5 - v / (4 * H), 0, 1));
  for (let i = 1; i < rows; i++) {
    const s = i / (rows - 1), clay = mix(all, left, s), a = soft(end, 0.15 * 0.08 ** (s ** 1.25)); let d = kept(distance(a, 0.5 * Math.min(1, a.reduce((m, v) => Math.max(m, v), 0))), clay); const turned = Math.min(1, s / 0.5); if (turned < 1) for (let n = 0; n < N; n++) d[n] = mix(from[n], d[n], turned);
    d = distance(whole(inside(kept(d, clay)), 0.5, s < 0.72), 0.5); const now = inside(d), was = steps.at(-1)?.now || inside(from); steps.push({ d, now, s, grip: i < rows - 1 ? grips(now, was, 0.5, yaw) : null });
  }
  const shape = (i, hold, turned) => {
    const { d: far, s } = steps[i - 1], last = i === rows - 1, rough = last ? 0 : 0.01 * (1 - s) + 0.002, raw = (1 - sm(0, 0.5, s)) * 0.035, prints = [];
    steps.slice(0, i).forEach(({ grip }, n) => { if (!grip || last) return; const age = i - 1 - n, [a, b] = grip, ps = age || !turned ? a : b, most = age ? 0.012 * Math.max(0, 1 - age / 4) : mix(0.01, 0.055, hold); ps.forEach((g, side) => { if (g && most) prints.push([...g.p, TIP * (side ? 1.15 : 0.9), most * g.deep * (side ? 0.85 : 1)]); }); });
    return (x, y, z) => { let d = read(far, x, y, z); if (d > 0.1) return d; d += rough * noise3(x * 6, y * 6, z * 6, 9) + raw * noise3(x * 4.3 + 1, y * 4.3 + 5, z * 4.3, 7); for (const [p, q, r, w, deep] of prints) { const l = hypot(x - p, y - q, z - r) / w; if (l < 1.5) d += deep * (l < 1 ? (1 - l * l) ** 2 : 0) - deep * 0.16 * (l > 0.8 ? sm(0.8, 1.05, l) * sm(1.5, 1.05, l) : 0); } return Math.max(d, -y); };
  };
  return { clay: [all, left], form(i, hold, turned) {
    const step = steps[i - 1], f = shape(i, hold, turned); if (step.off === undefined) step.off = crumbs([shape(i, 0, false), shape(i, 1, false), shape(i, 1, true)]); const { off } = step;
    return off ? (x, y, z) => { const d = f(x, y, z); return d < 0.05 && read(off, x, y, z) > 0.02 ? Math.max(d, 0.03) : d; } : f;
  } };
}
