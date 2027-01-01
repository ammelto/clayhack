// The side of the small kiln that has the box with all of its switches (ui/kilnbox.js). It stands on the bench beside the rack (desk.js), in the real workshop (yonder.js), and the camera of the title goes there (title.js). The box is made of the same bits as
// what the player holds (object.js), only that it is in the room, with the light of the morning on it, and the buttons of the page lie where the camera sees its parts.
import * as THREE from 'three';
import { K, KILN, SPOT } from './desk.js';
import { Parts, calm } from './object.js';
import { wipe } from './plaque.js';

const HINGE = -0.34, [RIGHT, MID, FRONT, HIGH, WIDE] = [...KILN.from, KILN.high, KILN.wide].map((v) => v * KILN.size), AT = [KILN.x + RIGHT, KILN.y + MID, KILN.z + FRONT];      // AT: where the middle of its face is
export class KilnFace extends Parts {
  constructor(set) { super(); this.set = set; this.unit = 48; this.root = new THREE.Group(); set.yonder.scene.add(this.root); this.spots = []; this.until = 0; this.time = 0; this.move = () => {}; set.stage.onPose.push((t) => { this.time = t; if (set.on && (t <= this.until || this.fresh)) { this.fresh = false; this.move(t, calm.matches); set.changed(); } }); }
  // The door of it (lid) hangs on its left side, and has what is put `onto` it; `inside` is what there is behind.
  put(spec, o = {}) { return super.put(spec, { into: this.onto, ...o }); } cut(text, o) { return super.cut(text, { into: this.onto, ...o }); }
  empty(g) { wipe(g); g.clear(); }
  swing(k) { this.lid.rotation.y = -2.05 * k; this.inside.visible = k > 0; }
  lay(w, h) { this.clear(); this.spots = []; this.lid = new THREE.Group(); this.lid.position.z = HINGE; const face = (this.onto = this.face = new THREE.Group()); face.position.z = -HINGE; this.lid.add(face); this.inside = new THREE.Group(); this.root.add(this.lid, this.inside); Object.assign(this, { w, h }); this.stand(); }
  // Put it on the kiln, as big as there is room for it.
  stand() { const { w, h } = this; if (!w) return; const s = (this.s = Math.min(HIGH / h, WIDE / w)); this.root.scale.setScalar(s); this.root.position.set(AT[0] - (w * s) / 2, AT[1] + (h * s) / 2, AT[2]); this.root.updateMatrixWorld(true); }
  // What of it has to be in the picture, in the sizes of the title: its middle, and how wide and high it is.
  get frame() { const s = K * (this.s || 0.148 * KILN.size); return { x: (AT[0] - SPOT.x) * K, y: (AT[1] - SPOT.y) * K, z: (AT[2] - SPOT.z) * K, w: (this.w || 10) * s, h: (this.h || 14) * s }; }
  over(e, x, y, w, h, z = 0.3) { this.spots.push([e, x, y, w, h, z]); return e; }
  // Lays the buttons where the camera sees what they are for, once it has got there.
  settle() {
    const { stage: { renderer: { domElement: el } }, yonder: { camera } } = this.set, { clientWidth: W, clientHeight: H } = el, p = new THREE.Vector3(); this.root.updateMatrixWorld(true); camera.updateMatrixWorld();
    for (const [e, x, y, w, h, z] of this.spots) { const at = [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].map(([a, b]) => { p.set(a, -b, z).applyMatrix4(this.root.matrixWorld).project(camera); return [((p.x + 1) / 2) * W, ((1 - p.y) / 2) * H]; }), xs = at.map((q) => q[0]), ys = at.map((q) => q[1]), l = Math.min(...xs), t = Math.min(...ys); Object.assign(e.style, { left: `${l}px`, top: `${t}px`, width: `${Math.max(...xs) - l}px`, height: `${Math.max(...ys) - t}px` }); }
  }
  stir(s) { this.until = Math.max(this.until, this.time + s); this.wake(); } wake() { this.fresh = true; this.set.changed(); } start() { this.wake(); } stop() {}
}
