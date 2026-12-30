// The workers that cut the clay (cutter.js), and the line in front of them. What is wanted most is cut first, and what nobody wants any more is not cut at all.
const HANDS = Math.min(4, Math.max(1, (navigator.hardwareConcurrency || 2) - 2));

export class Cutters {
  constructor() { this.line = new Map(); this.busy = new Map(); this.next = 0; this.hands = []; }
  // done(out) gets the pieces, or null where the clay could not be cut. rank: the lowest goes first.
  ask(name, job, q, rank, done) { this.line.set(name, { name, job, q, rank, done }); this.go(); }
  forget(name) { this.line.delete(name); }
  asked(name) { return this.line.has(name) || [...this.busy.values()].some((w) => w.name === name); }
  get idle() { return !this.line.size && !this.busy.size; }
  hand() { const w = new Worker(new URL('./cutter.js', import.meta.url), { type: 'module' }); w.free = true; w.onmessage = ({ data }) => { const it = this.busy.get(data.key); w.free = true; this.busy.delete(data.key); if (data.error) console.error('The clay could not be cut:', data.error); it?.done(data.out || null, data.things); this.go(); }; w.onerror = (e) => { console.error('A cutter stopped:', e.message); w.dead = true; for (const [key, it] of this.busy) if (it.by === w) { this.busy.delete(key); it.done(null); } }; this.hands.push(w); return w; }
  go() {
    while (this.line.size) {
      const w = this.hands.find((h) => h.free && !h.dead) || (this.hands.length < HANDS ? this.hand() : null); if (!w) return; let best = null; for (const it of this.line.values()) if (!best || it.rank < best.rank) best = it;
      this.line.delete(best.name); const key = this.next++; best.by = w; w.free = false; this.busy.set(key, best); w.postMessage({ key, job: best.job, q: best.q });
    }
  }
  stop() { for (const w of this.hands) w.terminate(); this.hands = []; this.line.clear(); this.busy.clear(); }
}
