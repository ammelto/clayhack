// Draws the bench in clay (places.js), on a see-through canvas of its own: one sculpture, lit by one lamp, everything on it casting its shadow on the rest. It is made as the belt is
// (view/belt.js): it only draws, index.js hears the clicks, and nothing is drawn while nothing moves.
import * as THREE from 'three';
import { claySet, setupRenderer } from 'claymation/kit';
import * as shelf from '../../models/shelf.js';
import { plaque, wipe } from '../../view/plaque.js';
import { placeOf, STAGES } from '../../models/props/bench.js';
import { LEAN, stageOf } from '../../models/props/quiver.js';
import { FPS } from '../../view/stage.js';
import { TURNED, Turned } from '../../view/work.js';
import { wideOf } from '../../view/strokes.js';
import { CUT, Etching, HEAL, HURRY } from './etch.js';
import { HIDE } from '../../models/props/belt.js';
import { OPEN, SHOWN, WORKED } from './places.js';

const LIGHT = [0xffe6c6, 2.2, [-2.4, 3.2, 5], 0xe2dcff, 0xb09490, 1.5, 0xffd9a8, 0.5, 1.12], FOV = 13, MAX_PIXELS = 1.6e6, ROOM = 0.4, KNEAD = { fire: HIDE.LEATHER, kick: 0xa8704a }, calm = matchMedia('(prefers-reduced-motion: reduce)');
const cut = (text, w, size, o = {}) => plaque([{ text, head: true }], w, size * 1.7, { size, align: 'center', middle: true, bold: true, fine: 240, ...o });

export class BenchView {
  constructor() {
    this.canvas = document.createElement('canvas'); this.canvas.className = 'benchview'; this.canvas.setAttribute('aria-hidden', 'true'); const r = this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true }); r.setClearColor(0, 0);
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(FOV, 1, 1, 300); const set = this.set = claySet(this.scene, { light: LIGHT, size: 14, shadowSize: 13 }); set.backdrop.visible = false; setupRenderer(r, set);
    this.root = new THREE.Group(); this.still = new THREE.Group(); this.things = new THREE.Group(); this.words = new THREE.Group(); this.ails = new THREE.Group(); this.stats = {}; this.loads = {}; this.counts = []; this.root.add(this.still, this.things, this.words, this.ails); this.scene.add(this.root); this.items = new Map(); this.out = new Set(); this.time = 0; this.frame = -1; this.until = 0; this.began = -9; this.dropped = -9; this.said = '';
  }
  put(group, spec, dress) { const now = this.laid, add = (m) => { if (this.laid !== now) return; const c = m.clone(); dress?.(c); group.add(c); this.wake(); }, m = shelf.get(spec, add); if (m) add(m); }
  // p: from places.js. unit: how many pixels a square is. fresh: it has just been opened.
  lay(p, unit, fresh) {
    this.laid = {}; this.p = p; this.unit = unit; const W = p.w + ROOM * 2, H = p.h + ROOM * 2, w = Math.round(W * unit), h = Math.round(H * unit); Object.assign(this.canvas.style, { width: `${w}px`, height: `${h}px`, left: `${-ROOM * unit}px`, top: `${-ROOM * unit}px` }); this.renderer.setPixelRatio(Math.min(devicePixelRatio, Math.sqrt(MAX_PIXELS / (w * h)))); this.renderer.setSize(w, h, false);
    const x = p.w / 2 - p.left, y = p.top - p.h / 2, d = p.flat ? W * 5 : H / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2)), c = this.camera; c.aspect = w / h; c.fov = THREE.MathUtils.radToDeg(2 * Math.atan(H / 2 / d)); c.position.set(x, y, d); c.lookAt(x, y, 0); c.updateProjectionMatrix(); c.updateMatrixWorld();
    const { key } = this.set, reach = Math.max(p.w, p.h) * 0.62 + 1; key.position.set(x - 14, y + 18, 24); key.target.position.set(x, y, 0); key.target.updateMatrixWorld(); Object.assign(key.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, far: 80 }); key.shadow.camera.updateProjectionMatrix();
    for (const e of this.items.values()) { e.work?.end(); e.next?.end(); } for (const g of [this.still, this.things]) { wipe(g); g.clear(); } this.items = new Map(); this.hover = this.press = null; this.etch?.dispose(); this.etch = p.lip ? new Etching(p.lip) : null; if (this.etch) this.root.add(this.etch.mesh); for (const c of this.counts) c.dispose(); this.counts = []; if (fresh && !calm.matches) this.began = this.time;
    for (const s of p.still) { const g = new THREE.Group(); g.position.set(s.x, s.y, s.z); g.scale.setScalar(s.s || 1); this.still.add(g); this.put(g, { kind: 'prop', name: s.prop, cols: s.cols }); }
    for (const s of [...p.parts, { id: 'camera', prop: 'carried-compass', ...p.compass }]) {
      const g = new THREE.Group(), in_ = new THREE.Group(), e = { ...s, g, in: in_, at: -9 }; g.position.set(s.x, s.y, s.z); g.add(in_); this.things.add(g); this.items.set(s.id, e);
      if (s.meter) { e.count = new Etching(s.count); this.counts.push(e.count); e.body = new THREE.Group(); in_.add(e.body, e.count.mesh); this.fill(e, true); } else if (s.count) { e.count = new Etching(s.count); this.counts.push(e.count); e.body = new THREE.Group(); const hung = new THREE.Group(), all = new THREE.Group(); all.position.y = -LEAN.y; all.add(e.body, e.count.mesh); hung.position.y = LEAN.y; hung.rotation.z = LEAN.z; hung.add(all); in_.add(hung); this.mark(e, true); this.both(e); } else if (SHOWN[s.id] || OPEN[s.id]) this.swap(e); else this.put(in_, { kind: 'prop', name: s.prop, cols: s.cols });
    }
    this.astray(this.off); { const { sign: s } = p, g = this.slip = new THREE.Group(); g.position.set(s.x, s.y, s.z); g.scale.setScalar(s.s); this.still.add(g); this.put(g, { kind: 'prop', name: 'kit-slip', cols: s.w / s.s }); }
    this.ail(this.ill || []); const said = this.said; this.said = null; this.say(said || ''); this.stir(1.4);
  }
  // Whether what it opens is open. It shows by its shape: the sack undone, the book open, the arrow back in its quiver.
  opens(id, on) { if (on === this.out.has(id)) return; if (on) this.out.add(id); else this.out.delete(id); const e = this.items.get(id); if (!e) return; if (e.next) this.settled(e); if (e.work) { e.work.go(on, this.time); this.wake(); return; } e.turned = this.time; this.swap(e); this.stir(0.4); }
  // One that is worked from the one into the other (view/work.js) has both of them at hand.
  swap(e) { if (SHOWN[e.id] || WORKED[e.id]) { this.both(e); return; } const name = this.out.has(e.id) ? OPEN[e.id] : e.prop, add = (m) => { if (this.items.get(e.id) !== e || (this.out.has(e.id) ? OPEN[e.id] : e.prop) !== name) return; e.in.clear(); e.in.add(m.clone()); this.wake(); }, m = shelf.get({ kind: 'prop', name }, add); if (m) add(m); }
  both(e) {
    const load = this.loads[e.id] || {}, all = (SHOWN[e.id]?.(load) || [e.prop, OPEN[e.id]].map((name) => ({ name }))).map((spec) => shelf.get({ kind: 'prop', ...spec }, () => this.both(e))), sign = `${load.by || ''}:${load.stage || 0}`;
    if (this.items.get(e.id) !== e || !all.every(Boolean)) return; if (e.work && e.sign === sign) { this.owed(e); return; } if (e.next) this.settled(e);
    const on = this.out.has(e.id), was = e.work, now = was && was.models[was.steps.k > was.steps.last / 2 ? 1 : 0], had = e.holds; was?.end(); e.sign = sign; e.holds = load; const root = e.body || e.in, work = new Turned(root, all, WORKED[e.id]); if (on) work.steps.set(work.steps.last);
    // Another kind of thing: the one that there was is kneaded into it. A sack swells, or goes slack. But one missile more or less in the quiver is only put in or taken out.
    const how = !was ? null : e.id === 'bag' ? { at: WORKED.bag.at } : e.id === 'kick' || (had.by && load.by && had.by !== load.by) ? { knead: KNEAD[e.id] } : null;
    if (how) { e.work = new Turned(root, [now, all[on ? 1 : 0]], how); e.next = work; e.work.at(this.time); e.work.go(true, this.time); } else { e.work = work; if (was) e.taken = this.time; } this.owed(e, how ? TURNED / FPS : 0); this.stir(0.4);
  }
  settled(e) { e.work.end(); e.work = e.next; e.next = null; }
  // How the hero is shod, and how burdened: see SHOWN in places.js.
  shows(id, load) { const was = this.loads[id] || {}; if ((was.by || '') === (load.by || '') && (was.stage || 0) === (load.stage || 0)) return; this.loads[id] = load; const e = this.items.get(id); if (e) this.both(e); }
  // What is readied, and how many: { by, count }, by as in models/props/quiver.js, or null. The number on the quiver closes up and is cut anew, as on the heart. With the last one the slip that it is cut into goes too.
  holds(id, shot) {
    const was = this.loads[id], load = { by: shot?.by || '', stage: stageOf(shot?.count || 0), text: shot?.count ? String(shot.count) : '' }; if (was && was.by === load.by && was.text === load.text) return; this.loads[id] = load; const e = this.items.get(id); if (!e?.body) return;
    if (was?.by && load.by && was.by !== load.by) { e.owes = true; e.count.leave(this.time, HURRY); } else this.mark(e, !was); this.both(e); this.stir(CUT + HEAL); if (load.stage > 1) for (const rows of [1, 2]) shelf.get({ kind: 'prop', name: e.prop, by: load.by, cols: load.stage - 1, rows });      // there will be one less before long
  }
  // The number of another kind is only cut once that kind is there, and the clay lies still again.
  owed(e, late) { if (!e.owes) return; e.owes = false; this.mark(e, false, late); this.stir(CUT + HEAL + late); }
  mark(e, now, late = 0) { const text = this.loads[e.id]?.text; if (!text) { e.count.lose(); return; } e.count.leave(this.time, HURRY); e.count.write(text, 0, now ? this.time - 1 : this.time + HURRY * 0.6 + late); }
  // How much is left of the heart or the star, and the number that is cut into it: { stage, text }. What is lost is bitten out, and what comes back closes up; the number heals over and is cut anew.
  tellOf(id, stat) { const was = this.stats[id]; if (was && was.stage === stat.stage && was.text === stat.text) return; this.stats[id] = stat; const e = this.items.get(id); if (!e) return; if (was) { e.at = this.time; e.hurt = +stat.text < +was.text; } this.fill(e, !was); this.stir(CUT + HEAL); }
  fill(e, now) {
    const s = this.stats[e.id]; if (!s) return; const key = `${s.stage}:${s.stage < STAGES ? s.text.length : 0}`;
    if (e.text !== s.text || e.stage !== key) { const { x, y, k, shaky } = placeOf(e.id, s.stage / STAGES, s.text.length || 1, e.mini), at = `${y}:${k}`; if (e.spot !== at) e.count.lose(); e.spot = at; if (!s.text) e.count.leave(this.time); else if (e.text !== s.text || !e.count.marks.length) e.count.write(s.text, x, now ? this.time - 1 : this.time + HURRY * 0.6, { up: y + 0.15, big: k, shaky }); e.text = s.text; }
    if (e.stage === key) return; e.stage = key; if (!s.stage) { e.body.clear(); this.wake(); return; }
    const add = (m) => { if (e.stage !== key || this.items.get(e.id) !== e) return; e.body.clear(); e.body.add(m.clone()); this.wake(); }, m = shelf.get({ kind: 'prop', name: e.meter, cols: s.stage, ...(s.stage < STAGES && { rows: Math.min(3, s.text.length), ...(e.mini && { by: 'mini' }) }) }, add); if (m) add(m);
  }
  // Once, as when it is hurt.
  beat(id) { const e = this.items.get(id); if (e) { e.at = this.time; e.hurt = true; this.stir(0.4); } }
  // What ails the hero: [{ text, bad }], each on a slip of its own, that stands on the bench for as long as it lasts.
  ail(list) {
    this.ill = list; wipe(this.ails); this.ails.clear(); const { slips } = this.p; let x = slips.x, y = slips.y;
    for (const { text, bad } of list) { const { big } = slips, size = 0.42 * big, w = wideOf(text) * size * 0.7 + 0.34 * big; if (x + w > slips.x + slips.w && x > slips.x) { x = slips.x; y += 0.78 * big; } const o = plaque([{ text, head: true }], w, size * 1.75, { size, align: 'center', middle: true, bold: true, fine: 240, paper: bad ? '#d1503c' : '#f0dcb4', ink: bad ? '#3a0f0a' : '#3f1f14', ...(bad && { rim: '#ffb9a4' }) }); o.position.set(x + w / 2, y, 0.32); this.ails.add(o); x += w + 0.14 * big; }
    this.stir(0.2);
  }
  // The camera has been turned, so there is something to put right.
  astray(on) { this.off = on; const e = this.items.get('camera'); if (e) { e.g.visible = !!on; this.wake(); } }
  // What is cut into the slip. It is only there when there is something to say.
  say(text) {
    if (text === this.said) return; const { sign: s } = this.p, was = this.said; this.said = text; wipe(this.words); this.words.clear(); if (text) { const w = s.w - 0.3, o = cut(text, w, Math.min(s.size, w / (wideOf(text) * 0.7 + 0.2))); o.position.set(s.x, s.y, s.z + 0.2); this.words.add(o); }
    if (!was !== !text) this.dropped = calm.matches ? -9 : this.time; this.stir(0.5);
  }
  // name: what to cut into the clay under it, where there is clay for that.
  point(id, name) { if (id === this.hover) return; this.hover = id; const e = this.items.get(id); if (e) e.at = this.time; if (this.etch) { if (e && !e.rolls && name) this.etch.write(name, e.x, this.time); else this.etch.leave(this.time); } this.stir(this.etch ? CUT + HEAL : 0.4); }
  push(id) { this.press = id; this.stir(0.12); }
  stir(s) { this.until = Math.max(this.until, this.time + s); this.wake(); }
  wake() { this.dirty = true; if (this.on || !this.showing) return; this.on = true; this.last = performance.now(); const loop = (now) => { if (!this.on) return; this.time += Math.min(0.1, (now - this.last) / 1000); this.last = now; this.tick(); if (this.showing && (this.dirty || this.time < this.until || this.working)) requestAnimationFrame(loop); else this.on = false; }; requestAnimationFrame(loop); }
  get working() { for (const e of this.items.values()) if (e.work?.busy) return true; return false; }
  start() { this.showing = true; this.wake(); } stop() { this.showing = this.on = false; }
  tick() {
    const frame = Math.floor(this.time * FPS), last = this.time >= this.until && !this.working; if (frame === this.frame && !this.dirty && !last) return; this.frame = frame; this.dirty = false; const t = last ? this.time : frame / FPS, age = t - this.began;
    for (const [id, e] of this.items) {
      const on = this.hover === id, since = t - e.at, down = this.press === id; let x = e.x, y = e.y, z = e.z, s = e.s, r = e.turn || 0, wide = 1, tall = 1;
      e.work?.at(t); if (e.next && !e.work.busy) { this.settled(e); e.work.at(t); } if (id === 'camera') e.g.visible = !!this.off;
      if (e.rolls) { if (on) z += 0.1; } else if (e.meter) { if (!calm.matches && since < 0.34) [wide, tall] = (e.hurt ? [[1.09, 0.86], [0.95, 1.04], [1.03, 0.97]] : [[0.97, 1.05], [1.04, 0.98], [1, 1]])[Math.floor(since * FPS)] || [1, 1]; if (on) z += 0.08; }
      else { const a = age - 0.03 * e.x; const c = t - (e.turned ?? -9); s *= a < 0 ? 0.001 : a < 0.09 ? 0.7 : a < 0.17 ? 1.08 : 1; if (!calm.matches) s *= c < 0.09 ? 0.86 : c < 0.17 ? 1.1 : 1; const p = t - (e.taken ?? -9); if (!calm.matches && p < 0.17) { [wide, tall] = p < 0.09 ? [1.03, 0.94] : [0.99, 1.02]; y -= (1 - tall) * 2.3 * e.s; } if (on) { z += 0.25; y += 0.22 * e.s; if (!calm.matches && since < 0.3) r += [0.08, -0.05, 0.02][Math.floor(since * FPS)] ?? 0; } if (down) { z -= 0.2; y -= 0.08; wide = 1.05; tall = 0.94; } }
      e.g.position.set(x, y, z); e.g.rotation.z = r; e.in.scale.set(s * wide, s * tall, s);
    }
    const q = t - this.dropped, there = this.said ? q > 0.08 : q < 0.08; this.slip.visible = this.words.visible = there; if (this.etch) this.etch.draw(t, calm.matches);
    for (const c of this.counts) c.draw(t, calm.matches);
    this.renderer.render(this.scene, this.camera);
  }
}
