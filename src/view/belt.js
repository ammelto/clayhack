// Draws the belt in clay, on a see-through canvas of its own. It only draws: ui/belt.js decides what is on it and hears the clicks. Like the spell book
// it may be open for a whole game, so it is drawn only when something on it moves. Positions are in squares (game/belt.js), y going down.
import * as THREE from 'three';
import { claySet, setupRenderer, squash } from 'claymation/kit';
import { BEHIND, placeOf, ROW, sag } from '../game/belt.js';
import { props } from '../models/registry.js';
import * as shelf from '../models/shelf.js';
import { plaque, wipe } from './plaque.js';
import { FPS } from './stage.js';
import { tint } from './tint.js';

const LIGHT = [0xffe6c6, 2.2, [-2.4, 3.2, 5], 0xe2dcff, 0xb09490, 1.5, 0xffd9a8, 0.5, 1.12], FOV = 13, MAX_PIXELS = 2e6, ROOM = 0.35, DULL = 0x85786c;
const calm = matchMedia('(prefers-reduced-motion: reduce)'), own = new Set(props.map((d) => d.name));
// How the readied things stand in the quiver: [x, z, how much higher than the rest, lean], the first ones first.
const STAND = [[-0.02, 0.35, -0.3, 0.02], [-0.42, -0.1, 0, 0.16], [0.46, -0.05, 0.06, -0.19], [0.08, -0.2, 0.16, 0], [-0.2, 0.22, -0.14, 0.05], [0.24, 0.2, -0.08, -0.08]], THREE_UP = [[0, 0.2, 0.12, 0.02], [-0.4, 0, 0, 0.2], [0.4, 0, 0, -0.2]];
// How tall a thing is on its tongue of leather and in the quiver, where its middle is in there, and whether it stands with the handle up.
const SHOWS = [[/arrow|^ya$/, 1.95, 2.85, -0.35], [/bolt/, 1.8, 2, -0.1], [/dart/, 1.75, 1.9, -0.1], [/shuriken/, 0.95, 0.95, 0.2], [/boomerang/, 1.75, 1.75, 0], [/dagger|knife|athame|stiletto|scalpel/, 1.85, 1.9, -0.1, true], [/spear|javelin|trident/, 1.95, 3.7, -0.45]], OTHER = [null, 1.8, 1.5, 0.1];
const showing = (name) => SHOWS.find(([re]) => re.test(name)) || OTHER, isStone = (t) => /^(gem|rock)$/.test(t.cls);

// One thing, standing up with its middle at 0, no taller or wider than it is told. Things of the game lie flat with the point away from us: see SackView.wear().
export async function hang(thing, tall, wide, hilt, dull) {
  const shot = own.has(`shot-${thing.name}`), m = await shelf.want(shot ? { kind: 'prop', name: `shot-${thing.name}` } : thing), in_ = m.clone(), o = new THREE.Group(), hold = new THREE.Group(), { flat, yaw = 0 } = m.userData;
  if (!shot) { in_.rotation.y = flat && yaw ? Math.PI - yaw : 0; o.rotation.x = flat ? Math.PI / 2 : 0.4; } o.add(in_); const turn = new THREE.Group(); turn.add(o); if (hilt) turn.rotation.z = Math.PI;
  tint(in_, dull ? DULL : thing.tint); turn.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(turn, true), size = b.getSize(new THREE.Vector3()), s = Math.min(tall / size.y, wide / size.x);
  turn.position.sub(b.getCenter(new THREE.Vector3())); hold.add(turn); hold.scale.set(s, s, Math.min(s, 1.6)); return hold;
}

export class BeltView {
  constructor() {
    this.canvas = document.createElement('canvas'); this.canvas.className = 'beltview'; this.canvas.setAttribute('aria-hidden', 'true');
    const r = this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true }); r.setClearColor(0, 0);
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(FOV, 1, 1, 300);
    const set = this.set = claySet(this.scene, { light: LIGHT, size: 14, shadowSize: 13 }); set.backdrop.visible = false; setupRenderer(r, set);
    this.root = new THREE.Group(); this.straps = new THREE.Group(); this.things = new THREE.Group(); this.words = new THREE.Group(); this.root.add(this.straps, this.things, this.words); this.scene.add(this.root);
    this.items = new Map(); this.time = 0; this.frame = -1; this.opened = -9; this.until = 0; this.on = false; this.hover = null; this.press = null; this.slid = 0;
  }
  // Have the belt ready before it is wanted.
  static warm() { for (const name of ['belt-buckle', 'belt-quiver', 'belt-tab', 'belt-band', 'belt-pouch', 'belt-else', 'shot-stones', 'spellbook-shut']) shelf.get({ kind: 'prop', name }); for (const name of ['belt-strap', 'belt-sign']) shelf.get({ kind: 'prop', name, cols: 4 }); }

  // s: a shape from game/belt.js, with how many pixels a square is.
  fit(s) {
    const was = this.shape, u = s.unit, W = s.width + ROOM * 2, H = s.height + ROOM * 2, w = Math.round(W * u), h = Math.round(H * u); this.shape = s;
    Object.assign(this.canvas.style, { width: `${w}px`, height: `${h}px`, left: `${-ROOM * u}px`, top: `${-ROOM * u}px` }); this.renderer.setPixelRatio(Math.min(devicePixelRatio, Math.sqrt(MAX_PIXELS / (w * h)))); this.renderer.setSize(w, h, false);
    const x = s.width / 2 - s.left, y = s.top - s.height / 2, d = H / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2)), c = this.camera; c.aspect = w / h; c.position.set(x, y, d); c.lookAt(x, y, 0); c.updateProjectionMatrix(); c.updateMatrixWorld();
    const { key } = this.set, reach = Math.max(s.width, s.height) * 0.62 + 1; key.position.set(x - 14, y + 16, 24); key.target.position.set(x, y, 0); key.target.updateMatrixWorld(); Object.assign(key.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, far: 80 }); key.shadow.camera.updateProjectionMatrix();
    if (!was || was.long !== s.long || was.rows !== s.rows || was.middle !== s.middle || was.slides !== s.slides || was.rolled !== s.rolled) this.lay(); this.wake();
  }
  // The straps, a buckle on each, the pebble that shuts it, and the sign.
  lay() {
    const s = this.shape, still = () => this.shape === s || this.laid === mine, mine = this.laid = {}; this.straps.clear(); this.said = null;
    for (let r = 0; r < s.rows; r++) { this.put(this.straps, { kind: 'prop', name: 'belt-strap', cols: s.long }, still, [0, -r * ROW, 0]); if (r) this.put(this.straps, { kind: 'prop', name: 'belt-buckle' }, still, [0.02, -r * ROW, 0.02]); }
    if (!s.rolled) this.put(this.straps, { kind: 'prop', name: 'belt-sign', cols: s.slides ? 4 : s.cols }, still, [s.middle, -(s.rows - 1) * ROW - 3.05, 0]); const p = this.shut(); this.put(this.straps, { kind: 'prop', name: 'spellbook-shut' }, still, [p.x + p.w / 2, -p.y - p.h / 2, 0.14], p.w / 0.72);
  }
  put(group, spec, still, [x, y, z] = [0, 0, 0], scale = 1) { const add = (m) => { if (!still()) return; const c = m.clone(); c.position.set(x, y, z); c.scale.setScalar(scale); group.add(c); this.wake(); }, m = shelf.get(spec, add); if (m) add(m); }

  // Where something is, in pixels from the top left of the belt. And the places themselves.
  rect({ x, y, w, h }) { const u = this.shape.unit, s = this.shape; return { left: (x + s.left) * u, top: (y + s.top) * u, width: w * u, height: h * u }; }
  place(i) { const s = this.shape, { x, row } = placeOf(i, s.cols); return { x, y: row * ROW - sag(s.strap, x) }; }
  cell(i) { const { x, y } = this.place(i); return { x: x - LOOSE / 2, y: y - 0.42, w: LOOSE, h: 2.95 }; }
  // How far what hangs on the strap has been slid to the left, in squares. It hangs lower in the middle of the strap, as it did before.
  slide(x) { if (x === this.slid) return; this.slid = x; for (const e of this.items.values()) this.seat(e); this.wake(); }
  seat(e) { if (e.i == null) return; const s = this.shape, { x, row } = placeOf(e.i, s.cols), at = x - this.slid; e.g.position.set(at, sag(s.strap, at) - row * ROW, 0.1); e.g.visible = !s.slides || at > BEHIND; }
  quiver() { return { x: 0.62, y: -1.6, w: 1.8, h: 5.75 }; }
  buckle() { return { x: -0.48, y: -0.64, w: 1.04, h: 1.28 }; }      // the first one, which rolls the belt up and out
  shut() { const s = this.shape; if (s.slides) return { x: s.middle + 2.36, y: 2.9, w: 0.54, h: 0.54 }; const x = s.strap - 0.42; return { x: x - 0.27, y: -sag(s.strap, x) - 0.27, w: 0.54, h: 0.54 }; }

  // readied: a shot or null. rest: [{ key, thing, count, dull }]. fresh: the belt has just been opened.
  show(readied, rest, fresh) {
    if (fresh && !calm.matches) { this.opened = this.time; this.canvas.parentNode.dataset.opening = true; } const was = this.items, quick = calm.matches; this.items = new Map(); let n = 0;
    const add = (id, sig, at, make) => {
      const old = was.get(id), same = old?.sig === sig, e = same ? old : { g: new THREE.Group(), in: new THREE.Group(), sig, at: -9, cheer: old?.cheer ?? -9 }; was.delete(id); this.items.set(id, e); e.i = at.i; if (at.i == null) e.g.position.set(at.x, at.y, at.z); else this.seat(e); e.g.rotation.set(at.lean || 0, 0, at.turn || 0);
      if (!same) { if (old) this.drop(old); e.g.add(e.in); this.things.add(e.g); make(e, () => this.items.get(id) === e); } if (fresh || (!same && !old)) e.born = quick ? -9 : this.time + (fresh ? 0.22 + n * 0.035 : 0); e.born ??= -9; n++; this.until = Math.max(this.until, e.born + 0.4);
    };
    const look = (t) => [t.name, t.cls, t.color, t.tint].join();
    add('quiver', JSON.stringify(readied && [readied.key, look(readied.thing), readied.count]), { x: 1.45, y: -0.12, z: 0.75, lean: 0.16, turn: -0.1 }, (e, still) => this.fill(e, readied, still));
    rest.forEach((s, i) => add(s.key, JSON.stringify([look(s.thing), s.count, s.dull]), { i, turn: Math.sin(i * 2.3) * 0.025 }, (e, still) => this.tab(e, s, still)));
    add('buckle', 'buckle', { x: 0.02, y: 0, z: 0.02 }, (e, still) => this.put(e.in, { kind: 'prop', name: 'belt-buckle' }, still));
    if (!this.shape.rolled) add('else', 'else', { i: rest.length }, (e, still) => this.put(e.g, { kind: 'prop', name: 'belt-else' }, still));
    for (const e of was.values()) this.drop(e); this.until = Math.max(this.until, this.opened + 0.6); this.wake();
  }
  drop(e) { wipe(e.g); e.g.removeFromParent(); }
  slip(g, n, x, y, z, w, h, size) { const p = plaque([{ text: String(n), head: true }], w, h, { size, paper: '#f6ead0', align: 'center', middle: true }); p.position.set(x, y, z); g.add(p); }
  hold(e, thing, still, { tall, wide, hilt, dull }, [x, y, z], turn = 0) { hang(thing, tall, wide, hilt, dull).then((o) => { if (!still()) return; o.position.set(x, y, z); o.rotation.z = turn; o.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); e.in.add(o); this.wake(); }); }
  // The quiver, with as many in it as there are, up to what fits.
  fill(e, s, still) {
    this.put(e.g, { kind: 'prop', name: 'belt-quiver' }, still); if (!s) return; const { thing: t } = s;
    if (isStone(t)) this.put(e.in, { kind: 'prop', name: 'shot-stones' }, still, [0, 0.12, 0.1], 1.2);
    else { const [re, , tall, y, hilt] = showing(t.name), stand = re && /arrow|bolt|dart/.test(re.source) ? STAND : THREE_UP; for (const [x, z, up, lean] of stand.slice(0, s.count)) this.hold(e, t, still, { tall, wide: 1.3, hilt }, [x, y + up, z], lean); }
    if (s.count > 1) this.slip(e.g, s.count, 0.02, -2.62, 0.78, 0.78, 0.5, 0.44);
  }
  tab(e, s, still) {
    const { thing: t, count, dull } = s;
    if (isStone(t)) { const g = new THREE.Group(); g.scale.setScalar(0.62); e.g.add(g); this.put(g, { kind: 'prop', name: 'belt-pouch' }, still, [0, -0.35, 0]); const o = new THREE.Group(); o.scale.setScalar(0.62); e.in.add(o); shelf.want({ kind: 'prop', name: 'shot-stones' }).then((m) => { if (!still()) return; const c = m.clone(); if (dull) tint(c, DULL); c.position.set(0, -0.77, 0.22); o.add(c); this.wake(); }); this.slip(e.g, count, 0, -1.42, 0.52, 0.54, 0.36, 0.32); return; }
    const [re, tall, , , hilt] = showing(t.name); this.put(e.g, { kind: 'prop', name: 'belt-tab' }, still); this.hold(e, t, still, { tall, wide: 0.86, hilt, dull }, [0, -0.98, 0.3]);
    if (!/shuriken/.test(re?.source)) this.put(e.g, { kind: 'prop', name: 'belt-band' }, still, [0, hilt ? -1.35 : -1, 0.06]); if (count > 1) this.slip(e.g, count, 0, -2.14, 0.22, 0.56, 0.4, 0.34);
  }
  // What is cut into the sign.
  say(lines) {
    const s = this.shape; if (s.rolled) lines = []; const key = JSON.stringify(lines); if (key === this.said) return; this.said = key; wipe(this.words); this.words.clear();
    if (lines.length) { const p = plaque(lines, 5.2, 0.98, { size: 0.42, align: 'center', middle: true, bold: true }); p.position.set(s.middle, -(s.rows - 1) * ROW - 3.57, 0.17); this.words.add(p); } this.wake();
  }
  point(id) { if (id === this.hover) return; this.hover = id; const e = this.items.get(id); if (e) e.at = this.time; this.stir(0.4); }
  push(id) { this.press = id; this.stir(0.1); }
  cheer(id) { const e = this.items.get(id); if (e && !calm.matches) { e.cheer = this.time; this.stir(0.6); } }

  stir(s) { this.until = Math.max(this.until, this.time + s); this.wake(); }
  wake() { this.dirty = true; if (this.on || !this.showing) return; this.on = true; this.last = performance.now(); const loop = (now) => { if (!this.on) return; this.time += Math.min(0.1, (now - this.last) / 1000); this.last = now; this.tick(); if (this.showing && (this.dirty || this.time < this.until)) requestAnimationFrame(loop); else this.on = false; }; requestAnimationFrame(loop); }
  start() { this.showing = true; this.wake(); }
  stop() { this.showing = false; this.on = false; this.hover = this.press = null; }
  tick() {
    const frame = Math.floor(this.time * FPS), last = this.time >= this.until; if (frame === this.frame && !this.dirty && !last) return; this.frame = frame; this.dirty = false; const t = last ? this.time : frame / FPS;
    const open = t - this.opened; if (open >= 0.6) delete this.canvas.parentNode.dataset.opening; squash(this.root, open < 0.09 ? 0.86 : open < 0.17 ? 1.05 : open < 0.26 ? 0.98 : 1);
    for (const [id, e] of this.items) {
      const age = t - e.born, on = this.hover === id, since = t - e.at, gone = t - e.cheer; let s = age < 0 ? 0.001 : age < 0.09 ? 0.6 : age < 0.18 ? 1.12 : 1, z = 0, y = 0, r = 0;
      if (on) { z = 0.12; y = id === 'quiver' ? 0.12 : 0; if (!calm.matches && since < 0.3) r = [0.07, -0.05, 0.02][Math.floor(since * FPS)] ?? 0; }      // one twitch, and then it is still
      if (this.press === id) { z = 0; y = -0.08; } if (gone >= 0 && gone < 0.5) { const p = gone / 0.5; y += Math.sin(p * Math.PI) * 0.45; z += Math.sin(p * Math.PI) * 0.5; }      // out it comes
      e.in.position.set(0, y, z); e.in.rotation.z = r; if (id === 'quiver') e.in.scale.setScalar(s); else e.g.scale.setScalar(s); if (id === 'else') e.g.rotation.z = r;
    }
    this.renderer.render(this.scene, this.camera);
  }
}
const LOOSE = 1.14;      // how wide the place of one thing is, for a click
