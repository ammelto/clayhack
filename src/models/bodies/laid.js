// How a body lies there once it is dead, and how it gets there from standing. registry.js lays the corpse out like this, and actors.js has whoever dies come
// down to exactly that, so that nobody can tell when the one takes the place of the other.
import * as THREE from 'three';
import { clayOf } from './dented.js';

const SMALLER = 0.8, PALE = new THREE.Color(0xd8cfc4), PALER = 0.3, BACK = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)), OVER = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI * 0.92));
// How big the corpses of small and big creatures are, next to each other. They have to fit on a square, so not as different as the living are.
export const LAIN = [0.9, 1, 1, 1.1, 1.2, 1.25, 1.25, 1.3];

// Tall ones lie flat on their back, the rest roll over with their feet in the air: { at, turn, size }.
export function laid(model) {
  const box = new THREE.Box3().setFromObject(model), h = box.max.y, flat = model.userData.facesCamera || h > (box.max.z - box.min.z) * 1.3;
  return { at: (flat ? new THREE.Vector3(0, Math.min(0.2, -box.min.z), h / 2) : new THREE.Vector3(0, h * 0.96, 0)).multiplyScalar(SMALLER), turn: (flat ? BACK : OVER).clone(), size: SMALLER };
}
// The dead are a little paler. Pieces that share a clay go paler together.
export function pale(o) { o.traverse((m) => { if (m.isMesh && m.material.color) m.material.color.lerp(PALE, PALER); }); }

// Somebody on the way down. `body` holds nothing but the model `me`, which stands at `size`; `whole` is the model as it was sculpted, and `big` is how big
// the corpse will be. fall(k) has them k of the way there, 0 to 1: their lowest point is on the floor all along.
export class Fall {
  constructor(body, me, size, whole, big = 1) {
    this.body = body; this.size = size; this.end = laid(whole); this.end.at.multiplyScalar(big); this.end.size *= big; me.position.copy(whole.position); me.scale.copy(whole.scale); me.updateMatrix(); this.points = [];
    const parts = clayOf(me), all = parts.reduce((n, { o }) => n + o.geometry.attributes.position.count, 0), every = Math.max(1, Math.floor(all / 1500)), p = new THREE.Vector3(); let i = 0; for (const { o, to } of parts) { const a = o.geometry.attributes.position; for (let k = 0; k < a.count; k++) if (i++ % every === 0) this.points.push(p.fromBufferAttribute(a, k).applyMatrix4(to).applyMatrix4(me.matrix).clone()); }
    // Clay of their own, to go pale without anybody else of their kind doing so.
    this.clays = new Map(); me.traverse((m) => { if (!m.isMesh || !m.material.color) return; const from = m.material; let c = this.clays.get(from); if (!c) { const own = from.clone(); own.onBeforeCompile = from.onBeforeCompile; own.customProgramCacheKey = from.customProgramCacheKey; this.clays.set(from, c = { own, was: from.color.clone(), to: from.color.clone() }); } c.to.lerp(PALE, PALER); m.material = c.own; });
    this.high = 0; const q = new THREE.Vector3(); for (const v of this.points) this.high = Math.max(this.high, q.copy(v).applyQuaternion(this.end.turn).multiplyScalar(this.end.size).add(this.end.at).y); this.fall(0);
  }
  fall(k) {
    const { body, end } = this, s = this.size + (end.size - this.size) * k, p = new THREE.Vector3(); let low = Infinity; body.quaternion.identity().slerp(end.turn, k); body.scale.setScalar(s); for (const v of this.points) low = Math.min(low, p.copy(v).applyQuaternion(body.quaternion).y * s);
    const near = k ** 3; body.position.set(end.at.x * k, -low * (1 - near) + end.at.y * near, end.at.z * k); if (k === 0) body.position.y = 0; for (const { own, was, to } of this.clays.values()) own.color.lerpColors(was, to, k);
  }
  dispose() { for (const { own } of this.clays.values()) own.dispose(); }
}
