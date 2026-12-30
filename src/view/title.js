// The title: yesterday's work on the rack of the clay class (classroom.js), drying, with the name of the game on the board above it. When it is time to choose who
// to be, the camera comes away from there and goes to the table where that hero is being made; for another, it goes over to whoever makes that one.
// The room stands off to the side of the dungeon, on the stage of the game (stage.js), which lends its camera and its lamps (`shot`).
import * as THREE from 'three';
import { hop, squash } from 'claymation/kit';
import { ROLES } from '../game/roles.js';
import { eyesOf, fidget } from '../models/bodies/squashed.js';
import { RAWS } from '../models/props/classroom.js';
import * as shelf from '../models/shelf.js';
import { Room } from './room.js';
import { RACK, classOf, seatOf, working } from './classroom.js';
import { FPS } from './stage.js';
import { tint } from './tint.js';

const X = -160, SIGN = [...'CLAYHACK'], COLORS = [1, 9, 11, 10, 6, 12, 5, 13], LETTER = 1.62, HERO = 'valkyrie';
// Who stands on either side of the hero: name, from the middle, turned, size.
const CAST = [['grid bug', -6.5, 0.35, 1.5], ['newt', -4.5, 0.5, 1.5], ['kitten', -2.2, 0.4, 1.45], ['gnome', 2.2, -0.25, 1.5], ['cockatrice', 4.35, -0.45, 1.4], ['floating eye', 6.4, -0.3, 1.35]];
const LENS = Math.tan(THREE.MathUtils.degToRad(15)), DAY = 0xe9dfcc, SOFT = { focus: 0.5, band: 0.42, blur: 1.1, vignette: 0.16 };
const degrees = (lens) => THREE.MathUtils.radToDeg(2 * Math.atan(lens));
const ease = (t) => t * t * t * (t * (6 * t - 15) + 10), mix = (a, b, t) => a + (b - a) * t;

export class TitleSet {
  constructor(stage) {
    Object.assign(this, { stage, on: false, seat: null, low: false, movers: [], people: [], heroes: [], lit: new THREE.Vector3(), mid: new THREE.Vector3(), fires: [] });
    this.root = new THREE.Group(); this.root.position.x = X; this.root.visible = false; stage.scene.add(this.root); this.set = new Room(() => { stage.dirty = true; }); this.root.add(this.set.g); this.set.u.uHome.value.makeTranslation(-X, 0, 0);
    stage.onPose.push((t) => { this.now = t; if (this.on) this.pose(t); });
  }
  // Put everything where it belongs, once. The rack comes first, since that is what is looked at first.
  furnish() {
    if (this.set.room) return; const y = RACK.boards[RACK.sign], z = RACK.z;
    SIGN.forEach((letter, i) => this.put({ kind: 'sign', letter, color: COLORS[i] }, (o) => { o.position.x = -(o.userData.left + o.userData.width / 2); const g = this.stand(o, (i - 3.5) * 1.8, y, z + 0.25, 0, LETTER); g.rotation.z = Math.sin(i * 2.3) * 0.045; this.movers.push({ o: g, at: 2 + i * 0.19, y, every: 16, height: 0.3 }); }));
    this.hero = this.stand(new THREE.Group(), 0, RACK.boards[RACK.cast], z + 0.35, 0.12, 1.75); this.movers.push({ o: this.hero, y: RACK.boards[RACK.cast], idle: 0, size: 1.75 });
    CAST.forEach(([name, x, turn, size], i) => this.put({ kind: 'creature', name, letter: '@', color: 7 }, (o) => { const y = RACK.boards[RACK.cast]; this.movers.push({ o: this.stand(o, x, y, z + (i % 2) * 0.3, turn, size), y, idle: i + 1, size, eyes: eyes(o) }); }));
    this.set.raise(classOf(), (o, t) => {
      if (t.raw) tint(o, RAWS[Math.abs(Math.round(t.x * 7 + t.z)) % RAWS.length]);
      if (t.student !== undefined) this.people.push({ n: t.student, head: o.getObjectByName('head'), eyes: eyes(o), hands: [[-1, o.getObjectByName('hand-left')], [1, o.getObjectByName('hand-right')]] });
      if (t.hero !== undefined) this.heroes[t.hero] = { o, y: t.y, size: t.size, eyes: eyes(o), at: -9 };
    });
  }
  stand(o, x, y, z, turn, size) { const g = new THREE.Group(); g.add(o); g.position.set(x, y, z); g.rotation.y = turn; g.scale.setScalar(size); g.userData.size = size; this.root.add(g); return g; }
  async put(spec, place) { place((await shelf.want(spec)).clone()); this.stage.dirty = true; }
  // Whoever was played last stands in the middle of the rack.
  dress(name) { if (this.dressed === name) return; this.dressed = name; const wear = (m) => { if (this.dressed !== name) return; const o = m.clone(); this.hero.clear(); this.hero.add(o); this.movers.find((v) => v.o === this.hero).eyes = eyes(o); this.stage.dirty = true; }, m = shelf.get({ kind: 'creature', name, letter: '@', color: 7 }, wear); if (m) wear(m); }

  // ---- what is looked at ----
  show(name = HERO) { const cold = !this.on; this.open(); this.dress(name); if (cold || this.seat !== null) this.go(null, cold); this.stage.aside(0); this.stage.stale = true; }
  // One hero, at the table where they are made. Straight there when nothing was being looked at before.
  choose(name) { const n = ROLES.findIndex((r) => r.model === name); if (n < 0) return; const cold = !this.on; this.open(); if (this.seat !== n) this.go(n, cold); }
  open() { if (this.on) return; this.on = true; this.furnish(); this.root.visible = true; const s = this.stage, k = s.set; this.was = { fill: k.fill.intensity, sky: k.fill.color.clone(), ground: k.fill.groundColor.clone(), rim: k.rim.intensity, key: k.key.position.clone() }; s.shot = this; s.lens.set(SOFT); s.stale = true; }
  hide() {
    if (!this.on) return; this.on = false; this.root.visible = false; this.seat = null; const s = this.stage, k = s.set, w = this.was, cam = k.key.shadow.camera; k.fill.intensity = w.fill; k.fill.color.copy(w.sky); k.fill.groundColor.copy(w.ground); k.rim.intensity = w.rim; k.key.position.copy(w.key);
    s.camera.fov = degrees(LENS); s.camera.updateProjectionMatrix(); Object.assign(cam, { left: -10, right: 10, top: 10, bottom: -10, far: 84 }); cam.updateProjectionMatrix(); k.key.shadow.normalBias = 0.02; s.torch.distance = 9; s.shot = null; s.lens.set(s.rig.lens); s.zoom = 1; s.aside(0); s.mood(s.flags || []); s.stale = true;
  }
  // Where the camera looks (x, y, z), from which side (yaw), how steeply (tilt) how far off, and through how wide a lens: for the rack, or for the hero of seat n.
  view(n) {
    const a = this.stage.camera.aspect;
    if (n === null) { const far = Math.max(27, 8.6 / (LENS * a) + 2.5); return { x: 0, y: mix(7.35, 6.6, Math.min(1, (far - 27) / 40)), z: RACK.z, yaw: 0, tilt: 0.075, far, lens: LENS }; }
    // Beside the form there is a tall place, and above it a wide one: then the hero is higher up in the picture, which takes in more, through a wider lens. From further off
    // the camera would be among those who sit on the other side.
    const s = seatOf(n), low = this.low, far = low ? 10.4 : Math.max(9.4, 7.6 / Math.max(0.55, a * 0.56)), lens = low ? 0.45 : LENS; return { x: s.x, y: s.y + (low ? -0.3 - 0.32 * far * lens : 1.55), z: s.z, yaw: s.way * (Math.PI / 2 - 0.2), tilt: 0.3, far, lens };
  }
  go(n, now = false) {
    const from = this.at, rack = this.seat === null; this.seat = n; const to = this.view(n); if (now || !from || this.stage.calm) { this.trip = null; this.at = to; if (n !== null) this.arrive(n); } else {
      const start = { ...from }, d = Math.hypot(to.x - from.x, to.z - from.z), over = Math.sign(to.x) !== Math.sign(from.x) && n !== null; if (Math.abs(to.yaw - start.yaw) > Math.PI) start.yaw += 2 * Math.PI * Math.sign(to.yaw - start.yaw);
      this.trip = { start, n, t: 0, rack, long: Math.min(1.7, 0.55 + d * 0.045), rise: over ? 3.2 : Math.min(2.4, d * 0.13) };
    }
    this.stage.dirty = true;
  }
  // A little jump from whoever it is.
  arrive(n) { if (this.heroes[n]) this.heroes[n].at = (this.now ?? 0) + 0.08; }

  // ---- for the stage ----
  step(dt) {
    const p = this.trip; if (!p) return false; p.t = Math.min(1, p.t + dt / p.long); const k = ease(p.t), to = this.view(p.n), out = {}, aisle = p.n === null || p.rack, [first, last] = [p.t / 0.68, (p.t - 0.32) / 0.68].map((t) => ease(Math.min(1, Math.max(0, t)))), side = p.n === null ? first : last, along = p.n === null ? last : first;
    for (const n of Object.keys(to)) out[n] = mix(p.start[n], to[n], aisle ? (n === 'x' || n === 'yaw' ? side : along) : k);      // to and from the rack it keeps to the aisle, and turns to a table only when it is there
    const up = Math.sin(Math.PI * k); out.far += p.rise * up; out.tilt += 0.03 * p.rise * up; this.at = out; if (p.t >= 1) { this.trip = null; this.arrive(p.n); } return true;
  }
  place(c) {
    if (!this.trip) this.at = this.view(this.seat); const { x, y, z, yaw, tilt, far, lens } = this.at, s = this.stage; c.fov = degrees(lens); c.position.set(X + x + Math.sin(yaw) * Math.cos(tilt) * far, y + Math.sin(tilt) * far, z + Math.cos(yaw) * Math.cos(tilt) * far); c.lookAt(X + x, y, z); c.far = Math.max(180, far + 100); c.updateProjectionMatrix(); c.updateMatrixWorld();
    this.mid.set(X + x * 0.8, 0, Math.max(5, z)); this.lit.set(X + x, y, z); s.scene.fog.near = far + 40; s.scene.fog.far = far + 110; this.set.face({ x: c.position.x - X, z: c.position.z });
  }
  // The class has its lights on, and the sun comes in.
  light() {
    const s = this.stage, { key, fill, rim } = s.set, cam = key.shadow.camera, span = this.seat === null || this.trip ? 17 : 12, k = 1.8; s.scene.background.set(DAY); s.scene.fog.color.set(DAY); key.color.set(0xfff0d8); key.intensity = 2.3; fill.color.set(0xf4f2ff); fill.groundColor.set(0xc9a68c); fill.intensity = 1.9; rim.intensity = 0.5;
    key.position.copy(this.was.key).multiplyScalar(k); if (cam.right !== span) { Object.assign(cam, { left: -span, right: span, top: span, bottom: -span, far: 120 }); cam.updateProjectionMatrix(); key.shadow.normalBias = 0.035; }
    const { x, y, z, yaw } = this.at || this.view(this.seat); s.torch.color.set(0xffe2bc); s.torch.distance = 16; s.torch.position.set(X + x + Math.sin(yaw) * 5, y + 5, z + Math.cos(yaw) * 5); s.torch.intensity = 26;
  }
  // Twelve times a second. Nobody moves for no reason: the hands of the class work and rest, and whoever stands still blinks, or twitches.
  pose(t) {
    const calm = this.stage.calm, idle = (m, at) => { const f = fidget(at, FPS); for (const { e, was } of m.eyes || []) e.scale.y = was * f.lid; return calm ? 1 : f.tall; };
    for (const m of this.movers) {
      if (m.idle !== undefined) { sized(m.o, idle(m, t + m.idle * 7.7), m.size); continue; }
      const p = (t - m.at) % m.every, h = !calm && p >= 0 && p < 0.8 ? hop(p, 0.8, m.height) : { y: 0, s: 1 }; m.o.position.y = m.y + h.y; sized(m.o, h.s, LETTER);
    }
    for (const p of this.people) { idle(p, t + p.n * 5.3); for (const [side, hand] of p.hands) { const { lift, turn } = calm ? { lift: 0, turn: 0 } : working(t, p.n, side); hand.rotation.set(-0.1 * lift, 0.1 * turn * side, 0); } }
    this.heroes.forEach((h, n) => { const p = t - h.at, j = !calm && p >= 0 && p < 0.6 ? hop(p, 0.6, 0.34) : null; h.o.position.y = h.y + (j?.y || 0); sized(h.o, j ? j.s : idle(h, t + n * 3.1), h.size); });
  }
}
const eyes = (o) => eyesOf(o).map((e) => ({ e, was: e.scale.y }));
const sized = (o, tall, size) => { squash(o, tall); o.scale.multiplyScalar(size); };
