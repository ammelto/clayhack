// The set: camera, lamps, lens and the stop-motion clock. Poses change twelve times a second; the camera is smooth.
import * as THREE from 'three';
import './softness.js';
import { boil, claySet, setupRenderer } from 'claymation/kit';
import { clayLens } from 'claymation/post';
import { onTable } from './daylight.js';
import { Dream, LAMP } from './dream.js';
import { DOOR, INSIDE, dive } from './dive.js';
import { Dial, HEAD, IN, NUDGE, OUT, SLAB, deepAt, dreamAt, part, tiltAt } from './zoom.js';
import { EIGHTH, OFF, RIGS, facingOf } from './rigs.js';
import { Heat } from './heat.js';

export const FPS = 12;
const NIGHT = 0x1d1726, MAX_PIXELS = 2.2e6;
const EXPOSURE = 1, SET = 14, HASTE = 0.9;      // SET: how big it is. HASTE: how many hours go by in a second when it has become later (tell)

const TURN = 2 * Math.PI, FLAT = 0.44, STEEP = 1.42, ORBIT = 14, NARROW = 1.25, UPRIGHT = 0.21, clamp = (v, a, b) => Math.max(a, Math.min(b, v));      // FLAT, STEEP: how low and how high the camera can go round the hero. ORBIT: how fast it follows. NARROW, UPRIGHT: how many squares more there are in a tall, narrow window, as a part of the usual, and how much steeper one looks down there
export class Stage {
  constructor(canvas) {
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color(NIGHT); this.scene.fog = new THREE.Fog(NIGHT, 17, 32);
    this.camera = new THREE.PerspectiveCamera(30, 1, RIGS.third.near, RIGS.third.far);
    this.hour = this.hourGoal = 8; const l = onTable(this.hour); this.set = claySet(this.scene, { light: [l.sun, l.bright, l.from, l.sky, l.ground, l.soft, l.edge, l.rim, EXPOSURE], size: SET, shadowSize: 10 }); this.set.backdrop.visible = false;
    setupRenderer(r, this.set); r.shadowMap.autoUpdate = false;
    this.torch = new THREE.PointLight(0xffcf9c, 8, 9, 1.6); this.scene.add(this.torch);
    // Every flame on the map (square -> [{ x, y, z, power }]). Only the few nearest really light anything: the number of lamps never changes.
    this.fires = new Map(); this.lamps = Array.from({ length: 5 }, () => { const l = new THREE.PointLight(0xff9a4c, 0, 4.6, 1.5); this.scene.add(l); return l; });
    this.at = new THREE.Vector3(); this.goal = new THREE.Vector3(); this.dial = new Dial(); this.play = 1; this.lead = null; this.covered = false; this.room = this.roomGoal = 0; this.time = 0; this.frame = -1; this.onPose = []; this.dirty = true; this.stale = false; this.dark = 1; this.shot = null;      // shot: whoever has taken the camera over for a while (passage.js), with step(dt) and place(camera). They may have lamps to see to as well: light(frame), what is in the middle of the picture (mid), and what the lamps are for (lit, fires)
    this.rig = RIGS.third; this.heading = false; this.deep = 0; this.yaw = this.yawGoal = 0; this.pitch = -0.28; this.floor = this.floorGoal = this.lunge = this.jabIn = 0; this.angle = this.angleGoal = this.tip = this.tipGoal = 0; this.swung = false; this.onView = []; this.onDeep = [];      // play: where the dial was last at rest in the game. lead(dt): the map, while it has the dial. covered: it hides all there is. onDeep: told how much of the way in from the door is behind us. angle, tip: how far the player has gone round the hero, and up or down, from where the camera is as a rule. swung: they have, since they were last inside
    this.lens = clayLens(r, this.scene, this.camera, { focus: 0.5, band: 0.24, blur: 1.6, vignette: 0.42 });
    this.heat = new Heat(this.camera); this.lens.composer.insertPass(this.heat, 1); this.dream = new Dream(); this.lens.composer.insertPass(this.dream, 2); this.awake = false;      // awake: the sculptor has stopped imagining, though the dungeon is still there (ending.js)
    const calm = matchMedia('(prefers-reduced-motion: reduce)'), settle = () => { this.calm = calm.matches; this.heat.strength = this.calm ? 0.25 : 1; this.mood(this.flags || []); }; calm.addEventListener('change', settle); settle();
    new ResizeObserver(() => this.resize()).observe(canvas.parentElement); this.resize();
    this.stats = { ms: 0 };
    let last = performance.now(); this.hidden = () => false;      // while it says so the picture stays as it is, and time stands still
    const loop = (now) => { requestAnimationFrame(loop); if (this.hidden()) { last = now; return; } this.tick(Math.min(0.1, (now - last) / 1000)); last = now; };
    requestAnimationFrame(loop);
  }
  resize() {
    const p = this.renderer.domElement.parentElement, w = Math.max(1, p.clientWidth), h = Math.max(1, p.clientHeight);
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, Math.sqrt(MAX_PIXELS / (w * h)))); this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.fov = this.rig.fov(w / h); this.camera.updateProjectionMatrix(); this.guest?.resized(w, h); this.lens.setSize(); this.dirty = true;
  }
  // Lends the whole picture to somebody with a scene of their own: { scene, camera, lens, exposure, step(dt), pose(time), place(), resized(wide, high) } (sculpture/view.js). The dungeon stands still until it is
  // given back, with null.
  lend(guest) { this.guest = guest; const [first] = this.lens.composer.passes; first.scene = guest?.scene || this.scene; first.camera = guest?.camera || this.camera; this.heat.enabled = !guest; if (guest) this.dream.toward(0, 0, true); this.lens.set(guest?.lens || this.rig.lens); this.renderer.toneMappingExposure = guest?.exposure ?? EXPOSURE; this.resize(); }
  // Nothing is drawn while nothing in there changes.
  host(dt) {
    const g = this.guest, frame = Math.floor(this.time * FPS); if (g.step(dt)) this.dirty = true; if (this.guest !== g) return; if (frame !== this.frame) { this.frame = frame; if (g.pose(frame / FPS)) this.dirty = true; } if (this.guest !== g || !this.dirty) return;
    this.dirty = false; g.place(); this.renderer.shadowMap.needsUpdate = true; const t = performance.now(); this.lens.render(frame); this.stats.ms = this.stats.ms * 0.95 + (performance.now() - t) * 0.05;
  }
  // How the world looks to the hero just now: 'blind', 'hallucinating', 'underwater', or as it is.
  mood(flags) {
    this.flags = flags; const has = (f) => flags.includes(f); this.dizzy = has('hallucinating'); this.dark = has('blind') ? 0.34 : has('underwater') ? 0.75 : 1; this.wet = has('underwater'); this.heat.sway = this.calm ? 0 : this.wet ? 0.0035 : this.dizzy ? 0.005 : 0;
    const night = this.wet ? 0x123a4c : has('blind') ? 0x0b0910 : this.night ?? NIGHT; this.scene.background.set(night); this.scene.fog.color.set(night); this.air();
    const { key, fill, rim } = this.set, l = this.sun = onTable(this.hour); key.color.set(this.wet ? 0x9fdcf0 : this.day ? 0xffffff : l.sun); this.bright = l.bright * this.dark * (this.day ? 1.35 : 1);
    fill.color.set(l.sky); fill.groundColor.set(l.ground); rim.color.set(l.edge); this.dim(); if (!this.shot) key.position.set(...l.from).multiplyScalar(SET / 4);      // whoever has the camera has the lamp
    this.torch.color.set(this.wet ? 0xa6e6ff : this.day ? 0xf4f6ff : 0xffcf9c); this.dirty = true;
  }
  air() { this.dream.air({ night: this.scene.background, wet: this.wet, blind: (this.flags || []).includes('blind'), dizzy: this.dizzy, day: this.day, first: this.deep }); }
  // In the imagination the lamps are other ones too: the sun is lower, the hero's own light is stronger, and the light from behind draws the edges (dream.js).
  dim() { const { key, fill, rim } = this.set, k = this.dream.amount * (this.day ? 0.4 : 1), l = this.sun; key.intensity = this.bright * (1 - 0.2 * k); fill.intensity = l.soft * (1 - 0.18 * k); rim.intensity = l.rim * (1 + 0.3 * k); }
  // What time it is in the game (game/clock.js). It gets later little by little, so that one can see the light go round. now: it is that late at once.
  tell(hour, now = false) { this.hourGoal = hour; if (now || this.calm) { this.hour = hour; this.mood(this.flags || []); } }
  // The dark around each part of the dungeon.
  setting({ kind, night }) { this.day = kind === 'Air' || kind === 'Astral Plane'; this.night = night; this.mood(this.flags || []); }
  look(x, z, now = false) { this.goal.set(x, 0, z); if (now) this.at.copy(this.goal); this.dirty = true; }
  // Keep the hero in the middle of what is left when something covers this many pixels on the right.
  aside(px) { this.roomGoal = px; this.dirty = true; }
  get first() { return this.rig === RIGS.first; }
  // See through the hero's eyes, or from above.
  // The camera goes there by itself; now: it is there at once.
  see(first, now = false) {
    const { dial } = this, turned = first !== this.heading; this.heading = first; if (first && turned) this.inward(); const to = first ? HEAD : this.play; if (now || this.calm || this.shot || this.guest) { if (first ? dial.z !== HEAD : dial.z < IN || dial.z > OUT) dial.set(to); this.sink(); } else if (turned) dial.to(to); this.dirty = true;
  }
  // How far into the hero's head the camera is.
  sink() {
    const was = this.deep, deep = this.deep = deepAt(this.dial.z), inside = deep > DOOR; if (inside !== this.first) this.enter(inside); if (deep === was) return; this.dirty = true;
    if (deep === 0 || deep === 1) this.fit(); this.air(); for (const f of this.onDeep) f(Math.max(0, (deep - DOOR) / (1 - DOOR)));
  }
  get inside() { return this.deep > INSIDE; }
  fit() { const c = this.camera, r = this.rig; c.near = r.near; c.far = r.far; c.fov = r.fov(c.aspect); c.updateProjectionMatrix(); this.lens.set(r.lens); this.dirty = true; }
  // The world as it is from inside, or from above.
  enter(first) { this.rig = first ? RIGS.first : RIGS.third; this.fit(); this.heat.solid = first; this.mood(this.flags || []); for (const f of this.onView) f(first); }
  // How much of a tall, narrow window it is, from 0 to 1. There is little room to the sides on a phone, and plenty up and down: looking down more steeply fills it with floor instead of the fronts of walls, and leaves every square big enough for a finger.
  get narrow() { return clamp((1 - this.camera.aspect) / 0.25, 0, 1); }
  get wide() { return 1.05 * (1 + (NARROW - 1) * this.narrow); }
  tilt(z) { return tiltAt(z) + UPRIGHT * this.narrow * (1 - part(z, 1, z < 1 ? IN : OUT)); }
  // For the map, which has the same camera (tower.js): how many squares there are from side to side with the dial at 1, and where in the window the hero is.
  get wideAt1() { const a = this.camera.aspect; return 2 * OFF * Math.tan(THREE.MathUtils.degToRad(RIGS.third.fov(a) / 2)) * a * Math.max(1, this.wide / a); }
  get middle() { const c = this.renderer.domElement; return [(c.clientWidth - this.room) / 2, c.clientHeight / 2]; }
  // A blow struck by the hero: in first person the view goes with it, as it lands.
  jab(wait) { if (this.first && !this.calm) this.jabIn = wait; }
  // Which way is up in the picture, in radians clockwise from up the map.
  get bearing() { return this.first ? this.yawGoal : -this.angleGoal; }
  // Which of the eight ways is straight ahead: where the hero looks, or, from above, up in the picture. null when that is up on the map too.
  get facing() { const way = facingOf(this.bearing); return this.first || way ? way : null; }
  // Round the hero, by so many radians to the right and up. It has no end.
  swing(dx, dy) { this.angleGoal += dx; this.tipGoal = clamp(this.tilt(this.zoom) + this.tipGoal + dy, FLAT, STEEP) - this.tilt(this.zoom); this.swung = true; this.dirty = true; }
  // How steeply one looks down at the hero.
  get slope() { return clamp(this.tilt(this.zoom) + this.tip, FLAT, STEEP); }
  // Whether the camera is anywhere else than it is as a rule.
  get astray() { return this.first || Math.abs(this.angleGoal) > 0.01 || Math.abs(this.tipGoal) > 0.01 || Math.abs(this.dial.goal - 1) > 0.02; }
  // Back to that, the short way round. now: it is there at once.
  home(now = false) { this.angle -= TURN * Math.round(this.angle / TURN); this.angleGoal = this.tipGoal = 0; this.swung = false; this.play = 1; if (!this.heading) this.dial.to(1); if (now || this.calm) this.angle = this.tip = 0; this.dirty = true; }
  // Whoever goes into the hero's head from where they are looks on in the same direction.
  inward() { if (!this.swung) return; this.swung = false; this.yaw = this.yawGoal = Math.round(-this.angleGoal / EIGHTH) * EIGHTH; }
  turn(by) { this.yawGoal = (Math.round(this.yawGoal / EIGHTH) + by) * EIGHTH; this.dirty = true; }
  // Radians to the right and up.
  gaze(dx, dy) { this.yawGoal += dx; this.yaw += dx; this.pitch = Math.max(-1.35, Math.min(1.1, this.pitch + dy)); this.dirty = true; }
  // How far off the camera is, as a part of the usual distance (zoom.js); setting it is at once.
  get zoom() { return Math.max(0.42, this.dial.z); } set zoom(v) { this.dial.set(v); if (v >= IN && v <= OUT) this.play = v; this.dirty = true; }
  // Closer (under 1) or further off. may: whether that can lead into the hero's head or to the map just now. Says so when it does: 'first', 'third' (out of their head again) or 'map'.
  zoomBy(f, may = true) {
    const { dial } = this; dial.by(f, performance.now(), may || this.heading ? HEAD : IN, may ? SLAB : Math.max(OUT, dial.goal)); const deep = deepAt(dial.goal); this.dirty = true;
    if (!this.heading && dial.way < 0 && deep > NUDGE) { this.heading = true; this.inward(); return 'first'; } if (this.heading && dial.way > 0 && deep < 1 - NUDGE) { this.heading = false; return 'third'; } return may && dial.way > 0 && part(dial.goal, OUT, SLAB) > NUDGE ? 'map' : null;
  }
  // Nobody turns it: it goes on to where it can rest.
  settle() {
    const { dial } = this, now = performance.now(), { goal } = dial; if (!this.calm && !dial.still(now)) return; if (goal > HEAD && goal < IN) dial.to(this.heading ? HEAD : IN); else if (goal > OUT && (dial.way < 0 || now - dial.last > 900 || part(goal, OUT, SLAB) <= NUDGE)) dial.to(OUT); else if (goal >= IN && goal <= OUT && !this.heading) this.play = goal;
  }

  tick(dt) {
    this.time += dt; if (this.guest) { this.host(dt); return; }
    if (!this.shot && !this.lead?.(dt)) { this.settle(); if (this.calm) this.dial.set(this.dial.goal); else this.dial.step(dt); }      // the map draws itself first, and this under it, from the same place
    const nearing = this.dial.z !== this.seen; this.seen = this.dial.z; if (nearing) this.sink();
    const frame = Math.floor(this.time * FPS), pose = frame !== this.frame || this.stale; if (this.shot?.step(dt)) this.dirty = true;
    const away = this.at.distanceTo(this.goal), moving = away > 0.002;
    if (moving) { if (away > 12) this.at.copy(this.goal); else this.at.lerp(this.goal, 1 - Math.exp(-dt * this.rig.glide)); }
    const round = this.angleGoal - this.angle, tip = this.tipGoal - this.tip, orbiting = Math.abs(round) + Math.abs(tip) > 1e-4; if (orbiting) { const k = this.calm ? 1 : 1 - Math.exp(-dt * ORBIT); this.angle = Math.abs(round) < 0.001 ? this.angleGoal : this.angle + round * k; this.tip = Math.abs(tip) < 0.001 ? this.tipGoal : this.tip + tip * k; }
    const swing = this.yawGoal - this.yaw, step = this.floorGoal - this.floor, stirring = this.first && (Math.abs(swing) > 0.001 || Math.abs(step) > 0.002 || this.lunge > 0.002 || this.jabIn > 0);
    if (this.jabIn > 0 && (this.jabIn -= dt) <= 0) this.lunge = 0.22;
    if (stirring) { this.yaw += swing * (1 - Math.exp(-dt * 16)); this.floor += step * (1 - Math.exp(-dt * 11)); this.lunge *= Math.exp(-dt * 9); }
    if (pose) {
      const late = this.hourGoal - this.hour; if (late) { const most = HASTE / FPS; this.hour = Math.abs(late) < most ? this.hourGoal : this.hour + Math.sign(late) * most; this.mood(this.flags || []); }
      this.frame = frame; boil(this.shot?.dry ? 0 : frame);      // clay that nobody is working on, and that is not alive, keeps its fingerprints
      // `stale`: the clay changed all at once (terrain.js), so what was posed before it is posed again. No picture is ever half one level and half the next.
      for (let n = 0; n < 2; n++) { this.stale = false; for (const f of this.onPose) f(frame / FPS, frame); if (!this.stale) break; }
      this.torch.intensity = (8 + Math.sin(frame * 2.1) * 0.5 + Math.sin(frame * 0.7) * 0.5) * (this.dark < 0.5 ? 0.7 : 1) * (1 + LAMP * (1 - this.deep) * this.dream.amount);      // with a wall right before one's eyes it would be too much
      this.light(frame); this.shot?.light?.(frame);
      if (this.dizzy) { this.set.key.color.setHSL((frame / 90) % 1, 0.75, 0.72); this.torch.color.setHSL((frame / 62 + 0.4) % 1, 0.8, 0.66); }
      const mid = this.shot?.mid || this.at; this.set.root.position.set(Math.round(mid.x), 0, Math.round(mid.z));
      this.renderer.shadowMap.needsUpdate = true;
    }
    const shift = this.roomGoal - this.room, sliding = Math.abs(shift) > 0.5; this.room = sliding ? this.room + shift * (1 - Math.exp(-dt * 9)) : this.roomGoal;
    // Playing is imagining. Whoever has the camera is in the real world, unless they say how much of a dream it is (passage.js).
    const { shot } = this, thin = shot ? 1 : dreamAt(this.dial.z); if (thin !== this.dream.far) { this.dream.fade(thin); this.dim(); this.dirty = true; }      // and the further off, the less of it
    const much = this.guest ? 0 : shot ? (shot.dream ?? 0) : this.awake ? 0 : 1; if (this.dream.toward(much, dt, this.calm || !!this.guest || shot?.dream !== undefined)) { this.dirty = true; if (!shot || shot.dream !== undefined) this.dim(); }
    if (!pose && !moving && !sliding && !nearing && !stirring && !orbiting && !this.dirty) return;       // nothing new to see: let the laptop rest
    if (this.covered) { this.dirty = true; return; }
    this.dirty = false;
    if (this.deep > 0 && this.deep < 1) dive(this); else this.rig.place(this); this.shot?.place(this.camera); const c = this.renderer.domElement;
    if (this.room) this.camera.setViewOffset(c.clientWidth, c.clientHeight, this.room / 2, 0, c.clientWidth, c.clientHeight); else if (this.camera.view?.enabled) this.camera.clearViewOffset();
    this.heat.ready(this.time); const t = performance.now(); this.lens.render(frame); this.stats.ms = this.stats.ms * 0.95 + (performance.now() - t) * 0.05;
  }

  // A copy of the picture as it is now.
  // A picture so many dots wide and high, however big the window is: of a guest's scene (lend), once set() has put everything where it is to be, or of a small scene of its own: { scene, camera }.
  // Afterwards the guest has to resize() it back and draw it.
  photo(w, h, set, own = null) {
    const { renderer: r, guest: g } = this, c = document.createElement('canvas'), x = c.getContext('2d'); r.setPixelRatio(Math.min(2, Math.sqrt(MAX_PIXELS / (w * h)))); r.setSize(w, h, false); c.width = w; c.height = h;
    if (own) { r.shadowMap.needsUpdate = true; r.setRenderTarget(null); r.render(own.scene, own.camera); } else { g.camera.aspect = w / h; g.camera.updateProjectionMatrix(); this.lens.setSize(); set(); r.shadowMap.needsUpdate = true; this.lens.render(this.frame); } x.imageSmoothingQuality = 'high'; x.drawImage(r.domElement, 0, 0, w, h); return c;
  }
  still() { const from = this.renderer.domElement, c = document.createElement('canvas'); c.width = from.width; c.height = from.height; this.lens.render(this.frame); c.getContext('2d').drawImage(from, 0, 0); return c; }

  light(frame) {
    const at = this.shot?.lit || this.at, near = (this.shot?.fires || [...this.fires.values()].flat()).map((f) => ({ f, d: Math.hypot(f.x - at.x, f.z - at.z) })).sort((a, b) => a.d - b.d), edge = Math.min(near[this.lamps.length]?.d ?? 99, 13);
    // One that is about to give up its lamp to a nearer flame has faded out by then.
    this.lamps.forEach((l, i) => { const n = near[i]; if (!n) { l.intensity = 0; return; } l.position.set(n.f.x, n.f.y, n.f.z); l.intensity = n.f.power * 3.2 * this.dark * Math.max(0, Math.min(1, (edge - n.d) / 1.5)) * (1 + 0.12 * Math.sin(frame * 1.9 + n.f.x * 5) + 0.08 * Math.sin(frame * 0.8 + n.f.z * 3)); });
  }

  // The first square along the line of sight that `stops(x, y, height)` it, or where that line meets the ground.
  sight(clientX, clientY, stops) {
    const r = this.rayAt(clientX, clientY).ray, p = new THREE.Vector3(), hx = Math.round(this.goal.x), hz = Math.round(this.goal.z);
    for (let t = 0.1; t < 16; t += 0.05) { r.at(t, p); const x = Math.round(p.x), y = Math.round(p.z); if (p.y > 1.5) return null; if (p.y <= 0.02 || ((x !== hx || y !== hz) && stops(x, y, p.y))) return { x, y }; } return null;
  }
  rayAt(clientX, clientY) { const b = this.renderer.domElement.getBoundingClientRect(), ray = new THREE.Raycaster(), camera = this.guest?.camera || this.camera; camera.updateMatrixWorld(); ray.setFromCamera(new THREE.Vector2(((clientX - b.left) / b.width) * 2 - 1, 1 - ((clientY - b.top) / b.height) * 2), camera); return ray; }
  // Where a map square is in the window.
  pointOf(x, y) { const b = this.renderer.domElement.getBoundingClientRect(), p = new THREE.Vector3(x, 0.3, y).project(this.camera); return { x: b.left + (p.x + 1) / 2 * b.width, y: b.top + (1 - p.y) / 2 * b.height }; }
  // The map square under a point of the window.
  squareAt(clientX, clientY) {
    const hit = new THREE.Vector3(); return this.rayAt(clientX, clientY).ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.15), hit) ? { x: Math.round(hit.x), y: Math.round(hit.z) } : null;
  }
}
