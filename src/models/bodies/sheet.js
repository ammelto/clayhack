// Sheets of clay, bent into whatever shape is asked for. The small slabs (view/tablet.js) and the grass on top of them (lawn.js) are made of these.
import * as THREE from 'three';

// A sheet of clay: at(i, j) is where each of its (w + 1) by (h + 1) corners is. It is asked for one more on every side, so that
// sheets laid edge to edge are shaded as one. i goes right and j goes up when it is seen from outside.
// tint(x, y, z, colour, i, j) colours it. keep(i, j) says whether to make a square at all.
export function sheet(w, h, at, tint, { keep = null, loop = false, move = null } = {}) {
  const W = w + 3, P = new Float32Array(W * (h + 3) * 3), pos = [], nor = [], col = [], index = [], c = new THREE.Color(), id = (i, j) => (j + 1) * W + i + 1;
  for (let j = -1; j <= h + 1; j++) for (let i = -1; i <= w + 1; i++) P.set(at(loop ? (i + w) % w : i, j), id(i, j) * 3);
  for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++) {
    const a = id(i + 1, j) * 3, b = id(i - 1, j) * 3, d = id(i, j + 1) * 3, e = id(i, j - 1) * 3, o = id(i, j) * 3, ux = P[a] - P[b], uy = P[a + 1] - P[b + 1], uz = P[a + 2] - P[b + 2], vx = P[d] - P[e], vy = P[d + 1] - P[e + 1], vz = P[d + 2] - P[e + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1e-9;      // where a sheet closes to a point there is no telling which way it faces: as the row before it
    const p = [P[o], P[o + 1], P[o + 2]]; tint(...p, c, i, j); if (move) move(p); pos.push(...p); if (j && l < 1e-7) nor.push(...nor.slice(-3 * (w + 1), -3 * w || undefined)); else nor.push(nx / l, ny / l, nz / l); col.push(c.r, c.g, c.b); if (i < w && j < h && (!keep || keep(i, j))) { const q = j * (w + 1) + i; index.push(q, q + 1, q + w + 2, q, q + w + 2, q + w + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(index); g.computeBoundingSphere(); return g;
}
