// The tower: a rack of cream clay on the sculptors' table, with every slab they have finished on it, level 1 at the top. This says where each slab goes and
// makes the clay that holds them up. Sizes are those of the small slabs (tablet.js): a floor of one is at y = 0 of its place, and the front of the rack is at FRONT.
//
// Each part of the dungeon has columns of its own, as game/tower.js gives them out. On top of the main one is a slab with the grass on it, and the way in.
import * as THREE from 'three';
import { noise3 } from 'claymation/kit';
import { SKY } from '../game/tower.js';
import { SIZE } from './tablet.js';

export const STOREY = 1.7, WING = 9.1, FRONT = SIZE.z1;      // from one slab to the one below it, and from one column to the next
const FOOT = 1, POST = 0.17, BAR = { out: 0.62, high: 0.17, z0: SIZE.z0 + 0.06, z1: SIZE.z1 - 0.22 }, LEGS = [SIZE.z0 + 0.26, SIZE.z1 - 0.62], OVER = 0.42;      // FOOT: how far the lowest slab is above the table, with room for what hangs from it in the hall. OVER: how far the posts go past the highest
export const airy = (f) => f.dungeon === SKY;
// The Elemental Planes are above the grass, so they make room for it.
export const rowOf = (f) => (airy(f) ? f.row - 1 : f.row);
export const placeOf = (f) => new THREE.Vector3(f.col * WING, -rowOf(f) * STOREY, 0);

// How big the rack is for these floors, and what it is made of. top: whether the slab with the grass on it is there. more: how much further up the posts go,
// when this is only the lower part of a rack.
export function rackOf(floors, { top = true, more = 0 } = {}) {
  const under = floors.filter((f) => !airy(f)), rows = floors.map(rowOf), lawn = top && under.length ? Math.min(...under.map((f) => f.row)) - 1 : null; if (lawn !== null) rows.push(lawn);
  const cols = floors.map((f) => f.col), row0 = Math.min(...rows), row1 = Math.max(...rows), col0 = Math.min(0, ...cols), col1 = Math.max(0, ...cols), y0 = -row1 * STOREY + SIZE.y0 - FOOT, spots = floors.map((f) => [f.col, rowOf(f)]); if (lawn !== null) spots.push([0, lawn]);
  const high = new Map(); for (const [c, r] of spots) high.set(c, Math.min(high.get(c) ?? Infinity, r));
  // A post between two columns is as tall as the taller of them.
  const posts = []; for (let c = col0; c <= col1 + 1; c++) { const r = Math.min(high.get(c - 1) ?? Infinity, high.get(c) ?? Infinity); if (r < Infinity) posts.push({ x: (c - 0.5) * WING, y: -r * STOREY + OVER + more }); }
  const bars = new Map(); for (const [c, r] of spots) for (const s of [0.5, -0.5]) { const key = `${c + s},${r}`, b = bars.get(key) || [(c + s) * WING, -r * STOREY + SIZE.y0, 0]; b[2] += s * 2; bars.set(key, b); }      // on which side of it there is a slab: 1 on the left, -1 on the right, 0 on both
  return { col0, col1, row0, row1, lawn, x0: (col0 - 0.5) * WING - POST, x1: (col1 + 0.5) * WING + POST, y0, y1: -row0 * STOREY + OVER + more, z0: SIZE.z0, z1: SIZE.z1, posts, bars: [...bars.values()] };
}

// A lump with square sides and round corners, patted flat by hand.
function lump(x0, x1, y0, y1, z0, z1, r = 0.07) {
  const w = x1 - x0, h = y1 - y0, d = z1 - z0, n = (v) => Math.max(3, Math.min(60, Math.round(v / 0.1))), g = new THREE.BoxGeometry(w, h, d, n(w), n(h), n(d)), p = g.attributes.position, near = (v, half) => Math.max(-half, Math.min(half, v));
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = near(x, w / 2 - r), b = near(y, h / 2 - r), c = near(z, d / 2 - r), l = Math.hypot(x - a, y - b, z - c) || 1, k = (r + 0.018 * noise3(x + x0 * 3, y * 1.3, z, 41)) / l;
    p.setXYZ(i, a + (x - a) * k + (x0 + x1) / 2, b + (y - b) * k + (y0 + y1) / 2, c + (z - c) * k + (z0 + z1) / 2);
  }
  g.computeVertexNormals(); return g;
}
// What holds the slabs: posts, and a bar under each end of every slab, whether it is there or not.
export function frame(rack, material) {
  const g = new THREE.Group(), add = (m) => { m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  for (const { x, y } of rack.posts) for (const z of LEGS) add(new THREE.Mesh(lump(x - POST, x + POST, rack.y0 - 0.02, y, z - POST, z + POST, 0.1), material));
  for (const side of [-1, 0, 1]) {
    const own = rack.bars.filter((b) => b[2] === side), m = new THREE.Matrix4(); if (!own.length) continue; const many = add(new THREE.InstancedMesh(lump(side < 0 ? -POST : -BAR.out, side > 0 ? POST : BAR.out, -BAR.high, 0, BAR.z0, BAR.z1), material, own.length)); own.forEach(([x, y], i) => many.setMatrixAt(i, m.makeTranslation(x, y, 0))); many.frustumCulled = false;
  }
  return g;
}
