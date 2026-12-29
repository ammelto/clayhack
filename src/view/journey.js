// What is seen when the hero takes some stairs. We draw back from the slab they are on until the sculptor's whole table is in the picture, with the tower behind it.
// Two hands put the slab of the level they are going to on the table: a new one, if they have never been there, or else the one from its place on the
// tower. The hero is picked up and set down on it, while the other two hands put the old slab away where it belongs. Then we lean in again.
// It is all for show: the game is already waiting for the next key, and any key puts an end to this.
import * as THREE from 'three';
import * as shelf from '../models/shelf.js';
import { STOREY, airy, placeOf } from './rack.js';
import { SIZE } from './tablet.js';

export const HANDS = ['hand-hold', 'hand-pinch'];
export const GAP = 1.4;      // between the two slabs on the table
const POSES = 12, ABOVE = 4, LENS = 30, GRIP = 3.3, CLEAR = 2.85, LIFTED = 0.1, SAG = 0.13;      // ABOVE: how many storeys over the two levels are worth making. GRIP: how far from the middle a slab is held. CLEAR: how far in front of its place one is clear of the tower
const START = 0.861, WIDE = 0.6, FILLS = 0.93, LIFE = 1 / 3;      // how far down the camera of the game looks (rigs.js), and this one from further off. FILLS: how much of the picture they take up. LIFE: what makes the hero, and whatever stands on a slab, as big as they are in the game: on the tower they are bigger, to be seen
// When each thing happens, in seconds. What comes after the new slab is down is LATER when that had to be fetched from the tower, but then it all goes FASTER.
const OUT = [0, 0.85], BRING = [0.3, 1.2], REACH = [0.3, 0.7], PULL = [0.75, 1.15], LOWER = [1.15, 1.65], DROP = 0.1, LATER = 0.45, FASTER = 1.2;
const ACROSS = [1.45, 1.8], COME = [1.25, 1.65], CARRY = [1.75, 2.35], LEAVE = [2.45, 2.85], LIFT = [1.95, 2.5], PUSH = [2.5, 2.95], STOWED = 3.05, OFF = [3.12, 3.5], IN = [2.95, 3.8], END = 3.95;
const part = (t, [a, b]) => Math.max(0, Math.min(1, (t - a) / (b - a))), ease = (t) => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t, V = (x, y, z) => new THREE.Vector3(x, y, z);

export class Journey {
  // null when there is nothing to show: one of the two levels is not on the tower.
  static of(view, plan, atlas, trip) {
    const at = (l) => plan.floors.find((f) => f.level === l && !airy(f)), from = at(trip.from), to = at(trip.to); return from && to ? new Journey(view, plan, atlas, trip, from, to) : null;
  }
  constructor(view, plan, atlas, trip, from, to) { Object.assign(this, { view, plan, atlas, trip, from, to, t: 0, pose: -1, heard: new Set() }); }

  // back: how far off the camera of the game is, 1 being the usual.
  start({ sound = () => {}, done = () => {}, back = 1 }) {
    const { view: v, from: f, to: g, trip } = this, wide = v.w / v.h; this.sound = sound; this.done = done; this.fetched = !trip.first;
    // Only the storeys that may be seen. The posts go on up out of the picture.
    const lo = Math.min(f.row, g.row) - ABOVE, hi = Math.max(f.row, g.row) + 1, all = this.plan.floors, floors = all.filter((o) => !airy(o) && o.row >= lo && o.row <= hi), top = all.every((o) => airy(o) || o.row >= lo), at = (i) => floors.indexOf(all[i]), a = floors.indexOf(f), b = floors.indexOf(g);
    v.build({ floors, joins: this.plan.joins.map((j) => ({ ...j, from: at(j.from), to: at(j.to) })).filter((j) => j.from >= 0 && j.to >= 0) }, this.atlas, b, { quick: true, top, more: top ? 0 : 2.5 * STOREY });
    this.a = v.slab(a); this.b = v.slab(b); this.fine = (i) => (i === a || i === b ? 3 : 2); this.a.show(v.mapOf(f), v.themeAt(f), 3); v.tower.add(this.a.g, v.hero);
    this.work = v.work.clone(); this.near = this.work.clone().add(V(0, 0, SIZE.z1 - SIZE.z0 + GAP)); this.home = placeOf(f); this.rest = placeOf(g); this.off = this.near.clone().add(V(0, 3.4, 9));
    this.left = this.work.clone().add(v.spotOn(trip.was.x, trip.was.y, trip.was.kind)); this.came = this.near.clone().add(v.spot.at); const loop = v.table?.getObjectByName('table-loop-tool'); if (loop) { this.loop = loop; loop.visible = false; }      // it lies where the other slab goes
    // In the picture: both slabs on the table, the places of both on the tower, and what is above them there.
    const box = (p, up = 0.4) => [p.x + SIZE.x0 - 0.3, p.x + SIZE.x1 + 0.3, p.y + SIZE.y0, p.y + up, p.z + SIZE.z0, p.z + SIZE.z1], boxes = [box(this.near), box(this.work), box(this.home), ...(this.fetched ? [box(this.rest)] : []), box(V(this.home.x, Math.max(this.home.y, this.rest.y) + STOREY, 0))];
    this.mid = this.work.clone(); this.span = 16; this.close = 0.707 * back * wide; this.back = back; this.frameAll(boxes, wide);
    this.hands = { left: this.hand('hand-hold', 1), right: this.hand('hand-hold', -1), pinch: this.hand('hand-pinch', this.left.x > 0 ? 1 : -1) }; v.at.copy(this.mid); v.span = v.spanGoal = this.span; v.lens = LENS; v.fresh = false; this.frame(0);
  }
  // Finds where to look, and from how far, to have all of some boxes in the picture. What is near looks bigger, so it takes a few tries.
  frameAll(boxes, wide) {
    const c = new THREE.PerspectiveCamera(LENS, wide, 0.1, 400), [r, u] = this.view.axes(0, WIDE), p = new THREE.Vector3(), half = Math.tan(THREE.MathUtils.degToRad(LENS / 2));
    for (let n = 0; n < 12; n++) {
      const dist = this.span / wide / 2 / half, e = [9, -9, 9, -9]; c.position.set(this.mid.x, this.mid.y + Math.sin(WIDE) * dist, this.mid.z + Math.cos(WIDE) * dist); c.lookAt(this.mid); c.updateMatrixWorld();
      for (const [x0, x1, y0, y1, z0, z1] of boxes) for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) { p.set(x, y, z).project(c); e[0] = Math.min(e[0], p.x); e[1] = Math.max(e[1], p.x); e[2] = Math.min(e[2], p.y); e[3] = Math.max(e[3], p.y); }
      this.mid.addScaledVector(r, ((e[0] + e[1]) / 4) * this.span).addScaledVector(u, (((e[2] + e[3]) / 4) * this.span) / wide); this.span *= Math.max(e[1] - e[0], e[3] - e[2]) / 2 / FILLS;
    }
  }
  // flip: -1 for the other hand.
  hand(name, flip) { const g = new THREE.Group(), in_ = new THREE.Group(), add = (m) => { if (!this.over) in_.add(m.clone()); }; in_.scale.x = flip; g.add(in_); g.visible = false; this.view.tower.add(g); const m = shelf.get({ kind: 'prop', name }, add); if (m) add(m); return g; }
  hear(name, volume, t, at) { if (t >= at && !this.heard.has(name + at)) { this.heard.add(name + at); this.sound(name, volume); } }

  // Each time it is drawn. The camera is smooth; everything else keeps to twelve poses a second.
  tick(dt) { this.t += Math.min(dt, 0.12); this.frame(this.t); if (this.t >= this.end) this.finish(); }
  get end() { return this.fetched ? (END + LATER) / FASTER : END; }
  finish() { if (this.over) return; this.over = true; this.done(); }
  frame(t) {
    const v = this.view, now = (s) => (this.fetched ? s * FASTER : s), late = this.fetched ? LATER : 0, T = now(t), o = ease(part(T, OUT)), i = ease(part(T - late, IN)), far = o * (1 - i);
    v.at.copy(this.left).lerp(this.mid, o).lerp(this.came, i); v.span = Math.exp(mix(Math.log(this.close), Math.log(this.span), far)); v.yaw = 0; v.tilt = mix(START, WIDE, far); v.mist = [mix(0.3 * this.back, 6, far), mix(1.6 * this.back, 45, far)];      // at either end it is as dark around the hero as it is in the game
    const pose = Math.floor(now(t) * POSES + 1e-6); if (pose === this.pose) return; this.pose = pose; this.size = mix(LIFE, 1, far); v.stock(this.fine); this.act(pose / POSES, pose / POSES - late);
  }
  // t: from the beginning. s: the same, for all that comes after the new slab is down.
  act(t, s) {
    const { a, b, work, near, home, rest } = this, { left, right, pinch } = this.hands, down = (this.fetched ? LOWER : BRING)[1], land = down + DROP, held = V(0, 0, 0);
    // The slab they are going to: brought in from where we are, or drawn out of its place, over the other one, and down.
    const pb = near.clone(), drop = 0.22 * (1 - part(t, [down, land]) ** 2); if (this.fetched) { const out = ease(part(t, PULL)), low = part(t, LOWER), front = V(rest.x, rest.y + LIFTED, CLEAR), k = ease(low); pb.copy(rest).lerp(front, out); pb.y = mix(pb.y, near.y + drop, k * k) + 0.7 * Math.sin(low * Math.PI) * (low < 1 ? 1 : 0); pb.x = mix(pb.x, near.x, k); pb.z = mix(pb.z, near.z, 1 - (1 - low) ** 2); }
    else { const k = 1 - (1 - part(t, BRING)) ** 2; pb.copy(this.off).lerp(near, k); pb.y += drop; }
    const lifted = this.fetched ? t > PULL[0] : true; b.g.position.copy(pb); b.g.visible = !!b.mesh && (this.fetched || t >= BRING[0]); this.sag(b, lifted && t < land, t - (this.fetched ? PULL[0] : BRING[0]), t - land);
    // The old one goes up in front of its place, in, and down on the bars.
    const up = ease(part(s, LIFT)), into = ease(part(s, PUSH)), set = part(s, [PUSH[1], STOWED]) ** 2, pa = work.clone().lerp(V(home.x, home.y + LIFTED, CLEAR), up).lerp(V(home.x, home.y + LIFTED, home.z), into); pa.y -= LIFTED * set; a.g.position.copy(pa); a.g.visible = true; this.sag(a, s > LIFT[0] && s < STOWED, s - LIFT[0], s - STOWED);
    // Two hands hold whichever of them it is by the front edge.
    const reach = this.fetched ? ease(part(t, REACH)) : 1, over = ease(part(s, ACROSS)), away = ease(part(s, OFF)), arc = Math.sin(over * Math.PI); held.copy(pb).lerp(pa, over); held.y += 0.75 * arc + 2.6 * (away + 1 - reach); held.z += SIZE.z1 + 0.5 * arc + 8 * (away + 1 - reach); const seen = (this.fetched ? t >= REACH[0] : t >= BRING[0]) && away < 1, press = (over === 0 ? t > (this.fetched ? REACH[1] : 0) && t < land + 0.08 : over === 1 && s < STOWED + 0.05) ? 0 : 0.07;
    for (const [h, x] of [[left, -1], [right, 1]]) { h.visible = seen; h.position.set(held.x + x * (GRIP + 0.8 * arc + 1.5 * (away + 1 - reach)), held.y, held.z + press); }
    // Another picks up the hero, and puts them down where they have come to.
    const come = ease(part(s, COME)), k = ease(part(s, CARRY)), go = ease(part(s, LEAVE)), hero = this.view.hero, high = 0.24, gone = 1 - come + go; hero.position.copy(this.left).lerp(this.came, k); hero.position.y += 1.5 * Math.sin(k * Math.PI); const squeezed = s > COME[1] && s < LEAVE[0]; hero.scale.set(squeezed ? 0.9 : 1, squeezed ? 1.08 : s >= LEAVE[0] && s < LEAVE[0] + 0.09 ? 0.86 : 1, 1).multiplyScalar(this.size); hero.rotation.z = squeezed ? 0.16 * Math.sin(k * Math.PI * 2) : 0;
    pinch.visible = come > 0 && go < 1; pinch.position.copy(hero.position).add(V((this.left.x > 0 ? 1.4 : -1.4) * gone, high + 7.5 * gone, 1.4 * gone));
    this.hear('swoosh', 40, t, OUT[0] + 0.1); if (this.fetched) this.hear('scratching', 40, t, PULL[0]); this.hear('thud', 90, t, land); this.hear('squelch', 65, t, land); this.hear('squeak', 25, s, CARRY[0]); this.hear('squelch', 30, s, LEAVE[0]); this.hear('scratching', 35, s, PUSH[0] + 0.1); this.hear('thud', 45, s, STOWED);
  }
  // It hangs through while it is held, a little too far at first, and gives when it is put down. since: how long it has been up, or down.
  sag(slab, held, since, after) { const n = Math.round(after * POSES), much = held ? SAG * (1 + 0.6 * Math.cos(since * 9) * Math.exp(-since * 3)) * Math.min(1, since * 6) : after >= 0 ? [-0.045, 0.02, -0.008][n] ?? 0 : 0; const now = `${much},${this.size}`; if (now !== slab.bent) slab.bend(much, this.size); slab.bent = now; }
  // Leave nothing behind but the slabs, flat again.
  clear() { this.over = true; const v = this.view; for (const s of [this.a, this.b]) { s.bend(0); s.bent = null; } v.hero.scale.setScalar(1); v.hero.rotation.set(0, 0, 0); if (this.loop) this.loop.visible = true; for (const h of Object.values(this.hands)) h.removeFromParent(); }
}
