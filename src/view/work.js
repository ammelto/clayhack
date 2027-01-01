// The clay of the bench and of what is opened from it, as it is worked: the same unseen hands (grip.js), in the same twelve poses a second, as for what stands on the land (stir.js). Nothing on the
// bench is swapped for something else, or comes from nowhere: a sack is pulled open and drawn shut, and a bag is drawn up out of the clay of the bench and pressed back into it.
//
// Where a piece is between two states is a whole number of poses, and not a time. So whoever presses again while it is being worked has it turned round from the very pose it is in.
import * as THREE from 'three';
export { FPS } from './grip.js';
import { FPS, Grip, flattened, still } from './grip.js';

export const calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)') ?? { matches: false };

// From nothing done (0) to all done (last), a pose at a time. back: the poses it goes through on the way back, highest first, if not all of them: what is pressed away goes faster than what is made.
export class Steps {
  constructor(last, back = null) { this.last = last; this.back = back; this.k = this.to = 0; this.next = 0; this.down = false; }      // down: it is on its way back, or stopped on it
  get busy() { return this.k !== this.to; }
  // wait: how many poses it is left alone first.
  go(to, now, wait = 0) { if (to === this.to) return; if (!this.busy || wait) this.next = Math.floor(now * FPS + 1e-4) / FPS + wait / FPS; this.to = to; if (to !== this.k) this.down = to < this.k; }
  // There at once, for whoever wants less motion, and for what was never away.
  set(k) { this.k = this.to = k; this.down = false; }
  // Where it is now. A page that was not looked at for a while catches up.
  at(now) { while (this.busy && now >= this.next - 1e-4) { this.k = this.to > this.k ? this.k + 1 : Math.max(this.to, this.back ? this.back.find((k) => k < this.k) ?? 0 : this.k - 1); this.next += 1 / FPS; } return this.k; }
}

// ---- What is as big as a bag: all the clay it is made of has to come from somewhere, and go there again. Each of these is a state for a Grip, undefined while there is nothing, and null once it is itself.
// Drawn up out of the bench where it stands, a handful at a time and each about as much higher as the last. It is nearly as high as the window, so it is hardly drawn up too high before it settles. Each pose is [tall, wide, raw, hold, into]: a lump
// is not half as high as what it becomes, so that comes on top.
const UP = [[0.12, 1.1, 0.95, 0, 1], [0.4, 1.04, 0.72, 0.8, 0.7], [0.62, 1, 0.48, 1, 0.4], [0.78, 1.01, 0.27, 0.7, 0.15], [0.92, 0.99, 0.11, 0.8, 0], [1.02, 0.99, 0.02, 0.3, 0]], drawn = ([tall, wide, raw, hold, into = 0], k) => ({ ...still, tall, wide, raw, hold, into, turn: k * 1.9 });
export const RAISED = UP.length, raised = (k) => (k <= 0 ? undefined : k > RAISED ? null : drawn(UP[k - 1], k));
// For a place further away the clay is taken from the bench as a lump, is carried there, and is only then drawn up. off: how much of the way back to the bench it still is.
const LUMP = [{ tall: 0.3, wide: 1.3, hold: 0, into: 1, off: 1, up: -0.9 }, { tall: 1.06, wide: 0.97, hold: 0.9, into: 0.45, off: 0.5 }, { tall: 0.8, wide: 1.08, hold: 0.5, into: 0.15, off: 0 }];
const THERE = [[0.82, 1, 0.6, 1], [0.9, 1.01, 0.28, 0.7], [1.01, 0.99, 0.06, 0.4]], BACK = [[0.85, 1, 0.9, 0.8], [0.86, 0.97, 0.6, 1], [0.95, 0.98, 0.25, 0.9]];      // what comes after the lump on the way there, and before it on the way back: by k, as above
const lumped = (rest) => (k) => (k <= 0 ? undefined : k > RAISED ? null : k > LUMP.length ? drawn(rest[k - LUMP.length - 1], k) : { ...still, raw: 1, turn: k, ...LUMP[k - 1] });
export const carried = lumped(THERE), carriedBack = lumped(BACK);
// Pressed down again, flat, and rubbed in over the edge, until it is the clay of the bench.
export const pressedDown = (k) => (k <= 0 ? undefined : k > RAISED ? null : { ...flattened(1 - (k - 0.5) / (RAISED + 0.5)), up: [-1.25, -0.75, -0.25][k - 1] ?? 0 });
// For what goes along with a piece that is being worked, without being reshaped with it: how it is drawn out and pressed down. about: the height of its foot.
export function follows(group, form, about) { const tall = form?.tall ?? 1, wide = form ? form.wide ?? 1 / Math.sqrt(Math.max(0.3, tall)) : 1; group.scale.set(wide, tall, 1); group.position.y = about * (1 - tall); }

// ---- One small thing that becomes another, of the same clay: a sack that is pulled open, and drawn shut. Each has the other for a goal, where a lump would be (Grip.goals), so that halfway both have the same shape, and there the
// one is put down for the other. What is on the outside of the one comes to lie on the outside of the other, as high up and on the same side.
const HIGH = 18, ROUND = 20, SLACK = 0.36, TURN = Math.PI * 2;
function outline(P, n) {
  const b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]; for (let i = 0; i < n * 3; i += 3) for (let k = 0; k < 3; k++) { const v = P[i + k]; if (v < b[k]) b[k] = v; if (v > b[k + 3]) b[k + 3] = v; }
  const x = (b[0] + b[3]) / 2, z = (b[2] + b[5]) / 2, y0 = b[1], h = Math.max(0.01, b[4] - b[1]), far = new Float32Array(HIGH * ROUND); let least = Infinity, most = 0;
  for (let i = 0; i < n * 3; i += 3) { const dx = P[i] - x, dz = P[i + 2] - z, r = Math.hypot(dx, dz), j = Math.min(HIGH - 1, Math.floor(((P[i + 1] - y0) / h) * HIGH)) * ROUND + (Math.floor((Math.atan2(dz, dx) / TURN + 1) * ROUND) % ROUND); far[j] = Math.max(far[j], r); least = Math.min(least, r); most = Math.max(most, r); }
  // Where there is no point of it just there, the next ones to either side say how far out it is.
  for (let j = 0; j < HIGH; j++) { const row = Array.from(far.subarray(j * ROUND, (j + 1) * ROUND)); for (let a = 0; a < ROUND; a++) if (!row[a]) { let l = 1, r = 1; while (l < ROUND && !row[(a - l + ROUND) % ROUND]) l++; while (r < ROUND && !row[(a + r) % ROUND]) r++; const p = row[(a - l + ROUND) % ROUND], q = row[(a + r) % ROUND]; far[j * ROUND + a] = (p * r + q * l) / (l + r); } }
  return { x, z, y0, h, far, ring: least > most * 0.4 };
}
// How far out it is at a height (0 to 1) and on a side (0 to 1).
function reach({ far }, h, a) {
  const u = Math.max(0, Math.min(HIGH - 1, h * HIGH - 0.5)), v = a * ROUND - 0.5 + ROUND, j = Math.min(HIGH - 2, Math.floor(u)), i = Math.floor(v), f = u - j, g = v - i, at = (p, q) => far[p * ROUND + (q % ROUND)];
  return (at(j, i) * (1 - g) + at(j, i + 1) * g) * (1 - f) + (at(j + 1, i) * (1 - g) + at(j + 1, i + 1) * g) * f;
}
function laidOn(P, n, from, to) {
  const Q = new Float32Array(n * 3); for (let i = 0; i < n * 3; i += 3) {
    const dx = P[i] - from.x, dz = P[i + 2] - from.z, r = Math.hypot(dx, dz), h = (P[i + 1] - from.y0) / from.h, a = (Math.atan2(dz, dx) / TURN + 1) % 1, was = Math.max(0.02, reach(from, h, a)), is = reach(to, h, a);
    const k = r < 1e-5 ? 1 : from.ring ? Math.max(0, is + r - was) / r : Math.min(3, is / was); Q[i] = to.x + dx * k; Q[i + 1] = to.y0 + h * to.h; Q[i + 2] = to.z + dz * k;
  } return Q;
}
// a, b: two Grips. Piece by piece if they are made of as many, and otherwise all of the one as all of the other.
// mouth: what is open in b and shut in a, { y, z, high }, seen from the front. Its rims come together in a line, and nothing of the inside is seen any more.
export function becomes(a, b, mouth = null) {
  const all = (g) => { const P = new Float32Array(g.parts.reduce((n, p) => n + p.P.length, 0)); let i = 0; for (const p of g.parts) { P.set(p.P, i); i += p.P.length; } return outline(P, P.length / 3); }, same = a.parts.length === b.parts.length, of = (g) => { const one = same ? null : all(g); return g.parts.map((p) => one || outline(p.P, p.n)); }, A = of(a), B = of(b);
  a.goals = a.parts.map((p, i) => laidOn(p.P, p.n, A[i], B[same ? i : 0])); b.goals = b.parts.map((p, i) => laidOn(p.P, p.n, B[i], A[same ? i : 0]));
  // A cord that is slipped over what is thicker below it is widened first, or it would be lost in the clay halfway.
  b.goals.forEach((Q, i) => { const { ring } = B[i], to = A[same ? i : 0]; if (!same || !ring) return; for (let j = 0; j < Q.length; j += 3) { const dx = Q[j] - to.x, dz = Q[j + 2] - to.z, k = 1 + SLACK / (Math.hypot(dx, dz) || 1); Q[j] = to.x + dx * k; Q[j + 2] = to.z + dz * k; } });
  if (mouth) b.goals.forEach((Q, i) => { const { P, n } = b.parts[i], { y0, h } = B[i], to = A[same ? i : 0], line = to.y0 + ((mouth.y - y0) / h) * to.h; if (same && i) return; for (let j = 0; j < n * 3; j += 3) { const d = Math.abs(P[j + 1] - mouth.y) / mouth.high, front = Math.max(0, Math.min(1, (P[j + 2] - mouth.z) * 6 + 1)), k = d < 1 ? 0.06 : Math.min(1, 0.06 + (d - 1) * 0.94); Q[j + 1] += (line + (Q[j + 1] - line) * k - Q[j + 1]) * front; } });
}
// The poses between the two. to: how far it has come, 0 to 1. The fingers take hold, pull, let go, and press the rim into shape.
const TURNS = [{ to: 0.06, tall: 0.96, hold: 0.9 }, { to: 0.34, tall: 1.05, hold: 0.7 }, { to: 0.54, tall: 1.05, hold: 0.6 }, { to: 0.8, tall: 0.97, hold: 0.4 }, { to: 1, tall: 1.02, hold: 0.3 }];
export const TURNED = TURNS.length + 1;
// Takes hold of it at one height, between two fingers and a thumb.
const holdAt = (g, y) => { const L = g.lump, h = y - L.y0; g.lump = { ...L, high: h / 0.55, tips: [h - 0.09, h + 0.09], wide: 0.13, thumb: 0.2 }; };
// Two models in one place, of which one is seen: root holds what is there. at: how high up it is taken hold of. mouth: see above.
export class Turned {
  constructor(root, models, { at = null, mouth = null } = {}) { this.root = root; this.held = at; this.mouth = mouth; this.models = models.map((m) => m.clone()); this.steps = new Steps(TURNED); this.grips = null; this.shown = -1; }
  // on: whether it is to be the second one. Says whether there is anything to see.
  go(on, now) { const to = on ? TURNED : 0; if (calm.matches) this.steps.set(to); else this.steps.go(to, now); }
  get busy() { return this.steps.busy || this.grips !== null; }
  at(now) {
    const k = this.steps.at(now); if (k === this.shown) return; this.shown = k; const form = TURNS[k - 1], n = form ? (form.to < 0.5 ? 0 : 1) : k ? 1 : 0;
    if (!form) { this.end(); this.put(n); return; }
    if (!this.grips) { this.grips = this.models.map((m) => Grip.on(m, { land: 'menu' })); becomes(...this.grips, this.mouth); if (this.held !== null) for (const g of this.grips) holdAt(g, this.held); }
    this.put(n); this.grips[n].pose({ ...still, wide: undefined, ...form, dull: 0, turn: k * 1.5, raw: n ? 1 - form.to : form.to });
  }
  put(n) { if (this.root.children[0] === this.models[n] && this.root.children.length === 1) return; this.root.clear(); this.root.add(this.models[n]); }
  end() { for (const g of this.grips || []) g.end(); this.grips = null; }
}

// What lies in something is formed towards whoever looks into it, and not up. So it is worked lying on its back.
export const FACING = new THREE.Matrix4().makeRotationX(-Math.PI / 2);
