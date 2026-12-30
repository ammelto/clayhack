// The way into the hero's head, and out again: the last stretch of the dial (zoom.js). s.deep is how far along it the camera is, from 0 to 1. At DOOR it is low enough, and near enough, for the world to become
// the one that is seen from inside, where the walls in front of a floor are as high as the others and there is a roof (Stage.enter). They come up, and it comes down, over the rest of the way (terrain.js).
import * as THREE from 'three';
import { RIGS } from './rigs.js';
import { soft } from './zoom.js';

export const DOOR = 0.85, INSIDE = 0.97;      // INSIDE: from here on there is nothing left to be seen of the hero
const P = new THREE.Vector3(), Q = new THREE.Quaternion(), mix = THREE.MathUtils.lerp;
export function dive(s) {
  const c = s.camera, k = soft(s.deep), { third: a, first: b } = RIGS, { fog } = s.scene; b.place(s); P.copy(c.position); Q.copy(c.quaternion); const near = fog.near, far = fog.far, reach = s.reach; a.place(s); s.reach = Math.max(reach, s.reach);
  c.position.lerp(P, k); c.quaternion.slerp(Q, k); fog.near = mix(fog.near, near, k); fog.far = mix(fog.far, far, k);
  c.fov = mix(a.fov(c.aspect), b.fov(c.aspect), k); c.near = a.near * (b.near / a.near) ** k; c.far = mix(a.far, b.far, k); c.updateProjectionMatrix(); s.lens.set({ ...a.lens, blur: a.lens.blur * (1 - k), vignette: mix(a.lens.vignette, b.lens.vignette, k) });
}
