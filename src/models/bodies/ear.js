// The kit sculpts an animal's head and ears in one piece. This cuts one ear loose, so that it can twitch: a joint called `ear`, turning about where
// the ear grows from. The cut is made a little into the head on both sides, so that the two pieces overlap and no gap opens when it moves.
import * as THREE from 'three';

// By the kind of ear: where it is (in the head's own space, on the side of -z, away from any patch on the other), and where it grows from.
const LAP = 0.022, EARS = {
  cat: { on: (x, y, z) => Math.min(y - 0.088, -0.012 - z), from: [-0.015, 0.085, -0.07] }, fox: { on: (x, y, z) => Math.min(y - 0.092, -0.012 - z), from: [-0.02, 0.09, -0.07] },
  round: { on: (x, y, z) => Math.min(y - 0.08, -0.035 - z), from: [-0.03, 0.08, -0.08] }, floppy: { on: (x, y, z) => -0.128 - z, from: [-0.02, 0.07, -0.12] },
};
export function loosenEar(head, kind = 'cat') {
  const ear = EARS[kind], skull = head.children[0], g = skull?.geometry, at = g?.attributes.position; if (!ear || !at?.count) return null;
  const index = g.index?.array, n = index ? index.length : at.count, of = (k) => (index ? index[k] : k), rest = [], mine = [];
  for (let k = 0; k < n; k += 3) { const t = [of(k), of(k + 1), of(k + 2)], in_ = Math.max(...t.map((i) => ear.on(at.getX(i), at.getY(i), at.getZ(i)))); if (in_ > 0) mine.push(...t); if (in_ < LAP) rest.push(...t); }
  if (!mine.length || !rest.length) return null;
  const share = (list) => { const s = new THREE.BufferGeometry(); for (const [k, v] of Object.entries(g.attributes)) s.setAttribute(k, v); s.setIndex(list); return s; };
  const joint = new THREE.Group(), m = new THREE.Mesh(share(mine), skull.material); joint.name = 'ear'; joint.position.set(...ear.from); m.position.set(...ear.from).negate(); m.castShadow = m.receiveShadow = true; joint.add(m); skull.geometry = share(rest); head.add(joint); return joint;
}
