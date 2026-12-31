// The one dial there is, from close behind the hero's head to the slab on the sculptors' table: how much there is in the picture, as a part of what there is as a rule (1). Everything that changes on the way
// (how steeply one looks down, how much of a dream it is, when the dungeon turns into a slab) goes by where the dial stands and by nothing else, so that it is one motion, there and back.
//   HEAD right behind the hero's head, going along with them ... IN close by ... 1 as usual ... OUT furthest off in the game ... SLAB the map ... and on to the whole of the slab, and the rack (tower.js)
// It rests anywhere but between HEAD and IN, and between OUT and SLAB: there it goes on by itself to where it was going, or back, if it was only nudged.
export const ABOVE = 1.22;      // how far down one looks at the slab on the table, by itself
export const HEAD = 0.33, IN = 0.6, OUT = 2.2, SLAB = 3.7, NUDGE = 0.25, REST = 160;      // REST: how long the wheel has to be still, in milliseconds, before it does
// Out of the game, and back into it, it goes a little harder: whoever only wants to see a bit more, or less, does not end up somewhere else. STIFF: how much it has to be turned there until it gives way,
// which is two or three notches of a wheel, and HOLD: for how long, in milliseconds, so that a flick does not run through. GIVE: how far it yields until then. FORGET: how long it remembers having been pushed.
export const STIFF = 0.38, HOLD = 180, GIVE = 0.12, FORGET = 700; const MOST = 0.2, GATES = [[HEAD, 1], [IN, -1], [OUT, 1], [SLAB, -1]];      // MOST: what one turn counts for at the most
const BEHIND = 40, LOW = 36, USUAL = 44, HIGH = 66, TOP = 70, RAD = Math.PI / 180, PACE = 9, START = 0.45, ln = Math.log;      // how steeply the camera looks down: right behind the hero, nearest from where it is as a rule, as usual, furthest off, and on the map (but see ABOVE). PACE: how fast it goes, and START: how long it takes to get going when nobody turns it

export const soft = (t) => t * t * (3 - 2 * t);
// How far z has got from a to b, from 0 to 1. Every turn of the wheel is as much as the last.
export const part = (z, a, b) => Math.max(0, Math.min(1, ln(z / a) / ln(b / a)));
export const tiltAt = (z) => (z < IN ? LOW + (BEHIND - LOW) * part(z, IN, HEAD) : z < 1 ? USUAL + (LOW - USUAL) * part(z, 1, IN) : z < OUT ? USUAL + (HIGH - USUAL) * part(z, 1, OUT) : HIGH + (TOP - HIGH) * part(z, OUT, SLAB)) * RAD;
export const closeAt = (z) => 1 - part(z, HEAD, IN);      // how far on the way to right behind the hero
export const mapAt = (z) => soft(part(z, 2.5, SLAB));      // how much of the slab on the table is to be seen, over the dungeon
export const dreamAt = (z) => 1 - soft(part(z, 1.4, 3.2));      // how much of the light of the imagination there is

export class Dial {
  // Two fingers have taken hold of it, or let go. What they do in one go stays on this side of where it goes a little harder: only a pinch that begins there leads through.
  grip(on) { this.held = on ? this.goal : null; }
  constructor() { this.z = this.goal = 1; this.way = 0; this.last = -Infinity; this.slow = 1; this.hurry = false; this.gate = 0; this.push = 0; this.since = 0; this.held = null; }
  set(z) { this.z = this.goal = z; this.slow = 1; this.hurry = false; this.gate = 0; }
  // Go there by itself.
  to(z) { if (z === this.goal) return; if (Math.abs(ln(this.goal / this.z)) < 0.01) this.slow = 0; this.goal = z; }
  // Somebody turns it: f over 1 is out. free: nothing holds it.
  by(f, now, lo, hi, free = false) {
    if (f === 1) return; const way = Math.sign(ln(f)); if (way !== this.way || now - this.last > FORGET || free) this.gate = 0; this.way = way; this.last = now; this.slow = 1;
    const past = (z, a) => way * ln(z / a) > 1e-6, was = this.goal, next = was * f, at = this.gate || (!free && GATES.find(([a, w]) => w === way && !past(was, a) && past(next, a))?.[0]); if (!at) { this.goal = Math.max(lo, Math.min(hi, next)); return; }
    if (this.gate !== at) { this.gate = at; this.push = 0; this.since = now; } this.push += Math.min(MOST, past(was, at) ? Math.abs(ln(f)) : way * ln(next / at));
    const open = this.push >= STIFF && now - this.since >= HOLD && (this.held === null || Math.abs(ln(this.held / at)) < GIVE + 0.02); this.goal = Math.max(lo, Math.min(hi, at * Math.exp(way * GIVE * Math.min(1, this.push / STIFF)))); if (open) this.gate = 0;
  }
  still(now) { return now - this.last > REST; }
  // Which of its two ends a stretch leads to from here, for one who goes that way.
  end(a, b) { const p = part(this.goal, a, b); return this.way > 0 ? (p > NUDGE ? b : a) : p < 1 - NUDGE ? a : b; }
  get moving() { return this.z !== this.goal; }
  step(dt) {
    if (!this.moving) return false; this.slow = Math.min(1, this.slow + dt / START); const gap = ln(this.goal / this.z); if (Math.abs(gap) < 0.002) { this.z = this.goal; this.hurry = false; return true; }
    this.z *= Math.exp(gap * (1 - Math.exp(-Math.min(dt, 0.05) * (this.hurry ? 3 : 1) * PACE * this.slow))); return true;
  }
}
