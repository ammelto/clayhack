// Whoever thinks, while somebody looks at the map. In the dungeon the world comes up by itself (crew.js), for that is imagination. The map is the real slab, on a real table, and there it is still being planned: so nothing new comes up
// while it is open, and nobody works on it. The sculptor only looks at it, with their chin in their hand.
//   - They are never seen themselves, nor are their hands. There is their shadow, as on the title (shadows.js), which falls over a part of the slab, and the tools on the table are not always where they were (table.js).
//   - The shadow is from the side, so that one sees what they are doing. It is soft, lets some of the light through, and falls on the half of the slab where the hero is not.
//   - They keep still, but for a small thing now and then: a nod, a finger along the chin, a hand held out as if to see how something would look there. Between those not a thing moves, and with less motion none does at all.
//   - They are there as long as all of the slab is. Whoever drags the map, turns it or goes nearer has it to themselves.
import * as THREE from 'three';
import { SIZE } from './tablet.js';
import { ABOVE } from './zoom.js';

const FPS = 12, HIGH = 3.2, SIDE = 2, STAY = 0.5, FAR = 3.6, SOFT = 0.012;      // HIGH: how far over the slab the figure is that throws the shadow. SIDE: how far from the middle of the slab its head is. STAY: how long they take to come and to go, and FAR how far that is. SOFT: how much softer a shadow gets for each step from what throws it
const UP = new THREE.Vector3(0, 1, 0), D = new THREE.Vector3(), SUN = new THREE.Vector3(), { max, min, abs, cos, sin } = Math, ease = (t) => t * t * (3 - 2 * t);

// What they do, and when: [from, how long, what, how much]. It goes there, stays, and comes back, and then for a while there is nothing. After ROUND seconds it starts again.
export const ROUND = 37; const GO = 0.45, DOES = [[3.4, 2.4, 'nod', 1], [8.6, 0.9, 'rub', 1], [9.8, 0.9, 'rub', 0.8], [15, 3.4, 'show', 1], [15.4, 2.8, 'nod', 0.7], [22.5, 4.2, 'nod', -0.8], [23.4, 2.6, 'lean', 1], [31.5, 1, 'rub', 0.8]];
// t: seconds since they came. nod: how far the head is bent. lean: how far they lean over. rub: how far the hand has gone along the chin. show: how far it is held out over the slab. All from -1 to 1, and only ever another one twelve times a second.
export function thinking(t) {
  const at = (Math.floor(t * FPS + 1e-6) / FPS) % ROUND, out = { nod: 0, lean: 0, rub: 0, show: 0 }; for (const [from, long, what, much] of DOES) if (at > from && at < from + long) out[what] += much * ease(max(0, min(1, (at - from) / GO, (from + long - at) / GO))); return out;
}

// What throws the shadow is not in the picture, but the lamp knows of it. There are holes in it, one beside the other, so that half of the light goes through.
const DARK = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), HOLES = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); HOLES.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('void main() {', 'void main() { if (mod(gl_FragCoord.x, 2.0) < 1.0 && mod(gl_FragCoord.y, 2.0) < 1.0) discard;'); };
const THIN = 0.12, ball = (x, y, a, b = a) => new THREE.SphereGeometry(1, 20, 12).scale(a, b, THIN).translate(x, y, 0);
// It lies flat over the slab, seen from the side: x is where they look, and y is away from us, from the front edge of the slab.
class Figure {
  constructor() {
    this.g = new THREE.Group(); this.g.rotation.x = -Math.PI / 2; this.side = new THREE.Group(); this.g.add(this.side); const put = (into, ...parts) => { for (const geo of parts) { const m = new THREE.Mesh(geo, DARK); m.castShadow = true; m.customDepthMaterial = HOLES; m.frustumCulled = false; into.add(m); } }, group = () => { const g = new THREE.Group(); this.side.add(g); return g; }, limb = () => { const g = group(); g.userData.long = 1; return g; };
    this.head = group(); put(this.head, ball(0, 0.04, 0.43, 0.5), ball(0.17, -0.3, 0.24, 0.2), ball(0.43, -0.03, 0.1, 0.085), ball(0.36, -0.2, 0.09, 0.07), ball(-0.12, 0.16, 0.46, 0.46), ball(-0.5, 0.42, 0.2, 0.19));
    this.rod = (r) => { const g = limb(); put(g, ball(0, 0, r)); const m = new THREE.Mesh(new THREE.BoxGeometry(2 * r, 1, THIN).translate(0, 0.5, 0), DARK); m.castShadow = true; m.customDepthMaterial = HOLES; m.frustumCulled = false; g.add(m); g.userData.rod = m; return g; };
    this.neck = this.rod(0.2); this.back = this.rod(0.72); this.upper = this.rod(0.27); this.fore = this.rod(0.18); this.hand = group(); put(this.hand, ball(0, 0, 0.23, 0.19), ball(0.17, 0.2, 0.075, 0.22));
  }
  lay(g, a, b) { D.set(b[0] - a[0], b[1] - a[1], 0); g.position.set(a[0], a[1], 0); g.userData.rod.scale.y = D.length(); g.quaternion.setFromUnitVectors(UP, D.normalize()); }
  // The elbow stays where it is, on the table, and the hand goes round it.
  pose({ nod, lean, rub, show }) {
    const l = 0.12 * lean, neck = [-0.22 + l, 0.86], head = [0.02 + 1.4 * l + 0.06 * nod, 1.5 - 0.045 * abs(nod)], elbow = [0.95, -0.62], x = head[0] + 0.3 + 0.09 * rub - elbow[0], y = head[1] - 0.53 + 0.06 * rub - elbow[1], a = -0.85 * show, hand = [elbow[0] + x * cos(a) - y * sin(a), elbow[1] + x * sin(a) + y * cos(a)];
    this.head.position.set(...head, 0); this.head.rotation.z = -0.2 - 0.16 * nod; this.lay(this.neck, neck, [head[0] - 0.05, head[1] - 0.1]); this.lay(this.back, [-0.62 + l, 0.18], [-2, -7]); this.lay(this.upper, [-0.34 + l, 0.42], elbow); this.lay(this.fore, elbow, hand); this.hand.position.set(...hand, 0); this.hand.rotation.z = 0.35 - 0.3 * rub - 1.1 * show;
  }
  clear() { this.g.removeFromParent(); this.g.traverse((o) => o.geometry?.dispose()); }
}

export class Thinker {
  // view: the tower (tower.js), whose slab on the table it is.
  constructor(view) { this.view = view; this.figure = null; this.reset(); }
  reset() { this.figure?.clear(); this.figure = null; this.there = 0; this.t = 0; this.last = ''; }
  // How soft the shadows are, for as long as the map is drawn. All clay has that in common (title.js).
  get soft() { return this.there > 0 ? SOFT : 0; }
  get wanted() { const v = this.view; return v.over && !v.leaving && v.homing === 1 && v.spanGoal > v.slabSpan * 0.97 && abs(v.turn) < 0.3 && abs(v.lean - ABOVE) < 0.22; }
  // dt: how long since the last time. calm: with less motion. Says whether there is something else to see.
  tick(dt, calm) {
    const v = this.view, on = this.wanted; if (!on && !this.there) return false; if (on && !this.there && v.game.dial.moving && !calm) return false;
    if (!this.figure) { this.figure = new Figure(); v.scene.add(this.figure.g); this.way = v.spot && v.spot.at.x < 0 ? 1 : -1; }      // the shadow is to the right of the middle, or to the left, and looks to the other side
    this.there = calm ? +on : max(0, min(1, this.there + (on ? dt : -dt) / STAY)); this.t = calm ? 0 : this.t + dt; const does = thinking(this.t), there = ease(Math.ceil(this.there * STAY * FPS) / (STAY * FPS)), key = `${[there, ...Object.values(does)]}`; if (key === this.last) return false; this.last = key; this.pose(does, there); return true;
  }
  // there: from 0 to 1, how far they have come.
  pose(does, there) {
    const v = this.view, { x, y, z } = v.work, { key } = v.set, sun = SUN.copy(key.position).sub(key.target.position), k = HIGH / sun.y, { g, side } = this.figure;
    this.figure.pose(does); g.visible = there > 0; g.position.set(x + this.way * SIDE + sun.x * k, y + SIZE.y1 + HIGH, z + SIZE.z1 + (1 - there) * FAR + sun.z * k); side.scale.x = -this.way;
  }
}
