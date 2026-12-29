// The tower: a rack of cream clay on the floor of the workshop (shop.js), with every slab the sculptors have finished on it, level 1 at the top. It stands behind their
// table, on legs so long that the lowest slab is still above that. This says where each slab goes and makes the clay that holds them up. Sizes are those of the small slabs (tablet.js): a floor of one is at y = 0 of its place, and the front of the rack is at FRONT.
//
// Each part of the dungeon has columns of its own, as game/tower.js gives them out. On top of the main one is a slab with the grass on it, and the way in.
import * as THREE from 'three';
import { SKY } from '../game/tower.js';
import { lump } from '../models/bodies/lump.js';
import { TALL } from './table.js';
import { SIZE, SQUARE } from './tablet.js';

export const STOREY = 1.7, WING = 9.1, FRONT = SIZE.z1;      // from one slab to the one below it, and from one column to the next
const FOOT = 1, POST = 0.17, BAR = { out: 0.62, high: 0.17, z0: SIZE.z0 + 0.06, z1: SIZE.z1 - 0.22 }, LEGS = [SIZE.z0 + 0.26, SIZE.z1 - 0.62], OVER = 0.42;      // FOOT: how far the lowest slab is above the top of the table, or in the hall above the pedestal, with room for what hangs from it there. OVER: how far the posts go past the highest
export const BOARD = 1.6;      // how high the boards are that hold its legs together
export const airy = (f) => f.dungeon === SKY;
// The Elemental Planes are above the grass, so they make room for it.
export const rowOf = (f) => (airy(f) ? f.row - 1 : f.row);
export const placeOf = (f) => new THREE.Vector3(f.col * WING, -rowOf(f) * STOREY, 0);

// How big the rack is for these floors, and what it is made of. top: whether the slab with the grass on it is there. more: how much further up the posts go,
// when this is only the lower part of a rack. legs: whether it stands on the floor behind the table, or by itself, as in the hall. y0 is what it stands on, and
// desk how high the top of the table is.
export function rackOf(floors, { top = true, more = 0, legs = false } = {}) {
  const under = floors.filter((f) => !airy(f)), rows = floors.map(rowOf), lawn = top && under.length ? Math.min(...under.map((f) => f.row)) - 1 : null; if (lawn !== null) rows.push(lawn);
  const cols = floors.map((f) => f.col), row0 = Math.min(...rows), row1 = Math.max(...rows), col0 = Math.min(0, ...cols), col1 = Math.max(0, ...cols), desk = -row1 * STOREY + SIZE.y0 - FOOT, y0 = desk - (legs ? TALL * SQUARE : 0), spots = floors.map((f) => [f.col, rowOf(f)]); if (lawn !== null) spots.push([0, lawn]);
  const high = new Map(); for (const [c, r] of spots) high.set(c, Math.min(high.get(c) ?? Infinity, r));
  // A post between two columns is as tall as the taller of them.
  const posts = []; for (let c = col0; c <= col1 + 1; c++) { const r = Math.min(high.get(c - 1) ?? Infinity, high.get(c) ?? Infinity); if (r < Infinity) posts.push({ x: (c - 0.5) * WING, y: -r * STOREY + OVER + more }); }
  const bars = new Map(); for (const [c, r] of spots) for (const s of [0.5, -0.5]) { const key = `${c + s},${r}`, b = bars.get(key) || [(c + s) * WING, -r * STOREY + SIZE.y0, 0]; b[2] += s * 2; bars.set(key, b); }      // on which side of it there is a slab: 1 on the left, -1 on the right, 0 on both
  return { col0, col1, row0, row1, lawn, x0: (col0 - 0.5) * WING - POST, x1: (col1 + 0.5) * WING + POST, y0, desk, y1: -row0 * STOREY + OVER + more, z0: SIZE.z0, z1: SIZE.z1, posts, boards: legs ? [...high.keys()].sort((a, b) => a - b).map((c) => c * WING) : [], bars: [...bars.values()] };
}

// What holds the slabs: posts, and a bar under each end of every slab, whether it is there or not.
export function frame(rack, material) {
  const g = new THREE.Group(), add = (m) => { m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  for (const { x, y } of rack.posts) for (const z of LEGS) add(new THREE.Mesh(lump(x - POST, x + POST, rack.y0 - 0.02, y, z - POST, z + POST, 0.1), material));
  for (const x of rack.boards) add(new THREE.Mesh(lump(x - WING / 2 + POST - 0.05, x + WING / 2 - POST + 0.05, rack.y0 + BOARD - 0.24, rack.y0 + BOARD, BAR.z0, BAR.z1, 0.09, { flat: true }), material));
  for (const side of [-1, 0, 1]) {
    const own = rack.bars.filter((b) => b[2] === side), m = new THREE.Matrix4(); if (!own.length) continue; const many = add(new THREE.InstancedMesh(lump(side < 0 ? -POST : -BAR.out, side > 0 ? POST : BAR.out, -BAR.high, 0, BAR.z0, BAR.z1), material, own.length)); own.forEach(([x, y], i) => many.setMatrixAt(i, m.makeTranslation(x, y, 0))); many.frustumCulled = false;
  }
  return g;
}
