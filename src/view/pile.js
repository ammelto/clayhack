// The things that lie under the hero, spread out on their square for as long as the player looks at them. It is the dungeon itself: the lump of things
// comes apart, the hero steps to the far edge, and the camera leans in over them. From inside, the hero looks down at their feet, and the things lie
// the way the hero is turned. It only draws: ui/pile.js decides what is wanted and hears the clicks.
import * as THREE from 'three';
import { HERO } from '../protocol.js';
import { spread } from '../game/pile.js';
import * as shelf from '../models/shelf.js';
import { fold, plaque, wipe } from './plaque.js';
import { FPS } from './stage.js';
import { tint } from './tint.js';

const LEAN = 0.42, APART = 0.034, HOP = 0.3, GONE = 0.34, LENS = { focus: 0.5, band: 0.6, blur: 0.5, vignette: 0.42 }, FACE = 0.6;      // FACE: how much of its place a thing takes up, above its name
const PLAIN = /^S_(room|darkroom|corr|litcorr|engroom|engrcorr)$/, NARROW = 700;      // squares with nothing on them to write over
const ease = (p) => p * p * (3 - 2 * p), size = new THREE.Vector3(), mid = new THREE.Vector3(), P = new THREE.Vector3(), EYE = new THREE.Vector3(), TO = new THREE.Vector3(), Q = new THREE.Quaternion();
// What a thing is called on the floor: without what goes without saying, for there is little room.
export const short = (text) => text.replace(/ \((for sale|unpaid|no charge|contents|\d+ aum)[^)]*\)/g, '').replace(/^(an?|the) /i, '').replace(/\buncursed /, '');

export class PileView {
  constructor(stage, terrain, actors) { this.stage = stage; this.terrain = terrain; this.actors = actors; this.group = null; this.items = new Map(); this.k = 0; this.to = 0; this.cam = new THREE.PerspectiveCamera(); this.tick = (t) => this.pose(t); stage.onPose.push(this.tick); }
  get on() { return this.to === 1; }

  // items: from NetHack's list. at: the hero's square.
  open(items, at) {
    this.end(); const s = this.stage, first = s.first, sym = this.terrain.known.get(at.y * 80 + at.x)?.terrain.sym || ''; this.at = at; this.first = first; this.yaw = first ? s.yawGoal : 0;
    const turned = 1 / (Math.abs(Math.cos(this.yaw)) + Math.abs(Math.sin(this.yaw))), fit = this.fit = sym === 'S_altar' ? 0.78 : first ? turned : 1; this.lift = (first && /stair|ladder/.test(sym) ? this.top(at) : this.terrain.height(at.x, at.y)) + 0.015;
    this.narrow = innerWidth <= NARROW; const { cells } = this.plan = spread(items.length, { narrow: this.narrow }); this.named = items.length <= (this.narrow ? 4 : 8) && PLAIN.test(sym) && !this.terrain.squares.get(at.y * 80 + at.x)?.cut;
    const g = this.group = new THREE.Group(); g.position.set(at.x, this.lift, at.y); g.rotation.y = -this.yaw; g.scale.setScalar(fit); s.scene.add(g); this.slip = first ? -0.15 : 0; this.items = new Map(); this.since = null; this.to = 1; this.gone = null;
    items.forEach((it, i) => {
      const c = cells[i], o = new THREE.Group(), e = { it, o, c, up: 0, at: i * APART }; o.visible = false; g.add(o); this.items.set(it.index, e);
      const dress = (m) => { if (this.group !== g) return; this.wear(e, m, it.thing); s.dirty = true; }, m = it.thing && shelf.get(it.thing.kind === 'object' ? { kind: 'object', name: it.thing.name, cls: it.thing.cls, color: it.thing.color } : it.thing, dress); if (m) dress(m);
      if (this.named) { const w = c.w * 0.96, h = c.d * (1 - FACE), p = e.name = plaque(fold(short(it.text), Math.max(9, Math.round(w * 38))).slice(0, 3), w, h, { size: 0.048, align: 'center', bold: true, middle: true, ink: '#3a211c' }); p.rotation.x = -Math.PI / 2; p.position.set(c.x, 0.012, c.z + this.slip + c.d / 2 - h / 2); p.renderOrder = 2; p.visible = false; g.add(p); }
    });
    this.terrain.bare(at.x, at.y, true); const me = this.actors.all.get(HERO); if (me && !first) me.facing = 0; s.shot = this; s.lens.set(LENS); s.dirty = true;
  }
  // Stairs go up away from whoever looks at the map. The hero may look at them from any side, so then things lie as high as the top step.
  top(at) { const box = new THREE.Box3(), have = this.terrain.squares.get(at.y * 80 + at.x); for (const o of have?.props || []) if (!have.loose.includes(o)) box.expandByObject(o); return box.isEmpty() ? 0 : Math.min(0.9, box.max.y); }
  // As large as its place allows, whichever way round that is. Long things may lie across it.
  wear(e, model, thing) {
    const o = tint(model.clone(), thing.tint), turn = new THREE.Group(), { flat, yaw = 0 } = model.userData, room = [e.c.w * 0.9, e.c.d * (this.named ? FACE : 0.92)]; turn.add(o); let best = null;
    for (const a of flat ? [0.35, 0.8, 1.2, Math.PI / 2] : [0.25]) { turn.rotation.y = a - (flat ? yaw : 0); turn.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(turn, true); b.getSize(size); const s = Math.min(room[0] / size.x, room[1] / (size.z + size.y * (this.first ? 0.3 : 0.35)), 0.62); if (!best || s > best.s) best = { s, a: turn.rotation.y, x: b.getCenter(mid).x, z: mid.z, low: b.min.y }; }
    turn.rotation.y = best.a; turn.position.set(-best.x * best.s, -best.low * best.s, -best.z * best.s); turn.scale.setScalar(best.s); e.o.clear(); e.o.add(turn); e.o.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  }
  // Where a place is in the window once the camera is there, as a box.
  rect(i) {
    const e = this.items.get(i), c = this.goal(this.cam, this.stage.camera), b = this.stage.renderer.domElement.getBoundingClientRect(), xs = [], ys = []; c.updateMatrixWorld(); this.group.updateMatrixWorld();
    for (const x of [-0.5, 0.5]) for (const [z, y] of [[-0.5, 0], [-0.45, 0.1], [0.5, 0]]) { P.set(e.c.x + x * e.c.w, y, e.c.z + this.slip + z * e.c.d).applyMatrix4(this.group.matrixWorld).project(c); xs.push(b.left + (P.x + 1) / 2 * b.width); ys.push(b.top + (1 - P.y) / 2 * b.height); }
    const left = Math.min(...xs), top = Math.min(...ys); return { left, top, width: Math.max(...xs) - left, height: Math.max(...ys) - top };
  }
  hover(i) { this.over = i; this.stage.dirty = true; }
  want(i, on) { const e = this.items.get(i); if (e) e.up = on ? 1 : 0; }

  // taken: the places in the list of what goes along with the hero. The rest is a lump again.
  close(taken = []) {
    if (!this.group || !this.to) return; this.to = 0; this.gone = this.now; const go = new Set(taken); for (const [i, e] of this.items) { e.goes = go.has(i); if (!e.goes) e.o.visible = false; if (e.name) e.name.visible = false; }
    this.terrain.bare(this.at.x, this.at.y, false); this.stage.lens.set(this.stage.rig.lens); this.stage.dirty = true;
  }
  end() { if (!this.group) return; if (this.to) this.close(); wipe(this.group); this.stage.scene.remove(this.group); this.group = null; this.items = new Map(); }

  // The clock and the camera belong to the stage: see stage.shot. The camera is smooth, and what it looks at moves a pose at a time.
  step(dt) {
    const was = this.k, d = this.stage.calm ? 1 : dt / LEAN; this.k = this.to ? Math.min(1, was + d) : Math.max(0, was - d); if (this.to && this.first !== this.stage.first) this.end();
    if (!this.k && !this.to) { this.end(); if (this.stage.shot === this) this.stage.shot = null; return true; } return this.k !== was;
  }
  goal(c, from) {
    c.fov = from.fov; c.aspect = from.aspect; c.near = from.near; c.far = from.far; c.updateProjectionMatrix(); const { x, y } = this.at, up = this.lift, half = Math.tan(THREE.MathUtils.degToRad(c.fov / 2)), f = this.fit;
    if (this.first) { const back = 0.4, high = Math.max(1.2, (0.62 * f) / (half * c.aspect)), sx = Math.sin(this.yaw), sz = -Math.cos(this.yaw); c.position.set(x - sx * back, up + high, y - sz * back); c.up.set(0, 1, 0); c.lookAt(x - sx * 0.1, up, y - sz * 0.1); return c; }
    const far = Math.max(1.75 / (2 * half), 1.12 / (2 * half * c.aspect)), a = 1.08; c.up.set(0, 1, 0); c.position.set(x, up + Math.sin(a) * far, y + 0.16 + Math.cos(a) * far); c.lookAt(x, up, y + 0.16); return c;
  }
  place(camera) { if (!this.at) return; const k = ease(this.k); EYE.copy(camera.position); Q.copy(camera.quaternion); this.goal(this.cam, camera); camera.position.lerpVectors(EYE, TO.copy(this.cam.position), k); camera.quaternion.slerpQuaternions(Q, this.cam.quaternion, k); }

  pose(now) {
    this.now = now; if (!this.group) return; this.since ??= now; const t = now - this.since, still = this.stage.calm;
    for (const [i, e] of this.items) {
      const z = e.c.z + this.slip - (this.named ? (e.c.d * (1 - FACE)) / 2 : 0), p = still ? 1 : Math.min(1, Math.max(0, (t - e.at) / HOP));
      if (!this.to) { if (!e.goes) continue; const q = Math.min(1, (now - this.gone) / GONE); e.o.visible = q < 1 && !still; e.o.position.set(e.c.x * (1 - q), 0.08 + 0.5 * Math.sin(q * 2.2), z + (this.first ? 0.45 - z : -0.42 - z) * q); e.o.scale.setScalar(Math.max(0.05, 1 - q * 0.75)); continue; }
      e.o.visible = p > 0; if (e.name) e.name.visible = p >= 1;
      const high = e.up ? 0.085 : this.over === i ? 0.03 : 0, was = e.high || 0; e.high = still ? high : was + Math.max(-0.05, Math.min(0.05, high - was));      // up and down in a pose or two, and then it is still
      e.o.position.set(e.c.x * p, 0.22 * 4 * p * (1 - p) + e.high, -0.05 + (z + 0.05) * p); const s = p < 1 ? 0.7 + 0.3 * p : t - e.at < HOP + 1.5 / FPS && !still ? 0.92 : e.up ? 1.1 : 1; e.o.scale.set(s, p >= 1 && s < 1 ? 0.8 : s, s);
    }
  }
}
