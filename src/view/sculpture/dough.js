// Clay being cut by the numbers: grids of points, blocks and loose triangles, gathered into one lump that goes to the graphics card in one piece. It needs no page,
// so a worker can fill it (cutter.js). Every point has a place, a way it faces, the colour of its clay and the lamplight that falls on it.
import { Color, Vector3 } from 'three';

export class Dough {
  constructor() { this.parts = []; this.points = 0; this.corners = 0; }
  take(pos, col, index, normal = null, work = null) { if (pos.length) { this.parts.push({ pos, col, index, normal: normal || facing(pos, index), work }); this.points += pos.length / 3; this.corners += index.length; } }

  // (nu + 1) by (nv + 1) points: at(a, b, p, c) puts a place in p and a colour in c. Rows go up as columns go right, seen from the front.
  // keep(a, b): whether there is any clay from that point to the next ones. work: what was done to it (worked.js), four numbers for every point, or four for all of them.
  grid(nu, nv, at, keep = null, work = null) {
    const n = (nu + 1) * (nv + 1), pos = new Float32Array(n * 3), col = new Float32Array(n * 3), index = new Uint32Array(nu * nv * 6), p = new Vector3(), c = new Color(); let k = 0;
    for (let b = 0; b <= nv; b++) for (let a = 0; a <= nu; a++, k += 3) { at(a, b, p, c); pos[k] = p.x; pos[k + 1] = p.y; pos[k + 2] = p.z; col[k] = c.r; col[k + 1] = c.g; col[k + 2] = c.b; }
    k = 0; for (let b = 0; b < nv; b++) for (let a = 0; a < nu; a++) { if (keep && !keep(a, b)) continue; const i = b * (nu + 1) + a, j = i + nu + 1; index[k++] = i; index[k++] = i + 1; index[k++] = j; index[k++] = i + 1; index[k++] = j + 1; index[k++] = j; }
    if (k) this.take(pos, col, k < index.length ? index.slice(0, k) : index, null, work);
  }
  // Triangles with a face of their own each, for whatever has edges: three places after one another.
  loose(places, color) { const n = places.length, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), index = new Uint32Array(n); places.forEach((q, i) => { pos.set(q, i * 3); col[i * 3] = color.r; col[i * 3 + 1] = color.g; col[i * 3 + 2] = color.b; index[i] = i; }); this.take(pos, col, index); }
  // A block of clay with its edges pressed round. turn: about the upright; lean: in its own plane, before that.
  block(x, y, z, w, h, d, color, turn = 0, lean = 0) {
    const e = Math.min(w, h, d) * 0.16, pos = [], normal = [], index = [], ct = Math.cos(turn), st = Math.sin(turn), cl = Math.cos(lean), sl = Math.sin(lean), W = w / 2, H = h / 2, D = d / 2;
    const put = (list) => { for (const [a, b, c, n] of list) { const X = a * cl - b * sl, Y = a * sl + b * cl, NX = n[0] * cl - n[1] * sl, NY = n[0] * sl + n[1] * cl; pos.push(x + X * ct + c * st, y + Y, z - X * st + c * ct); normal.push(NX * ct + n[2] * st, NY, -NX * st + n[2] * ct); } };
    // Six faces, set in by e, and the twelve edges between them: enough for the light to run round it.
    for (const [ax, s] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) {
      const half = [W, H, D], n = [0, 0, 0]; n[ax] = s; const u = (ax + 1) % 3, v = (ax + 2) % 3, i = pos.length / 3, corner = (a, b) => { const p = [0, 0, 0]; p[ax] = s * half[ax]; p[u] = a * (half[u] - e); p[v] = b * (half[v] - e); return [...p, n]; }, rim = (a, b) => { const p = [0, 0, 0], m = [0, 0, 0]; p[ax] = s * (half[ax] - e); p[u] = a * half[u]; p[v] = b * half[v]; m[ax] = s * 0.5; m[u] = a * 0.6; m[v] = b * 0.6; return [...p, m]; };
      put([corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1), rim(-1, -1), rim(1, -1), rim(1, 1), rim(-1, 1)]);
      const tri = (...t) => { for (let q = 0; q < t.length; q += 3) index.push(...(s > 0 ? [t[q], t[q + 1], t[q + 2]] : [t[q], t[q + 2], t[q + 1]]).map((o) => o + i)); }; tri(0, 1, 2, 0, 2, 3); for (let q = 0; q < 4; q++) { const r = (q + 1) % 4; tri(q, 4 + q, 4 + r, q, 4 + r, r); }
    }
    const n = pos.length / 3, col = new Float32Array(n * 3); for (let i = 0; i < n; i++) { col[i * 3] = color.r; col[i * 3 + 1] = color.g; col[i * 3 + 2] = color.b; } this.take(Float32Array.from(pos), col, Uint32Array.from(index), Float32Array.from(normal));
  }
  // Another lump, as three.js has it, moved to a place.
  geometry(g, { x = 0, y = 0, z = 0, color = null, work = g.attributes.work?.array } = {}) {
    const a = g.attributes, n = a.position.count, pos = new Float32Array(a.position.array), col = a.color ? new Float32Array(a.color.array) : new Float32Array(n * 3), index = g.index ? Uint32Array.from(g.index.array) : Uint32Array.from({ length: n }, (_, i) => i);
    for (let i = 0; i < n; i++) { pos[i * 3] += x; pos[i * 3 + 1] += y; pos[i * 3 + 2] += z; if (color) { col[i * 3] = color.r; col[i * 3 + 1] = color.g; col[i * 3 + 2] = color.b; } } this.take(pos, col, index, new Float32Array(a.normal.array), work);
  }
  // All of it in one piece, as it lies in its own section. lamps: [{ x, y, z, power, far }], whose light is worked out here once and for all, as no page could have three lamps to a floor.
  done(lamps = []) {
    const n = this.points, position = new Float32Array(n * 3), normal = new Float32Array(n * 3), color = new Float32Array(n * 3), lamp = new Float32Array(n), index = n < 65536 ? new Uint16Array(this.corners) : new Uint32Array(this.corners), work = this.parts.some((p) => p.work) ? new Float32Array(n * 4) : null; let v = 0, k = 0;
    for (const p of this.parts) { position.set(p.pos, v * 3); normal.set(p.normal, v * 3); color.set(p.col, v * 3); if (p.work?.length === 4) for (let i = 0; i < p.pos.length / 3; i++) work.set(p.work, (v + i) * 4); else if (p.work) work.set(p.work, v * 4); for (let i = 0; i < p.index.length; i++) index[k++] = p.index[i] + v; v += p.pos.length / 3; }
    for (const { x, y, z, power, far } of lamps) for (let i = 0, j = 0; i < n; i++, j += 3) { const dx = x - position[j], dy = y - position[j + 1], dz = z - position[j + 2], dd = dx * dx + dy * dy + dz * dz; if (dd > far * far) continue; const d = Math.sqrt(dd) || 1e-3, on = (dx * normal[j] + dy * normal[j + 1] + dz * normal[j + 2]) / d; if (on <= 0) continue; const edge = 1 - (dd / (far * far)) ** 2; lamp[i] += power * on * Math.max(d, 0.25) ** -1.6 * edge * edge; }
    return { position, normal, color, lamp, index, ...(work && { work }) };
  }
}
function facing(pos, index) {
  const n = new Float32Array(pos.length); for (let q = 0; q < index.length; q += 3) { const a = index[q] * 3, b = index[q + 1] * 3, c = index[q + 2] * 3, ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const i of [a, b, c]) { n[i] += x; n[i + 1] += y; n[i + 2] += z; } }
  for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; } return n;
}
// Packed small for the way to the graphics card, with the lamplight as a fourth colour.
export const LAMP = 16;      // the most lamplight there is, for packing it
// Of `work` the third is a number, and the rest are places.
export function pack({ position, normal, color, lamp, index, work }) {
  const n = lamp.length, dir = new Int16Array(n * 4), tint = new Uint16Array(n * 4); for (let i = 0, a = 0, b = 0; i < n; i++, a += 3, b += 4) { for (let k = 0; k < 3; k++) { dir[b + k] = Math.round(normal[a + k] * 32767); tint[b + k] = Math.round(Math.max(0, Math.min(1, color[a + k])) * 65535); } tint[b + 3] = Math.round(Math.min(1, lamp[i] / LAMP) * 65535); }
  const did = work && Int16Array.from(work, (v, i) => Math.round(i % 4 === 2 ? v : v * 256)); return { position, normal: dir, color: tint, index, ...(did && { work: did }) };
}
