// The tablet: what the game says is cut into it, and what the player writes on it is a command. It is always the same size and in the same place, left of the tray (on a phone under it, where it can be pulled up), and only the
// words change: what is new comes in at the bottom, and what was there goes up a line. What is not new any more is only a shallow mark. Drawn only while something changes. What the words are is up to index.js.
import * as THREE from 'three';
import { claySet, setupRenderer } from 'claymation/kit';
import * as shelf from '../../models/shelf.js';
import { FPS } from '../../view/stage.js';
import { wideOf } from '../../view/strokes.js';
import { CUT, Etching } from './etch.js';

// In squares of `unit` pixels. LEFT, TOP, LOW: how much clay there is round the words. MOST: a line is no longer than this, however wide the window is. EDGE: room for what the clay casts a shadow on.
const LIGHT = [0xffe6c6, 2.2, [-2.4, 3.2, 5], 0xe2dcff, 0xb09490, 1.5, 0xffd9a8, 0.5, 1.12], SIZE = 0.46, CAP = 0.7, LEFT = 0.5, TOP = 0.22, LOW = 0.12, MOST = 27, EDGE = 0.4, OLD = 0.5, PAD = 0.2, calm = matchMedia('(prefers-reduced-motion: reduce)');
export const ON_PAD = PAD + 0.2, SIDE = LEFT;      // how far in front of the tablet the words on a pat are, and where words begin
export const roomOf = (wide) => Math.min(MOST, wide - LEFT * 2);
export const long = (text) => wideOf(text) * SIZE * CAP;
// Broken over as many lines as it takes. A word that is longer than a line stays whole, and is cut smaller.
export function lines(text, room) { const out = []; let line = ''; for (const w of text.trim().split(/\s+/)) { const more = line ? `${line} ${w}` : w; if (line && long(more) > room) { out.push(line); line = w; } else line = more; } if (line) out.push(line); return out; }
// As much of it as there is room for on one line.
export function short(text, room) { if (long(text) <= room) return text; let t = text; while (t && long(`${t}...`) > room) t = t.slice(0, -1); return `${t.trimEnd()}...`; }

export class WordsView {
  constructor() {
    this.canvas = document.createElement('canvas'); this.canvas.className = 'wordsview'; this.canvas.setAttribute('aria-hidden', 'true'); const r = this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true }); r.setClearColor(0, 0);
    this.scene = new THREE.Scene(); this.camera = new THREE.OrthographicCamera(0, 1, 1, 0, 1, 60); this.camera.position.z = 30; const set = this.set = claySet(this.scene, { light: LIGHT, size: 14, shadowSize: 13 }); set.backdrop.visible = false; setupRenderer(r, set);
    this.slab = new THREE.Group(); this.scene.add(this.slab); this.rows = []; this.time = 0; this.frame = -1; this.until = 0; this.high = 0; this.from = 0; this.moved = -9; this.typed = null; this.pace = 1; this.left = LEFT; this.asked = [];
    this.caret = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.42), new THREE.MeshBasicMaterial({ color: 0x3a1d12 })); this.caret.position.z = 0.04; this.caret.visible = false; this.scene.add(this.caret);
  }
  // In pixels: how wide it is, how high as it lies there and how high pulled up. rows: how many lines of words there are room for, lying there and pulled up. prompt: whether there is a line to write on even as it lies there. line: how high a line is, in squares, if that is not to be as high as there is room for.
  lay({ wide, high, tall = high, unit, rows, most = rows, prompt, line }) {
    const key = JSON.stringify([wide, high, tall, unit, rows, most, prompt, line]); if (key === this.key) return false; this.key = key; Object.assign(this, { wide, unit, fits: rows, most, prompt, W: wide / unit, H: high / unit, T: tall / unit }); this.room = roomOf(this.W);
    const at = this.up ? this.T : this.H; this.line = line || Math.min(0.7, Math.max(0.58, (this.H - TOP - LOW) / (rows + (prompt ? 1 : 0)))); for (const r of [...this.rows, ...this.asked]) r.e.dispose(); this.asked = []; this.write?.dispose(); const strip = () => { const e = new Etching({ x0: LEFT - 0.08, x1: LEFT + this.room + 0.16, y: 0, z: 0.02, h: this.line, size: SIZE, fine: 84 }); this.scene.add(e.mesh); return e; };
    this.rows = Array.from({ length: most }, () => ({ e: strip(), key: null })); this.write = strip(); this.typed = null; this.high = this.from = at; this.moved = -9;
    this.slab.position.x = -0.5; const cols = 2 * Math.ceil((this.W + 1.5) / 2), deep = Math.ceil(this.T + 0.6), spec = { kind: 'prop', name: 'message-slab', cols, rows: deep }, add = (m) => { if (this.key !== key) return; this.slab.clear(); this.slab.add(m.clone()); this.wake(); }, m = shelf.get(spec, add); if (m) add(m);
    const w = Math.round((this.W + EDGE) * unit), h = Math.round((this.T + EDGE) * unit); Object.assign(this.canvas.style, { width: `${w}px`, height: `${h}px`, left: `${-EDGE * unit}px` }); this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); this.renderer.setSize(w, h, false);
    Object.assign(this.camera, { left: -EDGE, right: this.W, top: this.T + EDGE, bottom: 0 }); this.camera.updateProjectionMatrix(); const { key: lamp } = this.set, reach = Math.max(this.W, this.T) * 0.6 + 1; lamp.position.set(this.W / 2 - 14, this.T / 2 + 18, 24); lamp.target.position.set(this.W / 2, this.T / 2, 0); lamp.target.updateMatrixWorld(); Object.assign(lamp.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, far: 80 }); lamp.shadow.camera.updateProjectionMatrix(); this.wake(); return true;
  }
  // How many lines of words there are room for just now, and where the middle of each is, from the bottom, in pixels. i counts from the top; -1 is the line to write on.
  // pace: how many lines each takes up, for a finger to find.
  get count() { return Math.floor((this.up ? this.most : this.fits) / this.pace); }
  spot(i) { const asks = this.up || this.prompt, n = this.count * this.pace + (asks ? 1 : 0), H = this.up ? this.T : this.H, spare = Math.max(0, H - TOP - LOW - n * this.line) / 2; return LOW + spare + this.line * (i < 0 ? 0.5 : (asks ? 1 : 0) + (this.count - i - 0.5) * this.pace); }
  pull(up) { if (this.up === up) return; this.up = up; this.from = this.high; this.moved = calm.matches ? -9 : this.time; for (const r of this.rows) { r.key = null; r.e.lose(); } this.stir(0.5); }
  // It comes up from where it lies.
  rise() { if (calm.matches) return; this.from = this.H; this.moved = this.time; this.stir(0.5); }
  // list: [{ key, text, old }], from the top. A line that is there already is only moved. now: they are simply there, for what changes with every letter that is typed. They lie at the bottom, by the line to write on. middle: or in the middle.
  show(list, { now = false, middle = false } = {}) {
    const n = this.count, all = list.slice(0, n), down = (n - all.length) / (middle ? 2 : 1), free = this.rows.filter((r) => !all.some((l) => l.key === r.key && l.text === r.text));
    for (const r of free) if (r.key !== null) { r.key = null; r.e.lose(); }
    all.forEach((l, i) => { let r = this.rows.find((r) => r.key === l.key && r.text === l.text); if (!r) { r = free.pop(); r.key = l.key; r.text = l.text; r.e.write(l.text, -99, now ? this.time - CUT : this.time); } r.e.mesh.position.y = this.spot(i + down); r.e.mesh.material.opacity = l.old ? OLD : 1; }); this.stir(CUT + 0.2);
  }
  // A question and its answers, wherever they are: [{ id, text, x, y, deep, size }]. While there is one, nothing else is on the tablet but what is typed. null: there is none any more. x: from where the words begin; size: how much of their usual size.
  // pads: [{ x, y, w, h, on }], the pats of clay that some of it is cut into, from the edge of the tablet. on: the one that is picked.
  asks(list, pads = []) {
    this.pat(list ? pads : []);
    const was = this.asked, now = list || []; this.asking = !!list; if (list) for (const r of this.rows) if (r.key !== null) { r.key = null; r.e.lose(); } this.asked = now.map((l) => {
      const at = was.findIndex((a) => a.id === l.id && a.text === l.text && a.x === l.x && a.size === l.size && a.z === l.z); let a = at >= 0 ? was.splice(at, 1)[0] : null;
      if (!a) { const { size = 1, z = 0 } = l, w = Math.min(long(l.text) * size, this.room), e = new Etching({ x0: LEFT + l.x - 0.08, x1: LEFT + l.x + w + 0.2, y: l.y, z: 0.02 + z, h: this.line * size, size: SIZE * size, fine: 84 }); this.scene.add(e.mesh); e.write(l.text, -99, this.time); a = { id: l.id, text: l.text, x: l.x, size: l.size, z: l.z, e }; }
      a.e.mesh.position.y = l.y; a.e.mesh.material.opacity = l.deep; return a;
    }); for (const a of was) a.e.dispose(); this.stir(CUT + 0.2);
  }
  pat(pads) {
    const key = JSON.stringify(pads); if (key === this.padKey) return; this.padKey = key; const g = new THREE.Group(), old = this.pats; this.pats = g; g.position.z = PAD; this.scene.add(g); let left = pads.length; const done = () => { if (--left <= 0) old?.removeFromParent(); this.wake(); }; if (!left) old?.removeFromParent();
    for (const p of pads) { const spec = { kind: 'prop', name: 'answer-pad', w: Math.round(p.w * 10) / 10, h: Math.round(p.h * 10) / 10, on: !!p.on }, add = (m) => { if (this.pats !== g) return; const o = m.clone(); o.position.set(p.x + p.w / 2, p.y, 0); g.add(o); done(); }, m = shelf.get(spec, add); if (m) add(m); }
  }
  // What is being typed, and before which letter the next one goes (null: nobody is typing). faint: it is only there to say that something can be.
  type(text, at, faint) {
    const e = this.write; if (!e) return; const y = this.spot(-1); e.mesh.position.y = y; e.mesh.material.opacity = faint ? OLD : 1; e.mesh.userData.off = !(this.up || this.prompt);
    if (text !== this.typed) { const more = this.typed !== null && text.startsWith(this.typed) && !faint; this.typed = text; e.lose(); e.write(text, -99, this.time - (more ? CUT * (1 - 1 / text.length) : CUT), { steady: true }); }
    this.caret.visible = at !== null; if (at !== null) { const k = Math.min(1, this.room / (long(text) || 1)), gone = text.slice(0, at); this.caret.position.set(LEFT + (long(`${gone}.`) - long('.')) * k - (gone ? -0.02 : 0.06), y - 0.01, 0.04); } this.stir(CUT + 0.2);
  }
  stir(s) { this.until = Math.max(this.until, this.time + s); this.wake(); }
  wake() { this.dirty = true; if (this.on || !this.showing) return; this.on = true; this.last = performance.now(); const loop = (now) => { if (!this.on) return; this.time += Math.min(0.1, Math.max(0, now - this.last) / 1000); this.last = now; this.tick(); if (this.showing && (this.dirty || this.time < this.until)) requestAnimationFrame(loop); else this.on = false; }; requestAnimationFrame(loop); }
  start() { this.showing = true; this.wake(); } stop() { this.showing = this.on = false; }
  tick() {
    const frame = Math.floor(this.time * FPS), last = this.time >= this.until; if (frame === this.frame && !this.dirty && !last) return; this.frame = frame; this.dirty = false; const t = last ? this.time : Math.max(frame / FPS, this.time - 0.02), k = [0.5, 0.88][Math.floor((this.time - this.moved) * FPS)] ?? 1, to = this.up ? this.T : this.H;
    this.high = this.from + (to - this.from) * k; this.slab.position.y = this.high; for (const r of [...this.rows, ...this.asked]) { r.e.draw(t, calm.matches); if (r.e.mesh.position.y > this.high - 0.2) r.e.mesh.visible = false; else r.e.mesh.visible = !!r.e.was; } this.write.draw(t, calm.matches); this.write.mesh.visible = !!this.write.was && !this.write.mesh.userData.off; this.renderer.render(this.scene, this.camera);
  }
}
