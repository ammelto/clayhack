// Keys as they go down and up. Two walk keys held together are one diagonal step.
import { read } from './schemes.js';

const WAIT = 60, FIRST = 300, AGAIN = 130, LOOSE = 260;      // ms: for a second key, before repeating, between repeats, after one of a pair is let go

export class Pair {
  // fire(step, run) takes a step; ready() says whether NetHack is waiting for one.
  constructor(fire, ready) { this.fire = fire; this.ready = ready; this.held = []; this.timer = null; this.waiting = false; }
  after(ms, f) { clearTimeout(this.timer); this.timer = setTimeout(f, ms); }
  clear() { clearTimeout(this.timer); this.held = []; this.waiting = false; }
  // Where the keys held now point. Opposite keys do not add up: the newer one wins.
  get step() { const [b, a] = this.held.slice(-2).reverse(); if (a === undefined) return b; const d = (b - a + 8) % 8; return d === 2 ? (a + 1) % 8 : d === 6 ? (b + 1) % 8 : b; }
  go(next) { this.waiting = false; const s = this.step; if (s === undefined) return; this.fire(s, this.run); if (this.held.length) this.after(next, () => this.again()); }
  again() { if (this.ready()) this.go(AGAIN); else if (this.held.length) this.after(30, () => this.again()); }
  down(step, run) {
    if (this.held.includes(step)) return; const alone = !this.held.length; this.held.push(step); this.run = run;
    if (alone || this.step % 2 === 0) { this.waiting = true; this.after(WAIT, () => this.go(FIRST - WAIT)); } else this.go(FIRST);
  }
  up(step) {
    if (!this.held.includes(step)) return; if (this.waiting) this.go(FIRST);
    const pair = this.held.length > 1; this.held = this.held.filter((s) => s !== step);
    if (!this.held.length) clearTimeout(this.timer); else if (pair) this.after(LOOSE, () => this.again());      // fingers never leave quite together
  }
}

const name = (e) => e.code || e.key.toLowerCase();

export class Keyboard {
  // now() is what read() wants to know, or null when keys are not for the game; `typing` in it leaves all but Escape alone.
  constructor({ now, act, arrow }) {
    this.last = 0; this.steps = new Map();      // which step each walk key went down as: in first person the same arrow may be a turn instead
    // A key still held when a menu or a question comes up must not go on to answer it.
    const walks = (n) => n && ((n.kind === 'command' && !n.open) || n.kind === 'position');
    this.pair = new Pair((step, run) => { const n = now(); if (walks(n) || n?.way || (n && !n.ready)) act({ do: 'walk', step, run }); if (n?.ready && !walks(n)) this.pair.clear(); }, () => { const n = now(); if (!n || (n.ready && !walks(n))) this.pair.clear(); return n?.ready && walks(n); });
    addEventListener('keydown', (e) => {
      if (e.metaKey) this.pair.clear();
      const n = now(); if (!n) return; if (arrow(e.key, e)) { e.preventDefault(); return; }
      if (n.typing && e.key !== 'Escape') return;
      const a = read(e, n); if (!a) return; if (e.target.closest?.('button') && /^(Enter| |Tab)$/.test(e.key)) return;
      e.preventDefault();
      if (a.pair) { if (!e.repeat) { this.steps.set(name(e), a.step); this.pair.down(a.step, a.run); } return; }
      if (e.repeat) { const t = performance.now(); if (t - this.last < AGAIN || !n.ready || (a.do !== 'walk' && a.do !== 'key') || (e.key === ' ' && a.key === 's')) return; }
      this.last = performance.now(); act(a);
    });
    addEventListener('keyup', (e) => { const s = this.steps.get(name(e)); if (s !== undefined) { this.steps.delete(name(e)); this.pair.up(s); } });
    addEventListener('blur', () => this.pair.clear());
  }
}
