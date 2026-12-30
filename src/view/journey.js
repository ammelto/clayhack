// What happens when the hero takes some stairs, for passage.js to show. We draw back from the slab they are on until the sculptor's whole table is in the picture, with the tower behind it.
// Two people are at work there, just outside of the picture (person.js). The sculptor stands in front of the table, where we are, and the other one, from the same class, at the end of it, beside the tower.
// A new slab is put on the table by the sculptor. One that has been there before is fetched from its place on the tower by the other one, and the sculptor takes it from them. Then the sculptor picks
// up the hero, and sets them down on it, while the other one puts the old slab away where it belongs. Then we lean in again.
// It is all for show: the game is already waiting for the next key, and any key puts an end to this.
import * as THREE from 'three';
import { STOREY, airy, placeOf } from './rack.js';
import { SIZE } from './tablet.js';
import { HANDS, Person, ROUND } from './person.js';
import { mateOf } from './sculptor.js';

export { HANDS };
export const GAP = 0.4;      // between the two slabs on the table: no more than that, or nobody could reach over the one to the other
const POSES = 12, ABOVE = 4, LENS = 30, GRIP = 2.3, CLEAR = 2.85, LIFTED = 0.1, SAG = 0.13;      // ABOVE: how many storeys over the two levels are worth making. GRIP: how far from the middle the sculptor holds a slab. CLEAR: how far in front of its place one is clear of the tower
const WIDE = 0.6, FILLS = 0.93, LIFE = 1 / 3, TALL = 2.7, SAT = 1.8, ASIDE = 7.2, SOON = 3;      // how far down the camera looks from further off. FILLS: how much of the picture they take up. LIFE: what makes the hero, and whatever stands on a slab, as big as they are in the game: on the tower they are bigger, to be seen. TALL: how high shoulders are above the table, and SAT those of whoever sits at it. ASIDE: how far from its middle the other one stands. SOON: for how many poses before and after it is needed the camera looks aside
// When each thing happens, in seconds. What comes after the new slab is down is LATER when that had to be fetched from the tower, but then it all goes FASTER.
const OUT = [0, 0.85], BRING = [0.3, 1.2], REACH = [0.3, 0.7], PULL = [0.75, 1.15], LOWER = [1.15, 1.65], MEET = [1.2, 1.55], DROP = 0.1, LATER = 0.45, FASTER = 1.2;
const COME = [1.35, 1.7], CARRY = [1.75, 2.35], LEAVE = [2.45, 2.95], TAKE = [1.4, 1.85], LIFT = [2, 2.55], PUSH = [2.55, 3], STOWED = 3.1, OFF = [3.12, 3.5], IN = [2.95, 3.8], END = 3.95;
const part = (t, [a, b]) => Math.max(0, Math.min(1, (t - a) / (b - a))), ease = (t) => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t, V = (x, y, z) => new THREE.Vector3(x, y, z);

// A place on the edge of a slab, so far round from the middle of its end, by way of the corner, and which way a hand is turned there.
const CORNER = 0.17, ARC = (CORNER * Math.PI) / 2, ENDS = SIZE.z1 - CORNER;
function grip(far, side) { const a = Math.max(0, Math.min(1, (far - ENDS) / ARC)) * (Math.PI / 2), on = Math.max(0, far - ENDS - ARC); return { x: side * (SIZE.x1 - CORNER * (1 - Math.cos(a)) - on), z: Math.min(far, ENDS) + CORNER * Math.sin(a), yaw: side * (Math.PI / 2 - a) }; }

export class Journey {
  // null when there is nothing to show: one of the two levels is not on the tower.
  static of(view, plan, atlas, trip) {
    const at = (l) => plan.floors.find((f) => f.level === l && !airy(f)), from = at(trip.from), to = at(trip.to); return from && to ? new Journey(view, plan, atlas, trip, from, to) : null;
  }
  constructor(view, plan, atlas, trip, from, to) { Object.assign(this, { view, plan, atlas, trip, from, to, t: 0, pose: -1, heard: new Set(), wideTilt: WIDE, o: 0, i: 0, carried: 0 }); }      // o, i: how far the camera has gone out, and in again. carried: how far the hero has been

  start({ sound = () => {}, done = () => {} }) {
    const { view: v, from: f, to: g, trip } = this, wide = v.w / v.h; this.sound = sound; this.done = done; this.fetched = !trip.first;
    // Only the storeys that may be seen. The posts go on up out of the picture.
    const lo = Math.min(f.row, g.row) - ABOVE, hi = Math.max(f.row, g.row) + 1, all = this.plan.floors, floors = all.filter((o) => !airy(o) && o.row >= lo && o.row <= hi), top = all.every((o) => airy(o) || o.row >= lo), at = (i) => floors.indexOf(all[i]), a = floors.indexOf(f), b = floors.indexOf(g);
    v.build({ floors, joins: this.plan.joins.map((j) => ({ ...j, from: at(j.from), to: at(j.to) })).filter((j) => j.from >= 0 && j.to >= 0) }, this.atlas, b, { quick: true, top, more: top ? 0 : 2.5 * STOREY });
    this.a = v.slab(a); this.b = v.slab(b); this.fine = (i) => (i === a || i === b ? 3 : 2); this.a.show(v.mapOf(f), v.themeAt(f), 3); v.tower.add(this.a.g, v.hero);
    this.work = v.work.clone(); this.near = this.work.clone().add(V(0, 0, SIZE.z1 - SIZE.z0 + GAP)); this.home = placeOf(f); this.rest = placeOf(g); this.off = this.near.clone().add(V(0, 1.2, 5.5));
    this.left = this.work.clone().add(v.spotOn(trip.was.x, trip.was.y, trip.was.kind)); this.came = this.near.clone().add(v.spot.at); const loop = v.table?.getObjectByName('table-loop-tool'); if (loop) { this.loop = loop; loop.visible = false; }      // it lies where the other slab goes
    // In the picture: both slabs on the table, with room for the hands, and the places on the tower that are behind them. One in another column is out of it, on the side its slab comes from and goes to.
    this.side = Math.sign(this.home.x) || Math.sign(this.rest.x) || 1; const box = (p, front = 0) => [p.x + SIZE.x0 - 0.3, p.x + SIZE.x1 + 0.3, p.y + SIZE.y0, p.y + 0.4, p.z + SIZE.z0, p.z + SIZE.z1 + front], high = Math.max(this.home.y, this.rest.y);
    this.mid = this.work.clone(); this.span = 16; this.frameAll([box(this.near, 0.6), box(this.work), box(V(0, high, 0))], wide);
    const floor = this.work.y + 0.45; this.sculptor = new Person(v.tower, undefined, { floor, shade: V(1.6, 0.3, -2.4) }); this.mate = new Person(v.tower, mateOf(), { floor, facing: V(-this.side, 0, 0) }); this.front = this.near.z + SIZE.z1; this.right = this.left.x + this.came.x >= 0 ? 1 : 0;
    v.at.copy(this.mid); v.span = v.spanGoal = this.span; v.yaw = 0; v.tilt = WIDE; v.fresh = false; this.pan = [[0, 0]]; this.frame(0); this.pan = this.follow(); this.pose = -1; this.frame(0);
  }
  // The camera from further off.
  lens(wide = this.view.w / this.view.h) { const c = new THREE.PerspectiveCamera(LENS, wide, 0.1, 400), dist = this.span / wide / 2 / Math.tan(THREE.MathUtils.degToRad(LENS / 2)), at = this.mid; c.position.set(at.x, at.y + Math.sin(WIDE) * dist, at.z + Math.cos(WIDE) * dist); c.lookAt(at); c.updateMatrixWorld(); return c; }
  // Finds where to look, and from how far, to have all of some boxes in the picture. What is near looks bigger, so it takes a few tries. Then what is left over goes to the top, and to the side where nobody is: arms are short, and whoever they belong to must not be seen.
  frameAll(boxes, wide) {
    const [r, u] = this.view.axes(0, WIDE), p = new THREE.Vector3();
    for (let n = 0; n < 22; n++) {
      const c = this.lens(wide), e = [9, -9, 9, -9], fit = n < 12;
      for (const [x0, x1, y0, y1, z0, z1] of boxes) for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) { p.set(x, y, z).project(c); e[0] = Math.min(e[0], p.x); e[1] = Math.max(e[1], p.x); e[2] = Math.min(e[2], p.y); e[3] = Math.max(e[3], p.y); }
      const x = fit ? (e[0] + e[1]) / 2 : this.side > 0 ? e[1] - FILLS : e[0] + FILLS, y = fit ? (e[2] + e[3]) / 2 : e[2] + FILLS; this.mid.addScaledVector(r, (x / 2) * this.span).addScaledVector(u, ((y / 2) * this.span) / wide); if (fit) this.span *= Math.max(e[1] - e[0], e[3] - e[2]) / 2 / FILLS;
    }
  }
  // How much further up, and to the side, a camera has to look for a shoulder to be out of its picture: 0 or less when it is.
  over_(c, { shoulder }) { const p = shoulder.clone().applyMatrix4(c.matrixWorldInverse), t = Math.tan(THREE.MathUtils.degToRad(LENS / 2)) * -p.z; return { up: p.y + t + ROUND * 1.1, aside: t * c.aspect + ROUND * 1.1 - this.side * p.x }; }
  // Nobody is to be seen but for their arms, and those are short. So when somebody leans over the table, we look a little further away from them, and are there before they are. For every pose, how far.
  follow() {
    const c = this.lens(), need = []; this.quiet = true;
    for (let n = 0; n <= Math.ceil(END * POSES); n++) { const s = n / POSES; this.act(s, s - this.late); need.push([this.sculptor.g.visible ? Math.max(0, ...this.sculptor.arms.map((o) => this.over_(c, o).up)) : 0, this.mate.g.visible ? Math.max(0, ...this.mate.arms.map((o) => this.over_(c, o).aside)) : 0]); } this.quiet = false;
    const last = need.length - 1, at = (n) => Math.max(0, Math.min(last, n)), around = (n, r) => Array.from({ length: 2 * r + 1 }, (_, i) => at(n + i - r)), most = need.map((_, n) => [0, 1].map((k) => Math.max(...around(n, SOON + 1).map((i) => need[i][k]))));
    return need.map((_, n) => [0, 1].map((k) => around(n, SOON).reduce((sum, i) => sum + most[i][k], 0) / (2 * SOON + 1)));
  }
  hear(name, volume, t, at) { if (!this.quiet && t >= at && !this.heard.has(name + at)) { this.heard.add(name + at); this.sound(name, volume); } }

  // Each time it is drawn. The camera is smooth; everything else keeps to twelve poses a second.
  tick(dt) { this.t += Math.min(dt, 0.12); this.frame(this.t); if (this.t >= this.end) this.finish(); }
  get late() { return this.fetched ? LATER : 0; }
  // How much further away from the two of them the camera looks at this moment.
  get rise() { const n = this.t * (this.fetched ? FASTER : 1) * POSES, i = Math.min(this.pan.length - 1, Math.floor(n)), j = Math.min(this.pan.length - 1, i + 1), [up, aside] = [0, 1].map((k) => mix(this.pan[i][k], this.pan[j][k], n - Math.floor(n))), [r, u] = this.view.axes(0, WIDE); return u.multiplyScalar(up).addScaledVector(r, -this.side * aside); }
  get end() { return this.fetched ? (END + LATER) / FASTER : END; }
  finish() { if (this.over) return; this.over = true; this.done(); }
  frame(t) {
    const v = this.view, now = (s) => (this.fetched ? s * FASTER : s), { late } = this, T = now(t), o = this.o = ease(part(T, OUT)), i = this.i = ease(part(T - late, IN)), far = o * (1 - i);
    const pose = Math.floor(now(t) * POSES + 1e-6); if (pose === this.pose) return; this.pose = pose; this.size = mix(LIFE, 1, far); v.stock(this.fine); this.act(pose / POSES, pose / POSES - late);
  }
  // t: from the beginning. s: the same, for all that comes after the new slab is down.
  act(t, s) {
    const { a, b, work, near, home, rest, side, front } = this, down = (this.fetched ? LOWER : BRING)[1], land = down + DROP;
    // The slab they are going to: brought in from where we are, or drawn out of its place, over the other one, and down.
    const pb = near.clone(), drop = 0.22 * (1 - part(t, [down, land]) ** 2); if (this.fetched) { const out = ease(part(t, PULL)), low = part(t, LOWER), front = V(rest.x, rest.y + LIFTED, CLEAR), k = ease(low); pb.copy(rest).lerp(front, out); pb.y = mix(pb.y, near.y + drop, k * k) + 0.7 * Math.sin(low * Math.PI) * (low < 1 ? 1 : 0); pb.x = mix(pb.x, near.x, k); pb.z = mix(pb.z, near.z, 1 - (1 - low) ** 2); }
    else { const k = 1 - (1 - part(t, BRING)) ** 2; pb.copy(this.off).lerp(near, k); pb.y += drop; }
    const lifted = this.fetched ? t > PULL[0] : true; b.g.position.copy(pb); b.g.visible = !!b.mesh && (this.fetched || t >= BRING[0]); this.sag(b, lifted && t < land, t - (this.fetched ? PULL[0] : BRING[0]), t - land);
    // The old one goes up in front of its place, in, and down on the bars.
    const up = ease(part(s, LIFT)), into = ease(part(s, PUSH)), set = part(s, [PUSH[1], STOWED]) ** 2, pa = work.clone().lerp(V(home.x, home.y + LIFTED, CLEAR), up).lerp(V(home.x, home.y + LIFTED, home.z), into); pa.y -= LIFTED * set; a.g.position.copy(pa); a.g.visible = true; this.sag(a, s > LIFT[0] && s < STOWED, s - LIFT[0], s - STOWED);
    // The hero goes over to where they have come to.
    const k = this.carried = ease(part(s, CARRY)), go = ease(part(s, LEAVE)), hero = this.view.hero; hero.position.copy(this.left).lerp(this.came, k); hero.position.y += 1.1 * Math.sin(k * Math.PI); const squeezed = s > COME[1] && s < LEAVE[0]; hero.scale.set(squeezed ? 0.9 : 1, squeezed ? 1.08 : s >= LEAVE[0] && s < LEAVE[0] + 0.09 ? 0.86 : 1, 1).multiplyScalar(this.size); hero.rotation.z = squeezed ? 0.16 * Math.sin(k * Math.PI * 2) : 0;
    // The sculptor's hands lie on the edge of the table until there is something to do. They put the new slab down by its front edge, or help with that, and then one of them sees to the hero.
    const y = work.y, away = ease(part(s, LEAVE)), help = this.fetched ? ease(part(t, MEET)) : 1, let_ = ease(part(t, [land, land + 0.3])), come = ease(part(s, COME)), along = 0.75 * hero.position.x * come * (1 - go);
    this.sculptor.pose(V(0, y + SAT, Math.max(front + 3.3, pb.z + SIZE.z1 + 3.1)), [-1, 1].map((n, i) => {
      const lies = V(n * 1.7 + (i === this.right ? 0 : along), y + 0.27, front + 0.8), holds = V(pb.x + n * GRIP, pb.y, pb.z + SIZE.z1 + 0.02), at = lies.clone().lerp(holds, help * (1 - let_)), off = V(n * 1.5, y + 0.6, front + 5.5); at.y += 0.25 * Math.sin(help * Math.PI) * (1 - let_);
      if (i !== this.right) return { at: at.lerp(off, away), out: V(n * (1 - come), 0, 1.4 * come) };      // whoever leans over has the other elbow behind them
      const grips = hero.position.clone().add(V(0, 0.24, 0)); at.lerp(grips, come); at.y += 0.9 * Math.sin(come * Math.PI); at.lerp(off, go); at.y += 0.7 * Math.sin(go * Math.PI); return { at, name: come > 0.2 && go < 0.8 ? 'carry' : 'hold' };
    })); this.sculptor.g.visible = t >= BRING[0] && away < 1;
    // The other one holds a slab by its end, and moves over to its front edge on the way into the tower, or back from it.
    const reach = ease(part(t, REACH)), left = this.fetched ? ease(part(t, [land, land + 0.25])) : 1, take = ease(part(s, TAKE)), gone = ease(part(s, OFF)), first = this.fetched && take === 0, slab = first ? pb : pa, turn = first ? 1 - ease(part(t, [PULL[1], LOWER[0] + 0.35])) : ease(part(s, [LIFT[0] + 0.1, PUSH[0]])), hold = first ? reach * (1 - left) : take * (1 - gone), stand = V(side * ASIDE + slab.x, y + TALL, Math.max(2.9, slab.z + 0.4));
    const near_ = [0.75, 2.4], far_ = [-0.6, 1.4];      // the hand that is nearer to us goes further along the front
    this.mate.pose(stand, (side > 0 ? [near_, far_] : [far_, near_]).map(([from, to]) => { const g = grip(mix(from, to, turn), side), at = V(slab.x + g.x, slab.y, slab.z + g.z), idle = V(slab.x + side * (ASIDE + 0.6), y + 1.2, stand.z + (from > 0 ? 1 : 0)); at.lerp(idle, 1 - hold); at.y += 0.35 * Math.sin(hold * Math.PI); return { at, yaw: mix(side * Math.PI / 2, g.yaw, hold), out: V(0, 0, from > 0 ? 1 : 1 - 2 * (1 - turn) * hold) }; })); this.mate.g.visible = t >= BRING[0] && s < IN[1];
    this.hear('swoosh', 40, t, OUT[0] + 0.1); if (this.fetched) this.hear('scratching', 40, t, PULL[0]); this.hear('thud', 90, t, land); this.hear('squelch', 65, t, land); this.hear('squeak', 25, s, CARRY[0]); this.hear('squelch', 30, s, LEAVE[0]); this.hear('scratching', 35, s, PUSH[0] + 0.1); this.hear('thud', 45, s, STOWED);
  }
  // It hangs through while it is held, a little too far at first, and gives when it is put down. since: how long it has been up, or down.
  sag(slab, held, since, after) { const n = Math.round(after * POSES), much = held ? SAG * (1 + 0.6 * Math.cos(since * 9) * Math.exp(-since * 3)) * Math.min(1, since * 6) : after >= 0 ? [-0.045, 0.02, -0.008][n] ?? 0 : 0; const now = `${much},${this.size}`; if (!this.quiet && now !== slab.bent) { slab.bend(much, this.size); slab.bent = now; } }
  // Leave nothing behind but the slabs, flat again.
  clear() { this.over = true; const v = this.view; for (const s of [this.a, this.b]) { s.bend(0); s.bent = null; } v.hero.scale.setScalar(1); v.hero.rotation.set(0, 0, 0); if (this.loop) this.loop.visible = true; this.sculptor.clear(); this.mate.clear(); }
}
