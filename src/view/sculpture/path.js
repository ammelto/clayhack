// One way of the camera over the finished sculpture, from where it is to the next stop: from the whole of it to a level or the trophy room, from there to a figure, and back (view.js). Whoever turns
// the wheel, or moves two fingers, goes along it, and can stop on it. It is as much of a turn as it is on the map and in the game (view/zoom.js), and leaving a stop goes a little harder there too.
import { FORGET, GIVE, HOLD, REST, STIFF, soft } from '../zoom.js';

const MOST = 0.2;      // what one turn counts for at the most, until it gives way
const HALF = 0.5; export const THERE = 0.7;      // THERE: from here on it goes on by itself to its end. HALF: from here on one is at the next stop, and not at the last one any more

export class Path {
  // from, to: { x, y, z, turn, tilt, far }. index: the stop that it leads to, and was: the one it comes from. stiff: that one holds on to whoever leaves it. brief: and is left as soon as it lets go.
  constructor(from, to, { index, was, stiff = false, brief = false, now }) { Object.assign(this, { from: { ...from }, to: { ...to }, index, was, brief, way: Math.sign(to.far - from.far), long: Math.abs(Math.log(to.far / from.far)), open: !stiff, push: 0, since: now, last: now, p: 0 }); }
  // f: under 1 is closer.
  by(f, now) {
    const much = Math.abs(Math.log(f)); this.last = now; if (this.open) this.p += much / this.long; else { this.push += Math.min(MOST, much); this.p = (GIVE * Math.min(1, this.push / STIFF)) / this.long; this.open = this.push >= STIFF && now - this.since >= HOLD; } this.p = Math.min(1, this.p); return this.at();
  }
  // Where that is. The camera goes straight there, so what one is going to stays under the pointer or comes to the middle, and it turns on the way.
  at(p = this.p) {
    const { from: a, to: b } = this; if (p >= 1) return { ...b }; const far = a.far * (b.far / a.far) ** p, k = (far - a.far) / (b.far - a.far), s = soft(p), mix = (n, t) => a[n] + (b[n] - a[n]) * t; return { x: mix('x', k), y: mix('y', k), z: mix('z', k), turn: mix('turn', s), tilt: mix('tilt', s), far };
  }
  // The stop one is at now.
  get stop() { return this.open && (this.brief || this.p >= HALF) ? this.index : this.was; }
  get done() { return this.p >= 1; }
  // Whether it goes for this turn of the wheel as well, or that is the start of something new.
  goes(way, now) { return way === this.way && now - this.last <= FORGET; }
  // Nobody turns it: 'on' to its end, 'back' to where it began, or null: it stays where it is.
  rest(now) { return now - this.last <= REST ? null : !this.open ? 'back' : this.p >= THERE ? 'on' : null; }
}
