// The peel and the tweezers, as journey.js and ending.js have them (models/props/carry.js). Whoever holds them is never seen, nor is anything of them: so the far end of either must never be in the picture.
import * as THREE from 'three';
import * as shelf from '../models/shelf.js';
import { CLOSED, END, JOINT, SIZE, TAIL } from '../models/props/carry.js';

export const TOOLS = ['tool-peel', 'tool-tweezer'], spec = (name) => ({ kind: 'prop', name });
const LONG = Math.hypot(JOINT[1], JOINT[2]), ASLANT = 0.5, Q = new THREE.Vector3();      // REACH: how far off they are when they are out of the picture, out along themselves and up, in their own sizes. ASLANT: the tweezers come in from the right, as the peel does from the left, so that neither is in front of the other, nor of what they hold
const put = (into, name, side, gone) => { const g = new THREE.Group(), add = (m) => { if (gone()) return; const o = m.clone(); o.scale.x *= side; o.traverse((q) => { if (q.isMesh) q.castShadow = q.receiveShadow = true; }); g.add(o); }, m = shelf.get(spec(name), add); if (m) add(m); into.add(g); return g; };
export const REACH = [3.6, 2.4];
class Tool {
  // size: how big the sizes of the workshop are where it is.
  constructor(into, size, end) { this.g = new THREE.Group(); this.g.scale.setScalar(size); this.g.visible = false; this.tip = new THREE.Vector3(...end); this.over = false; into.add(this.g); }
  // Where its far end is, in there.
  get end() { this.g.updateMatrix(); return this.tip.clone().applyMatrix4(this.g.matrix); }
  clear() { this.over = true; this.g.removeFromParent(); }
}
// The top of its blade is at y = 0.
export class Peel extends Tool { constructor(into, size) { super(into, size * SIZE, END); put(this.g, 'tool-peel', 1, () => this.over); } }
export class Tweezers extends Tool {
  constructor(into, size) { super(into, size, TAIL); this.g.rotation.y = ASLANT; this.legs = [1, -1].map((s) => { const joint = new THREE.Group(); joint.position.set(...JOINT); const leg = put(joint, 'tool-tweezer', s, () => this.over); leg.position.set(...JOINT).negate(); this.g.add(joint); return joint; }); this.open(0); }
  // Where they are: their tips at (x, y, z), or `off` of the way from there to out of the picture, and so far apart. They come down on what they take, and go up from it. under: there is something over them, so they go out from under that first. more: how many times as far off that is, for whoever looks from further away. Returns how far they are from there.
  hold(x, y, z, wide, off = 0, { under = false, more = 1 } = {}) { const { g } = this, k = g.scale.x * more, a = g.rotation.y, out = REACH[0] * k * (under ? off : off * off), up = REACH[1] * k * (under ? off * off : off); g.visible = off < 1; g.position.set(x + Math.sin(a) * out, y + up, z + Math.cos(a) * out); this.open(wide); return Q.set(Math.sin(a) * out, up, Math.cos(a) * out); }
  // How far apart the insides of the tips are, in there.
  open(wide) { const a = Math.asin(Math.min(0.9, (wide / this.g.scale.x / 2 + CLOSED) / LONG)); this.legs.forEach((g, i) => { g.rotation.y = (i ? 1 : -1) * a; }); }
}
