// What there is to tell about each level, on a sign that stands beside it on the finished sculpture (view.js): a plate of clay that leans back on two pegs, which go into the ground. Nothing holds it up but that. It is always there, and
// whoever wants to read it goes up to it. On the ground if there is any beside the level that is even enough, and otherwise on the table in front of it.
import * as THREE from 'three';
import { clay } from 'claymation/kit';
import { fold, plaque, wipe } from '../plaque.js';
import { slabOf } from './portrait.js';

const PAPER = 0xf3e2c4, WOOD = 0x8a5a34, WIDE = 3.2, ROW = 0.22, LEAN = 0.3, CLEAR = 0.42, DEEP = 0.9, ROUGH = 130, SHARP = 420, DOWN = new THREE.Vector3(0, -1, 0), Q = new THREE.Vector3();      // LEAN: how far back it leans. CLEAR: how far its lower edge is from the ground, and DEEP how far the pegs go into it. ROUGH, SHARP: dots to a square, from afar and for whoever reads it
const SIZE = 0.74, FINE = 0.6;      // SIZE: how big all of it is for that. FINE: a place that costs less than this is good enough
// Where it could stand, as one looks at the level: beside it, from the front of it to the back, then before it, and each a bit further off as well. [how far to the side of the middle, how far to the front of it, how much further out]
const PLACES = []; for (const out of [0, 1.2, 2.6, 4.2]) { for (const v of [0.5, 0, 1, -0.6]) for (const u of [1, -1]) PLACES.push([u, v, out]); for (const u of [0.8, -0.8, 0.3, -0.3]) PLACES.push([u, 2, out]); }
const SEEN = [[-0.45, 1], [0.45, 1], [0, 0.5], [-0.45, 0.3], [0.45, 0.3]];      // which points of it are looked at for whether it hides something

export class Signs {
  // ground(ray): what of the land a ray meets first: { at, far, storey }, or null. soil(x, z): 'wet' where there is water or worse, 'road' on a road, or null. table: how high the table is. taken: boxes that nothing may stand in.
  constructor({ ground, soil = () => null, table, taken, glow }) { Object.assign(this, { ground, soil, table, taken, glow }); this.root = new THREE.Group(); this.all = new Map(); this.todo = []; }
  // list: [{ index, title, leaves, box, turn, tilt }], leaves: the pages of it, in lines (leavesOf in view.js), and turn and tilt: from where one looks at the level. A place is found for them, and they are put up, one after the other (more), or as soon as somebody wants to see one.
  plan(list) { this.todo = list.map((o) => ({ ...o, w: WIDE * SIZE, h: this.high(o.leaves) * SIZE })); this.spots = []; for (const o of this.todo) this.all.set(o.index, o); }
  high(leaves) { const many = leaves.length > 1; return 0.62 + Math.max(3, ...leaves.map((l) => l.length)) * ROW + (many ? 0.3 : 0); }
  // Even ground, near this level rather than another and about as high as its floor, where it hides no level from whoever looks at it, and nothing hides it. A line of sight over all that clay takes a while, so it stops after each of them, and
  // what can be told without them is told first.
  *look({ box, turn, tilt, w, h }) {
    const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3()), side = new THREE.Vector3(Math.cos(turn), 0, -Math.sin(turn)), front = new THREE.Vector3(Math.sin(turn), 0, Math.cos(turn)), eye = front.clone().multiplyScalar(Math.cos(tilt)).setY(Math.sin(tilt)), away = eye.clone().negate(), U = (Math.abs(side.x) * s.x + Math.abs(side.z) * s.z) / 2, V = (Math.abs(front.x) * s.x + Math.abs(front.z) * s.z) / 2, places = []; let best = null;
    for (const [u, v, out] of PLACES) {
      const at = c.clone().addScaledVector(side, v === 2 ? u * U : u * (U + w / 2 + 0.25 + out)).addScaledVector(front, v === 2 ? V + 0.7 + out : v * V).setY(box.min.y); if (this.taken.some((b) => b.distanceToPoint(at) < w / 2) || this.spots.some((p) => p.distanceTo(at) < w * 1.25)) continue;
      const soils = [-0.5, -0.32, 0, 0.32, 0.5].map((k) => this.soil(at.x + side.x * k * w, at.z + side.z * k * w)); if (soils.includes('wet')) continue;
      const own = box.distanceToPoint(at); let cost = (soils.includes('road') ? 0.3 : 0) + out * 0.12 + (v === 2 ? 0.25 : 0); for (const o of this.all.values()) if (o.box !== box && o.box.distanceToPoint(at) < own) { cost += 0.8; break; }
      for (const p of this.spots) { const d = Q.copy(p).sub(at); if (Math.abs(d.dot(side)) < w * 1.05 && Math.abs(d.addScaledVector(eye, -d.dot(eye)).y) < h * 1.15) cost += 0.5; } places.push({ at, cost });
    }
    for (const { at, cost: least } of places.sort((a, b) => a.cost - b.cost)) {
      if (best && (least >= best.cost || best.cost < FINE)) break; const ys = []; for (const k of [0, -0.4, 0.4]) { const f = this.under(Q.copy(at).addScaledVector(side, k * w)); yield; if (!f || (f.storey && !f.storey.raw)) break; ys.push(f.at.y); }
      const y = Math.max(...ys), uneven = y - Math.min(...ys); if (ys.length < 3 || uneven > 0.8) continue; let cost = least + uneven * 0.6 + Math.abs(y - box.min.y) * 0.12;
      for (const [k, j] of SEEN) { if (best && cost >= best.cost) break; const p = at.clone().addScaledVector(side, k * w).setY(y + CLEAR * SIZE + j * h), over = this.ground(new THREE.Ray(p.clone().addScaledVector(away, 0.35), away)); yield; if (over?.storey && !over.storey.raw) cost += 0.7; if (this.ground(new THREE.Ray(p.clone().addScaledVector(eye, 0.1), eye))) cost += 0.5; yield; }
      if (!best || cost < best.cost) best = { at: at.clone().setY(y), cost };
    }
    if (!best) { const at = c.clone().addScaledVector(front, V + 0.9); for (let i = 0; i < 60 && (this.under(at) || this.spots.some((p) => p.distanceTo(at) < w * 1.1)); i++) { at.addScaledVector(front, 0.8); yield; } best = { at: at.setY(this.table) }; }
    return best.at;
  }
  // As much of the looking as there is time for (ms). True: it has its place.
  place(o, ms = Infinity) { if (o.at) return true; o.looks ||= this.look(o); for (const end = performance.now() + ms; ;) { const { done, value } = o.looks.next(); if (done) { o.at = value; o.looks = null; this.spots.push(value); return true; } if (performance.now() > end) return false; } }
  under(p) { return this.ground(new THREE.Ray(new THREE.Vector3(p.x, 60, p.z), DOWN)); }
  // Goes on putting them up, a little at a time. True: there is one more.
  more() { const o = this.todo[0]; if (!o || !this.place(o, 4)) return false; this.todo.shift(); if (o.g) return false; this.make(o); return true; }
  // leaf: which page. sharp: somebody reads it.
  make(o, leaf = 0, sharp = false) {
    if (o.g) { o.g.removeFromParent(); this.wipe(o); } const w = o.w / SIZE, h = o.h / SIZE, g = (o.g = new THREE.Group()), rows = o.leaves[leaf] || [], many = o.leaves.length, fine = sharp ? SHARP : ROUGH; this.place(o); g.scale.setScalar(SIZE); o.leaf = leaf; o.sharp = sharp;
    const plate = (o.plate = slabOf(w, h, (this.clay ||= this.stuff(PAPER, this.glow)))), top = new THREE.Group(); plate.castShadow = plate.receiveShadow = true; top.add(plate);
    const put = (list, y, high, how) => { const p = plaque(list, w - 0.24, high, { size: 0.15, middle: true, fine, ...how }); p.position.set(0, y, 0.004); p.renderOrder = 2; top.add(p); }; put(fold(o.title, 24), h / 2 - 0.26, 0.36, { size: 0.25, align: 'center', bold: true }); if (rows.length) put(rows, h / 2 - 0.5 - (rows.length * ROW) / 2, rows.length * ROW + 0.03, { size: 0.18 });
    if (many > 1) { put([{ text: `${leaf + 1} of ${many}` }], -h / 2 + 0.17, 0.2, { align: 'center', ink: '#8a6a50' }); if (leaf) put([{ text: '<' }], -h / 2 + 0.17, 0.3, { size: 0.26, bold: true }); if (leaf < many - 1) put([{ text: '>' }], -h / 2 + 0.17, 0.3, { size: 0.26, align: 'right', bold: true }); }
    // The pegs stand behind it and lean with it, all the way into the ground.
    const long = h * 0.8 + CLEAR + DEEP, wood = (this.wood ||= this.stuff(WOOD)); for (const s of [-1, 1]) { const peg = new THREE.Mesh((this.peg ||= new THREE.CylinderGeometry(0.085, 0.07, 1, 10)), wood); peg.scale.y = long; peg.position.set(s * w * 0.32, -h / 2 + h * 0.8 - long / 2, -0.27); peg.castShadow = peg.receiveShadow = true; top.add(peg); }
    top.position.y = Math.cos(LEAN) * (h / 2 + CLEAR); top.position.z = -Math.sin(LEAN) * (h / 2 + CLEAR); top.rotation.x = -LEAN; g.add(top); g.position.copy(o.at); g.rotation.y = o.turn; this.root.add(g); g.updateMatrixWorld(true); o.seen = new THREE.Box3().setFromObject(plate); return o;
  }
  stuff(colour, glow = 0) { const m = clay(colour, { scale: 3, prints: 0.7, detail: 0.7, shine: 0.25, boil: 0 }); if (glow) { m.emissive.set(colour); m.emissiveIntensity = glow; } return m; }
  get(index) { const o = this.all.get(index); if (!o) return null; return o.g ? o : this.make(o); }
  read(index, leaf) { const o = this.get(index); return o && this.make(o, leaf, true); }
  leave(index) { const o = this.all.get(index); if (o?.sharp) this.make(o); }
  // Which one a ray meets, how far off, and on which half of it (-1 or 1). Null: none.
  hit(caster) { let best = null; for (const o of this.all.values()) { const it = o.g && caster.intersectObject(o.plate, false)[0]; if (it && (!best || it.distance < best.far)) best = { index: o.index, far: it.distance, half: o.plate.worldToLocal(it.point.clone()).x < 0 ? -1 : 1 }; } return best; }
  // From where one reads it: straight before it, and from higher up if something is in the way. a: how wide the picture is for its height, t: the tangent of half of what the camera sees.
  view(index, a, t) {
    const o = this.get(index); if (!o) return null; const c = o.seen.getCenter(new THREE.Vector3()), far = Math.max(o.w / 2 / (t * a * (a > 1.05 ? 0.74 : 0.92)), o.h / 2 / (t * (a > 1.05 ? 0.7 : 0.62))); let tilt = LEAN; for (; tilt < 1; tilt += 0.1) { const d = new THREE.Vector3(Math.sin(o.turn) * Math.cos(tilt), Math.sin(tilt), Math.cos(o.turn) * Math.cos(tilt)), it = this.ground(new THREE.Ray(c.clone().addScaledVector(d, 0.3), d)); if (!it || it.far > far) break; }
    return { x: c.x, y: c.y, z: c.z, turn: o.turn, tilt, far };
  }
  wipe(o) { wipe(o.g); o.plate.geometry.dispose(); }
  done() { for (const o of this.all.values()) if (o.g) this.wipe(o); this.peg?.dispose(); this.clay?.dispose(); this.wood?.dispose(); this.all.clear(); this.todo = []; this.root.removeFromParent(); }
}
