// Where a blow lands, and how whoever strikes gets there. moves.js has the way a chop or a bite goes when there is nobody about. Here a place on the other's body is
// chosen for it, and then the joint that strikes is solved backwards from that place: the shoulder turns and the body comes nearer or stays back, so that at
// HIT the blade, the fist or the teeth are right where the dent will be (models/bodies/dented.js).
import * as THREE from 'three';
import { meets, pointsOf } from '../models/bodies/dented.js';
import { HIT, path, pose as strike } from './moves.js';

const E = new THREE.Euler(0, 0, 0, 'YXZ'), Q = new THREE.Quaternion(), F = new THREE.Quaternion(), T = new THREE.Quaternion(), NONE = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), ONE = new THREE.Vector3(1, 1, 1);
// How high up a body each blow is meant to land, 0 to 1, and what mark it leaves.
const HIGH = { chop: 0.82, slash: 0.6, thrust: 0.55, punch: 0.62, rake: 0.64, bite: 0.42, kick: 0.3, paw: 0.45 }, MARK = { chop: 'cut', slash: 'cut', thrust: 'stab', sting: 'stab', rake: 'claws', paw: 'claws', bite: 'teeth' };
const SIZES = { dent: [0.17, 0.13], cut: [0.18, 0.12], stab: [0.15, 0.14], claws: [0.18, 0.09], teeth: [0.16, 0.1] }, MIGHT = [0.75, 0.85, 1, 1.12, 1.25, 1.35, 1.35, 1.45], BLUNT = /mace|club|hammer|flail|staff|star|aklys|pick|mattock|whip|bow|sling|ball|lamp|statue|boulder|torch|orb|wand|book|horn$/;
const NEAR = 0.5, FAR = 0.3, MOST = 0.64, BENDS = { right: 2.2, left: 2.2, head: 0.9, tail: 0.9 };

// The mark that a blow of this style leaves, given the name of the weapon.
export const markOf = (style, weapon) => { const m = MARK[style] || 'dent'; return m === 'cut' && typeof weapon === 'string' && BLUNT.test(weapon) ? 'dent' : m; };
// Turns a joint of a body from where it hangs at rest: `a` are the angles of the pose, and `fix` is turned on top of that, `w` of the way (0 to 1).
export function swing(j, a, fix = null, w = 1, out = j.o.quaternion) { if (a) Q.setFromEuler(E.set(a[0], a[1], a[2])); else Q.identity(); if (fix) Q.premultiply(F.copy(NONE).slerp(fix, w)); return out.copy(T.copy(j.back).multiply(Q).multiply(j.frame)).multiply(j.rest); }
// How much of the aim there is at each moment of a blow. Nothing before the wind up is over, and all of it as it lands.
export const aimed = (p) => path(p, [0, 0], [0.2, 0], [HIT, 1], [0.66, 0.75], [1, 0]);

const luck = (n, k) => { const v = Math.sin(n * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
const bodyAt = (at, yaw) => new THREE.Matrix4().compose(new THREE.Vector3(at.x, at.y, at.z), new THREE.Quaternion().setFromAxisAngle(UP, yaw), ONE);
const upTo = (o, root) => { const m = new THREE.Matrix4(); for (; o && o !== root; o = o.parent) { o.updateMatrix(); m.premultiply(o.matrix); } return m; };
const farthest = (list, from, way = null) => { let most = -Infinity; const best = new THREE.Vector3(), p = new THREE.Vector3(); for (let i = 0; i < list.length; i += 3) { p.fromArray(list, i).sub(from); const d = way ? p.dot(way) : p.lengthSq(); if (d > most) { most = d; best.fromArray(list, i); } } return best; };

// by, on: { me, at: { x, y, z } where they stand, yaw, joints, size: 0 to 7 }. `by` is null when nobody can be seen to strike. dx, dy: which way the blow goes on the map.
// n: which blow it is, for no two to land alike. Returns { blow, spot, fix }: the blow as dent() wants it, where it lands in the world, and what `by` has to
// do to get there, { joint, turn, reach, short }, or null. short: how far from the spot it still ends up, where the arm is too short or too long.
export function aim({ by, on, dx, dy, style, side = 1, far = false, weapon = null, n = 0, lower = 0 }) {
  const D = new THREE.Vector3(dx, 0, dy); if (D.lengthSq() < 1e-6) D.set(0, 0, 1); D.normalize(); const across = new THREE.Vector3(-D.z, 0, D.x);
  on.me.updateMatrix(); const to = bodyAt(on.at, on.yaw).multiply(on.me.matrix), back = to.clone().invert(), size = Math.cbrt(Math.abs(to.determinant())) || 1, p = new THREE.Vector3(), points = pointsOf(on.me); if (!points.length) return null;
  // How whoever strikes would be as it lands, were they not to aim.
  const seen = by?.me && !far, pose = seen ? strike(style, HIT, side, by.joints || {}) : {}, name = !seen ? null : /^(chop|slash|thrust|touch|hug)$/.test(style) ? 'right' : /^(punch|rake)$/.test(style) ? (side > 0 ? 'right' : 'left') : style === 'sting' ? 'tail' : /^(bite|butt)$/.test(style) ? 'head' : null, j = name && by.joints?.[name];
  let pivot = null, tip = null, turned = null;
  if (seen) {
    const s = pose.s ?? 1, grow = pose.grow ?? 1, w = 1 / Math.sqrt(s), at = { x: by.at.x + D.x * (pose.reach || 0), y: by.at.y + (pose.y || 0), z: by.at.z + D.z * (pose.reach || 0) }; by.me.updateMatrix();
    turned = new THREE.Quaternion().setFromAxisAngle(UP, by.yaw).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(pose.lean || 0, pose.turn || 0, pose.roll || 0))); const stand = bodyAt(at, by.yaw).multiply(new THREE.Matrix4().compose(new THREE.Vector3(), new THREE.Quaternion().setFromEuler(new THREE.Euler(pose.lean || 0, pose.turn || 0, pose.roll || 0)), new THREE.Vector3(w, s, w).multiplyScalar(grow))).multiply(by.me.matrix);
    if (j) {
      const joint = stand.clone().multiply(upTo(j.o.parent, by.me)).multiply(new THREE.Matrix4().compose(j.o.position, swing(j, pose[name], null, 1, new THREE.Quaternion()), j.o.scale)), hand = /^(chop|slash|thrust)$/.test(style) && j.o.getObjectByName('weapon'); pivot = new THREE.Vector3().setFromMatrixPosition(joint);
      const held = hand ? pointsOf(hand) : []; if (held.length) { const m = joint.clone().multiply(upTo(hand, j.o)), end = farthest(held, new THREE.Vector3()); tip = end.multiplyScalar(markOf(style, weapon) === 'cut' ? 0.82 : 0.97).applyMatrix4(m); }      // a blade lands a little short of its point
      else { const all = pointsOf(j.o); if (all.length) tip = farthest(all, new THREE.Vector3(), name === 'head' ? D.clone().transformDirection(joint.clone().invert()) : null).applyMatrix4(joint); }
    }
    if (!tip) { const all = pointsOf(by.me); if (all.length) tip = farthest(all, new THREE.Vector3(), D.clone().transformDirection(stand.clone().invert())).applyMatrix4(stand); }
  }
  if (!tip) pivot = null;

  // The middle of the body at about the height the blow is meant for, and how far it goes to either side there.
  const world = []; let low = Infinity, top = -Infinity; for (let i = 0; i < points.length; i += 3) { p.fromArray(points, i).applyMatrix4(to); world.push(p.x, p.y, p.z); low = Math.min(low, p.y); top = Math.max(top, p.y); }
  const tall = Math.max(0.05, top - low), most = pivot ? pivot.y + 0.75 * pivot.distanceTo(tip) : tip ? tip.y + 0.2 * tall : Infinity;      // nobody hits higher than they can reach
  const share = Math.min(0.9, Math.max(0.14, (HIGH[style] ?? 0.52) + (luck(n, 1) - 0.5) * 0.3)), high = Math.max(low + tall * 0.14, Math.min(low + tall * share, most) - lower), band = []; for (let i = 0; i < world.length; i += 3) if (Math.abs(world[i + 1] - high) < tall * 0.14) band.push(new THREE.Vector3(world[i], high, world[i + 2])); if (!band.length) band.push(new THREE.Vector3(on.at.x, high, on.at.z));
  const mid = band.reduce((a, b) => a.add(b), new THREE.Vector3()).divideScalar(band.length), wide = band.map((b) => Math.abs(p.copy(b).sub(mid).dot(across))).sort((a, b) => a - b)[Math.floor(band.length * 0.7)], goal = mid.clone().addScaledVector(across, (across.z ? Math.sign(across.z) * (1.1 * luck(n, 2) - 0.15) : luck(n, 2) - 0.5) * wide);      // more often on the side that can be seen: from above, the camera is always to the south

  // Which way it comes in: from the shoulder, and a chop from above, a slash from the side.
  const way = D.clone(); if (seen) { p.copy(goal).sub(pivot || tip || new THREE.Vector3(by.at.x, by.at.y + 0.4, by.at.z)); way.multiplyScalar(Math.max(0.35, p.dot(D))); way.y = Math.max(-0.9, Math.min(0.35, p.y)); } way.normalize(); if (style === 'chop') way.y -= 0.6; if (style === 'slash') way.addScaledVector(across, side * 0.4); if (far) way.y -= 0.15; if (D.z < 0.5) way.z -= 0.35; way.normalize();
  const tilt = style === 'slash' ? 1.25 + 0.5 * luck(n, 3) : style === 'rake' || style === 'paw' ? side * (0.35 + 0.4 * luck(n, 3)) : (luck(n, 3) - 0.5) * 0.7, along = UP.clone().multiplyScalar(Math.cos(tilt)).addScaledVector(across, Math.sin(tilt));
  const kind = markOf(style, weapon), [r, deep] = SIZES[kind], might = MIGHT[by?.size] ?? 1, local = (v) => v.clone().transformDirection(back).toArray(), blow = { at: goal.clone().applyMatrix4(back).toArray(), way: local(way), along: local(along), kind, r: Math.min(r * Math.sqrt(might), 0.42 * tall, 0.1 + wide) / size, deep: (deep * might) / size };
  const hit = meets(points, blow.at, blow.way), spot = new THREE.Vector3(...hit.at).applyMatrix4(to); if (!tip) return { blow, spot, fix: null };

  // Backwards from there. The body goes along the line between the two until the spot is as far from the shoulder as the blade reaches, and then the shoulder turns.
  const limit = (v) => Math.max(-NEAR, Math.min(FAR, MOST - (pose.reach || 0), v)); if (!pivot) return { blow, spot, fix: { joint: null, turn: null, reach: limit(p.copy(spot).sub(tip).dot(D)), short: 0 } };
  const arm = tip.clone().sub(pivot), gap = spot.clone().sub(pivot), b = gap.dot(D), c = gap.lengthSq() - arm.lengthSq(), reach = limit(b * b > c ? b - Math.sqrt(b * b - c) : b); gap.addScaledVector(D, -reach);
  const long = arm.length(), away = gap.length();
  const turn = new THREE.Quaternion().setFromUnitVectors(arm.normalize(), gap.normalize()), bends = BENDS[name], angle = 2 * Math.acos(Math.min(1, Math.abs(turn.w))); if (angle > bends) turn.copy(NONE).slerp(new THREE.Quaternion().setFromUnitVectors(arm, gap), bends / angle); const short = arm.clone().applyQuaternion(turn).multiplyScalar(long).distanceTo(gap.clone().multiplyScalar(away));
  if (short > 0.03 && lower < 0.8) return aim({ by, on, dx, dy, style, side, far, weapon, n, lower: lower + Math.max(0.08, short) });      // out of reach: a little lower, then
  return { blow, spot, fix: { joint: name, turn: turned.clone().invert().multiply(turn).multiply(turned), reach, short } };
}
