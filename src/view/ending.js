// The end of a game. The hands are the sculptor's. One takes the hero out of the dungeon and puts them in the kiln, and the kiln shows what they were made of: a beginner bursts, whoever had some
// experience cracks, and whoever got out alive comes out glazed. By then the sculptor has long made all of the dungeon that was seen into one piece (sculpture/trophy.js), and it stands there finished,
// lit by the lamps, as it is evening by now, or night for whoever got far (game/clock.js). The hand drops the hero, or what is left of them, in front of the building of their class. Whoever gave up has no statue, so that goes without the kiln and the hand.
// The engine is done by now, so nothing waits for this. Holding any key down puts an end to the acting (ui/trophy.js), and then one can walk round (sculpture/view.js).
import * as THREE from 'three';
import { earned } from '../game/earned.js';
import * as shelf from '../models/shelf.js';
import { paned } from './daylight.js';
import { kilnCorner } from './plinth.js';
import { Room, prepare } from './room.js';
import { shatter } from './sculpture/room/remains.js';
import { HARD } from './sculpture/room/worth.js';
import { View, near } from './sculpture/view.js';
import { handOf } from './sculptor.js';
import { knows, turn, warm } from './warm.js';
import { SIDE, Slump, slumped } from './slump.js';

const prop = (name) => (/^hand-/.test(name) ? handOf(name) : { kind: 'prop', name }), PROPS = { kiln: 'shop-kiln', door: 'shop-kiln-door', logs: 'shop-logs', pinch: 'hand-pinch' }, AWAY = 600;      // AWAY: how far from the sculpture the kiln is
const TAKE = 1.9, DRAWN = 0.55, SHUT = 2.5, FIRE = 2.4, OPEN = 0.5, SHOW = 1.7, LOOK = 2, SET = 2.3, PLAIN = 1.4, SLOW = 9, FALL = 9;      // how long each part takes, in seconds: out of the dungeon, longer by DRAWN for whoever lies there and is drawn up straight first, into the kiln, the fire at least, the door, a look at what came of it, a look at the whole sculpture, the hero, or without them the way in. SLOW: how long the fire waits for the towns on the floors. FALL: how fast things fall
const IN = [0, 1.02, 2.95], TALL = 0.95, DOOR = { off: [-3.6, 0, 2.2, 0.35, 0], on: [0, 0.62, 2.62, 0, 0.22] };      // where one stands in the kiln, and how high they are there; the door: x, y, z, how it is turned, and how it leans
const FIRST = [0.42, 0.36];      // how the sculpture is first seen: how far round, and how far from above
const cl = (v) => Math.max(0, Math.min(1, v)), part = (t, from, long) => cl((t - from) / long), ease = (k) => k * k * (3 - 2 * k), mix = (a, b, k) => a + (b - a) * k, over = (k) => (k >= 1 ? 1 : 1 - (1 - k) ** 3 * Math.cos(k * 7));      // over: up a little too far, and back

export class Ending extends View {
  constructor(stage) { super(stage); stage.onPose.push(() => this.taking && this.take()); }
  warm() { for (const n of [...Object.values(PROPS), 'prize-cup', 'prize-rosette', ...HARD.map((d) => `prize-${d}`), 'shop-window', 'shop-window-night']) shelf.get(prop(n)); prepare(kilnCorner()); }

  // game: as View wants it. hero: the model of the hero as they were last seen, on the square at (x, z) of the stage, or null. stood: { y, turn } how they stood there. clear: called when nobody sees
  // the dungeon any more. limp: they lie there, dead (slump.js). done: called once the acting is over, or failed, with what went wrong.
  play(game, { hero = null, limp = false, at = { x: 0, z: 0 }, stood = {}, sound = () => {}, clear = () => {}, done = () => {}, failed = console.error } = {}) {
    this.close(); this.bits = this.burst = null; Object.assign(this, { game, me: hero, limp, spotAt: at, stood, sound, clear, done, failed, heard: new Set(), t: 0, playing: true, over: false, hurry: false, models: {} }); const all = Promise.all(Object.entries(PROPS).map(async ([k, n]) => { this.models[k] = await shelf.want(prop(n)); })), run = (this.run = {});
    all.then(() => { if (this.run !== run) return; if (this.stage.calm || this.hurry) return this.start(true); const { how } = earned(game); if (!hero || how === 'quit' || how === 'going') { this.start(false); return; } if (this.attempt(() => this.make(false))) this.out(); });
  }
  close() { this.run = null; this.playing = this.stage.awake = false; this.leave(); this.act = this.posed = this.made = null; if (!this.on) this.stage.lend(null); super.close(); }
  // Straight to the end of it, from wherever it is.
  skip() { if (!this.playing) return; this.hurry = true; if (this.taking) { this.leave(); this.start(true); } }
  hear(name, loud, now, at) { const k = `${name}${at}`; if (now >= at && !this.heard.has(k)) { this.heard.add(k); if (now < at + 0.5 && !this.hurry) this.sound(name, loud); } }
  hand(name, side, into, size = 1) { const g = new THREE.Group(), o = this.models[name].clone(); o.scale.x *= side; o.traverse((q) => { if (q.isMesh) q.castShadow = q.receiveShadow = true; }); g.add(o); g.scale.setScalar(size); g.visible = false; into.add(g); return g; }

  // ---- out of the dungeon, on the stage of the game ----
  out() {
    this.stage.awake = true; const { me, spotAt: at, stood } = this, b = new THREE.Box3().setFromObject(me), g = (this.taking = new THREE.Group()); this.high = Math.max(0.2, b.max.y); this.born = null; g.position.set(at.x + (stood.x || 0), 0, at.z + (stood.z || 0)); this.body = new THREE.Group(); this.body.rotation.y = stood.turn || 0; this.body.add(me); g.add(this.body); this.grip = this.hand('pinch', 1, g, 0.8); this.stage.scene.add(g); this.slump = this.limp ? Slump.on(me, { seed: 1 }) : null; this.slump?.pose(slumped(1)); this.stage.dirty = true;
  }
  take() {
    this.born ??= this.stage.time; const t = this.stage.time - this.born, come = ease(part(t, 0, 0.7)), more = this.slump ? DRAWN : 0, lies = this.slump ? 1 - ease(part(t, 0.85, 0.75)) : 0, reach = this.high * 0.97 * (1 - 0.5 * lies), ahead = 0.3 * this.high * lies, yaw = (this.stood.turn || 0) + SIDE, up = part(t, 0.95 + more, 0.85) ** 2, y = this.stood.y || 0, nip = part(t, 0.7, 0.12); this.grip.visible = true; this.slump?.pose(slumped(lies)); this.grip.position.set(Math.sin(yaw) * ahead, y + reach + (1 - come) * 7 + up * 9, Math.cos(yaw) * ahead); this.body.position.y = y + up * 9; this.body.scale.set(1 - 0.06 * nip, 1 + 0.08 * nip * (1 + 2 * up), 1 - 0.06 * nip); this.body.rotation.z = 0.1 * Math.sin(t * 9) * part(t, 0.95 + more, 0.3) * (1 - up);
    this.hear('squelch', 60, t, 0.72); this.hear('swoosh', 70, t, 1 + more); this.stage.renderer.toneMappingExposure = 1 - part(t, 1.45 + more, TAKE - 1.45); this.stage.stale = false; this.stage.dirty = true; if (t >= TAKE + more) { this.leave(); this.start(false); }
  }
  leave() { if (!this.taking) return; this.slump?.end(); this.slump = null; this.taking.removeFromParent(); this.body?.remove(this.me); this.taking = null; }

  // ---- in the clay class (plinth.js) ----
  // If the sculpture can't be made, the player must not be left with nothing to press.
  start(quick) { this.attempt(() => this.begins(quick)); }
  attempt(f) { const { failed } = this, lost = (e) => { try { this.close(); } catch (more) { console.error(more); } failed(e); }; try { f()?.catch(lost); return true; } catch (e) { lost(e); return false; } }
  // Everything the kiln and the sculpture need is laid out while the dungeon is still to be seen and nothing in it moves, just before the hand comes, and the graphics card gets to know it all from then on (warm.js).
  make(quick) {
    const { run, game } = this, opened = this.open(game, true); Object.assign(this, { run, playing: true, isReady: false, hurry: this.hurry || quick }); this.build(); const { won } = this.trophy; this.fateOf = won.posed ? 'glazed' : won.end; if (!quick && this.me && this.fateOf === 'burst') this.shards(); this.strange = false; if (!quick) this.know();
    return (this.made = opened.then(async (t) => { if (!t || this.run !== run) return; this.isReady = true; }));
  }
  // The card gets to know everything there is, seen or not, and then what comes from the shelf and the cutters, as it comes, until the acting is over. strange: some of the sculpture may still be new to it.
  async know() {
    const { run } = this, r = this.stage.renderer, over = () => this.run !== run || !this.playing; if (!r.compile) return; this.strange = true;
    const { cave } = this.trophy; if (cave) cave.ready = (m) => over() || knows(r, m); await warm(r, this.scene, { root: this.shop, over, shadows: true });      // the kiln is seen first
    while (!over()) { const whole = this.built; if (await warm(r, this.scene, { over, shadows: this.taking !== null })) this.stage.dirty = true; else if (whole) this.strange = false; if (!over()) await turn(); }
  }
  begins(quick) {
    if (!this.run) return null; const made = this.made || this.make(quick); this.appear(); this.clear();
    this.t = this.waited = 0; this.fated = null; const { won } = this.trophy, fired = !quick && this.me && won.how !== 'quit' && won.how !== 'going'; this.phase = null; if (this.me) { this.guest.clear(); this.guest.add(this.stood_(this.me)); } if (fired) this.enter('kiln'); else this.enter('wait');
    this.act = (dt) => this.go_(dt); this.posed = () => { this.draw(); return true; }; return made;
  }
  build() {
    const k = (this.shop = new THREE.Group()), put = (name, x, y, z, turn = 0) => { const o = this.models[name].clone(); o.position.set(x, y, z); o.rotation.y = turn; o.traverse((q) => { if (q.isMesh) q.castShadow = q.receiveShadow = true; }); k.add(o); return o; };
    k.position.set(AWAY, 0, 0); this.corner = new Room(() => { this.stage.dirty = true; }); this.corner.u.uHome.value.makeTranslation(-AWAY, 0, 0); this.corner.raise(paned(kilnCorner(), this.day.pane), (o, t) => this.placed(o, t)); k.add(this.corner.g); put('kiln', 0, 0, 0); put('logs', 4.9, 0, 0.6, -0.3); this.door = put('door', ...DOOR.off.slice(0, 3)); this.door.rotation.order = 'YXZ'; this.lamp = new THREE.PointLight(0xff7a2a, 14, 7, 1.4); this.lamp.position.set(0, 2.2, 2.6); k.add(this.lamp); this.glow = new THREE.PointLight(0xffa040, 0, 9, 1.4); this.glow.position.set(0, 1.4, 4.6); k.add(this.glow);
    this.guest = new THREE.Group(); k.add(this.guest); this.carry = this.hand('pinch', 1, k); this.carry2 = this.hand('pinch', -1, k); this.scene.add(k); if (this.me) this.guest.add(this.stood_(this.me.clone()));      // it is still in the dungeon, and this one is only for the card to know it by
    const c = (this.crew = new THREE.Group()); this.setter = this.hand('pinch', 1, c, 1); this.scene.add(c);
  }
  // The hero as they stand in the kiln.
  stood_(me) { const b = new THREE.Box3().setFromObject(me), s = TALL / Math.max(0.2, b.max.y - b.min.y); me.scale.multiplyScalar(s); me.position.set(0, -b.min.y * s, 0); return me; }
  // What is left of them if they burst.
  shards() {
    const { pieces, low, tall } = shatter(this.me.clone(), { many: 17, seed: this.trophy.won.seed || 7, pale: 0.38 }), g = (this.burst = new THREE.Group()); g.visible = false; this.shop.add(g);
    this.bits = pieces.map((p, i) => { const a = i * 2.39996; g.add(p.o); return { o: p.o, from: [p.c.x, p.c.y - low, p.c.z].map((v) => (v * TALL) / tall), k: TALL / tall, size: Math.min(p.size.x, p.size.y, p.size.z) * 0.5 * (TALL / tall), v: p.head ? [-0.5, 3.6, 2.6] : [Math.cos(a) * (1.4 + (i % 3) * 0.7), 1.6 + 2.2 * ((i * 7) % 5) / 5, 1.3 + (i % 4) * 0.8], spin: p.head ? [1.5, 2, 1] : [a, a * 1.7, a * 0.6] }; });
  }
  enter(name) {
    this.phase = name; this.away = name === 'kiln'; this.t = this.burnt = 0; this.heard.clear(); if (name === 'kiln') { this.at = { x: AWAY + 0.2, y: 2.5, z: 1.5, tilt: 0.16, turn: 0.12, far: 15 * (this.wide ? 1 : 1.6) }; this.goal = { ...this.at }; this.pace = 1.6; }
    this.show(name !== 'kiln');
    if (name === 'set') { this.shop.removeFromParent(); this.dim(); this.light = 1; this.stage.renderer.toneMappingExposure = 0; this.hero = this.trophy.room.things.get('hero') || null; if (this.hero) this.hero.visible = false; this.at = this.far(...FIRST); this.goal = this.far(); this.pace = 0.5; this.going = false; if (!this.trophy.cave) { this.t = LOOK - 0.4; this.goIn(); this.at = { ...this.goal }; } }
    this.stage.dirty = true;
  }
  // The sculpture and its room, which nobody sees from the kiln. The lamps in it stay, and so do those of the kiln, only dark: with fewer lamps every clay would have to be made ready again.
  show(on) { this.class.g.visible = on; if (this.trophy.cave) this.trophy.cave.root.visible = on; }
  // While the kiln is on, the sculpture is cut for the one who will look at it.
  ahead() { if (this.phase !== 'kiln' && this.phase !== 'wait') return null; const c = (this.eye ||= new THREE.PerspectiveCamera()), v = this.far(...FIRST); c.fov = this.camera.fov; c.aspect = this.camera.aspect; c.far = 1000; c.updateProjectionMatrix(); c.position.set(v.x + Math.sin(v.turn) * Math.cos(v.tilt) * v.far, v.y + Math.sin(v.tilt) * v.far, v.z + Math.cos(v.turn) * Math.cos(v.tilt) * v.far); c.lookAt(v.x, v.y, v.z); return c; }
  // All of it is there, and the card knows it.
  get built() { const { cave } = this.trophy; return this.isReady && (!cave || cave.built || this.waited > SLOW); }
  get whole_() { return this.built && (!this.strange || this.waited > SLOW + 2); }
  // The clock of the acting. It waits at the fire until all of the sculpture is there. The fire has a clock of its own, as it goes on burning all that time.
  go_(dt) {
    if (!this.playing) return false; if (this.hurry && this.isReady) { this.finish(); return true; } this.t += dt; this.burnt += dt; if (this.isReady) this.waited += dt; const { phase, t } = this, ready = this.whole_;
    if (phase === 'wait') { this.stage.renderer.toneMappingExposure = 0; if (ready) this.enter('set'); }
    else if (phase === 'kiln') { if (this.t > SHUT + FIRE && !ready && t < SHUT + FIRE + OPEN) this.t = SHUT + FIRE; if (t > SHUT + FIRE + OPEN + SHOW) { this.enter(ready ? 'set' : 'wait'); } else this.stage.renderer.toneMappingExposure = Math.min(part(t, 0, 0.35), 1 - part(t, SHUT + FIRE + OPEN + SHOW - 0.35, 0.3)); }
    else if (phase === 'set') { this.stage.renderer.toneMappingExposure = this.exposure * part(t, 0, 0.6); if (t > LOOK && !this.going) this.goIn(); if (t > LOOK + (this.hero ? SET : PLAIN)) { this.finish(); return true; } } return phase === 'kiln' || phase === 'set';
  }
  goIn() { this.going = true; this.goal = this.fit(this.room, 0.06, 0.16); this.goal.turn = near(this.at.turn, this.goal.turn); this.pace = 3.4; }
  dim() { this.lamp.intensity = this.glow.intensity = 0; this.scene.add(this.lamp, this.glow); }
  // How everything is at this moment, twelve times a second.
  draw() { const { t, phase } = this; if (phase === 'kiln') this.kiln(t, this.burnt); else if (phase === 'set') this.put(t - LOOK); }

  // t: how far the acting is. burnt: how long the kiln has been on the screen, which is longer if the fire had to wait.
  kiln(t, burnt = t) {
    const down = ease(part(t, 0.1, 1)), gone = ease(part(t, 1.25, 0.6)), shut = ease(part(t, 1.55, 0.75)), hot = part(t, SHUT, 1.2), open = ease(part(t, SHUT + FIRE, OPEN)), after = t - SHUT - FIRE - OPEN * 0.6, d = shut * (1 - open), at = DOOR.off.map((v, i) => mix(v, DOOR.on[i], d)), lift = Math.sin(Math.PI * d) * 0.7;
    this.guest.position.set(IN[0], IN[1] + (1 - down) * 4.4 + 0.12 * (1 - part(t, 0.9, 0.25)), IN[2] + 0.5 * (1 - down)); this.guest.rotation.z = 0.1 * Math.sin(t * 9) * (1 - down); this.carry.visible = gone < 1; this.carry.position.set(gone * 0.5, this.guest.position.y + TALL * 1.0 + gone * 8, this.guest.position.z);
    this.door.position.set(at[0], at[1] + lift, at[2] + 1.5 * Math.sin(Math.PI * d)); this.door.rotation.set(at[4], at[3], 0); this.door.scale.setScalar(1.12); const holding = (t > 1.4 && t < 2.5) || (open > 0 && open < 1); this.carry2.visible = holding; this.carry2.position.set(this.door.position.x + 0.2, this.door.position.y + 3.1 + 5 * (part(t, 1.8, 0.7) > 0.8 && t < SHUT ? part(t, 2.3, 0.2) : 0), this.door.position.z + 0.75);
    const f = 1 + 0.2 * Math.sin(burnt * 23) + 0.12 * Math.sin(burnt * 37), inside = 1 - open; this.light = mix(1, 0.4, hot * inside); this.lamp.intensity = 14 + 20 * hot * f; this.glow.intensity = 11 * hot * f * (0.35 + 0.65 * inside); this.shop.position.y = hot * inside && t <= SHUT + FIRE ? 0.02 * Math.sin(burnt * 60) : 0;
    this.hear('squelch', 40, t, 1.12); this.hear('thud', 60, t, 2.25); this.hear('rumbling', 60, t, SHUT + 0.2); this.hear('rumbling', 80, t, SHUT + 1.6); this.hear('thud', 50, t, SHUT + FIRE); if (after >= 0) this.fate(after); const close = t > 0.9 && t < 1.7 ? 0.75 : t > SHUT + FIRE ? 0.62 : 1; this.goal.far = 15 * (this.wide ? 1 : 1.6) * close; this.goal.y = close < 1 ? 1.75 : 2.5;
  }
  // What the kiln made of them.
  fate(t) {
    const how = this.fateOf, { room } = this.trophy; if (!this.fated) {
      this.fated = { t: 0 }; if (how === 'burst') { if (!this.bits) this.shards(); this.fated.bits = this.bits; this.guest.clear(); this.guest.add(this.burst); this.burst.visible = true; }
      else { const s = room.things?.get('hero'); if (s) { const o = s.clone(), { hx, hz } = this.plan, b = s.userData.box, k = TALL / Math.max(0.2, b.max.y - b.min.y); o.position.set(-hx * k, -b.min.y * k, -hz * k); o.scale.setScalar(k); this.guest.clear(); this.guest.add(o); } }
    }
    this.guest.position.set(...IN); if (how === 'burst') { const g = 9; for (const b of this.fated.bits) { const at = b.from.map((q, i) => q + b.v[i] * t), z = IN[2] + at[2], ground = (z > 4.5 ? 0 : z > 3.3 ? 0.32 : 1.02) - IN[1] + b.size * 0.6; let y = b.from[1] + b.v[1] * t - (g * t * t) / 2; const lands = (b.v[1] + Math.sqrt(b.v[1] ** 2 + 2 * g * Math.max(0, b.from[1] + 1))) / g, s = Math.min(t, lands); if (t > lands) { at[0] = b.from[0] + b.v[0] * lands; at[2] = b.from[2] + b.v[2] * lands; } y = Math.max(ground, y); b.o.position.set(at[0], y, at[2]); b.o.rotation.set(...b.spin.map((q) => q * s)); b.o.scale.setScalar(b.k); } this.hear('loud_pop', 100, t, 0); this.hear('potion_crash_and_break', 80, t, 0.06); this.hear('bone_rattle', 50, t, 0.6); }
    else if (how === 'cracked') { this.guest.rotation.z = t < 0.7 ? 0.03 * Math.sin(t * 50) : 0; this.hear('sharp_crack', 90, t, 0); this.hear('sharp_crack', 70, t, 0.35); this.hear('bone_rattle', 40, t, 0.6); } else { this.guest.scale.setScalar(over(part(t, 0, 0.5)) * 0.06 + 0.94); this.hear('clay_feat', 80, t, 0.1); }
  }

  // ---- the finished sculpture ----
  // First all of it is seen, and then, in the treasure room, the hero falls out of the sculptor's fingers into their place. They have been fired, so they do not give: they knock and stand.
  put(t) {
    const s = this.hero, h = this.setter; if (!s) return; const b = s.userData.box, wide = b.max.y - b.min.y, burst = this.fateOf === 'burst', come = ease(part(t, 0.1, 0.75)), let_ = 1, fall = Math.max(0, t - let_), up = part(t, let_ + 0.12, 0.45) ** 2, from = burst ? 0.9 : 0.5, land = Math.sqrt((2 * from) / FALL), knock = Math.max(0, fall - land), hop = burst || knock <= 0 || knock > 0.2 ? 0 : 0.05 * Math.sin((Math.PI * knock) / 0.2);
    const y = Math.max(0, from - (FALL * fall * fall) / 2) + (1 - come) * 4 + hop; s.visible = burst ? t >= let_ : t > 0.1; s.position.y = y; h.visible = up < 1 && t > 0.1; h.scale.setScalar(Math.max(0.35, wide * 0.75)); h.position.set((b.min.x + b.max.x) / 2, b.max.y + from + (1 - come) * 4 + up * 6, (b.min.z + b.max.z) / 2); this.hear(burst ? 'bone_rattle' : 'thud', 70, t, let_ + land);
  }
  finish() {
    if (!this.playing) return; this.playing = false; this.act = this.posed = null; this.light = 1; this.stage.renderer.toneMappingExposure = this.exposure; this.show(true); this.shop.removeFromParent(); this.corner.clear(); this.dim(); this.crew.removeFromParent(); this.shop = null; const s = this.trophy.room.things.get('hero'); if (s) { s.visible = true; s.position.y = 0; } this.trophy.first?.catch?.(() => {}); this.sound('clay_end', 70); this.begin(this.home + 1); this.done(); this.stage.dirty = true;
  }
}
