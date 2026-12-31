// The set: camera, lamps, lens and the stop-motion clock. Poses change twelve times a second; the camera is smooth.
import * as THREE from 'three';
import './softness.js';
import { boil, claySet, setupRenderer } from 'claymation/kit';
import { clayLens } from './lens.js';
import { onTable } from './daylight.js';
import { Dream, LAMP } from './dream.js';
import { Dial, HEAD, IN, NUDGE, OUT, SLAB, closeAt, dreamAt, part, tiltAt } from './zoom.js';
import { FOV, GLIDE, OFF, facingOf, fovAt, lensAt, place } from './rigs.js';
import { Heat } from './heat.js';
import { edgeAt, Halt, INWARD, OUTWARD, TABLE, Waking, awake } from './waking.js';
import { real } from './worked.js';

export const FPS = 12;
const NIGHT = 0x1d1726, MAX_PIXELS = 2.2e6;
const EXPOSURE = 1, SET = 14, HASTE = 0.9;      // SET: how big it is. HASTE: how many hours go by in a second when it has become later (tell)

const TURN = 2 * Math.PI, FLAT = 0.44, STEEP = 1.42, ORBIT = 14, NARROW = 1.25, UPRIGHT = 0.21, clamp = (v, a, b) => Math.max(a, Math.min(b, v));      // FLAT, STEEP: how low and how high the camera can go round the hero. ORBIT: how fast it follows. NARROW, UPRIGHT: how many squares more there are in a tall, narrow window, as a part of the usual, and how much steeper one looks down there
// Behind the hero the camera comes round as they turn. TRAIL: how briskly. BACK: more than this off its own way, in radians, a step comes towards it, and it turns only once
// there have been TURNS of them: whoever backs off from something keeps it in sight.
const TRAIL = 6.5, BACK = 1.75, TURNS = 3, HELD = 650, LAG = 0.5;      // HELD: a step repeated within so many milliseconds goes on the way the first one went, however far the camera has come round since. LAG: how far it can be from there and still count as on its way
const wrap = (a) => a - TURN * Math.round(a / TURN);
export class Stage {
  constructor(canvas) {
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color(NIGHT); this.scene.fog = new THREE.Fog(NIGHT, 17, 32);
    this.camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 180);
    this.hour = this.hourGoal = 8; const l = onTable(this.hour); this.set = claySet(this.scene, { light: [l.sun, l.bright, l.from, l.sky, l.ground, l.soft, l.edge, l.rim, EXPOSURE], size: SET, shadowSize: 10 }); this.set.backdrop.visible = false;
    setupRenderer(r, this.set); r.shadowMap.autoUpdate = false;
    this.torch = new THREE.PointLight(0xffcf9c, 8, 9, 1.6); this.scene.add(this.torch);
    // Every flame on the map (square -> [{ x, y, z, power }]). Only the few nearest really light anything: the number of lamps never changes.
    this.fires = new Map(); this.lamps = Array.from({ length: 5 }, () => { const l = new THREE.PointLight(0xff9a4c, 0, 4.6, 1.5); this.scene.add(l); return l; });
    this.at = new THREE.Vector3(); this.goal = new THREE.Vector3(); this.dial = new Dial(); this.play = 1; this.lead = null; this.covered = false; this.room = this.roomGoal = 0; this.time = 0; this.frame = -1; this.onPose = []; this.onFrame = []; this.dirty = true; this.stale = false; this.dark = 1; this.shot = null;      // shot: whoever has taken the camera over for a while (passage.js), with step(dt) and place(camera). They may have lamps to see to as well: light(frame), what is in the middle of the picture (mid), and what the lamps are for (lit, fires)
    this.following = false; this.close = 0; this.angle = this.angleGoal = this.tip = this.tipGoal = this.pace = 0; this.trailing = false; this.wake = []; this.backs = 0; this.rest = this.kept = null;      // play: where the dial was last at rest in the game. lead(dt): the map, while it has the dial. covered: it hides all there is. following: the camera goes along right behind the hero, or is on its way there. close: how far on that way it is. angle, tip: how far it is round the hero, and up or down, from where it is as a rule. trailing: it is coming round by itself, and pace: how fast. wake: the last two ways the hero went, as where the camera would be for each. backs: how many steps they have just taken towards it. rest: where it was before it followed them. kept: the last step the player asked for
    this.lens = clayLens(r, this.scene, this.camera, lensAt(0));
    this.heat = new Heat(this.camera); this.lens.composer.insertPass(this.heat, 1); this.dream = new Dream(); this.lens.composer.insertPass(this.dream, 2); this.waking = new Waking(this.camera, (target) => this.really(() => { r.setRenderTarget(target); r.render(this.scene, this.camera); })); this.lens.composer.insertPass(this.waking, 3); this.halt = new Halt(); this.awake = this.spent = false; this.gone = 0; this.heart = new THREE.Vector3();      // spent: the hero is dead, and from their heart on the dream blows away, all over the map (waking.js); gone is how much of it has, from 0 to 1. awake: the sculptor has stopped imagining, though the dungeon is still there (ending.js)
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
    this.camera.aspect = w / h; this.camera.fov = fovAt(this.close); this.camera.updateProjectionMatrix(); this.guest?.resized(w, h); this.lens.setSize(); this.dirty = true;
  }
  // Lends the whole picture to somebody with a scene of their own: { scene, camera, lens, exposure, step(dt), pose(time), place(), resized(wide, high) } (sculpture/view.js). The dungeon stands still until it is
  // given back, with null.
  lend(guest) { this.guest = guest; const [first] = this.lens.composer.passes; first.scene = guest?.scene || this.scene; first.camera = guest?.camera || this.camera; this.heat.enabled = !guest; if (guest) this.dream.toward(0, 0, true); this.lens.set(guest?.lens || lensAt(this.close)); this.renderer.toneMappingExposure = guest?.exposure ?? EXPOSURE; this.resize(); }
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
  air() { this.dream.air({ night: this.scene.background, wet: this.wet, blind: (this.flags || []).includes('blind'), dizzy: this.dizzy, day: this.day }); }
  // In the imagination the lamps are other ones too: the sun is lower, the hero's own light is stronger, and the light from behind draws the edges (dream.js).
  dim() { const { key, fill, rim } = this.set, k = this.dream.amount * (this.day ? 0.4 : 1), l = this.sun; key.intensity = this.bright * (1 - 0.2 * k); fill.intensity = l.soft * (1 - 0.18 * k); rim.intensity = l.rim * (1 + 0.3 * k); }
  // The place as it is when nobody dreams it, for as long as draw() takes.
  really(draw) { this.halt.hold(() => awake({ scene: this.scene, set: this.set, lamps: [this.torch, ...this.lamps], clay: real.uReal }, draw), this.shot?.dry ? 0 : this.frame, boil); }
  // Whether the dream is on its way back. Until it is there nothing in the game goes on.
  get returns() { return !this.spent && this.gone > 0; }
  // Whether the dream has left a place, or is not all back yet: there everything is solid clay, and stands still.
  solid(x, z) { return this.gone >= 1 || this.returns || (this.gone > 0 && Math.min(Math.hypot(x - this.heart.x, z - this.heart.z), this.far) < edgeAt(this.gone, this.far)); }
  // Whether the walls stay as they are, wherever the camera goes: from when the hero falls until the dream is back.
  get stands() { return this.spent || this.gone > 0; }
  get far() { return Math.max(10, this.reach || 0); }
  // The dream is there at once, or gone.
  dreaming(on) { this.spent = !on; this.gone = on ? 0 : 1; if (on) this.halt.off(); else this.halt.on(this.frame); this.waking.set(this); this.glass(); this.dirty = true; }
  glass() { const l = lensAt(this.close); this.lens.set({ ...l, vignette: l.vignette + (TABLE.vignette - l.vignette) * this.gone }); }
  // What time it is in the game (game/clock.js). It gets later little by little, so that one can see the light go round. now: it is that late at once.
  tell(hour, now = false) { this.hourGoal = hour; if (now || this.calm) { this.hour = hour; this.mood(this.flags || []); } }
  // The dark around each part of the dungeon.
  setting({ kind, night }) { this.day = kind === 'Air' || kind === 'Astral Plane'; this.night = night; this.mood(this.flags || []); }
  look(x, z, now = false) { this.goal.set(x, 0, z); if (now) this.at.copy(this.goal); this.dirty = true; }
  // Keep the hero in the middle of what is left when something covers this many pixels on the right.
  aside(px) { this.roomGoal = px; this.dirty = true; }
  // Go along right behind the hero, or watch from above.
  // The camera goes there by itself; now: it is there at once.
  follow(on, now = false) {
    const { dial } = this, turned = this.goes(on), to = on ? HEAD : this.play;
    if (now || this.calm || this.shot || this.guest) { if (on ? dial.z !== HEAD : dial.z < IN || dial.z > OUT) dial.set(to); this.nears(); } else if (turned) dial.to(to); if (turned && now) this.arrive(); this.dirty = true;
  }
  // From then on it does, wherever the dial is. Whoever goes there is behind the hero, whichever way they were last going, and whoever leaves is back where they watched from before. Says whether that is any different.
  goes(on) {
    if (on === this.following) return false; this.following = on; if (on) { this.rest = { angle: this.angleGoal, tip: this.tipGoal }; this.tipGoal = 0; this.backs = 0; if (this.wake.length) this.bring(this.wake[0]); } else if (this.rest) { this.bring(this.rest.angle); this.tipGoal = this.rest.tip; this.rest = null; } this.kept = null; return true;
  }
  // The camera comes round to that side of the hero by itself, the short way.
  bring(angle) { this.angleGoal = this.angle + wrap(angle - this.angle); this.trailing = true; this.dirty = true; }
  arrive() { this.angle = this.angleGoal; this.tip = this.tipGoal; this.pace = 0; this.trailing = false; }
  // The hero has taken a step. The camera is to stay behind them. Somebody who goes on a slanting way by turns is followed down the middle of it, so that it does not swing to and fro.
  trail(dx, dz) {
    if (!dx && !dz) return; const way = Math.atan2(-dx, -dz), [last, before] = this.wake, same = (a, b) => b !== undefined && Math.abs(wrap(a - b)) < 0.01, bend = wrap(way - last); this.wake = [way, last]; if (!this.following) return;
    this.backs = Math.abs(wrap(way - this.angleGoal)) > BACK ? this.backs + 1 : 0; if (this.backs && this.backs < TURNS) return; this.bring(same(way, before) && !same(way, last) && Math.abs(bend) < 1.6 ? last + bend / 2 : way);
  }
  // How near the hero the dial has brought the camera.
  nears() { const was = this.close; this.close = closeAt(this.dial.z); if (this.close !== was && !this.shot && !this.guest) this.fit(); }      // whoever has the picture has the lens
  fit() { const c = this.camera; c.near = 0.5; c.far = 180; c.zoom = 1; c.fov = fovAt(this.close); c.updateProjectionMatrix(); this.glass(); this.dirty = true; }
  // How much of a tall, narrow window it is, from 0 to 1. There is little room to the sides on a phone, and plenty up and down: looking down more steeply fills it with floor instead of the fronts of walls, and leaves every square big enough for a finger.
  get narrow() { return clamp((1 - this.camera.aspect) / 0.25, 0, 1); }
  get wide() { return 1.05 * (1 + (NARROW - 1) * this.narrow); }
  tilt(z) { return tiltAt(z) + UPRIGHT * this.narrow * (1 - part(z, 1, z < 1 ? IN : OUT)); }
  // For the map, which has the same camera (tower.js): how many squares there are from side to side with the dial at 1, and where in the window the hero is.
  get wideAt1() { const a = this.camera.aspect; return 2 * OFF * Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * a * Math.max(1, this.wide / a); }
  get middle() { const c = this.renderer.domElement; return [(c.clientWidth - this.room) / 2, c.clientHeight / 2]; }
  // Which way is up in the picture, in radians clockwise from up the map.
  get bearing() { return -this.angleGoal; }
  // Whether the camera is still so far from there that the player goes by how it was.
  get lags() { return this.following && Math.abs(wrap(this.angleGoal - this.angle)) > LAG; }
  // Which of the eight ways is straight up in the picture. null when that is up on the map too.
  get facing() { return facingOf(this.bearing) || null; }
  // The same for a step the player asks for (0 to 7, clockwise from straight on). The camera comes round while a key is held, and the way it goes stays the same: to the right is along the wall, and not round in a circle. Until it has, other keys go by how it was, too.
  hold(step, now = performance.now()) { const k = this.kept, same = this.following && k && (k.step === step || this.lags) && now - k.at < HELD; this.kept = { step, at: now, facing: same ? k.facing : this.facing }; return this.kept.facing; }
  // Round the hero, by so many radians to the right and up. It has no end. Behind them it is a look round, until they go on.
  swing(dx, dy) { if (this.trailing) { this.angleGoal = this.angle; this.trailing = false; this.pace = 0; } this.kept = null; this.angleGoal += dx; this.tipGoal = clamp(this.tilt(this.zoom) + this.tipGoal + dy, FLAT, STEEP) - this.tilt(this.zoom); this.dirty = true; }
  // How steeply one looks down at the hero.
  get slope() { return clamp(this.tilt(this.zoom) + this.tip, FLAT, STEEP); }
  // Whether the camera is anywhere else than it is as a rule.
  get astray() { return this.following || Math.abs(this.angleGoal) > 0.01 || Math.abs(this.tipGoal) > 0.01 || Math.abs(this.dial.goal - 1) > 0.02; }
  // Back to that, the short way round. now: it is there at once.
  home(now = false) { this.angle = wrap(this.angle); this.angleGoal = this.tipGoal = 0; this.rest = this.kept = null; this.play = 1; if (!this.following) this.dial.to(1); if (now || this.calm) this.arrive(); this.dirty = true; }
  // How far off the camera is, as a part of the usual distance (zoom.js); setting it is at once.
  get zoom() { return this.dial.z; } set zoom(v) { this.dial.set(v); if (v >= IN && v <= OUT) this.play = v; this.dirty = true; }
  // Closer (under 1) or further off. may: whether that can lead right behind the hero or to the map just now. Says so when it does: 'follow', 'third' (up again) or 'map'.
  zoomBy(f, may = true) {
    const { dial } = this; dial.by(f, performance.now(), may || this.following ? HEAD : IN, may ? SLAB : Math.max(OUT, dial.goal)); const close = closeAt(dial.goal); this.dirty = true;
    if (!this.following && dial.way < 0 && close > NUDGE) { this.goes(true); return 'follow'; } if (this.following && dial.way > 0 && close < 1 - NUDGE) { this.goes(false); return 'third'; } return may && dial.way > 0 && part(dial.goal, OUT, SLAB) > NUDGE ? 'map' : null;
  }
  // Nobody turns it: it goes on to where it can rest.
  settle() {
    const { dial } = this, now = performance.now(), { goal } = dial; if (!this.calm && !dial.still(now)) return; if (goal > HEAD && goal < IN) dial.to(this.following ? HEAD : IN); else if (goal > OUT && (dial.way < 0 || now - dial.last > 900 || part(goal, OUT, SLAB) <= NUDGE)) dial.to(OUT); else if (goal >= IN && goal <= OUT && !this.following) this.play = goal;
  }

  // Round behind the hero: it gathers way, and slows down before it is there, as somebody walking behind them would.
  comes(dt) {
    let left = Math.min(dt, 0.1); while (left > 0) { const t = Math.min(left, 0.02); left -= t; this.pace += (TRAIL * TRAIL * (this.angleGoal - this.angle) - 2 * TRAIL * this.pace) * t; this.angle += this.pace * t; }
    if (Math.abs(this.angleGoal - this.angle) < 0.001 && Math.abs(this.pace) < 0.01) { this.angle = this.angleGoal; this.pace = 0; this.trailing = false; }
  }

  tick(dt) {
    this.time += dt; if (this.guest) { this.host(dt); return; }
    if (!this.shot && !this.lead?.(dt)) { this.settle(); if (this.calm) this.dial.set(this.dial.goal); else this.dial.step(dt); }      // the map draws itself first, and this under it, from the same place
    const nearing = this.dial.z !== this.seen; this.seen = this.dial.z; if (nearing) this.nears();
    const frame = Math.floor(this.time * FPS), pose = frame !== this.frame || this.stale; if (this.shot?.step(dt)) this.dirty = true;
    const away = this.at.distanceTo(this.goal), moving = away > 0.002;
    if (moving) { if (away > 12) this.at.copy(this.goal); else this.at.lerp(this.goal, 1 - Math.exp(-dt * GLIDE)); }
    const round = this.angleGoal - this.angle, tip = this.tipGoal - this.tip, orbiting = Math.abs(round) + Math.abs(tip) > 1e-4; if (orbiting) { const k = this.calm ? 1 : 1 - Math.exp(-dt * ORBIT); if (this.trailing && !this.calm) this.comes(dt); else this.angle = Math.abs(round) < 0.001 ? this.angleGoal : this.angle + round * k; this.tip = Math.abs(tip) < 0.001 ? this.tipGoal : this.tip + tip * k; }
    if (!pose) for (const f of this.onFrame) f();      // what can be done between two poses
    else {
      const late = this.hourGoal - this.hour; if (late) { const most = HASTE / FPS; this.hour = Math.abs(late) < most ? this.hourGoal : this.hour + Math.sign(late) * most; this.mood(this.flags || []); }
      this.frame = frame; boil(this.shot?.dry ? 0 : frame);      // clay that nobody is working on, and that is not alive, keeps its fingerprints
      // `stale`: the clay changed all at once (terrain.js), so what was posed before it is posed again. No picture is ever half one level and half the next.
      for (let n = 0; n < 2; n++) { this.stale = false; for (const f of this.onPose) f(frame / FPS, frame); if (!this.stale) break; }
      if (this.guest) return;      // the picture was just lent to somebody, who has yet to say where it is seen from
      const lit = this.returns ? this.halt.frame : frame; this.torch.intensity = (8 + Math.sin(lit * 2.1) * 0.5 + Math.sin(lit * 0.7) * 0.5) * (this.dark < 0.5 ? 0.7 : 1) * (1 + LAMP * this.dream.amount);
      this.light(lit); this.shot?.light?.(frame);
      if (this.dizzy) { this.set.key.color.setHSL((frame / 90) % 1, 0.75, 0.72); this.torch.color.setHSL((frame / 62 + 0.4) % 1, 0.8, 0.66); }
      const mid = this.shot?.mid || this.at; this.set.root.position.set(Math.round(mid.x), 0, Math.round(mid.z));
      this.renderer.shadowMap.needsUpdate = true;
    }
    const shift = this.roomGoal - this.room, sliding = Math.abs(shift) > 0.5; this.room = sliding ? this.room + shift * (1 - Math.exp(-dt * 9)) : this.roomGoal;
    // Playing is imagining. Whoever has the camera is in the real world, unless they say how much of a dream it is (passage.js).
    const { shot } = this, thin = shot ? 1 : dreamAt(this.dial.z); if (thin !== this.dream.far) { this.dream.fade(thin); this.dim(); this.dirty = true; }      // and the further off, the less of it
    const goal = this.spent ? 1 : 0, back = goal < this.gone; if (goal) this.halt.on(this.frame); else if (!this.gone) this.halt.off(); if (this.gone !== goal) { this.gone = this.calm || shot ? goal : back ? Math.max(0, this.gone - dt / INWARD) : Math.min(1, this.gone + dt / OUTWARD); this.glass(); this.dirty = true; }
    const gone = this.gone > 0; this.waking.set({ gone: this.gone, back, heart: this.heart, far: this.far, time: this.time });
    const much = this.guest ? 0 : shot ? (shot.dream ?? 0) : gone ? (this.gone < 1 ? 1 : 0) : this.awake ? 0 : 1; if (this.dream.toward(much, dt, this.calm || !!this.guest || gone || shot?.dream !== undefined)) { this.dirty = true; if (!shot || shot.dream !== undefined) this.dim(); }
    if (!pose && !moving && !sliding && !nearing && !orbiting && !this.dirty) return;       // nothing new to see: let the laptop rest
    if (this.covered || this.shot?.veiled) { this.dirty = true; return; }
    this.dirty = false;
    place(this); this.shot?.place(this.camera); const c = this.renderer.domElement;
    if (this.room) this.camera.setViewOffset(c.clientWidth, c.clientHeight, this.room / 2, 0, c.clientWidth, c.clientHeight); else if (this.camera.view?.enabled) this.camera.clearViewOffset();
    this.heat.ready(this.time); const t = performance.now(), only = this.gone >= 1; if (only) { this.heat.enabled = false; this.really(() => this.lens.render(frame)); } else if (this.returns) this.halt.hold(() => this.lens.render(frame), frame, boil); else this.lens.render(frame); this.stats.ms = this.stats.ms * 0.95 + (performance.now() - t) * 0.05;
  }

  // A copy of the picture as it is now.
  // A picture so many dots wide and high, however big the window is: of a guest's scene (lend), once set() has put everything where it is to be, or of a small scene of its own: { scene, camera }.
  // Afterwards the guest has to resize() it back and draw it.
  photo(w, h, set, own = null) {
    const { renderer: r, guest: g } = this, c = document.createElement('canvas'), x = c.getContext('2d'); r.setPixelRatio(Math.min(2, Math.sqrt(MAX_PIXELS / (w * h)))); r.setSize(w, h, false); c.width = w; c.height = h;
    if (own) { r.shadowMap.needsUpdate = true; r.setRenderTarget(null); r.render(own.scene, own.camera); } else { g.camera.aspect = w / h; g.camera.updateProjectionMatrix(); this.lens.setSize(); set(); r.shadowMap.needsUpdate = true; this.lens.render(this.frame); } x.imageSmoothingQuality = 'high'; x.drawImage(r.domElement, 0, 0, w, h); return c;
  }
  // Have the graphics card get ready for something that is not to be seen yet, while the page goes on. It is made ready for the picture that the lens draws the scene in.
  warm(o) { const { renderer: r } = this, had = r.getRenderTarget(); r.setRenderTarget(this.lens.composer.scene); r.compile(o, this.camera, this.scene); r.setRenderTarget(had); }
  still() { const from = this.renderer.domElement, c = document.createElement('canvas'); c.width = from.width; c.height = from.height; this.lens.render(this.frame); c.getContext('2d').drawImage(from, 0, 0); return c; }

  light(frame) {
    const at = this.shot?.lit || this.at, near = (this.shot?.fires || [...this.fires.values()].flat()).map((f) => ({ f, d: Math.hypot(f.x - at.x, f.z - at.z) })).sort((a, b) => a.d - b.d), edge = Math.min(near[this.lamps.length]?.d ?? 99, 13);
    // One that is about to give up its lamp to a nearer flame has faded out by then.
    this.lamps.forEach((l, i) => { const n = near[i]; if (!n) { l.intensity = 0; return; } l.position.set(n.f.x, n.f.y, n.f.z); l.intensity = n.f.power * 3.2 * this.dark * Math.max(0, Math.min(1, (edge - n.d) / 1.5)) * (1 + 0.12 * Math.sin(frame * 1.9 + n.f.x * 5) + 0.08 * Math.sin(frame * 0.8 + n.f.z * 3)); });
  }

  // Whoever is under a point of the window: the square of the first body there. tall(x, y): how high whoever stands on a square is, or 0. From behind the hero they are so big that their heads are over other squares than their own.
  bodyAt(clientX, clientY, tall) {
    const r = this.rayAt(clientX, clientY).ray, p = new THREE.Vector3(); for (let t = 0.5; t < 30; t += 0.05) { r.at(t, p); if (p.y <= 0.02) return null; if (p.y > 1.4) continue; const x = Math.round(p.x), y = Math.round(p.z); if (Math.hypot(p.x - x, p.z - y) < 0.36 && p.y < tall(x, y)) return { x, y }; } return null;
  }
  rayAt(clientX, clientY) { const b = this.renderer.domElement.getBoundingClientRect(), ray = new THREE.Raycaster(), camera = this.guest?.camera || this.camera; camera.updateMatrixWorld(); ray.setFromCamera(new THREE.Vector2(((clientX - b.left) / b.width) * 2 - 1, 1 - ((clientY - b.top) / b.height) * 2), camera); return ray; }
  // Where a map square is in the window.
  pointOf(x, y) { const b = this.renderer.domElement.getBoundingClientRect(), p = new THREE.Vector3(x, 0.3, y).project(this.camera); return { x: b.left + (p.x + 1) / 2 * b.width, y: b.top + (1 - p.y) / 2 * b.height }; }
  // The map square under a point of the window.
  squareAt(clientX, clientY) {
    const hit = new THREE.Vector3(); return this.rayAt(clientX, clientY).ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.15), hit) ? { x: Math.round(hit.x), y: Math.round(hit.z) } : null;
  }
}
