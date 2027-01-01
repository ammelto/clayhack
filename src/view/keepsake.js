// A finished piece as it stands on a shelf afterwards (whoops.js, keeps.js): all of it, the land, every floor, the treasure room and whoever it was, in one mesh that is light enough to be kept in the browser. It is the very
// sculpture that came out of the kiln (sculpture/trophy.js), only with less in it: all the points in one cell of a grid become one. Here it is made, a little at a time, while the kiln is on.
//
//   Keepsake { size: [w, h, d], position, normal, color, index, wet }      size: in the sizes of the workshop, where it stands on y = 0 with its middle at x = 0, z = 0. position: as parts of that size, 0 to 65535. wet: how much of the index is glaze, at the end of it
import * as THREE from 'three';
import { isWet } from './sculpture/glaze.js';
import { MINI } from './size.js';

const LAND = 42000, HALL = 0.2, HERO = 0.06, LEAST = 0.26, SHEETS = 3.4;      // LAND: about how many points the land and the floors may have. HALL, HERO: how large the cells are for the treasure room and for whoever stands in it, and LEAST the smallest ones of the land, in the sizes of the sculpture. SHEETS: how much clay there is over each piece of ground, one floor above the other
const M = new THREE.Matrix4(), V = new THREE.Vector3(), N = new THREE.Vector3(), NM = new THREE.Matrix3(), C = new THREE.Color(), D = new THREE.Color();

class Press {
  constructor() { this.sums = []; this.dry = []; this.wet = []; this.had = new Set(); }
  // One mesh, or one copy of it. Nothing that is smaller than two cells comes out of it. cells: those of whatever it belongs together with. The land is cut in many pieces, and where two of them meet they have to have the same points, or there would be gaps.
  *add(g, at, tint, wet, step, cells = new Map()) {
    const { position: p, normal: n, color: c } = g.attributes, ix = g.index, many = ix ? ix.count : p.count, { sums, had } = this, into = wet ? this.wet : this.dry, to = new Uint32Array(p.count), flip = at.determinant() < 0; NM.getNormalMatrix(at);
    for (let i = 0; i < p.count; i++) {
      V.fromBufferAttribute(p, i).applyMatrix4(at); if (n) N.fromBufferAttribute(n, i).applyMatrix3(NM).normalize(); const key = (Math.floor(V.x / step) + 8192) * 16384 * 16384 + (Math.floor(V.y / step) + 8192) * 16384 + Math.floor(V.z / step) + 8192; let k = cells.get(key); if (k === undefined) { cells.set(key, (k = sums.length)); sums.push([0, 0, 0, 0, 0, 0, 0, 0, 0, 0]); }
      const s = sums[k]; to[i] = k; s[0] += V.x; s[1] += V.y; s[2] += V.z; s[3] += N.x; s[4] += N.y; s[5] += N.z; s[6] += (c ? c.getX(i) : 1) * tint.r; s[7] += (c ? c.getY(i) : 1) * tint.g; s[8] += (c ? c.getZ(i) : 1) * tint.b; s[9]++; if (i % 20000 === 19999) yield;
    }
    for (let i = 0; i < many; i += 3) { const [a, b, d] = [0, 1, 2].map((j) => to[ix ? ix.getX(i + j) : i + j]); if (a === b || b === d || a === d) continue; const [u, v, w] = a < b ? (b < d ? [a, b, d] : a < d ? [a, d, b] : [d, a, b]) : (a < d ? [b, a, d] : b < d ? [b, d, a] : [d, b, a]), key = `${u},${v},${w}`; if (had.has(key)) continue; had.add(key); if (flip) into.push(a, d, b); else into.push(a, b, d); if (i % 30000 === 29997) yield; }
  }
  *mesh(m, back, step, cells) {
    const own = m.material.color || C.set(0xffffff), wet = isWet(m.material); M.multiplyMatrices(back, m.matrixWorld); if (!m.isInstancedMesh) { yield* this.add(m.geometry, M.clone(), own.clone(), wet, step, cells); return; }
    for (let i = 0; i < m.count; i++) { const at = new THREE.Matrix4(); m.getMatrixAt(i, at); D.set(0xffffff); if (m.instanceColor) m.getColorAt(i, D); D.multiply(own); yield* this.add(m.geometry, at.premultiply(M.multiplyMatrices(back, m.matrixWorld)), D.clone(), wet, step); }
  }
  // All of it, `k` times smaller, without the points that nothing is left of.
  done(k) {
    const { sums, dry, wet } = this, to = new Int32Array(sums.length).fill(-1), all = [], index = new Uint32Array(dry.length + wet.length); let n = 0; for (const list of [dry, wet]) for (const v of list) { if (to[v] < 0) { to[v] = all.length; all.push(sums[v]); } index[n++] = to[v]; }
    const many = all.length, lo = [0, 1, 2].map((a) => all.reduce((m, s) => Math.min(m, s[a] / s[9]), Infinity)), long = [0, 1, 2].map((a) => Math.max(1e-6, all.reduce((m, s) => Math.max(m, s[a] / s[9]), -Infinity) - lo[a])), position = new Uint16Array(many * 3), normal = new Int8Array(many * 3), color = new Uint8Array(many * 3);
    all.forEach((s, i) => { const l = Math.hypot(s[3], s[4], s[5]) || 1; for (let a = 0; a < 3; a++) { position[i * 3 + a] = Math.round(((s[a] / s[9] - lo[a]) / long[a]) * 65535); normal[i * 3 + a] = Math.round((s[3 + a] / l) * 127); color[i * 3 + a] = Math.round(Math.max(0, Math.min(1, s[6 + a] / s[9])) * 255); } });
    return { size: long.map((v) => v / k), position, normal, color, index: many > 65535 ? index : Uint16Array.from(index), wet: wet.length };
  }
}

// trophy: with everything in it, at least cut coarse (trophy.js). It stops after every few thousand points, so that the page can go on in between, and gives the Keepsake in the end.
export function* keepsake({ cave, room, plan, box }) {
  const press = new Press(), root = (cave || room).root.parent || room.root; root.updateMatrixWorld(true); const back = new THREE.Matrix4().copy(root.matrixWorld).invert(), size = box.getSize(new THREE.Vector3()), step = Math.max(LEAST, Math.sqrt((SHEETS * size.x * size.z) / LAND));
  // The land and the floors as they were first cut, with what was built on them as the lumps that they are from far off.
  const dry = new Map(), wet = new Map(); if (cave) for (const p of cave.pieces) { for (const m of p.cuts[0] || []) yield* press.mesh(m, back, step, p.storey ? undefined : isWet(m.material) ? wet : dry); if (p.town) yield* press.mesh(p.town, back, step); }
  for (const p of room.parts) for (const m of p.cuts.findLast((c) => c) || []) yield* press.mesh(m, back, HALL);
  for (const [name, g] of room.things || []) { const was = g.visible, list = []; g.visible = true; g.traverseVisible((m) => { if (m.isMesh && m.geometry.attributes.position) list.push(m); }); g.visible = was; for (const m of list) yield* press.mesh(m, back, name === 'hero' ? HERO : HALL / 2); }
  return press.done(plan.big * MINI);
}
