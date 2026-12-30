// Which way the arms of the sculptors come in, so that they never lie over what the player is looking at. A hand works at one spot, and its arm goes up and out of the picture from there; it may lean
// any way it likes. This looks at where the arm would be in the picture for each way of leaning, and takes the first that keeps clear of the hero and of the floors round them.
// crew.js asks it for every hand, before it comes in and while it is there. Where there is no such way the hand stays away.
import * as THREE from 'three';

const ARM = new THREE.Vector3(2.4, 11, 4.2), LONG = 26, THICK = 0.52, EVERY = 0.75, STEEP = [0.4, 0.72, 0.95], AROUND = 8;      // which way an arm goes when it does not lean, how long it is, how thick, how far apart it is looked at, how far it leans, and how many ways round
export const NEVER = 50;      // what it costs to cover the hero
// The ways of leaning: straight, towards us and out to the side first, for those look best, and over the top of the picture last.
export const LEANS = [new THREE.Quaternion(), ...STEEP.flatMap((by) => Array.from({ length: AROUND }, (_, k) => { const a = (k / AROUND) * 2 * Math.PI; return { back: -Math.cos(a), by, q: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(Math.cos(a), 0, -Math.sin(a)), by) }; })).sort((a, b) => (a.by + (a.back > 0.1 ? 1 : 0)) - (b.by + (b.back > 0.1 ? 1 : 0))).map((o) => o.q)];
// The way out of the picture along an arm that leans like q. side: 1 is a right arm, -1 a left one, 0 is between the two.
export const wayOut = (side, q, v = new THREE.Vector3()) => { v.copy(ARM); v.x *= side; return v.applyQuaternion(q); };

// Where the sleeve of a hand begins and which way it goes on, as in models/props/hands.js: of the one that holds something big by its side, and of all the others.
const SET = [[0.26, 0.68, 0.42], [3.2, 11, 6]], HELD = [[0.35, 1.22, 0.55], [2.55, 13, 4.55]], UP = new THREE.Vector3(0, 1, 0);

const V = new THREE.Vector3(), D = new THREE.Vector3(), F = new THREE.Vector3();
// What must stay in sight, as it is in the picture: spots is [{ x, y, z, r, cost }] on the map. Gives [[x, y, r, cost], ...] with the height of the picture as 2.
export function inPicture(spots, camera) {
  const wide = camera.aspect, k = 1 / Math.tan((camera.fov * Math.PI) / 360), out = [];
  for (const s of spots) { V.set(s.x, s.y, s.z).applyMatrix4(camera.matrixWorldInverse); const deep = -V.z; if (deep < 0.5) continue; V.set(s.x, s.y, s.z).project(camera); if (Math.abs(V.x) > 1.1 || Math.abs(V.y) > 1.1) continue; out.push([V.x * wide, V.y, (s.r * k) / deep, s.cost]); }
  return out;
}
// One arm as it is in the picture, before it leans: which hand it is, with its fingertips at x, y, z, its side as for wayOut, and how far that hand is turned.
export function armOf(name, x, y, z, side = 1, turn = 0) { const [from, to] = name === 'hand-set' ? SET : HELD, put = (v) => new THREE.Vector3(v[0] * side, v[1], v[2]).applyAxisAngle(UP, turn), a = put(from); return { x, y, z, from: a, way: put(to).sub(a).normalize() }; }
// What an arm covers of that. enough: when to stop counting.
export function covers(arm, q, picture, camera, enough = Infinity) {
  const wide = camera.aspect, k = 1 / Math.tan((camera.fov * Math.PI) / 360), hit = new Set(); let sum = 0, been = false; F.copy(arm.from).applyQuaternion(q); D.copy(arm.way).applyQuaternion(q);
  for (let t = -1.2; t <= LONG; t += EVERY) {
    V.set(arm.x + F.x + D.x * t, arm.y + F.y + D.y * t, arm.z + F.z + D.z * t).applyMatrix4(camera.matrixWorldInverse); const deep = -V.z; if (deep < 0.8) break; const r = (THICK * k) / deep; V.applyMatrix4(camera.projectionMatrix); const a = V.x * wide, b = V.y; if (b - r > 1 || b + r < -1 || Math.abs(a) - r > wide) { if (been) break; continue; } been = true;
    for (let i = 0; i < picture.length; i++) { const p = picture[i]; if (!hit.has(i) && Math.hypot(p[0] - a, p[1] - b) < r + p[2]) { hit.add(i); sum += p[3]; if (sum > enough) return sum; } }
  } return sum;
}
// How to lean, for all of these arms: { q, cost }, where the cost is that of the worst of them. now: how they lean already, which they keep if that is good enough.
export function leanFor(arms, picture, camera, now = null, fine = 0) {
  let best = null; for (const q of now ? [now, ...LEANS] : LEANS) { let cost = 0; for (const a of arms) { cost = Math.max(cost, covers(a, q, picture, camera, best ? best.cost : Infinity)); if (best && cost >= best.cost) break; } if (!best || cost < best.cost) best = { q, cost }; if (cost <= fine) break; } return best;
}
