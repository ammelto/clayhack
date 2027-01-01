// What happens when the hero takes some stairs, for passage.js to show. We draw back from the slab they are on until the sculptor's table is in the picture, with the rack behind it. The worlds are miniatures (size.js), and there is one
// sculptor, who sits where we are and is never seen. Nor are their hands: there is a pair of tweezers in the one and a peel in the other, and both are held outside of the picture (carry.js). The tweezers pick up the hero and hold
// them in the air. The peel goes under the slab they were on and puts it away where it belongs, on the rack. Then it brings the next one to the same place on the table: a new one from where we are, and one that has been there before from
// its place on the rack. The hero is set down on it, the peel is drawn out from under it, and we lean in again. Whatever is not lying on something is on the peel or between the tweezers, all the time.
// It is all for show: the game is already waiting for the next key, and any key puts an end to this.
import * as THREE from 'three';
import { BLADE } from '../models/props/carry.js';
import { Peel, Tweezers } from './carry.js';
import { STOREY, airy, placeOf } from './rack.js';
import { REAL } from './size.js';
import { HAND } from './table.js';
import { SIZE } from './tablet.js';

const POSES = 12, ABOVE = 4, LENS = 30, CLEAR = 2.85, LIFTED = 0.03, THIN = BLADE.thick * REAL, SAG = 0.03;      // ABOVE: how many storeys over the two levels are worth making. CLEAR: how far in front of its place a slab is clear of the rack. LIFTED: how far it is lifted off its bars. THIN: how much higher it is on the table with the blade under it. SAG: how far its ends hang down on the peel
const WIDE = 0.6, FILLS = 0.93, LIFE = 1 / 3, SOON = 3, HOVER = { x: [1.2, 3.2], y: 1.9, z: 1.75 }, BACK = 3.6;      // how far down the camera looks from further off. FILLS: how much of the picture they take up. LIFE: what makes the hero, and whatever stands on a slab, as big as they are in the game, all the way: on the rack they are bigger, to be seen, but here the slabs are the levels themselves, and nobody grows. SOON: for how many poses before and after it is needed the camera looks further up. HOVER: where the hero is held meanwhile, from the middle of the table's slab: over what goes by below, and beside the handle of the peel. BACK: how far the peel is drawn back to be clear of a slab
// When each thing happens, in seconds.
const OUT = [0, 0.85], COME = [0.2, 0.58], NIP = [0.58, 0.7], LIFT = [0.72, 1.15], UNDER = [0.5, 1], AWAY = [1.12, 1.72], PUSH = [1.72, 2.08], STOWED = [2.08, 2.17];
// And from there, if the next one has to be fetched from the rack, or if it is a new one. All of it goes FASTER if the slab is not new.
const FETCH = { off: [2.17, 2.4], over: [2.4, 2.62], under: [2.62, 2.84], up: [2.84, 2.92], pull: [2.92, 3.24], lower: [3.24, 3.75] }, NEW = { off: [2.17, 2.6], bring: [2.62, 3.15] }, FASTER = 1.2;
const DROP = 0.1, DOWN = [0.05, 0.42], LET = [0.44, 0.54], GO = [0.54, 0.86], DRAWN = [0.1, 0.5], IN = [-0.05, 0.8], DONE = 0.95;      // from when it is down: the hero is set on it, let go of, and the tweezers go; the peel is drawn out; and we lean in
const AWAY_IN = 9, AWAY_OUT = 10, MEETS = SIZE.z1 + BLADE.z * REAL, IN_AT = 1 - MEETS / AWAY_IN, OUT_AT = MEETS / AWAY_OUT;      // from how far off the peel comes to the slab on the table, and how far it is drawn back. MEETS: so far off its edge is at that of the slab. IN_AT, OUT_AT: when that is, from 0 to 1
const part = (t, [a, b]) => Math.max(0, Math.min(1, (t - a) / (b - a))), ease = (t) => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t, V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Journey {
  // null when there is nothing to show: one of the two levels is not on the tower.
  static of(view, plan, atlas, trip) {
    const at = (l) => plan.floors.find((f) => f.level === l && !airy(f)), from = at(trip.from), to = at(trip.to); return from && to ? new Journey(view, plan, atlas, trip, from, to) : null;
  }
  constructor(view, plan, atlas, trip, from, to) { Object.assign(this, { view, plan, atlas, trip, from, to, t: 0, pose: -1, heard: new Set(), wideTilt: WIDE, o: 0, i: 0, carried: 0 }); }      // o, i: how far the camera has gone out, and in again. carried: how far the hero has been

  start({ sound = () => {}, done = () => {} }) {
    const { view: v, from: f, to: g, trip } = this, wide = v.w / v.h; this.sound = sound; this.done = done; this.again = !trip.first; this.fetched = this.again && !placeOf(g).x;
    // Only the storeys that may be seen. The posts go on up out of the picture.
    const lo = Math.min(f.row, g.row) - ABOVE, hi = Math.max(f.row, g.row) + 1, all = this.plan.floors, floors = all.filter((o) => !airy(o) && o.row >= lo && o.row <= hi), top = all.every((o) => airy(o) || o.row >= lo), at = (i) => floors.indexOf(all[i]), a = floors.indexOf(f), b = floors.indexOf(g);
    v.build({ floors, joins: this.plan.joins.map((j) => ({ ...j, from: at(j.from), to: at(j.to) })).filter((j) => j.from >= 0 && j.to >= 0) }, this.atlas, b, { quick: true, top, more: top ? 0 : 2.5 * STOREY });
    this.a = v.slab(a); this.b = v.slab(b); this.fine = (i) => (i === a || i === b ? 3 : 2); this.a.show(v.mapOf(f), v.themeAt(f), 3); v.tower.add(this.a.g, v.hero);
    this.work = v.work.clone(); this.home = placeOf(f); this.rest = placeOf(g); this.off = this.work.clone().add(V(0, 0.9, 8.5));
    this.left = this.work.clone().add(v.spotOn(trip.was.x, trip.was.y, trip.was.kind)); this.came = this.work.clone().add(v.spot.at); this.held = this.work.clone().add(V(clamp((this.left.x + this.came.x) / 2, ...HOVER.x), HOVER.y, HOVER.z)); const loop = v.table?.getObjectByName(HAND); if (loop) { this.loop = loop; loop.visible = false; }      // it lies where the peel comes in
    // In the picture: the slab on the table, and the places on the rack that are behind it. One in another column is out of it, so its slab is carried out of the picture and in again at the front, as a new one is.
    const box = (p, front = 0) => [p.x + SIZE.x0 - 0.3, p.x + SIZE.x1 + 0.3, p.y + SIZE.y0, p.y + 0.4, p.z + SIZE.z0, p.z + SIZE.z1 + front], high = Math.max(this.home.y, this.rest.y); this.boxes = [box(this.work, 1.1), box(V(0, high, 0))];
    this.mid = this.work.clone(); this.span = 16; this.frameAll(wide);
    this.peel = new Peel(v.tower, REAL); this.tweezers = new Tweezers(v.tower, REAL); const b3 = new THREE.Box3().setFromObject(v.hero), tall = b3.isEmpty() ? 0.16 : (b3.max.y - b3.min.y) * LIFE, broad = b3.isEmpty() ? 0.08 : (b3.max.x - b3.min.x) * LIFE; this.grip = clamp(0.62 * tall, 0.06, 0.2); this.broad = clamp(0.7 * broad, 0.03, 0.14);
    v.at.copy(this.mid); v.span = v.spanGoal = this.span; v.yaw = 0; v.tilt = WIDE; v.fresh = false; this.pan = [0]; this.frame(0); this.pan = this.follow(); this.pose = -1; this.frame(0);
  }
  // The camera from further off.
  lens(wide = this.view.w / this.view.h) { const c = new THREE.PerspectiveCamera(LENS, wide, 0.1, 400), dist = this.span / wide / 2 / Math.tan(THREE.MathUtils.degToRad(LENS / 2)), at = this.mid; c.position.set(at.x, at.y + Math.sin(WIDE) * dist, at.z + Math.cos(WIDE) * dist); c.lookAt(at); c.updateProjectionMatrix(); c.updateMatrixWorld(); return c; }
  // How far the boxes that are to be seen reach over the middle of the picture: 1 is its edge.
  edges(wide) { const c = this.lens(wide), p = new THREE.Vector3(), e = [9, -9, 9, -9]; for (const [x0, x1, y0, y1, z0, z1] of this.boxes) for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) { p.set(x, y, z).project(c); e[0] = Math.min(e[0], p.x); e[1] = Math.max(e[1], p.x); e[2] = Math.min(e[2], p.y); e[3] = Math.max(e[3], p.y); } return e; }
  look(x, y, wide) { const [r, u] = this.view.axes(0, WIDE); this.mid.addScaledVector(r, (x / 2) * this.span).addScaledVector(u, ((y / 2) * this.span) / wide); }
  // Finds where to look, and from how far, to have all of the boxes in the picture. What is near looks bigger, so it takes a few tries. Then what is left over goes to the top, where the rack is.
  frameAll(wide) { for (let n = 0; n < 12; n++) { const e = this.edges(wide); this.look((e[0] + e[1]) / 2, (e[2] + e[3]) / 2, wide); this.span *= Math.max(e[1] - e[0], e[3] - e[2]) / 2 / FILLS; } this.sink(wide); }
  sink(wide) { for (let n = 0; n < 8; n++) { const e = this.edges(wide); this.look((e[0] + e[1]) / 2, e[2] + FILLS, wide); } }
  // Goes through all the poses without a sound.
  every(f) { this.quiet = true; for (let n = 0; n <= Math.ceil(this.long * POSES); n++) { this.act(n / POSES); f(n); } this.quiet = false; }
  // We look up at a slab on its way to or from the rack, but not so far that the hero gets lost below. For every pose, how far.
  follow() {
    const c = this.lens(), t = Math.tan(THREE.MathUtils.degToRad(LENS / 2)), need = [], p = new THREE.Vector3(), seen = (x, y, z) => p.set(x, y, z).applyMatrix4(c.matrixWorldInverse), hero = this.view.hero.position;
    this.every(() => {
      seen(hero.x, hero.y, hero.z + 0.5); const room = p.y - 0.75 * t * p.z;
      const up = [this.a, this.b].filter((o) => o.g.visible && o.g.position.y > this.work.y + 0.3).map(({ g: { position: o } }) => { seen(o.x, o.y + SIZE.y1, o.z + SIZE.z0); return p.y + FILLS * t * p.z; }); need.push(Math.max(0, Math.min(room, Math.max(0, ...up))));
    });
    const last = need.length - 1, around = (n, r) => Array.from({ length: 2 * r + 1 }, (_, i) => Math.max(0, Math.min(last, n + i - r))), most = need.map((_, n) => Math.max(...around(n, SOON + 1).map((i) => need[i])));
    return need.map((_, n) => around(n, SOON).reduce((sum, i) => sum + most[i], 0) / (2 * SOON + 1));
  }
  hear(name, volume, t, at) { if (!this.quiet && t >= at && !this.heard.has(name + at)) { this.heard.add(name + at); this.sound(name, volume); } }

  // Each time it is drawn. The camera is smooth; everything else keeps to twelve poses a second.
  tick(dt) { this.t += Math.min(dt, 0.12); this.frame(this.t); if (this.t >= this.end) this.finish(); }
  // When the next slab is down, and when it is all over, before any of it goes faster.
  get land() { return (this.fetched ? FETCH.lower : NEW.bring)[1]; }
  get long() { return this.land + DONE; }
  // How much further up the camera looks at this moment.
  get rise() { const n = this.t * this.pace * POSES, last = this.pan.length - 1, i = Math.min(last, Math.floor(n)); return this.view.axes(0, WIDE)[1].multiplyScalar(mix(this.pan[i], this.pan[Math.min(last, i + 1)], n - Math.floor(n))); }
  get pace() { return this.again ? FASTER : 1; }
  get end() { return this.long / this.pace; }
  finish() { if (this.over) return; this.over = true; this.done(); }
  frame(t) {
    const v = this.view, T = t * this.pace; this.o = ease(part(T, OUT)); this.i = ease(part(T - this.land, IN));
    const pose = Math.floor(T * POSES + 1e-6); if (pose === this.pose) return; this.pose = pose; v.stock(this.fine); this.act(pose / POSES);
  }
  // t: from the beginning.
  act(t) {
    const { a, b, work, home, rest, off, land, fetched, peel, tweezers: tw } = this, s = t - land, far = !!home.x, hero = this.view.hero, when = fetched ? FETCH : NEW, y0 = SIZE.y0;
    // The old slab: the blade goes under it, and it goes up in front of its place, in, and down on the bars. If that is in another column it goes out of the picture at the front, and is there when we are close to the hero again.
    const into = ease(part(t, UNDER)), wedge = THIN * part(into, [IN_AT - 0.1, IN_AT]), away = ease(part(t, AWAY)), pa = work.clone(); pa.y += wedge;
    if (far) { const k = ease(part(t, [AWAY[0], PUSH[1]])); pa.lerp(off, k); pa.y += 0.5 * Math.sin(k * Math.PI); } else { pa.lerp(V(0, home.y + LIFTED, CLEAR), away).lerp(V(0, home.y + LIFTED, 0), ease(part(t, PUSH))); pa.y -= LIFTED * part(t, STOWED) ** 2; }
    const gone = far && t >= PUSH[1]; a.g.visible = !gone || s >= IN[1]; a.g.position.copy(gone ? home : pa); this.sag(a, t > AWAY[0] && t < (far ? PUSH[1] : PUSH[0]), t - AWAY[0], t - STOWED[0]);
    // The next one: from where we are, or drawn out of its place on the rack, and down where the old one was.
    const pb = work.clone(), out = ease(part(s, DRAWN)), set = THIN * (1 - part(out, [OUT_AT, OUT_AT + 0.12])) + 0.16 * (1 - part(s, [-DROP, 0]) ** 2); if (fetched) { const k = part(t, when.lower); pb.copy(rest); pb.y += LIFTED * part(t, when.up); pb.z = CLEAR * ease(part(t, when.pull)); pb.y = mix(pb.y, work.y + set, ease(k)); pb.z = mix(pb.z, work.z, 1 - (1 - k) ** 2); }
    else { const k = 1 - (1 - part(t, when.bring)) ** 2; pb.copy(off).lerp(work, k); pb.y += set; }
    b.g.position.copy(pb); b.g.visible = !!b.mesh && (fetched || t >= when.bring[0]); this.sag(b, t > (fetched ? when.pull[1] : when.bring[0]) && s < 0, t - (fetched ? when.pull[1] : when.bring[0]), s);
    // The peel. Its blade is under whichever of them is not lying on anything, and goes in under it and out again from the front.
    const under = (p, dy = 0, dz = 0) => V(p.x, p.y + y0 + dy, p.z + dz), low = 0.02, P = peel.g.position; let p;
    if (t < AWAY[0]) p = under(work, THIN + 0.6 * (1 - part(into, [0, IN_AT - 0.06])) ** 2, AWAY_IN * (1 - into));      // flat on the table, so that the slab goes up on it
    else if (t < STOWED[1]) p = under(pa);
    else if (s >= 0) p = under(work, THIN + 0.6 * part(out, [OUT_AT + 0.1, 1]) ** 2, AWAY_OUT * out);
    else if (!fetched) { if (t < when.bring[0]) { const k = ease(part(t, when.off)); p = far ? under(off) : under(home, -low, 0).lerp(under(off), k); if (!far) p.y = mix(home.y + y0 - low, off.y + y0, ease(part(k, [0.35, 1]))); } else p = under(pb); }
    else {      // from the one place on the rack to the other, clear of everything in between
      const from = far ? under(off) : under(home, -low, BACK), to = under(rest, -low, BACK); if (t < when.off[1]) p = far ? under(off) : under(home, -low, BACK * ease(part(t, when.off))); else if (t < when.over[1]) p = from.lerp(to, ease(part(t, when.over))); else if (t < when.up[0]) p = to.lerp(under(rest, -low), ease(part(t, when.under))); else p = under(pb);
    }
    P.copy(p); peel.g.visible = t >= UNDER[0] && s < DRAWN[1];
    // The hero is picked up and held in the air, over all of it, until there is somewhere for them to stand again.
    const k = ease(part(t, LIFT)), d = ease(part(s, DOWN)), nip = part(t, NIP) * (1 - part(s, LET)), held = t > NIP[0] && s < LET[0], swing = Math.exp(-3 * Math.max(0, t - LIFT[1])) * Math.sin(Math.max(0, t - LIFT[0]) * 9); hero.position.copy(this.left).lerp(this.held, k).lerp(this.came, d); hero.position.y += 0.7 * Math.sin(k * Math.PI) * (1 - d) + 0.3 * Math.sin(d * Math.PI); this.carried = s >= 0 ? d : t > LIFT[1] ? 0.5 : 0.5 * k;
    hero.scale.set(1 - 0.1 * nip, 1 + 0.08 * nip - (s > DOWN[1] && s < LET[0] + 0.05 ? 0.14 : 0), 1).multiplyScalar(LIFE); hero.rotation.z = held && k > 0 ? 0.16 * swing * (1 - d) : 0;
    const come = ease(part(t, COME)), go = ease(part(s, GO)), T = tw.g.position.copy(hero.position); T.y += this.grip + 2.2 * (1 - come) + 2.6 * go; T.z += 7 * (1 - come) + 8 * go; T.x += 2.5 * (1 - come) + 2 * go; tw.open(mix(this.broad + 0.34, this.broad, ease(nip))); tw.g.visible = t >= COME[0] && go < 1;
    this.hear('swoosh', 40, t, OUT[0] + 0.1); this.hear('squeak', 25, t, LIFT[0]); this.hear('scratching', 25, t, UNDER[0] + 0.25); if (!far) { this.hear('scratching', 35, t, PUSH[0] + 0.1); this.hear('thud', 45, t, STOWED[0]); } if (fetched) this.hear('scratching', 40, t, when.pull[0]); this.hear('thud', 90, s, 0); this.hear('squelch', 65, s, 0); this.hear('squelch', 30, s, DOWN[1]);
  }
  // Its ends hang down while it is on the peel, a little too far at first, and it gives when it is put down. since: how long it has been up, or down.
  sag(slab, held, since, after) { const n = Math.round(after * POSES), much = held ? -SAG * (1 + 0.6 * Math.cos(since * 9) * Math.exp(-since * 3)) * Math.min(1, since * 6) : after >= 0 ? [0.02, -0.008, 0][n] ?? 0 : 0; if (held) slab.g.position.y += much; if (!this.quiet && much !== slab.bent) { slab.bend(much, LIFE); slab.bent = much; } }
  // Leave nothing behind but the slabs, flat again.
  clear() { this.over = true; const v = this.view; for (const s of [this.a, this.b]) { s.bend(0); s.bent = null; } v.hero.scale.setScalar(1); v.hero.rotation.set(0, 0, 0); if (this.loop) this.loop.visible = true; this.peel.clear(); this.tweezers.clear(); }
}
