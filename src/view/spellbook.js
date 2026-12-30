// Draws the spell book in clay, on a see-through canvas of its own. It only draws: ui/spellbook.js decides what is in it and hears the clicks.
// The book may be open for a whole game, so it is drawn only when something in it moves. Positions are in squares (game/spells.js).
import * as THREE from 'three';
import { claySet, setupRenderer } from 'claymation/kit';
import { bookShape, seat } from '../game/spells.js';
import { SCHOOLS } from '../models/props/spellbook.js';
import { props } from '../models/registry.js';
import * as shelf from '../models/shelf.js';
import { plaque, wipe } from './plaque.js';
import { FPS } from './stage.js';

const LIGHT = [0xffe6c6, 2.2, [-2.4, 3.2, 5], 0xe2dcff, 0xb09490, 1.5, 0xffd9a8, 0.5, 1.12], FOV = 13, MAX_PIXELS = 1.6e6, ROOM = 0.35;      // ROOM: how much there is round the book for its shadow, in squares
// The cover, a pose at a time: shut, a peep, over it goes, and round behind the book.
const SWING = [[0.12, 0], [0.2, -0.25], [0.28, -0.8], [0.36, -1.5], [0.44, -2.3], [0.52, -2.95]], OPENED = 0.52;
const calm = matchMedia('(prefers-reduced-motion: reduce)'), grey = [new WeakMap(), new WeakMap()], C = new THREE.Color(), DUSK = new THREE.Color(0x6d5a48);
// The same shape in clay that has gone dull, for a spell that cannot be cast now. A piece has its colour in the clay and only a tint on its surface, or the other way round.
const lum = (c) => c.r * 0.3 + c.g * 0.59 + c.b * 0.11, once = (kept, of, make) => { let g = kept.get(of); if (!g) kept.set(of, g = make()); return g; };
function dull(o, icon = 0) {      // the icon stays lighter than its square, to be read: even an apple or a paw, whose own colours are dark
  const shade = (c) => (icon ? Math.sqrt(lum(c)) : lum(c));
  o.traverse((m) => {
    if (!m.isMesh) return; const own = m.geometry.attributes.color;
    if (own) m.geometry = once(grey[icon], m.geometry, () => { const to = new Float32Array(own.count * 3), g = m.geometry.clone(); for (let i = 0; i < own.count; i++) to.fill(shade(C.fromBufferAttribute(own, i)), i * 3, i * 3 + 3); g.setAttribute('color', new THREE.BufferAttribute(to, 3)); return g; });
    if (m.material.color) m.material = once(grey[icon], m.material, () => { const c = m.material.clone(), l = shade(c.color); c.onBeforeCompile = m.material.onBeforeCompile; c.customProgramCacheKey = m.material.customProgramCacheKey; c.color.setRGB(l, l, l).lerp(DUSK, icon ? 0.3 : 0.6); return c; });
  }); return o;
}

// A spell that nobody has sculpted yet, in a new version of NetHack, gets a plain star.
const own = new Set(props.map((d) => d.name)); const propOf = (name) => (own.has(`spell:${name}`) ? `spell:${name}` : 'spell-other');

export class BookView {
  constructor() {
    this.canvas = document.createElement('canvas'); this.canvas.className = 'spellview'; this.canvas.setAttribute('aria-hidden', 'true');
    const r = this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true }); r.setClearColor(0, 0);
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(FOV, 1, 1, 200);
    const set = claySet(this.scene, { light: LIGHT, size: 12, shadowSize: 8 }); set.backdrop.visible = false; setupRenderer(r, set);
    set.key.position.set(-7, 6, 20); set.key.target.position.set(3, -4, 0); set.key.shadow.camera.far = 60; set.key.shadow.camera.updateProjectionMatrix();
    this.board = new THREE.Group(); this.cover = new THREE.Group(); this.squares = new THREE.Group(); this.words = new THREE.Group(); this.title = new THREE.Group(); this.scene.add(this.board, this.cover, this.squares, this.words, this.title);
    this.items = new Map(); this.time = 0; this.frame = -1; this.opened = -9; this.until = 0; this.on = false; this.hover = null; this.press = null;
  }
  // Have the book ready before it is wanted.
  static warm() { for (const name of ['spellbook', 'spellbook-cover']) shelf.get({ kind: 'prop', name, cols: 4, rows: 3 }); shelf.get({ kind: 'prop', name: 'spell-square' }); shelf.get({ kind: 'prop', name: 'spellbook-shut' }); }

  // One square is `unit` pixels. The canvas is bigger than the book: the cover needs room to the left as it opens.
  fit(cols, rows, unit) {
    const s = this.shape = bookShape(cols, rows), left = s.width * 0.75; this.cols = cols; this.rows = rows; this.unit = unit; const W = left + s.width + ROOM, H = s.height + ROOM * 2, w = Math.round(W * unit), h = Math.round(H * unit);
    this.canvas.style.width = `${w}px`; this.canvas.style.height = `${h}px`; this.canvas.style.left = `${-left * unit}px`; this.canvas.style.top = `${-ROOM * unit}px`;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, Math.sqrt(MAX_PIXELS / (w * h)))); this.renderer.setSize(w, h, false);
    // The camera is in front of the middle of the book, so that it is not seen from the side.
    const dist = H / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2)), x = s.width / 2, y = -s.height / 2, c = this.camera; c.aspect = w / h; c.position.set(x, y, dist); c.lookAt(x, y, 0); c.setViewOffset(w, h, w / 2 - (left + x) * unit, 0, w, h); c.updateMatrixWorld(); this.wake();
  }
  // Where something is, in pixels from the top left of the book.
  rect({ x, y, w, h }) { const u = this.unit; return { left: x * u, top: y * u, width: w * u, height: h * u }; }
  cell(i) { const s = this.shape; return { x: s.left + (i % this.cols), y: s.head + Math.floor(i / this.cols), w: 1, h: 1 }; }
  shut() { const s = this.shape, k = s.k; return { x: s.width - 0.42 * k - 0.62 * k, y: 0.27 * k, w: 0.62 * k, h: 0.62 * k }; }

  // list: [{ name, school, dull }]. fresh: the book has just been opened.
  show(list, fresh) {
    const size = `${this.cols}x${this.rows}`, was = this.items, spec = { kind: 'prop', cols: this.cols, rows: this.rows }, s = this.shape; if (fresh && !calm.matches) { this.opened = this.time; this.canvas.parentNode.dataset.opening = true; }
    if (this.size !== size) { this.size = size; for (const [g, name] of [[this.board, 'spellbook'], [this.cover, 'spellbook-cover']]) { g.clear(); this.put(g, { ...spec, name }, () => this.size === size); } this.cover.position.set(0, 0, 0.02); }
    this.squares.clear(); this.items = new Map(); const shown = this.shown = {};
    for (let i = 0; i < this.cols * this.rows; i++) {
      const it = list[i], at = this.cell(i), g = new THREE.Group(), icon = new THREE.Group(); g.position.set(at.x + 0.5, -at.y - 0.5, 0.05); this.squares.add(g); g.add(icon); const mine = () => this.shown === shown;
      this.put(g, { kind: 'prop', name: it && SCHOOLS[it.school] ? `spell-square-${it.school}` : 'spell-square' }, mine, (m) => { m.rotation.z = ((i * 7) & 3) * Math.PI / 2; return it?.dull ? dull(m) : m; }); if (!it) continue;
      const old = was.get(it.name), e = { icon, born: calm.matches || (old && !fresh) ? -9 : this.time + (fresh ? 0.34 + i * 0.03 : 0), at: old?.at ?? -9, cheer: old?.cheer ?? -9, dull: it.dull }; this.items.set(it.name, e); this.until = Math.max(this.until, e.born + 0.4);
      this.put(icon, { kind: 'prop', name: propOf(it.name) }, mine, (m) => { m.scale.setScalar(0.86); return it.dull ? dull(m, 1) : m; });
    }
    if (this.titled !== size) { this.titled = size; wipe(this.title); this.title.clear(); const w = this.cols - 0.8 * s.k, h = 0.66 * s.k, p = plaque([{ text: 'Spells', head: true, in: 0.12 }], w, h, { size: 0.62 * s.k, middle: true }); p.position.set(s.left + 0.42 * s.k + w / 2, -0.58 * s.k, 0.035); this.title.add(p); const x = this.shut(); this.pebble = new THREE.Group(); this.pebble.position.set(x.x + x.w / 2, -x.y - x.h / 2, 0.06); this.pebble.scale.setScalar(x.w / 0.72); this.title.add(this.pebble); this.put(this.pebble, { kind: 'prop', name: 'spellbook-shut' }, () => this.titled === size); }
    this.until = Math.max(this.until, this.opened + 1); this.wake();
  }
  put(group, spec, still, dress = (m) => m) { const add = (m) => { if (!still()) return; group.add(dress(m.clone())); this.wake(); }, m = shelf.get(spec, add); if (m) add(m); }
  // What is cut into the foot of the page.
  say(lines) {
    const key = JSON.stringify([lines, this.size]); if (key === this.said) return; this.said = key; wipe(this.words); this.words.clear(); if (!lines.length) { this.wake(); return; }
    const s = this.shape, w = this.cols, h = s.foot - 0.36 * s.k, p = plaque(lines, w, h, { size: 0.36 * s.k, middle: true, align: 'center', bold: true }); p.position.set(s.left + w / 2, -s.head - this.rows - 0.08 * s.k - h / 2, 0.035); this.words.add(p); this.wake();
  }
  point(name) { if (name === this.hover) return; this.hover = name; const e = this.items.get(name); if (e) e.at = this.time; this.stir(0.4); }
  push(name) { this.press = name; this.stir(0.1); }
  cheer(name) { const e = this.items.get(name); if (e && !calm.matches) { e.cheer = this.time; this.stir(0.7); } }

  stir(s) { this.until = Math.max(this.until, this.time + s); this.wake(); }
  wake() { this.dirty = true; if (this.on || !this.showing) return; this.on = true; this.last = performance.now(); const loop = (now) => { if (!this.on) return; this.time += Math.min(0.1, (now - this.last) / 1000); this.last = now; this.tick(); if (this.showing && (this.dirty || this.time < this.until)) requestAnimationFrame(loop); else this.on = false; }; requestAnimationFrame(loop); }
  start() { this.showing = true; this.wake(); }
  stop() { this.showing = false; this.on = false; this.hover = this.press = null; }
  tick() {
    const frame = Math.floor(this.time * FPS), last = this.time >= this.until; if (frame === this.frame && !this.dirty && !last) return; this.frame = frame; this.dirty = false; const t = last ? this.time : frame / FPS;
    const open = t - this.opened; this.cover.visible = open < OPENED; if (open >= OPENED) delete this.canvas.parentNode.dataset.opening; this.cover.rotation.y = SWING.find(([end]) => open < end)?.[1] ?? 0;
    for (const [name, e] of this.items) {
      const age = t - e.born, on = this.hover === name, since = t - e.at, glad = t - e.cheer; let s = age < 0 ? 0.001 : age < 0.09 ? 0.6 : age < 0.18 ? 1.18 : 1, lift = 0, flat = e.dull ? 0.55 : 1, r = 0;
      if (on) { lift = 0.14; s *= 1.1; if (!calm.matches && since < 0.3) r = [0.12, -0.09, 0.04][Math.floor(since * FPS)] ?? 0; }      // one twitch, and then it is still
      if (this.press === name) { lift = 0; s *= 1.14; flat *= 0.45; } if (glad >= 0 && glad < 0.6) { const p = glad / 0.6; lift += Math.sin(p * Math.PI) * 1.2; s *= p < 0.15 ? 0.85 : p > 0.85 ? 1.15 : 1.12; r = p * Math.PI * 2; }
      e.icon.position.z = seat(flat, lift); e.icon.rotation.z = r; e.icon.scale.set(s, s, s * flat);
    }
    this.renderer.render(this.scene, this.camera);
  }
}
