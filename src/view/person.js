// Somebody who stands at the sculptors' table while the hero takes some stairs (journey.js). Nobody ever sees them: there are their arms, and the shadow of their head and shoulders. But the arms
// are those of a person. They are as long as arms are, bend at the elbow, and both come from one pair of shoulders, which leans over or takes a step when something is too far off.
// Sizes are those of the small slabs (tablet.js), where a hand is about 1.2 long.
import * as THREE from 'three';
import { FORE, UPPER, WRIST } from '../models/props/hands.js';
import * as shelf from '../models/shelf.js';
import { handOf } from './sculptor.js';

export const HANDS = ['hand-hold', 'hand-carry', 'arm-fore', 'arm-upper'], REACH = FORE + UPPER, BROAD = 1, ROUND = 0.46;      // BROAD: from the neck to a shoulder. ROUND: how thick an arm is there
const MOST = 0.97 * REACH, LEAST = 0.55 * REACH, UP = new THREE.Vector3(0, 1, 0), LIT = new THREE.Vector3(0, 0.75, 0.66), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const DARK = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });      // it is not there, but the lamp knows of it

export class Person {
  // by: whose arms they are (sculptor.js). facing: which way they look. floor: what an elbow stays above. shade: how far their shadow is from where it would be, so that it falls where it can be seen; then it goes along less when they lean over, and stays off what they are doing.
  constructor(into, by, { facing = V(0, 0, -1), floor = -Infinity, shade = null } = {}) {
    Object.assign(this, { facing, floor, before: shade, across: V().crossVectors(facing, UP), middle: V(), over: false }); this.g = new THREE.Group(); this.g.visible = false; into.add(this.g);
    // Seen from themselves, 1 is the right arm. The clay hands are right ones.
    this.arms = [-1, 1].map((s) => { const piece = (name) => { const g = new THREE.Group(), add = (m) => { if (!this.over) g.add(m.clone()); }; if (!/^arm/.test(name)) g.scale.x = s; this.g.add(g); const m = shelf.get(handOf(name, by), add); if (m) add(m); return g; }; return { s, hold: piece('hand-hold'), carry: piece('hand-carry'), fore: piece('arm-fore'), upper: piece('arm-upper'), wrist: V(), elbow: V(), shoulder: V(), turn: new THREE.Quaternion() }; });
    this.shade = new THREE.Group(); const part = (geo) => { const m = new THREE.Mesh(geo, DARK); m.castShadow = true; m.frustumCulled = false; this.shade.add(m); return m; }; this.head = part(new THREE.SphereGeometry(0.62, 16, 12)); this.head.scale.set(0.88, 1.12, 1); this.neck = part(new THREE.CapsuleGeometry(0.36, 0.7, 4, 10)); this.chest = part(new THREE.SphereGeometry(1, 18, 12)); this.chest.scale.set(1.32, 0.62, 0.62); this.trunk = part(new THREE.CapsuleGeometry(0.92, 1, 6, 14)); this.g.add(this.shade);
  }
  // stand: where the middle of their shoulders is when they stand up straight. hands: for the left and the right one { at, name: 'hold' or 'carry', yaw, out: which way its elbow goes }.
  pose(stand, hands) {
    const { arms, facing, across, middle: M } = this; M.copy(stand);
    arms.forEach((a, i) => { a.to = hands[i]; a.turn.setFromAxisAngle(UP, a.to.yaw || 0); });
    // How a hand is turned goes by where the elbow is, and that by where the shoulders are, and those by where the wrists are: a few times round is enough.
    for (let n = 0; n < 5; n++) { for (const a of arms) this.wrist(a); this.lean(stand); for (const a of arms) { a.shoulder.copy(M).addScaledVector(across, a.s * BROAD); this.bend(a); if (n < 4) this.turn(a); } }
    for (const a of arms) {
      const own = a.to.name || 'hold'; for (const k of ['hold', 'carry']) a[k].visible = k === own; a[own].position.copy(a.to.at); a[own].quaternion.copy(a.turn); this.lay(a.fore, a.wrist, a.elbow); this.lay(a.upper, a.elbow, a.shoulder);
    }
    this.cast(stand);
  }
  wrist(a) { const [x, y, z] = WRIST[`hand-${a.to.name || 'hold'}`]; a.wrist.set(x * a.s, y, z).applyQuaternion(a.turn).add(a.to.at); }
  // The shoulders go as far as they must for both arms to be long enough, and back when there is no room for them, if both arms are still long enough then. Whoever leans over is less high.
  lean(stand) {
    const { arms, facing, across, middle: M } = this, d = V(); M.copy(stand);
    for (let n = 0; n < 24; n++) for (const a of arms) {
      d.copy(a.wrist).sub(M).addScaledVector(across, -a.s * BROAD); const dy = d.y, far = Math.hypot(d.x, d.z), most = Math.sqrt(Math.max(0.3, MOST * MOST - dy * dy)), least = Math.sqrt(Math.max(0, LEAST * LEAST - dy * dy)); d.y = 0;
      if (far > most) M.addScaledVector(d, (far - most) / far); else if (far < least && n < 10) M.addScaledVector(facing, -(least - far) / 2); M.y = stand.y - Math.min(0.9, 0.3 * Math.hypot(M.x - stand.x, M.z - stand.z));
    }
  }
  // The elbow is down and out, but not in the table.
  bend(a) {
    const u = a.shoulder.clone().sub(a.wrist), d = Math.min(u.length(), REACH * 0.999); u.normalize(); const x = (FORE * FORE - UPPER * UPPER + d * d) / (2 * d), h = Math.sqrt(Math.max(0, FORE * FORE - x * x));
    const side = this.across.clone().multiplyScalar(a.s), ways = [...[-0.8, -0.4, 0, 0.4].map((low) => [a.to.out || side, low]), ...[-0.8, -0.4, 0, 0.4, 0.9, 2].map((low) => [side, low])];      // where it should go, or to the side, and over the shoulder only when there is nothing else
    for (const [way, low] of ways) { const p = way.clone().multiplyScalar(0.8).addScaledVector(UP, low); p.addScaledVector(u, -p.dot(u)).normalize(); a.elbow.copy(a.wrist).addScaledVector(u, x).addScaledVector(p, h); if (a.elbow.y > this.floor) break; }
  }
  // A hand goes along with its arm as far as a wrist lets it, and as what it holds does.
  turn(a) {
    const d = a.elbow.clone().sub(a.wrist).normalize(), yaw = a.to.yaw || 0;
    if ((a.to.name || 'hold') === 'hold') { const off = Math.atan2(d.x, d.z) - yaw; a.turn.setFromAxisAngle(UP, yaw + clamp(0.6 * Math.atan2(Math.sin(off), Math.cos(off)), -0.5, 0.5)); return; }
    d.y = Math.max(d.y, 0.3); a.turn.identity().slerp(new THREE.Quaternion().setFromUnitVectors(V(0.2 * a.s, 0.8, 0.57).normalize(), d.normalize()), 0.75);
  }
  lay(g, from, to) { const y = to.clone().sub(from).normalize(), z = LIT.clone().addScaledVector(y, -LIT.dot(y)).normalize(); g.position.copy(from); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(y, z), y, z)); }
  cast(stand) {
    const { middle: M, facing: f } = this, face = Math.atan2(f.x, f.z), hip = stand.clone().addScaledVector(UP, -2.5), up = M.clone().sub(hip), long = up.length(); this.head.position.copy(M).addScaledVector(UP, 1.12).addScaledVector(f, 0.3); this.head.rotation.y = face; this.neck.position.copy(M).addScaledVector(UP, 0.5).addScaledVector(f, 0.15);
    if (this.before) this.shade.position.copy(stand).sub(M).multiplyScalar(0.8).add(this.before);
    this.chest.position.copy(M).addScaledVector(UP, -0.3); this.chest.rotation.y = face; this.trunk.position.copy(hip).addScaledVector(up, 0.42); this.trunk.quaternion.setFromUnitVectors(UP, up.normalize()); this.trunk.scale.y = long / 2.84;
  }
  clear() { this.over = true; this.g.removeFromParent(); for (const m of this.shade.children) m.geometry.dispose(); }
}
