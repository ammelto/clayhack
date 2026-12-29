// What is seen when the hero takes some stairs: the block, from close by where they were to close by where they are now. The
// first time they come to a level, two hands lift the clay above it, a third slides the new layer in underneath, and the
// rest is dropped back on top. A finger scores the stairway, the clay comes out of the hollow, and there is the hero.
// It is all for show: the game is already waiting for the next key, and any key puts an end to this.
import * as THREE from 'three';
import { FRONT, LOW, STOREY, lid, side, spot } from '../models/bodies/block.js';
import { SKY } from '../game/tower.js';
import * as shelf from '../models/shelf.js';

export const HANDS = ['hand-grab', 'hand-push', 'hand-point'];
const POSES = 12, FAR = 9, REACH = 6;      // REACH: how many rows from the new one are worth making
// When each thing happens, in seconds.
const OUT = [0, 0.75], GRIP = [0.4, 0.9], LIFT = [0.95, 1.5], SLIDE = [1.3, 2.05], DROP = [2.15, 2.4], LAND = 2.4, LET_GO = [2.7, 3.15], SCORE = [2.85, 3.5], POP = 3.55, IN = [3.45, 4.15], END = 4.35;
const QUICK = { out: [0, 0.5], in: [0.55, 1.15], end: 1.3 };
const part = (t, [a, b]) => Math.max(0, Math.min(1, (t - a) / (b - a))), ease = (t) => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t, over = (t) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;      // over: goes a little too far, and comes back

export class Journey {
  // null when there is nothing to show: one of the two levels is not in the block.
  static of(view, plan, trip) {
    const at = (l) => plan.floors.findIndex((f) => f.level === l && f.dungeon !== SKY), from = at(trip.from), to = at(trip.to); return from < 0 || to < 0 ? null : new Journey(view, trip, from, to);
  }
  constructor(view, trip, from, to) { Object.assign(this, { view, trip, from, to, t: 0, pose: -1, heard: new Set(), bits: [] }); }
  get long() { return !!this.above; }

  // The block has been built, as it is with the new level in it.
  start({ sound = () => {}, done = () => {} }) {
    const v = this.view, b = v.block, f = v.plan.floors[this.from], g = v.plan.floors[this.to], row = this.row = g.row, wide = v.w / v.h; this.sound = sound; this.done = done; this.dir = v.land.flow;
    this.a = v.spotOf(f).add(new THREE.Vector3(spot(this.trip.was.x, this.trip.was.y)[0], 0.5, 0)); this.b = v.spotOf(g).add(new THREE.Vector3(v.spot.px, 0.5, 0)); this.seat(this.from);
    const first = this.trip.first && v.hollows[this.to] && row > b.row0; this.edge = (1 - row) * STOREY - LOW;
    // In the picture: all that is lifted and all it is put on, or a few storeys of each.
    const c = Math.cos(v.tilt), s = Math.sin(v.tilt), top = Math.min(b.y1 + 1.4, this.edge + 6) * c - b.z0 * s, foot = Math.max(b.y0, this.edge - 5) * c - b.z1 * s;
    this.mid = first ? new THREE.Vector3((b.x0 + b.x1) / 2, (top + foot) / 2 / c, 0) : this.a.clone().lerp(this.b, 0.5); this.span = first ? Math.max(b.x1 - b.x0 + (wide > 1 ? 7 : 3.5), (top - foot + 1) * wide) : Math.max(9, 7 + 1.2 * Math.abs(this.b.x - this.a.x), (Math.abs(this.b.y - this.a.y) + 3.5) * wide);
    v.corked = first ? this.to : null; v.uncork = Infinity; v.at.copy(this.mid); v.span = this.span; v.spanGoal = Math.min(this.span, 14); v.fresh = true; v.yaw = v.turn = this.dir * 0.28; v.stock(); if (first) this.split(); this.frame(0);
  }
  // Who stands where. The hero is still on the old level until the new one is ready.
  seat(i) { const v = this.view, was = i === this.from; v.seat = { i, ...(was && { x: this.trip.was.x, y: this.trip.was.y, kind: this.trip.was.kind }) }; }

  // Take the block apart: what is above the new layer, the layer, and what is below it. Each is a piece of clay of its own.
  split() {
    const v = this.view, b = v.block, lo = Math.max(b.row0, this.row - REACH), hi = Math.min(b.row1, this.row + REACH), make = (row0, row1) => {
      const c = { ...b, row0, row1, y0: row1 === b.row1 ? b.y0 : -row1 * STOREY - LOW, y1: row0 === b.row0 ? b.y1 : (1 - row0) * STOREY - LOW }, g = new THREE.Group(), body = new THREE.Group(), y = c.y0; g.position.set((b.x0 + b.x1) / 2, y, 0); body.position.copy(g.position).negate(); g.add(body); v.tower.add(g);
      for (let r = row0; r <= row1; r++) for (let col = b.col0; col <= b.col1; col++) v.add(v.faceOf(c, col, r), v.clay, undefined, body); for (const s of [-1, 1]) v.add(side(c, s, v.tint), v.clay, undefined, body);
      if (row0 !== b.row0) v.add(lid(c, v.tint), v.clay, undefined, body); v.plant(v.land, c, body, { top: row0 === b.row0, foot: row1 === b.row1 }); return { ...c, g, body, base: g.position.clone() };
    };
    this.above = make(lo, this.row - 1); this.layer = make(this.row, this.row); this.below = make(this.row + 1, hi); this.whole(false);
    this.mine = v.ways.find((w) => (w.hi === this.from && w.lo === this.to) || (w.hi === this.to && w.lo === this.from)); if (this.mine) this.mine.mesh.geometry.setDrawRange(0, 0);
    this.hands = { left: this.hand('hand-grab', 1), right: this.hand('hand-grab', -1), push: this.hand('hand-push', -this.dir), point: this.hand('hand-point', 1) };
    // Crumbs that fly out from under it when it lands.
    const c = new THREE.Color(); v.tint((b.x0 + b.x1) / 2, this.edge - 0.8, FRONT, c); this.crumb = new THREE.SphereGeometry(0.1, 8, 6); this.dough = v.crumbs; this.dough.color.copy(c); this.dough.sheenColor?.copy(c);
    for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(this.crumb, this.dough), side = i % 2 ? 1 : -1, n = i / 16; m.castShadow = true; m.visible = false; m.scale.setScalar(0.6 + ((i * 7) % 5) / 5); v.tower.add(m); this.bits.push({ m, x: mix(b.x0, b.x1, (i * 0.618) % 1), vx: side * (0.6 + n * 1.6), vy: 2.2 + ((i * 5) % 7) * 0.35, vz: 1.4 + ((i * 3) % 4) * 0.5 }); }
  }
  hand(name, flip) { const v = this.view, g = new THREE.Group(), in_ = new THREE.Group(), add = (m) => { if (!this.over) in_.add(m.clone()); }; in_.scale.set(flip, 1, 1); g.add(in_); g.visible = false; g.scale.setScalar(Math.max(1, Math.min(1.5, this.span / 17))); v.tower.add(g); const m = shelf.get({ kind: 'prop', name }, add); if (m) add(m); return g; }
  // The block in one piece again, or hidden while its pieces are about. What is in the hollows goes with them.
  whole(on) {
    const v = this.view; v.cut.visible = v.frameworks.visible = on; for (const p of [this.above, this.layer, this.below]) p.g.visible = !on;
    for (const [i, s] of v.slabs) { const r = v.plan.floors[i].row, p = r < this.row ? this.above : r > this.row ? this.below : this.layer; (on ? v.tower : p.body).add(s.g); }
    for (const w of v.ways) { const p = w.below < this.row ? this.above : w.above > this.row ? this.below : null; (on || !p ? v.frameworks : p.body).add(w.mesh); }
  }
  hear(name, volume, t, at) { if (t >= at && !this.heard.has(name + at)) { this.heard.add(name + at); this.sound(name, volume); } }

  // Each time it is drawn. The camera is smooth; everything else keeps to twelve poses a second.
  tick(dt) { this.t += Math.min(dt, 0.12); this.frame(this.t); if (this.t >= (this.long ? END : QUICK.end)) this.finish(); }
  finish() { if (this.over) return; this.over = true; this.done(); }
  frame(t) {
    const v = this.view, [out, in_] = this.long ? [OUT, IN] : [QUICK.out, QUICK.in], o = ease(part(t, out)), i = ease(part(t, in_)), sunk = this.long && v.plan.floors[this.from].row < this.row ? -STOREY : 0, close = 4.6;
    v.at.copy(this.a); v.at.y += sunk * (1 - o); v.at.lerp(this.mid, o).lerp(this.b, i); v.span = Math.exp(mix(mix(Math.log(close), Math.log(this.span), o), Math.log(close), i)); v.yaw = this.dir * mix(mix(0.12, 0.28, o), 0.12, i);
    const pose = Math.floor(t * POSES); if (pose === this.pose) return; this.pose = pose; const p = pose / POSES;
    if (!this.long) { if (p >= 0.5) this.seat(this.to); return; } this.act(p);
  }
  act(t) {
    const v = this.view, b = v.block, landed = t >= LAND, lift = ease(part(t, LIFT)), drop = part(t, DROP) ** 2, up = 0.85, dip = t > GRIP[1] && t < LIFT[0] + 0.1 ? -0.05 : 0, height = landed ? 0 : mix(mix(-STOREY, up, lift), 0, drop) + dip, tremble = lift * (1 - drop) * (landed ? 0 : 1);
    if (landed && !this.landed) { this.landed = true; this.whole(true); this.seat(this.to); }
    this.above.g.position.y = this.above.base.y + height; this.above.g.rotation.z = tremble * 0.014 * Math.sin(t * 11); this.above.g.scale.set(1 + 0.012 * tremble, 1 - 0.02 * tremble, 1);
    // The new layer comes from the side that is turned to us, and is gone in under the rest.
    const s = part(t, SLIDE), away = this.dir * (1 - over(s)) * (this.span * 0.95); this.layer.g.position.x = this.layer.base.x + away; this.layer.g.visible = !landed && s > 0;
    // It lands, and everything gives.
    const since = Math.round((t - LAND) * POSES), give = landed ? [0.93, 1.035, 0.985, 1.008][since] ?? 1 : 1; v.tower.scale.set(2 - give, give, 2 - give); v.tower.position.set(0, this.edge * (1 - give), 0); v.tower.position.x = ((b.x0 + b.x1) / 2) * (give - 1);
    const hop = part(t, [LAND, LAND + 0.42]); for (const g of v.frameworks.children) if (g.userData.loose) g.position.y = 0.42 * Math.sin(hop * Math.PI);
    const age = t - LAND; for (const { m, x, vx, vy, vz } of this.bits) { m.visible = age >= 0 && age < 0.7; m.position.set(x + vx * age, this.edge + vy * age - 6 * age * age, FRONT + 0.15 + vz * age); }
    // The hands.
    const { left, right, push, point } = this.hands, grip = ease(part(t, GRIP)), go = ease(part(t, LET_GO)), off = FAR * (1 - grip + go), hold = this.above.y0 + 1.2 + height, k = left.scale.x;
    left.visible = right.visible = t >= GRIP[0] && go < 1; left.position.set(b.x0 - off - 0.04, hold - go, FRONT); right.position.set(b.x1 + off + 0.04, hold - go, FRONT); left.rotation.z = 0.12 * (1 - grip) + 0.2 * go; right.rotation.z = -left.rotation.z;
    const back = ease(part(t, [SLIDE[1], SLIDE[1] + 0.35])); push.visible = s > 0 && back < 1; push.position.set((this.dir > 0 ? b.x1 : b.x0) + away + this.dir * (0.03 + back * FAR), this.edge - STOREY * 0.55 - 0.1 * k, (b.z0 + b.z1) / 2 + 1.2);
    this.score(t, point); if (t >= POP) { if (v.uncork === Infinity) v.uncork = v.time - (t - POP); }
    this.hear('swoosh', 45, t, GRIP[0]); this.hear('boing', 30, t, LIFT[0]); this.hear('scratching', 45, t, SLIDE[0] + 0.1); this.hear('thud', 95, t, LAND); this.hear('squelch', 75, t, LAND); if (this.mine) this.hear('squeak', 30, t, SCORE[0] + 0.1); this.hear('loud_pop', 60, t, POP);
  }
  // A finger draws the stairway into the clay, the way the hero went.
  score(t, point) {
    const m = this.mine; if (!m) { point.visible = false; return; } const g = m.mesh.geometry, p = g.attributes.position, rows = p.count / 9 - 1, k = ease(part(t, SCORE)), down = m.hi === this.from, n = Math.round(k * rows), at = (down ? n : rows - n) * 9 + 4;
    g.setDrawRange(down ? 0 : (rows - n) * 48, n * 48); const come = part(t, [SCORE[0] - 0.25, SCORE[0]]), leave = part(t, [SCORE[1], SCORE[1] + 0.3]), away = 1 - ease(come) + ease(leave); point.visible = come > 0 && leave < 1; point.position.set(p.getX(at) + away * 3, p.getY(at) - away * 4, p.getZ(at) + 0.03 + away * 3);
  }
  // Leave nothing behind but the block.
  clear() {
    this.over = true; const v = this.view; v.corked = null; v.seat = null; v.tower.scale.setScalar(1); v.tower.position.set(0, 0, 0); if (!this.above) return; if (!this.landed) this.whole(true);
    for (const p of [this.above, this.layer, this.below]) { p.g.traverse((m) => { if (m.isInstancedMesh) m.dispose(); else if (m.isMesh) m.geometry.dispose(); }); p.g.removeFromParent(); } for (const h of Object.values(this.hands)) h.removeFromParent(); for (const { m } of this.bits) m.removeFromParent(); this.crumb.dispose();
  }
}
