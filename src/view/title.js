// The title: yesterday's work on the rack of the clay class (classroom.js), drying, with the name of the game over all the heroes there are to be. When it is time to choose who
// to be, the camera comes nearer and goes along the boards from one to the next, and whoever is chosen hops to the edge. The people of the class are never seen: only, now and then,
// an arm that comes in from outside of the picture, of one or another of the sculptors (props/hands.js): each hero has their own.
// The room stands off to the side of the dungeon, on the stage of the game (stage.js), which lends its camera and its lamps (`shot`).
import * as THREE from 'three';
import { hop, squash } from 'claymation/kit';
import { ROLES } from '../game/roles.js';
import { eyesOf, fidget } from '../models/bodies/eyes.js';
import { RAWS } from '../models/props/classroom.js';
import { SCULPTORS } from '../models/props/hands.js';
import * as shelf from '../models/shelf.js';
import { Room } from './room.js';
import { RACK, WORKS, classOf, comes, seatOf, visit, whose } from './classroom.js';
import { handOf } from './sculptor.js';
import { FPS } from './stage.js';
import { tint } from './tint.js';

const X = -160, SIGN = [...'CLAYHACK'], COLORS = [1, 9, 11, 10, 6, 12, 5, 13], LETTER = 1.62, HERO = 'valkyrie', OUT = 0.6, HOP = 0.5;      // OUT: how far whoever is chosen comes forward
// How an arm leans, for whoever it is that it does something to: it goes out of the picture to the side, and past the camera. AWAY is how far off it is out of sight.
const LEAN = { table: [0.2, -0.28], rack: [0.62, -0.5] }, NEAR = 0.66, AWAY = 15;      // NEAR: how big it is close by, where not much of a sleeve would be seen otherwise
const LENS = Math.tan(THREE.MathUtils.degToRad(15)), DAY = 0xe9dfcc, SOFT = { focus: 0.5, band: 0.42, blur: 1.1, vignette: 0.16 };
const degrees = (lens) => THREE.MathUtils.radToDeg(2 * Math.atan(lens));
const ease = (t) => t * t * t * (t * (6 * t - 15) + 10), mix = (a, b, t) => a + (b - a) * t;

export class TitleSet {
  constructor(stage) {
    Object.assign(this, { stage, on: false, seat: null, picked: -1, low: false, movers: [], hands: new Map(), heroes: ROLES.map(() => ({ o: null, out: 0, from: 0, at: -9 })), lit: new THREE.Vector3(), mid: new THREE.Vector3() });
    this.root = new THREE.Group(); this.root.position.x = X; this.root.visible = false; stage.scene.add(this.root); this.set = new Room(() => { stage.dirty = true; }); this.root.add(this.set.g); this.set.u.uHome.value.makeTranslation(-X, 0, 0);
    stage.onPose.push((t) => { this.now = t; if (this.on) this.pose(t); });
  }
  // Put everything where it belongs, once. The rack comes first, since that is what is looked at first.
  furnish() {
    if (this.set.room) return; const y = RACK.boards[RACK.sign], z = RACK.z;
    SIGN.forEach((letter, i) => this.put({ kind: 'sign', letter, color: COLORS[i] }, (o) => { o.position.x = -(o.userData.left + o.userData.width / 2); const g = this.stand(o, (i - 3.5) * 1.8, y, z + 0.25, 0, LETTER); g.rotation.z = Math.sin(i * 2.3) * 0.045; this.movers.push({ o: g, at: 2 + i * 0.19, y, every: 16, height: 0.3 }); }));
    this.set.raise(classOf(), (o, t) => {
      if (t.raw) tint(o, RAWS[Math.abs(Math.round(t.x * 7 + t.z)) % RAWS.length]);
      if (t.hero !== undefined) Object.assign(this.heroes[t.hero], { o, x: t.x, y: t.y, z: t.z, size: t.size, eyes: eyes(o) }); else if (t.idle) this.movers.push({ o, idle: t.idle, size: t.size, eyes: eyes(o) });
    });
  }
  stand(o, x, y, z, turn, size) { const g = new THREE.Group(); g.add(o); g.position.set(x, y, z); g.rotation.y = turn; g.scale.setScalar(size); g.userData.size = size; this.root.add(g); return g; }
  async put(spec, place) { place((await shelf.want(spec)).clone()); this.stage.dirty = true; }
  // Whoever is chosen comes to the edge of the board, and whoever was goes back.
  pick(n, now = false) { if (this.picked === n) return; const t = this.now ?? 0; for (const [i, out] of [[this.picked, 0], [n, 1]]) { const h = this.heroes[i]; if (h) Object.assign(h, { from: now ? out : h.out, out, at: now ? -9 : t + 0.08 }); } this.picked = n; this.stage.dirty = true; }

  // ---- what is looked at ----
  show(name = HERO) { const cold = !this.on; this.open(); this.pick(ROLES.findIndex((r) => r.model === name), cold); if (cold || this.seat !== null) this.go(null, cold); this.stage.aside(0); this.stage.stale = true; }
  // One hero, close by. Straight there when nothing was being looked at before.
  choose(name) { const n = ROLES.findIndex((r) => r.model === name); if (n < 0) return; const cold = !this.on; this.open(); if (this.seat !== n) this.go(n, cold); this.pick(n, cold); }
  open() { if (this.on) return; this.on = true; this.since = null; this.furnish(); this.root.visible = true; const s = this.stage, k = s.set; this.was = { fill: k.fill.intensity, sky: k.fill.color.clone(), ground: k.fill.groundColor.clone(), rim: k.rim.intensity, key: k.key.position.clone() }; s.shot = this; s.lens.set(SOFT); s.stale = true; }
  hide() {
    if (!this.on) return; this.on = false; this.root.visible = false; this.seat = null; const s = this.stage, k = s.set, w = this.was, cam = k.key.shadow.camera; k.fill.intensity = w.fill; k.fill.color.copy(w.sky); k.fill.groundColor.copy(w.ground); k.rim.intensity = w.rim; k.key.position.copy(w.key);
    s.camera.fov = degrees(LENS); s.camera.updateProjectionMatrix(); Object.assign(cam, { left: -10, right: 10, top: 10, bottom: -10, far: 84 }); cam.updateProjectionMatrix(); k.key.shadow.normalBias = 0.02; s.torch.distance = 9; s.shot = null; s.lens.set(s.rig.lens); s.zoom = 1; s.aside(0); s.mood(s.flags || []); s.stale = true;
  }
  // Where the camera looks (x, y, z), from which side (yaw), how steeply (tilt) how far off, and through how wide a lens: for the rack, or for the hero of seat n.
  view(n) {
    const a = this.stage.camera.aspect;
    if (n === null) { const far = Math.max(29, 8.6 / (LENS * a) + 2.5); return { x: 0, y: mix(7.7, 6.9, Math.min(1, (far - 29) / 40)), z: RACK.z, yaw: 0, tilt: 0.075, far, lens: LENS }; }
    // Beside the form there is a tall place, and above it a wide one: then the hero is higher up in the picture, which takes in more, through a wider lens. The camera keeps to the
    // middle, away from the tables.
    const s = seatOf(n), low = this.low, far = low ? 10.4 : Math.max(9.4, 7.6 / Math.max(0.55, a * 0.56)), lens = low ? 0.4 : LENS; return { x: s.x, y: s.y + 0.95 - (low ? 0.56 * far * lens : 0), z: s.z + OUT, yaw: -s.x * 0.028, tilt: low ? 0.14 : 0.1, far, lens };
  }
  go(n, now = false) {
    const from = this.at; this.seat = n; this.since = null; const to = this.view(n); if (now || !from || this.stage.calm) { this.trip = null; this.at = to; } else this.trip = { start: { ...from }, n, t: 0, long: Math.min(1.5, 0.5 + 0.06 * Math.hypot(to.x - from.x, to.y - from.y, to.far - from.far)), back: Math.min(2, 0.2 * Math.abs(to.x - from.x)) };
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
  // The class has its lights on, and the sun comes in.
  light() {
    const s = this.stage, { key, fill, rim } = s.set, cam = key.shadow.camera, span = this.seat === null || this.trip ? 17 : 12, k = 1.8; s.scene.background.set(DAY); s.scene.fog.color.set(DAY); key.color.set(0xfff0d8); key.intensity = 2.3; fill.color.set(0xf4f2ff); fill.groundColor.set(0xc9a68c); fill.intensity = 1.9; rim.intensity = 0.5;
    key.position.copy(this.was.key).multiplyScalar(k); if (cam.right !== span) { Object.assign(cam, { left: -span, right: span, top: span, bottom: -span, far: 120 }); cam.updateProjectionMatrix(); key.shadow.normalBias = 0.035; }
    const { x, y, z, yaw } = this.at || this.view(this.seat); s.torch.color.set(0xffe2bc); s.torch.distance = 16; s.torch.position.set(X + x + Math.sin(yaw) * 5, y + 5, z + Math.cos(yaw) * 5); s.torch.intensity = 26;
  }
  // Twelve times a second. Nobody moves for no reason: whoever stands still blinks, or twitches.
  pose(t) {
    const calm = this.stage.calm, idle = (m, at) => { const f = fidget(at, FPS); for (const { e, was } of m.eyes || []) e.scale.y = was * f.lid; return calm ? 1 : f.tall; };
    for (const m of this.movers) {
      if (m.idle !== undefined) { sized(m.o, idle(m, t + m.idle * 7.7), m.size); continue; }
      const p = (t - m.at) % m.every, h = !calm && p >= 0 && p < 0.8 ? hop(p, 0.8, m.height) : { y: 0, s: 1 }; m.o.position.y = m.y + h.y; sized(m.o, h.s, LETTER);
    }
    this.heroes.forEach((h, n) => { if (!h.o) return; const p = t - h.at, j = !calm && p >= 0 && p < HOP ? hop(p, HOP, 0.34) : null; h.o.position.set(h.x, h.y + (j?.y || 0), h.z + OUT * (calm ? h.out : mix(h.from, h.out, Math.min(1, Math.max(0, p / HOP))))); sized(h.o, j ? j.s : idle(h, t + n * 3.1), h.size); });
    this.reach(t, calm);
  }
  // The arm of a sculptor, with what they like to work with in their hand.
  hand(by) { let g = this.hands.get(by); if (!g) { g = new THREE.Group(); g.visible = false; this.hands.set(by, g); this.root.add(g); this.put(handOf(`hand-${SCULPTORS[by].tool}`, by), (o) => { o.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); g.add(o); }); } return g; }
  // Somebody has an idea about one of the figures: about something on the tables, or, when a hero is being looked at, about that one, from the side where the form is not. Then it is whoever made them.
  reach(t, calm) {
    this.since ??= t; const now = t - this.since, h = this.heroes[this.seat], by = h ? ROLES[this.seat].model : whose(comes(now)), v = calm || this.trip ? null : visit(now); if (!calm) this.hand(by);      // they are sent for long before they are due
    let w = null; if (v && h?.o) w = { side: -1, lean: LEAN.rack, size: NEAR, x: h.x - 0.34 * h.size, y: h.y + 0.52 * h.size, z: h.z + OUT + 0.12 }; else if (v && this.seat === null) { const o = WORKS[v.n % WORKS.length]; w = { ...o, lean: LEAN.table, x: o.x + o.side * 0.2, y: o.y + 1.3, z: o.z + 0.3 }; }
    for (const [who, g] of this.hands) g.visible = !!w && who === by; if (!w) return; const g = this.hand(by);
    const { off, lift } = v; const k = w.size || 1; g.scale.set(k * w.side, k, k); g.rotation.set(w.lean[0], 0, w.side * w.lean[1]); g.position.set(ARM.x * w.side, ARM.y, ARM.z).applyEuler(g.rotation).multiplyScalar(off * AWAY + lift * 0.16 * k).add(V.set(w.x, w.y, w.z));
  }
}
// Which way the arm of a hand goes, as they are made.
const ARM = new THREE.Vector3(2.4, 13, 4.4).normalize(), V = new THREE.Vector3();
const eyes = (o) => eyesOf(o).map((e) => ({ e, was: e.scale.y }));
const sized = (o, tall, size) => { squash(o, tall); o.scale.multiplyScalar(size); };
