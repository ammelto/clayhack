// The title: yesterday's work on the rack of the clay class (classroom.js), drying, with the name of the game over all the heroes there are to be. When it is time to choose who
// to be, the camera comes nearer and goes along the boards from one to the next. They are clay here, and stand still: they come alive when they are played. It is early in the morning (game/clock.js),
// and the class is coming in. The people themselves are never seen: only their shadows on the wall (shadows.js), as they walk past the window and get ready for the day. Nobody touches anything on the rack yet.
// The room stands off to the side of the dungeon, on the stage of the game (stage.js), which lends its camera and its lamps (`shot`).
import * as THREE from 'three';
import { clay } from 'claymation/kit';
import { ROLES } from '../game/roles.js';
import { OPENING } from '../game/clock.js';
import { RAWS, setClock } from '../models/props/classroom.js';
import * as shelf from '../models/shelf.js';
import { Room } from './room.js';
import { STILL, narrowOf } from './arrivals.js';
import { RACK, classOf, seatOf } from './classroom.js';
import { daylight, paned } from './daylight.js';
import { Shadows } from './shadows.js';
import { tint } from './tint.js';

const X = -160, SIGN = [...'CLAYHACK'], COLORS = [1, 9, 11, 10, 6, 12, 5, 13], LETTER = 1.62;
// The way to the sun, which is low and comes in at a window behind the camera, on the left. FAR: how far off its lamp is. SPREAD: how much softer a shadow gets for each step from what throws it.
const SUN = [-1.1, 0.42, 1], FAR = 46, REACH = 120, SPREAD = 0.0095;
const LENS = Math.tan(THREE.MathUtils.degToRad(15)), DAY = 0xd9cbbd, SOFT = { focus: 0.5, band: 0.42, blur: 1.1, vignette: 0.16 };
const degrees = (lens) => THREE.MathUtils.radToDeg(2 * Math.atan(lens));
const ease = (t) => t * t * t * (t * (6 * t - 15) + 10), mix = (a, b, t) => a + (b - a) * t;

export class TitleSet {
  constructor(stage) {
    Object.assign(this, { stage, on: false, seat: null, low: false, dry: true, since: null, heroes: ROLES.map(() => ({ o: null })), lit: new THREE.Vector3(), mid: new THREE.Vector3() });
    this.root = new THREE.Group(); this.root.position.x = X; this.root.visible = false; stage.scene.add(this.root); this.set = new Room(() => { stage.dirty = true; }); this.root.add(this.set.g); this.set.u.uHome.value.makeTranslation(-X, 0, 0); this.shadows = new Shadows(this.root, SUN); this.sun = new THREE.Vector3(...SUN).normalize();
    stage.onPose.push((t) => { if (this.on) this.pose(t); });      // dry: see stage.js
  }
  // Put everything where it belongs, once. The rack comes first, since that is what is looked at first.
  // room, y: for whoever wants the class otherwise, and the board with the name on it somewhere else (scripts/title-art.js).
  furnish(room = classOf(), y = RACK.boards[RACK.sign]) {
    if (this.set.room) return; const z = RACK.z;
    SIGN.forEach((letter, i) => this.put({ kind: 'sign', letter, color: COLORS[i] }, (o) => { o.position.x = -(o.userData.left + o.userData.width / 2); const g = this.stand(o, (i - 3.5) * 1.8, y, z + 0.25, 0, LETTER); g.rotation.z = Math.sin(i * 2.3) * 0.045; }));
    this.set.raise(paned(room, daylight(OPENING).pane), (o, t) => {
      if (t.name === 'class-clock') setClock(o, OPENING);
      if (t.raw) tint(o, RAWS[Math.abs(Math.round(t.x * 7 + t.z)) % RAWS.length]);
      if (t.hero !== undefined) { const h = Object.assign(this.heroes[t.hero], { o, x: t.x, y: t.y, z: t.z, size: t.size }); if (h.kin) this.remake(t.hero, t.creature, h.kin); }
    });
  }
  stand(o, x, y, z, turn, size) { const g = new THREE.Group(); g.add(o); g.position.set(x, y, z); g.rotation.y = turn; g.scale.setScalar(size); this.root.add(g); return g; }
  async put(spec, place) { place((await shelf.want(spec)).clone()); this.stage.dirty = true; }

  // ---- what is looked at ----
  show() { const cold = !this.on; this.open(); if (cold || this.seat !== null) this.go(null, cold); this.stage.aside(0); this.stage.stale = true; }
  // One hero, close by. Straight there when nothing was being looked at before.
  // who: their race, gender and alignment. The figure on the board is changed for one like that, as soon as there is one, and keeps the place.
  choose(name, who) { const n = ROLES.findIndex((r) => r.model === name); if (n < 0) return; const cold = !this.on; this.open(); if (this.seat !== n) this.go(n, cold); if (who) this.remake(n, name, who); }
  async remake(n, name, kin) {
    const h = this.heroes[n]; h.kin = kin; const m = (this.wanted = shelf.want({ kind: 'creature', name, letter: '@', color: 7, level: 1, kin })), now = (await m).clone(); if (this.wanted !== m || !h.o) return;
    now.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); now.position.copy(h.o.position); now.rotation.copy(h.o.rotation); now.scale.multiplyScalar(h.size ?? 1); h.o.parent.add(now); h.o.removeFromParent(); const at = this.set.things.find((t) => t[0] === h.o); if (at) at[0] = now; h.o = now; this.stage.dirty = true;
  }
  open() { if (this.on) return; this.on = true; this.since = null; this.furnish(); this.root.visible = true; const s = this.stage; s.shot = this; s.lens.set(SOFT); s.stale = true; }
  hide() {
    if (!this.on) return; this.on = false; this.root.visible = false; this.seat = null; const s = this.stage, { key } = s.set, cam = key.shadow.camera; this.soften(0);
    s.camera.fov = degrees(LENS); s.camera.updateProjectionMatrix(); Object.assign(cam, { left: -10, right: 10, top: 10, bottom: -10, far: 84 }); cam.updateProjectionMatrix(); key.shadow.normalBias = 0.02; s.torch.distance = 9; s.shot = null; s.lens.set(s.rig.lens); s.zoom = 1; s.aside(0); s.mood(s.flags || []); s.stale = true;
  }
  // Where the camera looks (x, y, z), from which side (yaw), how steeply (tilt) how far off, and through how wide a lens: for the rack, or for the hero of seat n.
  view(n) {
    const a = this.stage.camera.aspect;
    if (n === null) { const far = Math.max(29, 8.6 / (LENS * a) + 2.5); return { x: 0, y: mix(7.7, 6.9, Math.min(1, (far - 29) / 40)), z: RACK.z, yaw: 0, tilt: 0.075, far, lens: LENS }; }
    // Beside the form there is a tall place, and above it a wide one: then the hero is higher up in the picture, which takes in more, through a wider lens. The camera keeps to the
    // middle, away from the tables.
    const s = seatOf(n), low = this.low, far = low ? 10.4 : Math.max(9.4, 7.6 / Math.max(0.55, a * 0.56)), lens = low ? 0.4 : LENS; return { x: s.x, y: s.y + 0.95 - (low ? 0.56 * far * lens : 0), z: s.z, yaw: -s.x * 0.028, tilt: low ? 0.14 : 0.1, far, lens };
  }
  go(n, now = false) {
    const from = this.at; this.seat = n; const to = this.view(n); if (now || !from || this.stage.calm) { this.trip = null; this.at = to; } else this.trip = { start: { ...from }, n, t: 0, long: Math.min(1.5, 0.5 + 0.06 * Math.hypot(to.x - from.x, to.y - from.y, to.far - from.far)), back: Math.min(2, 0.2 * Math.abs(to.x - from.x)) };
    this.stage.dirty = true;
  }

  // ---- for the stage ----
  step(dt) {
    const p = this.trip; if (!p) return false; p.t = Math.min(1, p.t + dt / p.long); const k = ease(p.t), to = this.view(p.n), out = {}; for (const n of Object.keys(to)) out[n] = mix(p.start[n], to[n], k);
    out.far += p.back * Math.sin(Math.PI * k); this.at = out; if (p.t >= 1) this.trip = null; return true;
  }
  place(c) {
    if (!this.trip) this.at = this.view(this.seat); const { x, y, z, yaw, tilt, far, lens } = this.at, s = this.stage; c.fov = degrees(lens); c.position.set(X + x + Math.sin(yaw) * Math.cos(tilt) * far, y + Math.sin(tilt) * far, z + Math.cos(yaw) * Math.cos(tilt) * far); c.lookAt(X + x, y, z); c.far = Math.max(180, far + 100); c.updateProjectionMatrix(); c.updateMatrixWorld();
    this.mid.set(X + x * 0.8, 0, Math.max(5, z)); this.lit.set(X + x, y, z); s.scene.fog.near = far + 40; s.scene.fog.far = far + 110; this.set.face({ x: c.position.x - X, z: c.position.z });
  }
  // Early in the morning: the sun is low and comes straight in, and there is not much light yet from anywhere else. What it is aimed at is the floor, so most of the shadows it has are for above that: whoever walks past is tall.
  light() {
    const s = this.stage, { key, fill, rim } = s.set, cam = key.shadow.camera, span = this.seat === null || this.trip ? 17 : 12; s.scene.background.set(DAY); s.scene.fog.color.set(DAY); key.color.set(0xffd296); key.intensity = 2.9; fill.color.set(0xe8d3dc); fill.groundColor.set(0xb8907c); fill.intensity = 1.3; rim.color.set(0xffcf98); rim.intensity = 0.35;
    key.position.copy(this.sun).multiplyScalar(FAR); if (cam.right !== span) { Object.assign(cam, { left: -span, right: span, top: span * 1.55, bottom: -span * 0.45, far: REACH }); cam.updateProjectionMatrix(); key.shadow.normalBias = 0.035; } this.soften(SPREAD, span);
    const { x, y, z, yaw } = this.at || this.view(this.seat); s.torch.color.set(0xffe2bc); s.torch.distance = 16; s.torch.position.set(X + x + Math.sin(yaw) * 5, y + 5, z + Math.cos(yaw) * 5); s.torch.intensity = 14;
  }
  // The sun is not a point, so the shadow of somebody who walks by further off is softer than that of a figure on its board. All clay has this in common (claySet in claymation/kit).
  soften(much, span = 1) { (this.sample ||= clay(0)).userData.clay.uClayLamp.value.set((much * REACH) / (2 * span), (much * 28) / (2 * span)); }
  // Twelve times a second. This is the real world, where clay is clay: nothing on the shelves moves by itself, not even to blink. Only in play are they alive. All that moves here are the shadows of the class.
  // In a square or tall picture there is no wall beside the rack, but much of it above: there the shadows are bigger, and heads and shoulders go by over the rack.
  pose(t) { this.since ??= t; const a = this.stage.camera.aspect; this.shadows.show(this.stage.calm ? STILL : t - this.since, Math.max(1, Math.min(1.6, 1 + 1.2 * (1.17 - a))), narrowOf(a)); }
}
