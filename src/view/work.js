// The icons on the bench as they are worked: the same unseen hands (grip.js), in the same twelve poses a second, as for what stands on the land (stir.js). None is swapped for something else: a sack is pulled open, and drawn
// shut again. Only the icons are worked like that. The menus they open come and go as they always have.
//
// Where a piece is between two states is a whole number of poses, and not a time. So whoever presses again while it is being worked has it turned round from the very pose it is in.
export { FPS } from './grip.js';
import { FPS, Grip, still } from './grip.js';

export const calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)') ?? { matches: false };

// From nothing done (0) to all done (last), a pose at a time.
export class Steps {
  constructor(last) { this.last = last; this.k = this.to = 0; this.next = 0; }
  get busy() { return this.k !== this.to; }
  go(to, now) { if (to === this.to) return; if (!this.busy) this.next = Math.floor(now * FPS + 1e-4) / FPS; this.to = to; }
  // There at once, for whoever wants less motion, and for what was never away.
  set(k) { this.k = this.to = k; }
  // Where it is now. A page that was not looked at for a while catches up.
  at(now) { while (this.busy && now >= this.next - 1e-4) { this.k += Math.sign(this.to - this.k); this.next += 1 / FPS; } return this.k; }
}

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
const PALM = 0.5, ROOM = 1.22;      // PALM: it is pressed with more than fingertips. ROOM: how much larger the lump is than one for a body would be, for it to be as much clay
// Two that are not alike: the one is kneaded into a lump, and the other is made of that very lump. So both get the same one for a goal.
export function kneaded(a, b) {
  const A = a.lump, B = b.lump, mid = (k) => (A[k] + B[k]) / 2, to = { x: mid('x'), z: mid('z'), y0: mid('y0'), r: mid('r') * ROOM, high: mid('high') * ROOM };
  for (const g of [a, b]) { const L = g.lump, w = to.r / L.r, h = to.high / L.high; for (const Q of g.goals) for (let i = 0; i < Q.length; i += 3) { Q[i] = to.x + (Q[i] - L.x) * w; Q[i + 1] = to.y0 + (Q[i + 1] - L.y0) * h; Q[i + 2] = to.z + (Q[i + 2] - L.z) * w; } }
}
// The same for two that are flat: a pat of clay with round corners. What is in the middle stays there, so that the back of a book is not torn open.
export function patted(a, b) {
  const size = [0, 1, 2].map((k) => (a.box[k + 3] - a.box[k] + b.box[k + 3] - b.box[k]) / 4), mid = [0, 1, 2].map((k) => (a.box[k + 3] + a.box[k] + b.box[k + 3] + b.box[k]) / 4), { sqrt } = Math;
  for (const g of [a, b]) { const [c, h] = [0, 3].map((n) => [0, 1, 2].map((k) => (g.box[k + 3] + (n ? -1 : 1) * g.box[k]) / 2)); g.goals = g.parts.map(({ P, n }) => { const Q = new Float32Array(n * 3); for (let i = 0; i < n * 3; i += 3) { const u = (P[i] - c[0]) / h[0], v = (P[i + 1] - c[1]) / h[1], w = (P[i + 2] - c[2]) / h[2]; Q[i] = mid[0] + u * sqrt(1 - v * v * 0.5) * size[0] * 0.94; Q[i + 1] = mid[1] + v * sqrt(1 - u * u * 0.5) * size[1] * 0.94; Q[i + 2] = mid[2] + w * sqrt(1 - (u * u + v * v) * 0.4) * size[2] * 1.3; } return Q; }); }
}
// The poses between the two. to: how far it has come, 0 to 1. The fingers take hold, pull, let go, and press the rim into shape.
const TURNS = [{ to: 0.06, tall: 0.96, hold: 0.9 }, { to: 0.34, tall: 1.05, hold: 0.7 }, { to: 0.54, tall: 1.05, hold: 0.6 }, { to: 0.8, tall: 0.97, hold: 0.4 }, { to: 1, tall: 1.02, hold: 0.3 }];
// And by way of a lump. raw: how much of one it is. Up to the second pose it is still the first of the two.
const KNEADS = [{ raw: 0.5, tall: 0.94, hold: 0.9 }, { raw: 0.95, tall: 0.96, hold: 0.5 }, { raw: 0.82, tall: 1.06, hold: 0.7 }, { raw: 0.42, tall: 1.05, hold: 0.8 }, { raw: 0.1, tall: 0.97, hold: 0.4 }];
export const TURNED = TURNS.length + 1;
// Takes hold of it at one height, between two fingers and a thumb.
const holdAt = (g, y) => { const L = g.lump, h = y - L.y0; g.lump = { ...L, high: h / 0.55, tips: [h - 0.09, h + 0.09], wide: 0.13, thumb: 0.2 }; };
// Two models in one place, of which one is seen: root holds what is there. at: how high up it is taken hold of. mouth: see above. knead: for two that are not of the same colours, the one of the lump that the one is kneaded into, and flat: whether that is a pat (patted).
export class Turned {
  constructor(root, models, { at = null, mouth = null, knead = null, flat = false } = {}) { this.root = root; this.held = at; this.knead = knead; this.flat = flat; this.mouth = mouth; this.models = models.map((m) => m.clone()); this.steps = new Steps(TURNED); this.grips = null; this.shown = -1; }
  // on: whether it is to be the second one. Says whether there is anything to see.
  go(on, now) { const to = on ? TURNED : 0; if (calm.matches) this.steps.set(to); else this.steps.go(to, now); }
  get busy() { return this.steps.busy || this.grips !== null; }
  at(now) {
    const k = this.steps.at(now); if (k === this.shown) return; this.shown = k; const lump = this.knead !== null, form = (lump ? KNEADS : TURNS)[k - 1], n = form ? (lump ? k > 2 : form.to >= 0.5) ? 1 : 0 : k ? 1 : 0;
    if (!form) { this.end(); this.put(n); return; }
    if (!this.grips) { this.grips = this.models.map((m) => Grip.on(m, { land: 'menu', colour: this.knead, size: lump ? PALM : 1 })); if (lump) (this.flat ? patted : kneaded)(...this.grips); else becomes(...this.grips, this.mouth); if (this.held !== null) for (const g of this.grips) holdAt(g, this.held); }
    this.put(n); this.grips[n].pose({ ...still, wide: undefined, turn: k * 1.5, ...(lump ? form : { ...form, dull: 0, raw: n ? 1 - form.to : form.to }) });
  }
  put(n) { if (this.root.children[0] === this.models[n] && this.root.children.length === 1) return; this.root.clear(); this.root.add(this.models[n]); }
  end() { for (const g of this.grips || []) g.end(); this.grips = null; }
}
