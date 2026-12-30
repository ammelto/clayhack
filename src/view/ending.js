// The end of a game. The hands are the sculptor's. One takes the hero out of the dungeon and puts them in the kiln, and the kiln shows what they were made of: a beginner bursts, whoever had some
// experience cracks, and whoever got out alive comes out glazed. Then the hands put the dungeon together, all of it that was seen, into one piece (sculpture/trophy.js): first the land, then every
// level in its place, the outside last. At the very end the hero, or what is left of them, is set in the treasure room. Whoever gave up has no statue, so that goes without the kiln.
// The engine is done by now, so nothing waits for this. Any key puts an end to the acting, and then one can walk round (sculpture/view.js).
import * as THREE from 'three';
import { earned } from '../game/earned.js';
import * as shelf from '../models/shelf.js';
import { kilnCorner } from './plinth.js';
import { Room, prepare } from './room.js';
import { BACK, FRONT, HALF } from './sculpture/measures.js';
import { shatter } from './sculpture/room/remains.js';
import { View, dry, near } from './sculpture/view.js';
import { handOf } from './sculptor.js';

const prop = (name) => (/^hand-/.test(name) ? handOf(name) : { kind: 'prop', name }), PROPS = { kiln: 'shop-kiln', door: 'shop-kiln-door', logs: 'shop-logs', pinch: 'hand-pinch', set: 'hand-set' }, AWAY = 600;      // AWAY: how far from the sculpture the kiln is
const LAST = 1.08, TAKE = 1.9, SHUT = 2.5, FIRE = 2.4, OPEN = 0.5, SHOW = 1.7, LAND = 1.3, BEAT = 0.46, BEATS = 10, SKIN = 1.4, SET = 1.7;      // how long each part takes, in seconds: out of the dungeon, into the kiln, the fire at least, the door, a look at what came of it, the land, a level, how many such at most, the outside, the hero
const IN = [0, 1.02, 2.95], TALL = 0.95, DOOR = { off: [-3.6, 0, 2.2, 0.35, 0], on: [0, 0.62, 2.62, 0, 0.22] };      // where one stands in the kiln, and how high they are there; the door: x, y, z, how it is turned, and how it leans
const cl = (v) => Math.max(0, Math.min(1, v)), part = (t, from, long) => cl((t - from) / long), ease = (k) => k * k * (3 - 2 * k), mix = (a, b, k) => a + (b - a) * k, over = (k) => (k >= 1 ? 1 : 1 - (1 - k) ** 3 * Math.cos(k * 7));      // over: up a little too far, and back

export class Ending extends View {
  constructor(stage) { super(stage); stage.onPose.push(() => this.taking && this.take()); }
  warm() { for (const n of [...Object.values(PROPS), 'prize-cup', 'prize-rosette']) shelf.get(prop(n)); prepare(kilnCorner()); }

  // game: as View wants it. hero: the model of the hero as they were last seen, on the square at (x, z) of the stage, or null. stood: { y, turn } how they stood there. clear: called when nobody sees
  // the dungeon any more. done: called once the acting is over, or failed, with what went wrong.
  play(game, { hero = null, at = { x: 0, z: 0 }, stood = {}, sound = () => {}, clear = () => {}, done = () => {}, failed = console.error } = {}) {
    this.close(); Object.assign(this, { game, me: hero, spotAt: at, stood, sound, clear, done, failed, heard: new Set(), t: 0, playing: true, over: false, hurry: false, models: {} }); const all = Promise.all(Object.entries(PROPS).map(async ([k, n]) => { this.models[k] = await shelf.want(prop(n)); })), run = (this.run = {});
    all.then(() => { if (this.run !== run) return; if (this.stage.calm || this.hurry) return this.start(true); const { how } = earned(game); if (hero && how !== 'quit' && how !== 'going') this.out(); else this.start(false); });
  }
  close() { this.run = null; this.playing = false; this.leave(); this.act = this.posed = null; if (!this.on) this.stage.lend(null); super.close(); }
  // Any key: straight to the end of it.
  skip() { if (!this.playing) return; this.hurry = true; if (this.taking) { this.leave(); this.start(true); } }
  hear(name, loud, now, at) { const k = `${name}${at}`; if (now >= at && !this.heard.has(k)) { this.heard.add(k); if (now < at + 0.5 && !this.hurry) this.sound(name, loud); } }
  hand(name, side, into, size = 1) { const g = new THREE.Group(), o = this.models[name].clone(); o.scale.x *= side; o.traverse((q) => { if (q.isMesh) q.castShadow = q.receiveShadow = true; }); g.add(o); g.scale.setScalar(size); g.visible = false; into.add(g); return g; }

  // ---- out of the dungeon, on the stage of the game ----
  out() {
    const { me, spotAt: at, stood } = this, b = new THREE.Box3().setFromObject(me), g = (this.taking = new THREE.Group()); this.high = Math.max(0.2, b.max.y); this.born = null; g.position.set(at.x + (stood.x || 0), 0, at.z + (stood.z || 0)); this.body = new THREE.Group(); this.body.rotation.y = stood.turn || 0; this.body.add(me); g.add(this.body); this.grip = this.hand('pinch', 1, g, 0.8); this.stage.scene.add(g); this.stage.dirty = true;
  }
  take() {
    this.born ??= this.stage.time; const t = this.stage.time - this.born, come = ease(part(t, 0, 0.7)), up = part(t, 0.95, 0.85) ** 2, y = this.stood.y || 0, nip = part(t, 0.7, 0.12); this.grip.visible = true; this.grip.position.y = y + this.high * 0.97 + (1 - come) * 7 + up * 9; this.body.position.y = y + up * 9; this.body.scale.set(1 - 0.06 * nip, 1 + 0.08 * nip * (1 + 2 * up), 1 - 0.06 * nip); this.body.rotation.z = 0.1 * Math.sin(t * 9) * part(t, 0.95, 0.3) * (1 - up);
    this.hear('squelch', 60, t, 0.72); this.hear('swoosh', 70, t, 1); this.stage.renderer.toneMappingExposure = 1 - part(t, 1.45, TAKE - 1.45); this.stage.stale = false; this.stage.dirty = true; if (t >= TAKE) { this.leave(); this.start(false); }
  }
  leave() { if (!this.taking) return; this.taking.removeFromParent(); this.body?.remove(this.me); this.taking = null; }

  // ---- in the clay class (plinth.js) ----
  // If the sculpture can't be made, the player must not be left with nothing to press.
  start(quick) { const { failed } = this, lost = (e) => { this.close(); failed(e); }; try { this.begins(quick)?.catch(lost); } catch (e) { lost(e); } }
  begins(quick) {
    if (!this.run) return null; const run = this.run, { game } = this, ready = this.open(game).then(async (t) => { if (!t || this.run !== run) return; await this.stage.renderer.compileAsync?.(this.scene, this.camera).catch(() => {}); if (this.run === run) this.isReady = true; }); this.isReady = false; this.run = run; this.playing = true; this.clear();
    this.t = 0; this.fated = null; const { won } = this.trophy, fired = !quick && this.me && won.how !== 'quit' && won.how !== 'going'; this.phase = null; this.fateOf = won.posed ? 'glazed' : won.end; this.build(); this.trophy.cave?.form(() => [0, 0], 0); if (fired) this.enter('kiln'); else this.enter('wait');
    this.act = (dt) => this.go_(dt); this.posed = () => { this.draw(); return true; }; return ready;
  }
  build() {
    const k = (this.shop = new THREE.Group()), put = (name, x, y, z, turn = 0) => { const o = this.models[name].clone(); o.position.set(x, y, z); o.rotation.y = turn; o.traverse((q) => { if (q.isMesh) q.castShadow = q.receiveShadow = true; }); k.add(o); return o; };
    k.position.set(AWAY, 0, 0); this.corner = new Room(() => { this.stage.dirty = true; }); this.corner.u.uHome.value.makeTranslation(-AWAY, 0, 0); this.corner.raise(kilnCorner(), dry); k.add(this.corner.g); put('kiln', 0, 0, 0); put('logs', 4.9, 0, 0.6, -0.3); this.door = put('door', ...DOOR.off.slice(0, 3)); this.door.rotation.order = 'YXZ'; this.lamp = new THREE.PointLight(0xff7a2a, 14, 7, 1.4); this.lamp.position.set(0, 2.2, 2.6); k.add(this.lamp); this.glow = new THREE.PointLight(0xffa040, 0, 9, 1.4); this.glow.position.set(0, 1.4, 4.6); k.add(this.glow);
    this.guest = new THREE.Group(); k.add(this.guest); this.carry = this.hand('pinch', 1, k); this.carry2 = this.hand('pinch', -1, k); this.scene.add(k); if (this.me) { const b = new THREE.Box3().setFromObject(this.me), s = TALL / Math.max(0.2, b.max.y - b.min.y); this.me.scale.multiplyScalar(s); this.me.position.set(0, -b.min.y * s, 0); this.guest.add(this.me); }
    const c = (this.crew = new THREE.Group()); this.pair = [this.hand('set', 1, c, 1.5), this.hand('set', -1, c, 1.5)]; this.setter = this.hand('pinch', 1, c, 1); this.scene.add(c);
  }
  enter(name) {
    this.phase = name; this.t = 0; this.heard.clear(); if (name === 'kiln') { this.at = { x: AWAY + 0.2, y: 2.5, z: 1.5, tilt: 0.16, turn: 0.12, far: 15 * (this.wide ? 1 : 1.6) }; this.goal = { ...this.at }; this.pace = 1.6; }
    if (name === 'make') { this.shop.removeFromParent(); this.light = 1; this.order(); const s = this.trophy.room.things.get('hero'); if (s) s.visible = false; this.at = this.far(0.42, 0.36); this.goal = this.far(); this.pace = 0.5; this.stage.renderer.toneMappingExposure = 0; }
    if (name === 'set') { this.stage.renderer.toneMappingExposure = LAST; this.trophy.cave?.form(); const s = this.trophy.room.things.get('hero'); this.hero = s || null; this.goal = this.fit(this.room, 0.06, 0.16); this.goal.turn = near(this.at.turn, this.goal.turn); this.pace = 3; if (!this.trophy.cave) this.at = { ...this.goal }; }
    this.stage.dirty = true;
  }
  // The clock of the acting. It waits at the fire until all of the sculpture is there.
  go_(dt) {
    if (!this.playing) return false; if (this.hurry && this.isReady) { this.finish(); return true; } this.t += dt; const { phase, t } = this;
    if (phase === 'wait') { this.stage.renderer.toneMappingExposure = 0; if (this.isReady) this.enter('make'); }
    else if (phase === 'kiln') { if (this.t > SHUT + FIRE && !this.isReady) this.t = SHUT + FIRE; if (t > SHUT + FIRE + OPEN + SHOW) { this.enter(this.isReady ? 'make' : 'wait'); } else this.stage.renderer.toneMappingExposure = Math.min(part(t, 0, 0.35), 1 - part(t, SHUT + FIRE + OPEN + SHOW - 0.35, 0.3)); }
    else if (phase === 'make') { this.stage.renderer.toneMappingExposure = LAST * part(t, 0, 0.4); if (t > this.long) this.enter('set'); }
    else if (phase === 'set' && t > SET) { this.finish(); return true; } return phase === 'make' || phase === 'kiln' || phase === 'set';
  }
  // How everything is at this moment, twelve times a second.
  draw() { const { t, phase } = this; if (phase === 'kiln') this.kiln(t); else if (phase === 'make') this.make(t); else if (phase === 'set') this.put(t); }

  kiln(t) {
    const down = ease(part(t, 0.1, 1)), gone = ease(part(t, 1.25, 0.6)), shut = ease(part(t, 1.55, 0.75)), hot = part(t, SHUT, 1.2), open = ease(part(t, SHUT + FIRE, OPEN)), after = t - SHUT - FIRE - OPEN * 0.6, d = shut * (1 - open), at = DOOR.off.map((v, i) => mix(v, DOOR.on[i], d)), lift = Math.sin(Math.PI * d) * 0.7;
    this.guest.position.set(IN[0], IN[1] + (1 - down) * 4.4 + 0.12 * (1 - part(t, 0.9, 0.25)), IN[2] + 0.5 * (1 - down)); this.guest.rotation.z = 0.1 * Math.sin(t * 9) * (1 - down); this.carry.visible = gone < 1; this.carry.position.set(gone * 0.5, this.guest.position.y + TALL * 1.0 + gone * 8, this.guest.position.z);
    this.door.position.set(at[0], at[1] + lift, at[2] + 1.5 * Math.sin(Math.PI * d)); this.door.rotation.set(at[4], at[3], 0); this.door.scale.setScalar(1.12); const holding = (t > 1.4 && t < 2.5) || (open > 0 && open < 1); this.carry2.visible = holding; this.carry2.position.set(this.door.position.x + 0.2, this.door.position.y + 3.1 + 5 * (part(t, 1.8, 0.7) > 0.8 && t < SHUT ? part(t, 2.3, 0.2) : 0), this.door.position.z + 0.75);
    const f = 1 + 0.2 * Math.sin(t * 23) + 0.12 * Math.sin(t * 37), inside = 1 - open; this.light = mix(1, 0.4, hot * inside); this.lamp.intensity = 14 + 20 * hot * f; this.glow.intensity = 11 * hot * f * (0.35 + 0.65 * inside); this.shop.position.y = hot * inside && t < SHUT + FIRE ? 0.02 * Math.sin(t * 60) : 0;
    this.hear('squelch', 40, t, 1.12); this.hear('thud', 60, t, 2.25); this.hear('rumbling', 60, t, SHUT + 0.2); this.hear('rumbling', 80, t, SHUT + 1.6); this.hear('thud', 50, t, SHUT + FIRE); if (after >= 0) this.fate(after); const close = t > 0.9 && t < 1.7 ? 0.75 : t > SHUT + FIRE ? 0.62 : 1; this.goal.far = 15 * (this.wide ? 1 : 1.6) * close; this.goal.y = close < 1 ? 1.75 : 2.5;
  }
  // What the kiln made of them.
  fate(t) {
    const how = this.fateOf, { room } = this.trophy; if (!this.fated) {
      this.fated = { t: 0 }; if (how === 'burst') { const { pieces, low, tall } = shatter(this.me.clone(), { many: 17, seed: this.trophy.won.seed || 7, pale: 0.38 }), g = new THREE.Group(); this.fated.bits = pieces.map((p, i) => { const a = i * 2.39996; g.add(p.o); return { o: p.o, from: [p.c.x, p.c.y - low, p.c.z].map((v) => (v * TALL) / tall), k: TALL / tall, size: Math.min(p.size.x, p.size.y, p.size.z) * 0.5 * (TALL / tall), v: p.head ? [-0.5, 3.6, 2.6] : [Math.cos(a) * (1.4 + (i % 3) * 0.7), 1.6 + 2.2 * ((i * 7) % 5) / 5, 1.3 + (i % 4) * 0.8], spin: p.head ? [1.5, 2, 1] : [a, a * 1.7, a * 0.6] }; }); this.guest.clear(); this.guest.add(g); }
      else { const s = room.things?.get('hero'); if (s) { const o = s.clone(), { hx, hz } = this.plan, b = s.userData.box, k = TALL / Math.max(0.2, b.max.y - b.min.y); o.position.set(-hx * k, -b.min.y * k, -hz * k); o.scale.setScalar(k); this.guest.clear(); this.guest.add(o); } }
    }
    this.guest.position.set(...IN); if (how === 'burst') { const g = 9; for (const b of this.fated.bits) { const at = b.from.map((q, i) => q + b.v[i] * t), z = IN[2] + at[2], ground = (z > 4.5 ? 0 : z > 3.3 ? 0.32 : 1.02) - IN[1] + b.size * 0.6; let y = b.from[1] + b.v[1] * t - (g * t * t) / 2; const lands = (b.v[1] + Math.sqrt(b.v[1] ** 2 + 2 * g * Math.max(0, b.from[1] + 1))) / g, s = Math.min(t, lands); if (t > lands) { at[0] = b.from[0] + b.v[0] * lands; at[2] = b.from[2] + b.v[2] * lands; } y = Math.max(ground, y); b.o.position.set(at[0], y, at[2]); b.o.rotation.set(...b.spin.map((q) => q * s)); b.o.scale.setScalar(b.k); } this.hear('loud_pop', 100, t, 0); this.hear('potion_crash_and_break', 80, t, 0.06); this.hear('bone_rattle', 50, t, 0.6); }
    else if (how === 'cracked') { this.guest.rotation.z = t < 0.7 ? 0.03 * Math.sin(t * 50) : 0; this.hear('sharp_crack', 90, t, 0); this.hear('sharp_crack', 70, t, 0.35); this.hear('bone_rattle', 40, t, 0.6); } else { this.guest.scale.setScalar(over(part(t, 0, 0.5)) * 0.06 + 0.94); this.hear('clay_feat', 80, t, 0.1); }
  }

  // ---- the dungeon, put together ----
  // The levels go down in a few beats, however many there are: from the foot of every pile up, and from the back to the front.
  order() {
    const { cave } = this.trophy; if (!cave) { this.beats = []; this.long = 0; return; } const mine = cave.pieces.filter((p) => p.storey).sort((a, b) => a.y0 - b.y0 || a.on.z - b.on.z), n = Math.min(BEATS, mine.length); this.beats = Array.from({ length: n }, () => []); mine.forEach((p, i) => { const k = Math.floor((i * n) / mine.length); this.beats[k].push(p); p.beat = k; });
    const { box } = this.trophy, c = box.getCenter(new THREE.Vector3()), far = Math.hypot(box.max.x - c.x, box.max.z - c.z); for (const p of cave.pieces) p.late = cl(Math.hypot(p.on.x + (p.tile ? (p.tile[0] + p.tile[2]) / 2 : 0) - c.x, p.on.z + (p.tile ? (p.tile[1] + p.tile[3]) / 2 : 0) - c.z) / far); this.laid = LAND + n * BEAT; this.long = this.laid + SKIN + 0.9;
  }
  make(t) {
    const { cave } = this.trophy, { beats, laid } = this; if (!cave) return; cave.form((p, skin) => { if (!p.storey) { const k = over(part(t, 0.1 + p.late * 0.55, 0.6)); return p.job.what === 'hill' || p.job.what === 'lake' ? [0, k] : [0, over(part(t, laid + p.late * 0.5, 0.6))]; } const down = part(t, LAND + p.beat * BEAT - 0.2, 0.36); if (skin === 'clay' && !p.storey.raw) return [0, over(part(t, laid + 0.1 + p.late * 0.6, 0.7))]; return down <= 0 ? [9, 0] : down < 1 ? [(1 - ease(down)) * 9, 1] : null; }, t < laid + SKIN - 0.1 ? 0 : over(part(t, laid + SKIN - 0.1, 0.5)));
    // A pair of hands for the biggest of each lot, with the clay between them.
    const n = (t - LAND + 0.2) / BEAT, k = Math.min(beats.length - 1, Math.floor(n)), p = n >= 0 && n < beats.length + 0.5 && beats[Math.max(0, k)]?.[0], u = p ? t - (LAND + p.beat * BEAT - 0.2) : 0; for (const [i, h] of this.pair.entries()) { h.visible = !!p; if (!p) continue; const s = i ? 1 : -1, y = (p.storey.F ?? p.y0) + (1 - ease(cl(u / 0.36))) * 9 + 12 * part(u, 0.38, 0.2) ** 2; h.position.set(s * ((p.storey.open ? HALF : p.storey.body) + 0.3 + part(u, 0.36, 0.1)), y - 0.3, (BACK + FRONT) / 2 + 0.5).applyMatrix4(p.at); h.position.y = y - 0.3; h.rotation.y = p.on.turn; }
    this.hear('rumbling', 45, t, 0.15); beats.forEach((_, i) => this.hear('thud', 45 + 4 * i, t, LAND + i * BEAT + 0.16)); this.hear('squelch', 60, t, laid + 0.15); this.hear('squelch', 45, t, laid + 0.6); this.hear('clay_pluck', 60, t, laid + SKIN);
  }
  // The hero, into the middle of the treasure room.
  put(t) {
    this.pair.forEach((h) => { h.visible = false; }); const s = this.hero, h = this.setter; if (!s) { this.t = Math.max(this.t, SET - 0.5); return; } const b = s.userData.box, burst = this.fateOf === 'burst', down = burst ? part(t, 0.75, 0.3) ** 2 : ease(part(t, 0.35, 0.8)), up = part(t, 1.2, 0.45) ** 2, y = burst ? (t < 0.75 ? 0 : 0.9 * (1 - down)) : 3.2 * (1 - down), top = b.max.y;
    s.visible = burst ? t >= 0.75 : t > 0.3; s.position.y = y; h.visible = up < 1 && t > 0.2; h.scale.setScalar(Math.max(0.35, (b.max.y - b.min.y) * 0.75)); h.position.set((b.min.x + b.max.x) / 2, burst ? top + 0.7 + 3 * (1 - ease(part(t, 0.2, 0.5))) + up * 6 : top + y + up * 6, (b.min.z + b.max.z) / 2); this.hear(burst ? 'bone_rattle' : 'thud', 60, t, burst ? 1.02 : 1.14);
  }
  finish() {
    if (!this.playing) return; this.playing = false; this.act = this.posed = null; this.light = 1; this.exposure = LAST; this.stage.renderer.toneMappingExposure = LAST; this.trophy.cave?.form(); this.shop.removeFromParent(); this.corner.clear(); this.crew.removeFromParent(); this.shop = null; const s = this.trophy.room.things.get('hero'); if (s) { s.visible = true; s.position.y = 0; } this.trophy.first?.catch?.(() => {}); this.sound('clay_end', 70); this.begin(this.home + 1); this.done(); this.stage.dirty = true;
  }
}
