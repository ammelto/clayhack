// Where a road or a brook goes on the diorama: it looks for the easiest way over the land and round whatever stands there, uses a road that is there already where it can, and is then
// drawn as a smooth line. Over water, or where the ground falls away under it, it goes on a bridge. Plain numbers only.
import { SOLE, ground, onWay } from './land.js';
import { cl } from './relief.js';

const STEP = 0.75, STEEP = 0.62;      // how far apart the places are that it looks at; how much it may climb
export class Router {
  constructor(land, { x0, x1, z0, z1 }) {
    this.land = land; this.x0 = x0; this.z0 = z0; this.nx = Math.ceil((x1 - x0) / STEP) + 1; this.nz = Math.ceil((z1 - z0) / STEP) + 1; const n = this.nx * this.nz, keep = new Map(); this.y = new Float32Array(n); this.free = new Float32Array(n); this.wet = new Uint8Array(n); this.used = new Uint8Array(n);
    for (let i = 0; i < n; i++) { const [x, z] = this.spot(i), g = ground(land, x, z, keep, false); this.y[i] = g.y; this.free[i] = g.free; this.wet[i] = g.wet ? 1 : 0; if (g.fall > 0.3) this.free[i] = -1; }
  }
  // From here on nothing likes to go along that brook, and only across it.
  along(way) { this.used.fill(0); for (let i = 0; i < this.wet.length; i++) if (onWay(way, ...this.spot(i), 0.95)) this.wet[i] = 1; }
  spot(i) { return [this.x0 + (i % this.nx) * STEP, this.z0 + Math.floor(i / this.nx) * STEP]; }
  cell(x, z) { return cl(Math.round((z - this.z0) / STEP), 0, this.nz - 1) * this.nx + cl(Math.round((x - this.x0) / STEP), 0, this.nx - 1); }
  // from, to: { x, y, z }. brook: it may only go down, and does not mind getting wet.
  find(from, to, kind = 'road', more = {}) {
    const n = this.nx * this.nz, a = this.cell(from.x, from.z), b = this.cell(to.x, to.z), cost = new Float32Array(n).fill(Infinity), back = new Int32Array(n).fill(-1), [bx, bz] = this.spot(b), brook = kind === 'brook', heap = [[0, a]]; cost[a] = 0;
    const push = (v) => { heap.push(v); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, pop = () => { const top = heap[0], end = heap.pop(); if (heap.length) { heap[0] = end; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[i], heap[c]] = [heap[c], heap[i]]; i = c; } } return top; };
    while (heap.length) {
      const [, i] = pop(); if (i === b) break; const cx = i % this.nx, cz = (i - cx) / this.nx; for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) {
        if (!u && !v) continue; const X = cx + u, Z = cz + v; if (X < 0 || Z < 0 || X >= this.nx || Z >= this.nz) continue; const j = Z * this.nx + X, long = Math.hypot(u, v) * STEP, end = Math.min(Math.hypot(...this.spot(j).map((q, k) => q - (k ? from.z : from.x))), Math.hypot(...this.spot(j).map((q, k) => q - (k ? to.z : to.x)))); let k = 1; const f = this.free[j];
        if (f < 0) k += 14; else if (f < 0.5) k += end < 1.5 ? 1.5 : 60; else if (f < 1) k += 0.7; const rise = Math.abs(this.y[j] - this.y[i]) / long; k += brook ? 9 * Math.max(0, (this.y[j] - this.y[i]) / long) : 2.2 * Math.max(0, rise - 0.2); if (this.wet[j] && !brook) k += 7; if (this.used[j]) k = brook ? k + 4 : k * 0.55;
        const c = cost[i] + long * k; if (c < cost[j]) { cost[j] = c; back[j] = i; push([c + Math.hypot(bx - this.spot(j)[0], bz - this.spot(j)[1]) * 0.55, j]); }
      }
    }
    const list = []; for (let i = b; i >= 0; i = back[i]) { list.push(i); if (i === a) break; } list.reverse(); for (const i of list) this.used[i] = 1; return this.draw([[from.x, from.y, from.z], ...list.slice(1, -1).map((i) => { const [x, z] = this.spot(i); return [x, this.y[i], z]; }), [to.x, to.y, to.z]], kind, more);
  }
  draw(raw, kind, more = {}) {
    // Corners are rounded off, and the line is cut into even pieces.
    let pts = raw; for (let t = 0; t < 3; t++) pts = pts.map((p, i) => (!i || i === pts.length - 1 ? p : [0, 1, 2].map((q) => (pts[i - 1][q] + 2 * p[q] + pts[i + 1][q]) / 4))); const even = [pts[0]]; let left = 0.4; for (let i = 1; i < pts.length; i++) { let p = pts[i - 1]; const q = pts[i]; for (;;) { const d = Math.hypot(q[0] - p[0], q[2] - p[2]); if (d < left) { left -= d; break; } p = p.map((v, k) => v + ((q[k] - v) * left) / d); even.push(p); left = 0.4; } } even.push(pts.at(-1)); pts = even.map((p) => [...p]); const n = pts.length, r = this.land.room, brook = kind === 'brook', keep = new Map();
    const low = pts.map(([x, , z]) => { const g = ground(this.land, x, z, keep, false); return { y: g.fall > 0.02 ? Math.max(g.y, pts[0][1] < pts.at(-1)[1] ? pts[0][1] : pts.at(-1)[1]) : g.y, wet: g.wet, free: g.free, bank: g.bank }; }); let wide = false; for (let i = 1; i < n - 1; i++) { pts[i][1] = low[i].wet && !brook ? null : low[i].y; if (!brook) for (const w of this.land.ways) if (w.kind === 'brook') { const o = onWay(w, pts[i][0], pts[i][2], 0.75); if (o) { pts[i][1] = null; pts[i][5] = o.y; } } wide ||= pts[i][1] === null; }
    // It goes round a height or through it, not over the top and down again.
    if (!brook) { const all = 0.4 * (n - 1), y0 = pts[0][1], y1 = pts.at(-1)[1]; for (let i = 1; i < n - 1; i++) if (pts[i][1] !== null) pts[i][1] = Math.min(pts[i][1], y0 + 0.3 + 0.34 * 0.4 * i, y1 + 0.3 + 0.34 * (all - 0.4 * i), Math.max(y0, y1) + 1.1); }
    // Where there is a road already it goes along on that.
    const same = pts.map(() => false); if (!brook) for (let i = 1; i < n - 1; i++) { let best = null; for (const w of this.land.ways) if (w.kind === 'road' || w.kind === 'magic') { const o = onWay(w, pts[i][0], pts[i][2], 0.5); if (o && (!best || o.off < best.off)) best = o; } if (best) { pts[i][1] = best.y; pts[i][3] = best.air ? 1 : 0; same[i] = true; } else if (pts[i][1] !== null && low[i].bank > pts[i][1] - 0.05) { pts[i][1] = low[i].bank + 0.05; same[i] = true; } }
    // Over water it is as high as the banks.
    if (wide) for (let i = 1; i < n - 1; i++) if (pts[i][1] === null) { let j = i; while (pts[j][1] === null) j++; const deep = Math.max(...pts.slice(i, j).map((p) => p[5] ?? -9)), y = Math.max(pts[i - 1][1], pts[j][1], deep + 0.55); for (let k = i; k < j; k++) { pts[k][1] = y; pts[k][3] = 1; } for (const k of [i - 1, j]) if (k > 0 && k < n - 1) { pts[k][1] = y; pts[k][3] = 1; } i = j; }
    if (brook) for (let i = 1; i < n; i++) pts[i][1] = Math.min(pts[i][1], pts[i - 1][1] - 0.004); else for (let t = 0; t < 60; t++) for (let k = 1; k < n - 1; k++) { const i = t % 2 ? n - 1 - k : k; if (pts[i][3] || same[i]) continue; const a = pts[i - 1], b = pts[i + 1], d = 0.4 * STEEP; pts[i][1] = pts[i][1] * 0.5 + (a[1] + b[1]) * 0.25; pts[i][1] = cl(pts[i][1], Math.max(a[1], b[1]) - d, Math.max(a[1], b[1])); if (r && Math.abs(pts[i][0]) < r.w + 1 && pts[i][2] > r.z) pts[i][1] = Math.min(pts[i][1], 0.3); }
    // Where the ground falls away for a while there is a bridge too. For a step or two it is filled up.
    if (!brook) for (let i = 1; i < n - 1; i++) if (!pts[i][3] && pts[i][1] > low[i].y + 1.1 && low[i].free > 0.2) { let j = i; while (j < n - 1 && pts[j][1] > low[j].y + 0.9 && low[j].free > 0.2) j++; if (j - i > 4 || pts[i - 1][3] || pts[j][3]) for (let k = i; k < j; k++) pts[k][3] = 1; i = j; }
    let at = 0; pts.forEach((p, i) => { if (i) at += Math.hypot(p[0] - pts[i - 1][0], p[2] - pts[i - 1][2]); p[3] = p[3] ? 1 : 0; p[4] = at; p.length = 5; });
    // A bridge is straight.
    const spans = []; if (!brook) for (let i = 1; i < n - 1; i++) if (pts[i][3]) { let j = i; while (j < n - 2 && pts[j + 1][3]) j++; const a = i - 1, b = j + 1, p = pts[a], q = pts[b]; for (let k = a + 1; k < b; k++) { const t = (k - a) / (b - a); pts[k] = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t, 1, pts[k][4]]; } spans.push({ from: a, to: b, foot: Math.max(0.3 - SOLE, Math.min(...low.slice(a, b + 1).map((g) => g.y))) }); i = j; }
    return { ...more, kind, pts, spans };
  }
}
