// Draws the hero's sack, with everything in it as clay, on its own see-through canvas over the dungeon. It only
// draws: ui/bag.js decides what is where and hears the clicks. Positions are in squares of the sack (game/pack.js).
import * as THREE from 'three';
import { clay, claySet, hop, setupRenderer, squash } from 'claymation/kit';
import { tint } from './tint.js';
import * as shelf from '../models/shelf.js';
import { HERO_ROWS, SLOTS, shape, slotBox } from '../game/pack.js';
import { arm } from './hands.js';
import { FPS } from './stage.js';
import { rise } from './stir.js';
import { Grip, made, makes, outOf, pinched, wayOf } from './grip.js';
import { FACING, RAISED, Steps, calm, carried, carriedBack, follows, pressedDown, raised } from './work.js';

const LIGHT = [0xffe6c6, 2.2, [-2.4, 3.2, 5], 0xe2dcff, 0xb09490, 1.5, 0xffd9a8, 0.5, 1.12];
const MAX_PIXELS = 3e6, FOV = 13, PRESSED = 0x8a6250;
// What is pressed into the lining where nothing is worn yet.
const HINT = { weapon: 'long sword:weapon', alt: 'dagger:weapon', ring1: 'x:ring', ring2: 'x:ring', gloves: 'leather gloves:armor', quiver: 'arrow:weapon', helmet: 'helmet:armor', amulet: 'x:amulet', body: 'plate mail:armor', shield: 'small shield:armor', cloak: 'robe:armor', shirt: 'x:armor', boots: 'low boots:armor' };
// HAND, GRIPPED: a hand is small next to a bag, and does not go in as deep.
// A bag that is worked (view/work.js), in poses. First the cloth is drawn up; then the pockets are pressed up out of its lining, from the mouth down, and what lies in each of them out of the clay of that pocket. BACK: the
// poses it goes through on its way back, in which the things are pressed flat into the lining, the lining closes, and the cloth goes the way it came.
const HAND = 0.36, GRIPPED = 0.2, ARMED = 4, LINED = RAISED - 1, FILLED = LINED + 1, LATE = 2, MADE = 6, WORKED = FILLED + LATE + MADE, BACK = [FILLED + 4, FILLED + 2, 6, 5, 4, 3, 2, 1, 0], DEEP = 0.46, LINING = 0x744c40, POCKET = 0xb08268, CLOSING = [-0.05, -0.14], BENCH = 0xb27844;
const FLAT = [[BACK[1], 0.1, 1.16], [BACK[0], 0.42, 1.1]];      // how thick and how wide what lies in it is on the way back, up to that pose

export class SackView {
  constructor() {
    this.slots = SLOTS; this.late = 0.12;      // where things are worn, and how soon the first thing pops in
    this.canvas = document.createElement('canvas'); this.canvas.className = 'sackview'; this.canvas.setAttribute('aria-hidden', 'true');
    const r = this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true }); r.setClearColor(0, 0);
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(FOV, 1, 1, 200);
    const set = claySet(this.scene, { light: LIGHT, size: 12, shadowSize: 11 }); set.backdrop.visible = false; setupRenderer(r, set);
    set.key.position.set(-9, 13, 24); set.key.target.position.set(0, -6, 0); set.key.shadow.camera.far = 60; set.key.shadow.camera.updateProjectionMatrix();
    this.root = new THREE.Group(); this.cloth = new THREE.Group(); this.lining = new THREE.Group(); this.stuff = new THREE.Group(); this.root.add(this.cloth, this.lining, this.stuff); this.scene.add(this.root);
    this.from = { x: 0, y: 0 }; this.still = false; this.until = 0;      // from: where the picture is in the window. still: it may be open for a whole game, so it is drawn only when something in it moves
    this.items = new Map(); this.hover = null; this.drag = null; this.time = 0; this.frame = -1; this.on = false; this.worked = false; this.steps = new Steps(WORKED, BACK); this.steps.set(WORKED); this.pressed = clay(PRESSED, { vertexColors: false, shine: 0.08 });
    for (const rows of [4, 5]) shelf.get({ kind: 'prop', name: 'sack', cols: rows === 4 ? 10 : 7, rows }); shelf.get({ kind: 'prop', name: 'pocket' });
  }

  // Fit the sack in the window. `right` stands it at the right-hand side, so the dungeon still shows. Or stand it just so: { unit, cx, top }.
  fit(w, h, cols, rows, right, at) {
    const s = this.shape = this.shapeOf(cols, rows), tall = s.height + s.neck + 0.7, unit = this.unit = at?.unit ?? Math.min((h - 8) / tall, (w - 12) / (s.width + 0.9), 54);
    this.cols = cols; this.rows = rows; this.w = w; this.h = h;
    this.cx = at?.cx ?? (right ? w - ((s.width + 0.9) / 2) * unit - 10 : w / 2); this.top = at?.top ?? (h - tall * unit) / 2 + (s.neck + 0.2) * unit;      // where x = 0 and y = 0 fall in the window
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, Math.sqrt(MAX_PIXELS / (w * h)))); this.renderer.setSize(w, h, false);
    const dist = h / unit / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2)), mid = (h / 2 - this.top) / unit;
    this.camera.aspect = w / h; this.camera.position.set(0, -mid, dist); this.camera.lookAt(0, -mid, 0); this.camera.setViewOffset(w, h, w / 2 - this.cx, 0, w, h); this.camera.updateMatrixWorld();
    this.dirty = true;
  }
  shapeOf(cols, rows) { return shape(cols, rows); }
  // A box in squares from the top left of the 'hero' or 'grid' opening, as a box in the window. And back again.
  rect(area, { x, y, w, h }) { const u = this.unit; return { left: this.cx + (this.shape.left + x) * u, top: this.top + (this.shape[area] + y) * u, width: w * u, height: h * u }; }
  square(area, px, py) { return { x: (px - this.from.x - this.cx) / this.unit - this.shape.left, y: (py - this.from.y - this.top) / this.unit - this.shape[area] }; }

  // Show what is packed. `still` skips the entrance: the same sack, changed. Unless it is the whole pack, empty hands prove nothing.
  show(packed, hero, still, whole) {
    const away = this.worked && this.steps.to === 0 && this.steps.k > 0, quick = (still && !away) || calm.matches; this.letGo(); if (this.worked) { if (quick) this.steps.set(WORKED); else { if (!away) this.steps.set(0); this.steps.go(WORKED, this.time); } this.gone = null; } this.lay(); this.items.clear(); this.stuff.clear(); this.hover = this.drag = null; let n = 0;
    const add = (key, thing, area, box, extra = {}) => {
      const g = new THREE.Group(), b = new THREE.Group(); g.add(b); this.stuff.add(g);
      const it = { key, g, b, box, area, born: this.time + (quick || this.worked ? -9 : this.late + n++ * 0.035), from: FILLED + this.lateAt(box, area), phase: n * 1.7, ...extra };
      this.home(it); if (key) this.items.set(key, it); else (this.fixed ||= []).push(it);
      const dress = (m) => { if (g.parent !== this.stuff) return; this.wear(it, m, thing); if (!it.there && shown && this.worked && !calm.matches && !it.hint) { it.born = this.time; this.stir(1); } it.there = true; this.dirty = true; }; let shown = false; const m = shelf.get(thing, dress);
      if (m) dress(m); else if (it.hero && this.stood?.name === thing.name) this.wear(it, this.stood.model, thing), it.there = true;      // in the old clothes, until the new are ready
      shown = true;
      return it;
    };
    this.fixed = [];
    for (const id of Object.keys(this.slots)) if (HINT[id] && !packed.worn.has(id)) { const [name, cls] = HINT[id].split(':'); add(null, { kind: 'object', name, cls, color: 7 }, 'hero', slotBox(id, this.cols), { hint: true }); }
    for (const [id, item] of packed.worn) add(item.key, item.thing, 'hero', slotBox(id, this.cols));
    for (const l of packed.loose) add(l.item.key, l.item.thing, 'grid', l);
    // A question lists only some of what is worn, so then the engine's word is taken for the rest.
    const wears = hero && (whole ? Object.fromEntries([...packed.worn].map(([id, item]) => [id, item.thing])) : hero.wears);
    this.me = hero && add(null, { kind: 'creature', name: hero.name, letter: hero.letter, color: hero.color, tint: hero.tint, level: hero.level, kin: hero.kin, ...(wears && { wears }) }, 'hero', { x: 2, y: 0, w: this.cols - 4, h: HERO_ROWS }, { hero: true, holds: packed.worn, whole });
    if (!quick && !this.worked) this.opened = this.time; this.stir(quick ? 0.1 : 1 + n * 0.035); this.start();
  }
  // The mouth is at the top, and the nearer something is to it, the sooner its turn comes.
  lateAt(box, area) { return Math.min(LATE, Math.floor(((area === 'grid' ? HERO_ROWS : 0) + box.y) / 3.4)); }
  // It is put away: the clay goes back to where it came from. wait: how many poses it stands there first. gone(): there is nothing left of it. Called at once if there is nothing to be seen going.
  leave(gone, wait = 0) { if (!this.worked || calm.matches) { this.letGo(); this.stop(); gone(); return; } this.gone = gone; this.hover = this.drag = null; this.steps.go(0, this.time, wait); this.stir(0.1); this.start(); }
  // It is held over the bench, where it would be put away: pressed together a little already, and let out again if it is taken somewhere else.
  press(on) { if (!this.worked || calm.matches || this.gone) return; this.steps.go(on ? RAISED : WORKED, this.time); this.stir(0.1); }
  // Calls f once what lies in it is there, as far as one can tell them apart. Says whether that is still to come.
  whenFilled(f) { if (!this.worked || this.steps.k >= FILLED + 3) return false; this.filled = f; return true; }
  // It stays after all. What has been pressed down already is drawn up again.
  stay() { if (!this.gone) return; this.gone = null; this.steps.go(WORKED, this.time); this.stir(0.1); this.start(); }
  // For whoever borrows the picture and has it there at once (ui/box.js).
  rest() { this.letGo(); this.gone = null; this.steps.set(WORKED); this.worked = false; this.cloth.visible = this.lining.visible = this.stuff.visible = true; for (const g of [this.lining, this.stuff]) follows(g, null, 0); for (const o of this.lining.children) { o.visible = true; o.position.z = 0.05; } this.canvas.style.transform = ''; }
  letGo() { this.held?.end(); this.held = null; for (const it of [...this.items.values(), ...(this.fixed || [])]) this.free(it); }
  free(it) { it.grip?.end(); it.grip = null; for (const a of it.arms || []) { a.grip?.end(); a.o.visible = true; } it.arms = null; }
  // Everything in it as it is in this pose.
  work(k) {
    const back = this.steps.down, far = this.afar, form = k > RAISED ? null : back ? (far ? carriedBack : pressedDown)(k) : (far ? carried : raised)(k), foot = -this.shape.height, whole_ = k >= WORKED;
    this.cloth.visible = k > 0 && form !== undefined; if (form) { if (!this.held) { this.cloth.updateMatrixWorld(true); this.held = Grip.on(this.cloth, { land: 'menu', ground: BENCH, seed: 0.4, size: HAND }); } this.held?.pose({ ...form, hold: form.hold * GRIPPED }); } else { this.held?.end(); this.held = null; }
    this.canvas.style.transform = far && form?.off ? `translate(${far.x * form.off}px, ${far.y * form.off}px)` : ''; for (const g of [this.lining, this.stuff]) { follows(g, k > LINED - 1 ? form : null, foot); g.visible = k >= (back ? FLAT[0][0] : LINED); }
    for (const o of this.lining.children) { const p = whole_ ? null : back ? { y: CLOSING[k > FLAT[0][0] ? 0 : 1] } : rise((k - LINED - o.userData.late) / FPS, false); o.visible = !p || p.y > -1; o.position.z = 0.05 + (p ? Math.max(-1, p.y) * DEEP : 0); }
  }
  // And one of the things: how wide and how thick it is, if it is not being formed by itself.
  formOf(it, k, t) {
    const n = it.born > t - 1 && k >= WORKED ? Math.floor((t - it.born) * FPS + 1e-6) : k - it.from, back = this.steps.down; if (it.hint) { const p = k >= WORKED ? null : back ? { y: CLOSING[k > FLAT[0][0] ? 0 : 1] } : rise((n + 1) / FPS, false); it.g.visible = !p || p.y > -1; return { z: p ? Math.max(-1, p.y) * DEEP * 1.3 : 0 }; }
    if (back && !it.grip) { const f = FLAT.find(([to]) => k <= to); it.g.visible = k >= FLAT[0][0]; return f ? { thick: f[1], wide: f[2] } : {}; }
    const way = it.hero ? null : it.way ||= wayOf(it.deep * 1.6, Math.min(it.box.w, it.box.h)), form = it.hero ? outOf(pinched(n, 2), n) : outOf(made(way, n), n); it.g.visible = form !== undefined; if (!form) { it.grip?.end(); it.grip = null; this.armed(it, n); return {}; }
    if (!it.b.children.length) return {}; it.grip ||= Grip.on(it.b, { land: 'menu', seed: it.phase, ground: it.hero ? LINING : POCKET, ...(!it.hero && { frame: FACING }) }); if (it.hero) it.arms ||= it.grip?.held.filter((h) => h.was).map(({ o }) => ({ o, grip: null })); it.grip?.pose(form); if (it.hero) { for (const e of it.grip?.eyes || []) e.o.visible = e.was && form.raw < 0.3; this.armed(it, n); } return {};
  }
  // What the hero holds is made for the hand once there is a hand to hold it.
  armed(it, n) { for (const a of it.arms || []) { const form = made('pressed', n - ARMED); a.o.visible = form !== undefined; if (form) { a.grip ||= Grip.on(a.o, { land: 'menu' }); a.grip?.pose(form); } else { a.grip?.end(); a.grip = null; } } if (n < 0 || n >= ARMED + makes('pressed')) it.arms = null; }
  // The cloth and its pockets, for this size of sack.
  lay() {
    const size = `${this.cols}x${this.rows}`; if (size === this.size) return; this.size = size;
    const put = (m) => { if (this.size !== size) return; this.held?.end(); this.held = null; this.cloth.clear(); this.cloth.add(m.clone()); this.dirty = true; }, m = shelf.get({ kind: 'prop', name: 'sack', cols: this.cols, rows: this.rows }, put); if (m) put(m);
    const tiles = (m) => {
      if (this.size !== size) return; this.lining.clear();
      const tile = (area, x, y, w = 1, h = 1) => { const o = m.clone(); o.position.set(this.shape.left + x + w / 2, -this.shape[area] - y - h / 2, 0.05); o.scale.set(w - (w > 1 ? 0.03 : 0), h > 1 ? h - 0.03 : 1, 1); if (w === h) o.rotation.z = ((x * 5 + y * 3) & 3) * Math.PI / 2; o.userData.late = this.lateAt({ y }, area); this.lining.add(o); };
      for (let y = 0; y < this.rows; y++) for (let x = 0; x < this.cols; x++) tile('grid', x, y);
      for (const id of Object.keys(SLOTS)) { const b = slotBox(id, this.cols); tile('hero', b.x, b.y, b.w, b.h); }
      this.dirty = true;
    }, t = shelf.get({ kind: 'prop', name: 'pocket' }, tiles); if (t) tiles(t);
  }
  home(it) { it.x = this.shape.left + it.box.x + it.box.w / 2; it.y = -this.shape[it.area] - it.box.y - it.box.h / 2; }
  // Hang a model in its pocket: turned to be seen, and as big as its pocket allows.
  wear(it, model, thing) {
    if (it.hero) this.stood = { name: thing.name, model }; const o = tint(model.clone(), thing.tint), turn = new THREE.Group(), { flat, yaw = 0 } = model.userData, up = it.box.h >= it.box.w;
    if (thing.kind === 'object') { o.rotation.y = flat ? Math.PI - yaw : 0; turn.rotation.x = flat ? Math.PI / 2 - 0.12 : 0.5; if (flat && !yaw) o.rotation.y = 0; if (flat && !up) turn.rotation.order = 'ZXY', turn.rotation.z = -Math.PI / 2; }
    else if (it.hero) turn.rotation.x = 0.1; else turn.rotation.x = 0.75;
    turn.add(o); turn.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(turn, true), size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3());
    const s = it.hero ? Math.min((it.box.w - 0.3) / size.x, 4.3 / size.y) : Math.min((it.box.w - 0.2) / size.x, (it.box.h - 0.2) / size.y, 2.6), holder = new THREE.Group();
    holder.add(turn); turn.position.set(-mid.x, it.hero ? -box.min.y : -mid.y, -box.min.z); holder.scale.set(s, s, it.hint ? s * 0.12 : Math.min(s, 1.9)); holder.position.set(0, it.hero ? -2.25 : 0, it.hint ? 0.02 : 0.08);
    if (it.hint) holder.traverse((m) => { if (m.isMesh) { m.material = this.pressed; m.castShadow = false; } });
    if (it.hero) arm(o, (slot) => it.holds.get(slot)?.thing, it.whole, () => { this.dirty = true; });
    this.free(it); it.deep = (box.max.z - box.min.z) * s; it.way = null; it.b.clear(); it.b.add(holder);
  }

  start() { this.showing = true; if (this.on) return; const turn = this.on = {}; this.last = performance.now(); const loop = (now) => { if (this.on !== turn) return; this.time += Math.min(1, (now - this.last) / 1000); this.last = now; this.tick(); if (this.quiet && !this.dirty && !this.drag && !this.steps.busy && this.time >= this.until) this.on = false; else requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
  stop() { this.showing = this.on = false; }
  // Something in it moves for so many seconds, or has to be drawn again.
  stir(s) { this.until = Math.max(this.until, this.time + s); this.dirty = true; }
  // Nothing in it moves but what somebody moves, so it is drawn only then.
  get quiet() { return this.still || this.worked; }
  get dirty() { return this.stale; }
  set dirty(on) { this.stale = on; if (on && this.quiet && this.showing && !this.on) this.start(); }
  get hover() { return this.hot; }
  set hover(key) { if (key === this.hot) return; this.hot = key; this.touched = this.time; if (this.quiet) this.stir(0.4); }
  // The item follows the pointer, a little above the sack.
  carry(key, px, py) { this.drag = key ? { key, x: (px - this.from.x - this.cx) / this.unit, y: (this.top + this.from.y - py) / this.unit } : null; this.dirty = true; }
  cheer() { this.glad = this.time; if (this.quiet) this.stir(0.8); }
  // How far what is pointed at is turned just then.
  wag(t) { return this.quiet ? [0.1, -0.07, 0.03][Math.max(0, Math.floor((t - this.touched) * FPS))] ?? 0 : Math.sin(t * 8) * 0.09; }
  // Something that has just come in lands with a bounce.
  pop(key) { const it = this.items.get(key); if (it && !calm.matches) { it.born = this.time; this.stir(1); } }

  tick() {
    const frame = Math.floor(this.time * FPS); if (frame === this.frame && !this.dirty) return; this.frame = frame; this.dirty = false; const t = frame / FPS;
    const open = t - (this.opened ?? -9), { worked } = this, k = this.steps.at(this.time);
    if (worked) { if (!k && this.gone) { const f = this.gone; this.gone = null; this.letGo(); this.stop(); f(); return; } this.work(k); if (this.filled && k >= FILLED + 3) { const f = this.filled; this.filled = null; f(); } } else { squash(this.root, open < 0.09 ? 0.86 : open < 0.17 ? 1.07 : open < 0.26 ? 0.97 : 1); this.swing?.(open); }
    for (const it of [...this.items.values(), ...this.fixed]) {
      const age = t - it.born, held = this.drag?.key === it.key && it.key, hot = this.hover === it.key && it.key, still = calm.matches;
      let z = 0.1, s = worked ? 1 : age < 0 ? 0.001 : age < 0.09 ? 0.6 : age < 0.18 ? 1.18 : 1, r = 0; const f = worked ? this.formOf(it, k, t) : null;
      if (held) { z = 1.7; s = 1.15; r = still || worked ? 0 : Math.sin(t * 9) * 0.07; } else if (hot) { z = 0.3; s *= 1.1; r = still ? 0 : this.wag(t); } if (it.up) { z += 0.35; s *= 1.08; }
      it.g.position.set(held ? this.drag.x : it.x, held ? this.drag.y : it.y, z); it.g.rotation.z = r + (it.lean || 0); it.g.scale.set(s * (f?.wide ?? 1), s * (f?.wide ?? 1), s * (f?.thick ?? 1)); if (f?.z) it.g.position.z += f.z;
      if (it.hero && !still) { const j = t - (this.glad ?? -9), h = j >= 0 && j < 0.7 ? hop(j, 0.7, 0.5) : { y: 0, s: this.quiet ? 1 : 1 + 0.02 * Math.sin(t * 3) }; it.g.position.y += h.y; squash(it.b, h.s); it.b.rotation.y = this.quiet ? 0 : Math.sin(t * 0.8) * 0.22; }
    }
    this.renderer.render(this.scene, this.camera);
  }
}
