// Walking with a thumb. Put it down anywhere and push: the hero goes that way, a step for a flick, and on and on while it is held. There is nothing on the screen for it but a small ring under the thumb, so nothing is in the way.
// What a finger means besides that is in fingers.js; where a push may bend to, and what ends a walk, in game/footing.js.
const EIGHTH = Math.PI / 4, HOLDS = EIGHTH / 2 + 0.15;      // HOLDS: how far a thumb has to turn before it means another way, so that it does not flutter between two
export const SLACK = 14, REACH = 46, SURE = 30, SETTLE = 90;      // SLACK, REACH: how many pixels until it means anything, and until the ring comes along. SURE, SETTLE: how far it has to be, or for how many ms, before the first step, so that the way is that of the push and not of how the thumb came down
// How many ms after the first step until it goes on by itself, so that a short push is one square, and between the others: SLOW for a thumb that hardly pushes, AGAIN for one that pushes all the way.
// None may be less than it takes to walk a square (LAST.move in view/actors.js, a quarter of a second), or the hero falls behind and is seen to jump.
export const FIRST = 480, SLOW = 460, AGAIN = 310;

const wrap = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
// Which of the eight ways on the map a push points to, and how far beside it: x to the right, y down. bearing: which way is up in the picture. was: where it pointed until now.
export function wayOf(x, y, bearing = 0, was = null) {
  const a = Math.atan2(x, -y) + bearing, off = (w) => wrap(a - w * EIGHTH); if (was !== null && Math.abs(off(was)) < HOLDS) return { way: was, lean: off(was) };
  const way = ((Math.round(a / EIGHTH) % 8) + 8) % 8; return { way, lean: off(way) };
}

export class Thumb {
  // now() says what a push is for: { does, ready, bearing, lags }, where does is 'walk', 'spot' (moving a cursor), 'aim' (NetHack asks which way) or nothing, bearing is which way is up in the picture, and lags says that the camera has yet to get there (stage.js). go(way, lean) goes there; aim(way) shows it, or null;
  // show(at) draws the ring, or puts it away: { x, y, dx, dy, state }.
  constructor({ now, go, aim, show }) { Object.assign(this, { now, go, aim, show }); this.on = false; this.timer = null; this.reset(); }
  reset() { clearTimeout(this.timer); this.way = this.push = this.frame = null; this.straight = false; this.lean = 0; this.mode = null; this.halted = null; this.last = -Infinity; this.steps = 0; this.waits = false; }
  get pace() { return SLOW + (AGAIN - SLOW) * Math.max(0, Math.min(1, (Math.hypot(this.dx, this.dy) - SLACK) / (REACH - 4 - SLACK))); }
  down(x, y) { this.reset(); this.on = true; this.x = x; this.y = y; this.dx = this.dy = 0; this.draw(); }
  move(x, y) {
    if (!this.on) return; let dx = x - this.x, dy = y - this.y; const far = Math.hypot(dx, dy); if (far > REACH) { const k = 1 - REACH / far; this.x += dx * k; this.y += dy * k; dx = x - this.x; dy = y - this.y; } this.dx = dx; this.dy = dy;
    if (far < SLACK) { this.push = this.frame = null; if (this.way !== null) { clearTimeout(this.timer); this.way = null; this.waits = false; if (this.mode === 'aim') this.aim(null); } this.draw(); return; }      // back in the middle: stand still
    const n = this.now(), was = this.way; if (this.mode === null && n.ready) this.mode = n.does || null; this.point(n); const { way } = this, turned = way !== was;
    if (turned) { if (this.mode === 'aim') this.aim(way); else if (this.halted !== 'danger') { this.halted = null; this.waits = !this.steps && far < SURE; this.after(this.waits ? SETTLE : Math.max(0, this.last + this.pace - performance.now())); } } else if (this.waits && far >= SURE) this.after(0); this.draw();
  }
  // Which way that is. The camera may come round behind the hero while the thumb stays where it is: straight on is then where the hero goes now, but any other way stays what it was on the map, or a push to the side would lead round in a circle.
  point({ bearing = 0, lags = false }) {
    const { way: push } = wayOf(this.dx, this.dy, 0, this.push), other = push !== this.push, on = push === 0 && this.straight; this.push = push;
    if (this.frame === null || on || (!lags && (other || push === 0))) { if (this.frame !== null && Math.abs(wrap(bearing - this.frame)) > 0.01) this.way = null; this.frame = bearing; this.straight = push === 0; } else if (other) this.straight = false;
    const { way, lean } = wayOf(this.dx, this.dy, this.frame, this.way); this.way = way; this.lean = lean;
  }
  after(ms) { clearTimeout(this.timer); if (ms > 0) this.timer = setTimeout(() => this.step(), ms); else this.step(); }
  step() {
    this.waits = false; if (!this.on || this.way === null || this.halted || this.mode === 'aim') return; const n = this.now(); if (!n.ready) { this.after(25); return; } this.mode ||= n.does || null; if (!this.mode) return; if (this.mode === 'aim') { this.aim(this.way); return; }
    if (n.does !== this.mode) { this.halt('danger'); return; } this.point(n);      // something else is being asked by now, and that is not for a thumb that was only walking
    this.last = performance.now(); this.steps++; this.after(this.steps === 1 ? FIRST : this.pace); this.go(this.way, this.lean);
  }
  // No further for now. After a 'bump' another way will do; after 'danger' the thumb has to be lifted first.
  halt(why) { if (!this.on) return; clearTimeout(this.timer); this.halted = why; this.draw(); }
  // Lifted. Whoever was aiming has chosen now. cancel: it was not lifted, but taken away.
  up(cancel = false) {
    if (!this.on) return; if (this.waits && !cancel && this.mode !== 'aim') this.step(); const { mode, way, lean } = this; this.on = false;      // a flick may be over before it was sure
    clearTimeout(this.timer); this.show(null); if (mode !== 'aim') return; this.aim(null); if (!cancel && way !== null && this.now().does === 'aim') this.go(way, lean);
  }
  draw() { this.show({ x: this.x, y: this.y, dx: this.dx, dy: this.dy, state: this.halted || (this.way === null ? 'still' : 'going') }); }
}
