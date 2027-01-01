// The settings, as the box on the side of the small kiln on the bench of the title (view/kiln.js), which the camera goes over to: turn the dial, flip a lever, point a knob the other way, press the red button to stop, turn the latch to open it (wiring.js). Every one of them is a plain slider, box to tick or button of the page
// (index.html) that lies unseen over the clay; settings-card.js knows what they do, and this only where they are and how they look.
import { calm } from '../view/object.js';
import { wideOf } from '../view/strokes.js';
import { WiringPanel } from './wiring.js';

const $ = (id) => document.getElementById(id), TURN = 1.5 * Math.PI, INK = { ink: '#1d1a26', rim: '#e6edf4' }, SIZE = 0.44;      // TURN: how far the dial goes round.
// Where things are, in squares, on a box that is high and on one that is wide. dial, knobs, levers, latch, low: where the middle of each is. low: the button, the plate and the card. pair: how far along the last two are while there is no button.
const HIGH = { w: 10.4, h: 13.9, dial: [2.95, 3.1], knobs: [[7.55, 1.85], [7.55, 5.0]], levers: [[1.6, 8.4], [3.85, 8.4], [6.1, 8.4]], latch: [8.6, 8.4], low: [[2.35, 12.0], [5.3, 12.2], [8.3, 12.35]], pair: [2.95, 7.55] };
const WIDE = { w: 17.4, h: 8.4, dial: [2.95, 3.6], knobs: [[7.4, 2.1], [7.4, 5.2]], levers: [[10.0, 2.75], [11.95, 2.75], [13.9, 2.75]], latch: [15.8, 2.75], low: [[10.6, 6.45], [13.2, 6.5], [15.65, 6.45]], pair: [11.9, 14.9] };

export class KilnBox {
  // root: what lies over the whole window, and has the buttons in it. turned(): the dial has been turned. wiring: what the inside of the box needs (wiring.js).
  constructor(root, { turned, wiring }) {
    this.inside = new WiringPanel(root, { ...wiring, left: (over) => { root.dataset.open = false; this.view?.stir(0.8); if (this.showing) $('moreOptions').focus({ preventScroll: true }); wiring.left(over); } }); this.ajar = 0; $('moreOptions').onclick = () => { root.dataset.open = true; this.inside.open(); this.view?.stir(0.9); };
    this.root = root; this.dial = $('volume'); this.levers = [['showTutorial', ['Tutorial']], ['showStairs', ['Stairs', 'animation']], ['showGhosts', ['Ghosts']]].map(([id, words]) => ({ input: $(id), words })); this.low = [[$('saveStop'), ['Save and stop']], [$('about'), ['About']], [$('howTo'), ['How to play']]]; this.over = null;
    const face = this.grip = document.createElement('div'); face.className = 'grip'; root.append(face); let from = null;
    // The dial goes the way a finger goes round it.
    const at = (e) => { const r = face.getBoundingClientRect(); return Math.atan2(e.clientX - r.left - r.width / 2, r.top + r.height / 2 - e.clientY); }, set = (v) => { const now = String(Math.max(0, Math.min(1, v))); if (now !== this.dial.value) { this.dial.value = now; turned(); } };
    face.onpointerdown = (e) => { if (e.button) return; face.setPointerCapture(e.pointerId); from = { a: at(e), v: +this.dial.value, sum: 0 }; this.dial.focus({ preventScroll: true }); e.preventDefault(); };
    face.onpointermove = (e) => { if (!from) return; const a = at(e); let d = a - from.a; d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI; from.a = a; from.sum += d; from.moved ||= Math.abs(from.sum) > 0.06; if (from.moved) set(from.v + from.sum / TURN); };
    face.onpointerup = (e) => { if (from && !from.moved) set(at(e) / TURN + 0.5); if (from) this.dial.dispatchEvent(new Event('change')); from = null; }; face.onpointercancel = () => { from = null; };
    face.onwheel = (e) => { e.preventDefault(); set(+this.dial.value - Math.sign(e.deltaY) * 0.05); };
    for (const e of ['pointerover', 'focusin']) root.addEventListener(e, (ev) => this.point(ev.target)); root.addEventListener('pointerleave', () => this.point(null)); addEventListener('resize', () => this.showing && this.lay()); this.back = document.createElement('div'); this.back.className = 'back'; root.prepend(this.back);
  }
  get knobs() { return [...document.querySelectorAll('#choices .field')]; }
  // face: the box in the room (view/kiln.js), as soon as there is one. It is on the kiln all the time, and not only while somebody is there.
  on(face) { this.view = this.inside.view = face; face.move = (t, now) => this.pose(t, now); this.lay(); }
  start() { this.showing = true; this.root.dataset.there = !this.view; this.lay(); } stop() { this.showing = false; this.inside.close(); this.ajar = 0; this.point(null); }
  // The camera has got there, or the window has changed.
  there() { if (!this.showing || !this.view) return; this.view.settle(); this.inside.sized(); if (this.root.dataset.there === 'true') return; this.root.dataset.there = true; this.root.querySelector('.close').focus({ preventScroll: true }); }
  lay() {
    const v = this.view; if (!v) return; const W = innerWidth, H = innerHeight, p = W > H && H < 560 ? WIDE : HIGH; v.lay(p.w, p.h); this.parts = []; this.root.dataset.made = true; v.over(this.back, 0, 0, p.w, p.h);
    const cut = (text, x, y, more = {}) => v.cut(text, { x, y, z: 0.05, w: 4.4, size: SIZE, ...INK, ...more }), part = (e, g, o) => { const q = { e, g, ...o }; this.parts.push(q); return q; };
    v.put({ kind: 'prop', name: 'kiln-shell', cols: p.w, rows: p.h }, { x: p.w / 2, y: p.h / 2, into: v.root }); v.put({ kind: 'prop', name: 'kiln-door', cols: p.w, rows: p.h }, { x: p.w / 2, y: p.h / 2 });
    { const [x, y] = p.dial; v.put('kiln-scale', { x, y, s: 1.12 }); part(this.dial, v.put('kiln-dial', { x, y, s: 1.12 }), { turn: () => (0.5 - +this.dial.value) * TURN }); cut('Sound', x, y + 2.35); v.over(this.grip, x - 1.9, y - 1.9, 3.8, 3.8); v.over(this.dial, x - 1.9, y - 1.9, 3.8, 3.8); }
    this.knobs.forEach((row, i) => {
      const [x, y] = p.knobs[i], chips = [...row.querySelectorAll('.chip')], wide = chips.map((b) => wideOf(b.textContent) * SIZE * 0.7), gap = 0.55; chips.forEach((b, n) => { const mid = x + (n ? 1 : -1) * (gap / 2 + wide[n] / 2) + (wide[0] - wide[1]) / 2; cut(b.textContent, mid, y - 0.95, { w: wide[n] + 0.3 }); v.over(b, mid - wide[n] / 2 - 0.25, y - 1.4, wide[n] + 0.5, 1.75); });
      const nose = part(null, v.put('kiln-nose', { x, y: y + 0.22, s: 0.92 }), { of: row, turn: () => (chips[0].getAttribute('aria-pressed') === 'true' ? 0.75 : -0.75) }); let grip = row.querySelector('.nose'); if (!grip) { grip = document.createElement('div'); grip.className = 'nose'; grip.onclick = () => chips.find((b) => b.getAttribute('aria-pressed') !== 'true')?.click(); row.append(grip); } nose.e = grip; v.over(grip, x - 0.6, y - 0.36, 1.2, 1.2); cut(row.firstChild.textContent, x, y + 1.22, { size: 0.36 });
    });
    this.levers.forEach(({ input, words }, i) => {
      const [x, y] = p.levers[i]; v.put('kiln-nut', { x, y }); part(input, v.put('kiln-lever', { x, y, z: 0.12, s: 0.82 }), { lever: () => input.checked }); part(null, v.put('kiln-lamp', { x, y: y - 1.75 }), { dark: input }); part(null, v.put('kiln-lamp-lit', { x, y: y - 1.75 }), { lit: input }); cut(words, x, y + 1.65, { size: 0.36, w: 2.6 }); v.over(input, x - 0.96, y - 2.1, 1.92, 4.5);
    });
    { const [x, y] = p.latch, b = $('moreOptions'); v.put('kiln-latch', { x, y: y - 0.45, s: 1.05 }); part(b, v.put('kiln-latch-wing', { x, y: y - 0.45, s: 1.05 }), { wing: true }); cut(['More', 'options'], x, y + 1.65, { size: 0.36, w: 2.6 }); v.over(b, x - 1.3, y - 1.8, 2.6, 4.2); }
    const [[stop, w1], [about, w2], [how, w3]] = this.low, there = !stop.hidden && getComputedStyle(stop).display !== 'none'; if (there) { const [x, y] = p.low[0]; v.put('kiln-stop', { x, y: y - 0.3, s: 0.85 }); part(stop, v.put('kiln-stop-button', { x, y: y - 0.3, s: 0.85 }), { sinks: true }); cut(w1, x, y + 1.02, { size: 0.36, w: 2.9 }); v.over(stop, x - 1.35, y - 1.35, 2.7, 2.7); }
    const [[mx, my], [cx, cy]] = there ? p.low.slice(1) : [[p.pair[0], p.low[1][1]], [p.pair[1], p.low[2][1]]];
    { const [x, y] = [mx, my], g = v.put({ kind: 'prop', name: 'kiln-plate', cols: 2.6 }, { x, y: y - 0.2 }); part(about, g, { lifts: true }); v.cut(w2, { x: 0, y: 0, z: 0.14, w: 2.1, size: 0.42, into: g, ink: '#4a2c10', rim: '#ffe9b0' }); v.over(about, x - 1.35, y - 1, 2.7, 1.6); }
    { const [x, y] = [cx, cy], g = v.put('kiln-card', { x, y: y - 0.05, s: 0.94 }); g.rotation.z = -0.04; part(how, g, { lifts: true, lean: -0.04 }); v.cut(w3, { x: 0, y: -0.52, z: 0.14, w: 2.1, size: 0.34, into: g, ink: '#54301d', rim: '#fffdf4' }); v.over(how, x - 1.3, y - 1.5, 2.6, 2.8); }
    v.put('spellbook-shut', { x: p.w - 0.35, y: 0.35, z: 0.2, s: 1.35 }); v.over(this.root.querySelector('.close'), p.w - 1, -0.3, 1.3, 1.3); this.inside.lay(); this.pose(0, true); v.stir(0.2);
  }
  // What is under the pointer comes a little nearer.
  point(e) { const near = this.parts?.find((p) => p.e && (p.e === e || (e === this.grip && p.e === this.dial))) || null; if (near === this.near) return; this.near = near; this.view?.stir(0.1); }
  // Something has been set: it goes there in a few poses.
  tell() { this.view?.stir(0.3); }
  pose(t, now) {
    // The door swings open and shut in a few poses, once the wing has been turned.
    const to = this.inside.on ? 1 : 0; this.ajar = now || calm.matches || Math.abs(to - this.ajar) < 0.04 ? to : this.ajar + (to - this.ajar) * 0.42; this.view.swing(this.ajar); this.inside.pose();
    for (const p of this.parts || []) {
      const { g } = p, near = this.near === p; if (p.turn) { const to = p.turn(); g.rotation.z = now || calm.matches || p.e === this.dial || p.was === undefined ? to : Math.abs(to - g.rotation.z) < 0.08 ? to : g.rotation.z + (to - g.rotation.z) * 0.6; }
      if (p.lever) { const to = p.lever() ? 1 : -1, k = now || p.was === undefined ? to : Math.abs(to - p.was) < 0.1 ? to : p.was + (to - p.was) * 0.6; g.scale.set(0.82, 0.82 * Math.sign(k || 1) * Math.max(0.12, Math.abs(k)), 0.82 + 0.3 * (1 - Math.abs(k))); g.children.forEach((c) => c.traverse((m) => { if (m.material) m.material.side = 2; })); p.was = k; } else p.was = 1;
      if (p.lit) g.visible = p.lit.checked; if (p.dark) g.visible = !p.dark.checked; if (p.wing) { g.rotation.z = this.inside.on ? -1.57 : near ? -0.18 : 0; g.position.z = near ? 0.06 : 0; } if (p.sinks) g.position.z = near ? 0.06 : 0; if (p.lifts) { g.position.z = near ? 0.22 : 0; g.rotation.z = (p.lean || 0) + (near ? 0.03 : 0); } if (p.turn) g.position.z = near ? 0.08 : 0;
    }
  }
}
