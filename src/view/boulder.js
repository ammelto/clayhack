// How a boulder lies. It is not quite round, so it rests on whatever part of it is lowest, wherever it has been rolled to.
import * as THREE from 'three';

export const BALL = 0.42;      // how far its middle is from the floor
const MIDDLE = new THREE.Vector3(0, BALL, 0), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), M = new THREE.Matrix4(), known = new WeakMap();

// Turns `o` to lie like `lay`, and says how far it has to be moved from its place on the floor for its middle to stay over it: a new vector.
export function seat(o, lay) {
  o.quaternion.copy(lay); const by = MIDDLE.clone().applyQuaternion(lay).negate(); let low = Infinity;
  for (const p of points(o)) low = Math.min(low, V.copy(p).applyQuaternion(lay).y); return by.setY(low === Infinity ? 0 : -low);
}
seat.yaw = (turn) => new THREE.Quaternion().setFromAxisAngle(UP, turn);
// How it lies once it has rolled dx, dy squares further.
export function rollBy(lay, dx, dy) { const l = Math.hypot(dx, dy); return l ? new THREE.Quaternion().setFromAxisAngle(V.set(dy / l, 0, -dx / l), l / BALL).multiply(lay) : lay.clone(); }

// Its outside, as points from its own foot. The same clay is used for every boulder, so this is worked out once.
function points(o) {
  let mesh; o.traverse((c) => { if (!mesh && c.isMesh) mesh = c; }); const g = mesh?.geometry; if (!g) return []; if (known.has(g)) return known.get(g);
  const a = g.attributes.position, out = []; mesh.updateMatrix(); M.copy(mesh.matrix); for (let i = 0; i < a.count; i += 3) out.push(new THREE.Vector3().fromBufferAttribute(a, i).applyMatrix4(mesh === o ? M.identity() : M)); known.set(g, out); return out;
}
