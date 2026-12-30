// What happens when the hero takes some stairs, for passage.js to show. We draw back from the slab they are on until the sculptor's whole table is in the picture, with the tower behind it.
// Three people are at work there, just outside of the picture (person.js). The sculptor sits in front of the table, where we are. Two others from the same class carry the slabs, one at each end, for a slab
// that is held on one side only would fall. A new one they put on the table together with the sculptor. One that has been there before the two of them fetch from its place on the tower. Then the sculptor picks
// up the hero, and sets them down on it, while the others put the old slab away where it belongs. Then we lean in again.
// It is all for show: the game is already waiting for the next key, and any key puts an end to this.
import * as THREE from 'three';
import { STOREY, airy, placeOf } from './rack.js';
import { SIZE } from './tablet.js';
import { HANDS, Person, ROUND } from './person.js';
import { matesOf } from './sculptor.js';

export { HANDS };
export const GAP = 0.4;      // between the two slabs on the table: no more than that, or nobody could reach over the one to the other
const POSES = 12, ABOVE = 4, LENS = 30, GRIP = 2.3, CLEAR = 2.85, LIFTED = 0.03, SAG = 0.13;      // ABOVE: how many storeys over the two levels are worth making. GRIP: how far from the middle the sculptor holds a slab. CLEAR: how far in front of its place one is clear of the tower
const WIDE = 0.6, FILLS = 0.93, LIFE = 1 / 3, TALL = 2.7, SAT = 1.8, ASIDE = 7.6, SOON = 3;      // how far down the camera looks from further off. FILLS: how much of the picture they take up. LIFE: what makes the hero, and whatever stands on a slab, as big as they are in the game: on the tower they are bigger, to be seen. TALL: how high shoulders are above the table, and SAT those of whoever sits at it. ASIDE: how far from the middle of a slab whoever carries it stands. SOON: for how many poses before and after it is needed the camera looks further up
// When each thing happens, in seconds. What comes after the new slab is down is LATER when that had to be fetched from the tower, but then it all goes FASTER.
const OUT = [0, 0.85], BRING = [0.3, 1.2], REACH = [0.3, 0.7], PULL = [0.75, 1.15], LOWER = [1.15, 1.65], MEET = [1.2, 1.55], DROP = 0.1, LATER = 0.45, FASTER = 1.2;
const COME = [1.35, 1.7], CARRY = [1.75, 2.35], LEAVE = [2.45, 2.95], TAKE = [1.55, 1.95], LIFT = [2, 2.55], PUSH = [2.55, 3], STOWED = 3.1, OFF = [3.12, 3.5], IN = [2.95, 3.8], END = 3.95;
const part = (t, [a, b]) => Math.max(0, Math.min(1, (t - a) / (b - a))), ease = (t) => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t, V = (x, y, z) => new THREE.Vector3(x, y, z);

// Where the two hands of whoever has the one end of a slab are, behind and before the middle of it, so that it lies on them and does not tip over. In the tower there is a post in the way. By the time the hand
// behind gets there, the back of the slab is on its bars (rack.js), so that hand lets go: BARS says between where. The other one pushes, and stays in FREE of the post, on the corner in the end.
const HELD = [-0.6, 0.75], FREE = 1.5, BARS = [1.85, 2.2];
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
    // Whoever has the inner end of a slab in another column would have to stand in the picture. So that slab is only taken there, or from there, while we are still, or again, close to the hero.
    const box = (p, front = 0) => [p.x + SIZE.x0 - 0.3, p.x + SIZE.x1 + 0.3, p.y + SIZE.y0, p.y + 0.4, p.z + SIZE.z0, p.z + SIZE.z1 + front], high = Math.max(this.home.y, this.rest.y); this.boxes = [box(this.near, 0.6), box(this.work), box(V(0, high, 0))];
    this.mid = this.work.clone(); this.span = 16; this.zoom = 1; this.frameAll(wide);
    const floor = this.work.y + 0.45, mates = matesOf(); this.sculptor = new Person(v.tower, undefined, { floor, shade: V(1.6, 0.3, -2.4) }); this.mates = [-1, 1].map((side, i) => Object.assign(new Person(v.tower, mates[i], { floor, facing: V(-side, 0, 0) }), { side })); this.front = this.near.z + SIZE.z1; this.right = this.left.x + this.came.x >= 0 ? 1 : 0;
    this.closeIn(wide);
    v.at.copy(this.mid); v.span = v.spanGoal = this.span; v.yaw = 0; v.tilt = WIDE; v.fresh = false; this.pan = [0]; this.frame(0); this.pan = this.follow(); this.pose = -1; this.frame(0);
  }
  // The camera from further off.
  lens(wide = this.view.w / this.view.h) { const c = new THREE.PerspectiveCamera(LENS, wide, 0.1, 400), dist = this.span / wide / 2 / Math.tan(THREE.MathUtils.degToRad(LENS / 2)), at = this.mid; c.position.set(at.x, at.y + Math.sin(WIDE) * dist, at.z + Math.cos(WIDE) * dist); c.lookAt(at); c.zoom = this.zoom; c.updateProjectionMatrix(); c.updateMatrixWorld(); return c; }
  // How far the boxes that are to be seen reach over the middle of the picture: 1 is its edge.
  edges(wide) { const c = this.lens(wide), p = new THREE.Vector3(), e = [9, -9, 9, -9]; for (const [x0, x1, y0, y1, z0, z1] of this.boxes) for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) { p.set(x, y, z).project(c); e[0] = Math.min(e[0], p.x); e[1] = Math.max(e[1], p.x); e[2] = Math.min(e[2], p.y); e[3] = Math.max(e[3], p.y); } return e; }
  look(x, y, wide) { const [r, u] = this.view.axes(0, WIDE); this.mid.addScaledVector(r, ((x / 2) * this.span) / this.zoom).addScaledVector(u, ((y / 2) * this.span) / wide / this.zoom); }
  // Finds where to look, and from how far, to have all of the boxes in the picture. What is near looks bigger, so it takes a few tries. Then what is left over goes to the top: arms are short, and whoever they belong to must not be seen.
  frameAll(wide) { for (let n = 0; n < 12; n++) { const e = this.edges(wide); this.look((e[0] + e[1]) / 2, (e[2] + e[3]) / 2, wide); this.span *= Math.max(e[1] - e[0], e[3] - e[2]) / 2 / FILLS; } this.sink(wide); }
  sink(wide) { for (let n = 0; n < 8; n++) { const e = this.edges(wide); this.look((e[0] + e[1]) / 2, e[2] + FILLS, wide); } }
  // A wide picture has room beside the slabs, where those who carry them stand. So it is cut out of the middle, and they are not in it. The top of the tower may be left out then.
  closeIn(wide) {
    const c = this.lens(wide), t = Math.tan(THREE.MathUtils.degToRad(LENS / 2)) * wide, p = new THREE.Vector3(); let most = 1; this.every(() => { for (const m of this.mates) if (m.g.visible) for (const { shoulder } of m.arms) { p.copy(shoulder).applyMatrix4(c.matrixWorldInverse); if (p.z < -0.1) most = Math.max(most, (t * -p.z) / Math.max(0.1, m.side * p.x - ROUND * 1.1)); } }); if (most > 1) { this.zoom = most * 1.01; this.sink(wide); }
  }
  // Goes through all the poses without a sound.
  every(f) { this.quiet = true; for (let n = 0; n <= Math.ceil(END * POSES); n++) { const s = n / POSES; this.act(s, s - this.late); f(n); } this.quiet = false; }
  // The sculptor is not to be seen but for their arms either. When they lean over the table, we look a little further up, and are there before they are. We also look up at a slab on its way to or from
  // the tower, but not so far that the hero gets lost below. For every pose, how far.
  follow() {
    const c = this.lens(), t = Math.tan(THREE.MathUtils.degToRad(LENS / 2)) / this.zoom, need = [], p = new THREE.Vector3(), seen = (x, y, z) => p.set(x, y, z).applyMatrix4(c.matrixWorldInverse), hero = this.view.hero.position;
    this.every(() => {
      const hide = this.sculptor.g.visible ? this.sculptor.arms.map(({ shoulder: o }) => { seen(o.x, o.y, o.z); return p.y - t * p.z + ROUND * 1.1; }) : []; seen(hero.x, hero.y, hero.z + 0.5); const room = p.y - 0.75 * t * p.z;
      const up = [this.a, this.b].filter((o) => o.g.visible && o.g.position.y > this.work.y + 0.3).map(({ g: { position: o } }) => { seen(o.x, o.y + SIZE.y1, o.z + SIZE.z0); return p.y + FILLS * t * p.z; }); need.push(Math.max(0, ...hide, Math.min(room, Math.max(0, ...up))));
    });
    const last = need.length - 1, around = (n, r) => Array.from({ length: 2 * r + 1 }, (_, i) => Math.max(0, Math.min(last, n + i - r))), most = need.map((_, n) => Math.max(...around(n, SOON + 1).map((i) => need[i])));
    return need.map((_, n) => around(n, SOON).reduce((sum, i) => sum + most[i], 0) / (2 * SOON + 1));
  }
  hear(name, volume, t, at) { if (!this.quiet && t >= at && !this.heard.has(name + at)) { this.heard.add(name + at); this.sound(name, volume); } }

  // Each time it is drawn. The camera is smooth; everything else keeps to twelve poses a second.
  tick(dt) { this.t += Math.min(dt, 0.12); this.frame(this.t); if (this.t >= this.end) this.finish(); }
  get late() { return this.fetched ? LATER : 0; }
  // How much further up the camera looks at this moment.
  get rise() { const n = this.t * (this.fetched ? FASTER : 1) * POSES, last = this.pan.length - 1, i = Math.min(last, Math.floor(n)); return this.view.axes(0, WIDE)[1].multiplyScalar(mix(this.pan[i], this.pan[Math.min(last, i + 1)], n - Math.floor(n))); }
  get end() { return this.fetched ? (END + LATER) / FASTER : END; }
  finish() { if (this.over) return; this.over = true; this.done(); }
  frame(t) {
    const v = this.view, now = (s) => (this.fetched ? s * FASTER : s), { late } = this, T = now(t), o = this.o = ease(part(T, OUT)), i = this.i = ease(part(T - late, IN)), far = o * (1 - i);
    const pose = Math.floor(now(t) * POSES + 1e-6); if (pose === this.pose) return; this.pose = pose; this.size = mix(LIFE, 1, far); v.stock(this.fine); this.act(pose / POSES, pose / POSES - late);
  }
  // t: from the beginning. s: the same, for all that comes after the new slab is down.
  act(t, s) {
    const { a, b, work, near, home, rest, front } = this, far = !!home.x, held = this.fetched && !!rest.x, down = (this.fetched ? LOWER : BRING)[1], land = down + DROP;
    // The slab they are going to: brought in from where we are, or drawn out of its place, over the other one, and down.
    const pb = near.clone(), drop = 0.22 * (1 - part(t, [down, land]) ** 2); if (this.fetched) { const out = held ? 1 : ease(part(t, PULL)), low = part(t, LOWER), k = ease(low); pb.copy(rest).lerp(V(rest.x, rest.y + LIFTED, CLEAR), out); if (held) pb.x = near.x; pb.y = mix(pb.y, near.y + drop, k * k) + 0.7 * Math.sin(low * Math.PI) * (low < 1 ? 1 : 0); pb.z = mix(pb.z, near.z, 1 - (1 - low) ** 2); }
    else { const k = 1 - (1 - part(t, BRING)) ** 2; pb.copy(this.off).lerp(near, k); pb.y += drop; }
    const lifted = this.fetched && !held ? t > PULL[0] : true; b.g.position.copy(pb); b.g.visible = !!b.mesh && (this.fetched || t >= BRING[0]); this.sag(b, lifted && t < land, t - (this.fetched ? PULL[0] : BRING[0]), t - land);
    // The old one goes up in front of its place, in, and down on the bars. If that is in another column, they stand there with it until we are close to the hero again.
    const up = ease(part(s, LIFT)), there = s >= IN[1], into = far ? 0 : ease(part(s, PUSH)), set = far ? 0 : part(s, [PUSH[1], STOWED]) ** 2, pa = work.clone().lerp(V(0, home.y + LIFTED, CLEAR), up).lerp(V(home.x, home.y + LIFTED, home.z), into); pa.y -= LIFTED * set; if (far && there) pa.copy(home); a.g.position.copy(pa); a.g.visible = true; this.sag(a, s > LIFT[0] && s < (far ? IN[1] : STOWED), s - LIFT[0], s - (far ? IN[1] : STOWED));
    // The hero goes over to where they have come to.
    const k = this.carried = ease(part(s, CARRY)), go = ease(part(s, LEAVE)), hero = this.view.hero; hero.position.copy(this.left).lerp(this.came, k); hero.position.y += 1.1 * Math.sin(k * Math.PI); const squeezed = s > COME[1] && s < LEAVE[0]; hero.scale.set(squeezed ? 0.9 : 1, squeezed ? 1.08 : s >= LEAVE[0] && s < LEAVE[0] + 0.09 ? 0.86 : 1, 1).multiplyScalar(this.size); hero.rotation.z = squeezed ? 0.16 * Math.sin(k * Math.PI * 2) : 0;
    // The sculptor's hands lie on the edge of the table until there is something to do. They steady the front edge of the new slab as it comes down, and then one of them sees to the hero.
    const y = work.y, away = ease(part(s, LEAVE)), help = this.fetched ? ease(part(t, MEET)) : 1, let_ = ease(part(t, [land, land + 0.3])), come = ease(part(s, COME)), along = 0.75 * hero.position.x * come * (1 - go);
    this.sculptor.pose(V(0, y + SAT, Math.max(front + 3.3, pb.z + SIZE.z1 + 3.1)), [-1, 1].map((n, i) => {
      const lies = V(n * 1.7 + (i === this.right ? 0 : along), y + 0.27, front + 0.8), holds = V(pb.x + n * GRIP, pb.y, pb.z + SIZE.z1 + 0.02), at = lies.clone().lerp(holds, help * (1 - let_)), off = V(n * 1.5, y + 0.6, front + 5.5); at.y += 0.25 * Math.sin(help * Math.PI) * (1 - let_);
      if (i !== this.right) return { at: at.lerp(off, away), out: V(n * (1 - come), 0, 1.4 * come) };      // whoever leans over has the other elbow behind them
      const grips = hero.position.clone().add(V(0, 0.24, 0)); at.lerp(grips, come); at.y += 0.9 * Math.sin(come * Math.PI); at.lerp(off, go); at.y += 0.7 * Math.sin(go * Math.PI); return { at, name: come > 0.2 && go < 0.8 ? 'carry' : 'hold' };
    })); this.sculptor.g.visible = t >= BRING[0] && away < 1;
    // The others have a slab by its ends, all the time that it is not lying on anything. When the new one is down they step back to the old one.
    const reach = this.fetched && !held ? ease(part(t, REACH)) : 1, left = ease(part(t, [land, land + 0.25])), take = ease(part(s, TAKE)), gone = far ? 0 : ease(part(s, OFF)), walk = ease(part(t, [land + 0.1, TAKE[1] + this.late])), by = pb.clone().lerp(pa, walk), first = take === 0, slab = first ? pb : pa, hold = first ? reach * (1 - left) : take * (1 - gone), behind = part(slab.z, BARS);
    for (const m of this.mates) {
      const { side } = m, stand = V(by.x + side * ASIDE, y + TALL, Math.max(2.9, by.z + 0.4));
      m.pose(stand, (side > 0 ? [1, 0] : [0, 1]).map((n) => { const own = hold * (n ? 1 : behind), g = grip(n ? Math.max(HELD[1], FREE - slab.z) : HELD[0], side), at = V(by.x + side * (ASIDE - 0.2), y + 1.2, stand.z + (n ? 1.2 : 0.8)).lerp(V(slab.x + g.x, slab.y, slab.z + g.z), own); at.y += 0.35 * Math.sin(own * Math.PI); return { at, yaw: mix(side * Math.PI / 2, g.yaw, own), out: V(0, 0, n ? 1 : -0.3) }; })); m.g.visible = (held || t >= BRING[0]) && !there;
    }
    this.hear('swoosh', 40, t, OUT[0] + 0.1); if (this.fetched && !held) this.hear('scratching', 40, t, PULL[0]); this.hear('thud', 90, t, land); this.hear('squelch', 65, t, land); this.hear('squeak', 25, s, CARRY[0]); this.hear('squelch', 30, s, LEAVE[0]); if (!far) { this.hear('scratching', 35, s, PUSH[0] + 0.1); this.hear('thud', 45, s, STOWED); }
  }
  // It hangs through while it is held, a little too far at first, and gives when it is put down. since: how long it has been up, or down.
  sag(slab, held, since, after) { const n = Math.round(after * POSES), much = held ? SAG * (1 + 0.6 * Math.cos(since * 9) * Math.exp(-since * 3)) * Math.min(1, since * 6) : after >= 0 ? [-0.045, 0.02, -0.008][n] ?? 0 : 0; const now = `${much},${this.size}`; if (!this.quiet && now !== slab.bent) { slab.bend(much, this.size); slab.bent = now; } }
  // Leave nothing behind but the slabs, flat again.
  clear() { this.over = true; const v = this.view; for (const s of [this.a, this.b]) { s.bend(0); s.bent = null; } v.hero.scale.setScalar(1); v.hero.rotation.set(0, 0, 0); if (this.loop) this.loop.visible = true; this.sculptor.clear(); for (const m of this.mates) m.clear(); }
}
