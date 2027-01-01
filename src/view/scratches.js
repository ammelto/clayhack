// The ground is given its texture by hand, and nobody is seen doing it: whoever plays goes over the clay in their own way (models/form/finish.js), and in some places a needle cuts the grass tuft by tuft, a pick strikes, a crust cracks, thumbs go along in rows, and sackcloth is
// rolled in. Which of them it is, and what each stroke looks like when so much of it has been made, is in slab.js. This says where one is at work: patch by patch, the nearest first to where something is going to be made (crew.js), or to the hero, a few at a time. No three.js here, so it can be tested alone.
//
// A patch is what one hand does without moving on. from: how deep the texture was before it was worked the last time, to: how deep it is after that, on the grid of the ground (diorama.js), and pass: how far the
// tool has come in each patch, from 0 to 1. What is seen is `from` ahead of the tool and `to` behind it.
export const POSES = 7, PATCH = { w: 2.4, h: 1.2, x0: -4.4, z0: -2.55, cols: 39, rows: 24 };      // in how many poses a patch is worked, how big one is, in squares, where the first of them begins, and how many there are. Every other row is half a patch further on
const REACH = [0.7, 0.9], OWN = 0.45, EASE = 0.11, MOST = 4, EACH = 6;      // how far round a patch the ground belongs to it, since strokes are not straight, and how much of that it keeps. How much at a time a texture gets deeper that is there already. How many tools are at work at once at the most, and for how many patches that wait there is one more
export const patchAt = (x, z) => { const row = Math.floor((z - PATCH.z0) / PATCH.h); return row * PATCH.cols + Math.floor((x - PATCH.x0) / PATCH.w + 0.5 * (row % 2)); };
export const middleOf = (t) => { const row = Math.floor(t / PATCH.cols); return { x: PATCH.x0 + (t % PATCH.cols + 0.5 - 0.5 * (row % 2)) * PATCH.w, z: PATCH.z0 + (row + 0.5) * PATCH.h }; };

export class Strokes {
  // ground: { x0, z0, step, w, h }, the grid.
  constructor(ground) {
    const n = ground.w * ground.h, all = PATCH.cols * PATCH.rows; this.ground = ground; this.from = new Float32Array(n); this.to = new Float32Array(n); this.goal = new Float32Array(n); this.pass = new Float32Array(all); this.queue = new Set(); this.busy = new Set(); this.easing = false;
    this.of = Array.from({ length: n }, () => []); this.cells = []; this.own = [];
    for (let t = 0; t < all; t++) { const m = middleOf(t), within = (a, b) => { const l = []; for (let j = Math.max(0, Math.ceil((m.z - PATCH.h / 2 - b - ground.z0) / ground.step)); j <= Math.min(ground.h - 1, Math.floor((m.z + PATCH.h / 2 + b - ground.z0) / ground.step)); j++) for (let i = Math.max(0, Math.ceil((m.x - PATCH.w / 2 - a - ground.x0) / ground.step)); i <= Math.min(ground.w - 1, Math.floor((m.x + PATCH.w / 2 + a - ground.x0) / ground.step)); i++) l.push(j * ground.w + i); return l; }; this.cells.push(within(...REACH)); this.own.push(within(OWN, OWN)); for (const k of this.cells[t]) this.of[k].push(t); }
  }
  reset() { for (const a of [this.from, this.to, this.goal, this.pass]) a.fill(0); this.queue.clear(); this.busy.clear(); this.easing = false; }
  get idle() { return !this.queue.size && !this.busy.size && !this.easing; }
  // Whether there is still something to be done so near to a place.
  waits({ x, z }, far) { for (const list of [this.queue, this.busy]) for (const t of list) { const m = middleOf(t); if (Math.hypot(m.x - x, m.z - z) <= far) return true; } return false; }
  // This is how it should be: what has no texture yet has to be worked, and what has one only gets deeper or shallower.
  aim(goal) {
    this.goal.set(goal); this.easing = true; const due = new Set(); for (let k = 0; k < goal.length; k++) if (goal[k] > 0 && !this.to[k]) for (const t of this.of[k]) due.add(t);
    for (const t of due) { if (this.pass[t] === 1) { for (const k of this.own[t]) this.from[k] = this.to[k]; this.pass[t] = 0; } this.queue.add(t); }
  }
  // All of it is there. Nobody saw it done.
  finish() { this.from.set(this.goal); this.to.set(this.goal); this.pass.fill(0); this.queue.clear(); this.busy.clear(); this.easing = false; }
  // One pose further. me: where the hands or the hero are, out(m): whether nobody can see the patch with its middle there. Gives where something has changed, as [x0, z0, x1, z1], or null.
  step(me, out = () => false) {
    if (this.idle) return null; const { from, to, goal, pass, queue, busy, ground } = this, box = [1e9, 1e9, -1e9, -1e9], add = (x0, z0, x1, z1) => { box[0] = Math.min(box[0], x0); box[1] = Math.min(box[1], z0); box[2] = Math.max(box[2], x1); box[3] = Math.max(box[3], z1); };
    const over = (t) => { const m = middleOf(t); add(m.x - PATCH.w / 2 - REACH[0], m.z - PATCH.h / 2 - REACH[1], m.x + PATCH.w / 2 + REACH[0], m.z + PATCH.h / 2 + REACH[1]); }, by = (a, b) => a + Math.max(-EASE, Math.min(EASE, b - a));
    if (this.easing) { this.easing = false; for (let k = 0; k < goal.length; k++) { let is = false; if (to[k] && to[k] !== goal[k]) { to[k] = by(to[k], goal[k]); is = true; } if (from[k] && from[k] !== goal[k]) { from[k] = by(from[k], goal[k]); is = true; } if (!is) continue; this.easing = true; const x = ground.x0 + (k % ground.w) * ground.step, z = ground.z0 + Math.floor(k / ground.w) * ground.step; add(x - 1, z - 1, x + 1, z + 1); } }
    for (const t of busy) { pass[t] = Math.min(1, pass[t] + 1 / POSES); over(t); if (pass[t] > 0.999) { pass[t] = 1; busy.delete(t); } }
    const start = (t) => { queue.delete(t); for (const k of this.cells[t]) if (!to[k]) to[k] = goal[k]; over(t); }, far = (t) => { const m = middleOf(t); return Math.hypot(m.x - me.x, m.z - me.z); };
    let next = -1, least = 1e9; for (const t of [...queue]) { if (out(middleOf(t))) { start(t); pass[t] = 1; busy.delete(t); continue; } const d = busy.has(t) ? 1e9 : far(t); if (d < least) { least = d; next = t; } }
    if (next >= 0 && busy.size < Math.min(MOST, 1 + Math.floor(queue.size / EACH))) { start(next); busy.add(next); pass[next] = 1 / POSES; }
    if (!queue.size && !busy.size) { from.set(to); pass.fill(0); }
    return box[2] < box[0] ? null : box;
  }
}
