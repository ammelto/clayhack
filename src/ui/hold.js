// Skipping something by holding a key, a button or a finger down. A ring fills while it is held, and letting go empties it again. A tap skips nothing: whoever has just died is often still pressing keys.
export const LONG = 2000;      // how long it has to be held, in thousandths of a second

export class Hold {
  // el: the ring (#skip), if the page has one. on(): whether there is anything to skip. skip(): called once the ring is full, which it then stays until there is nothing left to skip.
  constructor(el, { on, skip, now = () => performance.now(), next = (f) => requestAnimationFrame(f) }) { Object.assign(this, { el, on, skip, now, next }); this.by = null; this.full = false; }
  // by: what is held. Only the first counts, so many short presses never add up to a long one.
  press(by) { if (this.by !== null || !this.on()) return; this.by = by; this.since = this.now(); this.full = false; this.draw(0); const run = (this.run = {}), loop = () => { if (this.run === run && this.step()) this.next(loop); }; this.next(loop); }
  // Without a name: whatever it is.
  release(by = this.by) { if (this.by !== null && by === this.by && !this.full) this.end(); }
  step() { if (!this.on()) { this.end(); return false; } const much = Math.min(1, (this.now() - this.since) / LONG); this.draw(much); if (much === 1 && !this.full) { this.full = true; this.skip(); } return true; }
  end() { this.by = this.run = null; this.full = false; this.draw(null); }
  draw(much) { if (!this.el) return; if (much === null) delete this.el.dataset.on; else { this.el.dataset.on = true; this.el.style.setProperty('--much', much); } }
}
