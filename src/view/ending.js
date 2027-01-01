// The end of a game. A pair of tweezers (carry.js) takes the hero out of the dungeon and puts them in the small kiln on the bench, an iron hook shuts its door, and the kiln shows what they were made of: a beginner bursts, whoever had some
// experience cracks, and whoever got out alive comes out glazed. By then the sculptor has long made all of the dungeon that was seen into one piece (sculpture/trophy.js), and it stands there finished,
// lit by the lamps, as it is evening by now, or night for whoever got far (game/clock.js). The tweezers set the hero down in front of the building of their class. Of whoever burst the shards lie there already, and the tweezers add the last one, their face. Whoever gave up has no statue, so that goes without the kiln and the tweezers.
// Whoever holds these things is never seen: their far ends are always out of the picture. And the hero is always standing on something, or held, and never falls.
// The engine is done by now, so nothing waits for this. Holding any key down puts an end to the acting (ui/trophy.js), and then one can walk round (sculpture/view.js).
import * as THREE from 'three';
import { earned } from '../game/earned.js';
import { venueHere, venueOf } from '../game/venue.js';
import * as shelf from '../models/shelf.js';
import { SEAT } from '../models/props/hook.js';
import { KILN } from '../models/props/mini.js';
import { Tweezers } from './carry.js';
import { HERO, MINI } from './size.js';
import { BENCH } from './specs.js';
import { paned } from './daylight.js';
import { kilnCorner } from './plinth.js';
import { Room, prepare } from './room.js';
import { shatter } from './sculpture/room/remains.js';
import { HARD } from './sculpture/room/worth.js';
import { View, near, tan } from './sculpture/view.js';
import { keepsake } from './keepsake.js';
import { knows, turn, warm } from './warm.js';
import { Slump, bent, slumped } from './slump.js';

const prop = (name) => ({ kind: 'prop', name }), PROPS = { kiln: 'mini-kiln', board: 'mini-kiln-shelf', cones: 'shop-kiln-cones', bent: 'shop-kiln-cones-bent', door: 'mini-kiln-door', hook: 'tool-hook', tweezer: 'tool-tweezer' }, AWAY = 600;      // AWAY: how far from the sculpture the kiln is
const SEEN = [0.13, 0.2], TAKE = 1.9, DRAWN = 0.55, SHUT = 3.5, FIRE = 2.4, OPEN = 0.5, ARRIVES = 0.75, LEAVES = 1.25, SHOW = ARRIVES + LEAVES + 1.15, LOOK = 2, SET = 2.3, PLAIN = 1.4, SLOW = 9;      // SEEN: how much of the height of the picture the hero takes up in the kiln, at the least and at the most. It is as much as they did in the dungeon just before, so that nothing jumps. LEAVES: how long one sees what came of them until the tweezers take them out again. How long each part takes, in seconds: out of the dungeon, longer by DRAWN for whoever lies there and is drawn up straight first, into the kiln, the fire at least, the door, until the camera is close again, and with that a look at what came of it, a look at the whole sculpture, the hero, or without them the way in. SLOW: how long the fire waits for the towns on the floors
// The kiln is a small one and stands on a table. All this is from there, in the sizes of the workshop (size.js). IN: where one stands in it. SHELF: how far to the front the shelf in there goes. CONES: where the cones stand on it, from the hero, and how big they are. DOOR: where its door stands while it is off, and how it is turned, and where once it is on. DROP: from how high over the shelf, and how far before their place on it, the hero is brought in, as there is just so much room over them in the mouth of it.
const K = KILN.size, IN = [0, KILN.SHELF.y * K, 0.5], SHELF = KILN.SHELF.z * K, CONES = [0.15, -0.09, 0.36], DOOR = { off: [-1.42, 0, 0.72, 0.35], on: [0, KILN.SHUT[0] * K, KILN.SHUT[1] * K, 0] }, DROP = [0.16, 0.08];
// The tweezers. They are always the same pair, and as big as they really are: in the dungeon, where the hero is 1 high, in the kiln, and on the sculpture. WIDER: how far open they are before and after, as a part of how wide the hero is. REACH: how far off they are when they are out of the picture, out along themselves and up, in their own sizes.
const WIDER = 0.6, REACH = [3.6, 2.4];
// The hook. HANDLE: the middle of the handle on the door it is for. LEFT: it comes in from the left, as the tweezers do from the right. HOOKED: how it gets there, from when it is in the picture: [how far on, up, out], as the kiln is measured. Under the handle, and up behind it.
const HANDLE = KILN.HANDLE, LEFT = -0.3, HOOKED = [[0, 7, 12], [0.6, -0.36, 0.6], [0.8, -0.36, 0], [1, SEAT, 0]];
const LAMP = 0.75, INSIDE = [0.06, 0.16], FIRST = [0.42, 0.36];      // how the treasure room is looked at, and how the sculpture is first seen: how far round, and how far from above
const cl = (v) => Math.max(0, Math.min(1, v)), part = (t, from, long) => cl((t - from) / long), ease = (k) => k * k * (3 - 2 * k), mix = (a, b, k) => a + (b - a) * k, over = (k) => (k >= 1 ? 1 : 1 - (1 - k) ** 3 * Math.cos(k * 7)), P = new THREE.Vector3(), Q = new THREE.Vector3();      // over: up a little too far, and back

// How high somebody is as they were modelled.
const highOf = (o) => { const was = o.scale.clone(); o.scale.setScalar(1); const b = new THREE.Box3().setFromObject(o); o.scale.copy(was); return Math.max(0.2, b.max.y - b.min.y); };
// The box round somebody without what they have in their hands.
const HELD = /^(weapon|shield|off)$/, bodyOf = (o, b = new THREE.Box3()) => { if (HELD.test(o.name)) return b; if (o.isMesh) b.union(new THREE.Box3().setFromBufferAttribute(o.geometry.attributes.position).applyMatrix4(o.matrixWorld)); for (const c of o.children) bodyOf(c, b); return b; }, held = (o, top) => { for (; o && o !== top; o = o.parent) if (HELD.test(o.name)) return true; return false; };
// Where tweezers that come in at an angle (yaw) get hold of somebody: the middle between their tips, and how far these are apart then, in the sizes of the world. It is where they are narrowest from there, above their middle and below the top
// of the head. b: the box round their body, if that can't be told from what they hold. Of whoever is full of holes it is a guess.
export function grasp(o, yaw, b = null) {
  o.updateWorldMatrix(true, true); b ||= bodyOf(o); if (b.isEmpty()) return { at: new THREE.Vector3(0, 0.5, 0).applyMatrix4(o.matrixWorld), wide: 0.3 }; const c = b.getCenter(new THREE.Vector3()), tall = b.max.y - b.min.y, far = new THREE.Box3().setFromObject(o).union(b).getSize(Q).length(), side = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)), ray = new THREE.Raycaster(), meets = (y, s) => { ray.set(P.set(c.x, y, c.z).addScaledVector(side, s * far), Q.copy(side).multiplyScalar(-s)); return far - (ray.intersectObject(o, true).find((h) => !held(h.object, o))?.distance ?? Infinity); }, most = 0.55 * Math.max(b.max.x - b.min.x, b.max.z - b.min.z); let best = null;
  for (const h of [0.58, 0.64, 0.7, 0.76]) { const y = b.min.y + h * tall, r = meets(y, 1), l = meets(y, -1), wide = r + l; if (r > 0 && l > 0 && Math.max(r, l) < most && (!best || wide < best.wide)) best = { at: new THREE.Vector3(c.x, y, c.z).addScaledVector(side, (r - l) / 2), wide }; }
  return best || { at: new THREE.Vector3(c.x, b.min.y + 0.66 * tall, c.z), wide: 0.5 * Math.min(b.max.x - b.min.x, b.max.z - b.min.z) };
}
// Puts o, which is held at the point `by` of it, where that point is at (x, y, z), however it is turned.
const hang = (o, by, x, y, z) => { P.copy(by).multiply(o.scale).applyEuler(o.rotation); o.position.set(x - P.x, y - P.y, z - P.z); };

export class Ending extends View {
  constructor(stage) { super(stage); stage.onPose.push(() => this.taking && this.take()); }
  warm() { for (const n of [...Object.values(PROPS), 'prize-cup', 'prize-rosette', ...HARD.map((d) => `prize-${d}`), 'shop-window', 'shop-window-night']) shelf.get(prop(n)); prepare(kilnCorner(venueHere())); }

  // game: as View wants it. hero: the model of the hero as they were last seen, on the square at (x, z) of the stage, or null. stood: { y, turn } how they stood there. clear: called when nobody sees
  // the dungeon any more. keep(keepsake): called with what is to be kept of it (kept: when that is done). limp: they lie there, dead (slump.js). done: called once the acting is over, or failed, with what went wrong.
  play(game, { hero = null, limp = false, at = { x: 0, z: 0 }, stood = {}, sound = () => {}, clear = () => {}, done = () => {}, keep = null, failed = console.error } = {}) {
    this.close(); this.bits = this.burst = this.last = this.caught = this.from = null; Object.assign(this, { game, me: hero, limp, spotAt: at, stood, sound, clear, done, keep, kept: null, failed, heard: new Set(), t: 0, playing: true, over: false, hurry: false, models: {} }); const all = Promise.all(Object.entries(PROPS).map(async ([k, n]) => { this.models[k] = await shelf.want(prop(n)); })), run = (this.run = {});
    all.then(() => { if (this.run !== run) return; if (this.stage.calm || this.hurry) return this.start(true); const { how } = earned(game); if (!hero || how === 'quit' || how === 'going') { this.start(false); return; } if (this.attempt(() => this.make(false))) this.out(); });
  }
  close() { this.run = null; this.playing = this.stage.awake = false; this.leave(); this.act = this.posed = this.made = null; if (!this.on) this.stage.lend(null); super.close(); }
  // Straight to the end of it, from wherever it is.
  skip() { if (!this.playing) return; this.hurry = true; if (this.taking) { this.leave(); this.start(true); } }
  hear(name, loud, now, at) { const k = `${name}${at}`; if (now >= at && !this.heard.has(k)) { this.heard.add(k); if (now < at + 0.5 && !this.hurry) this.sound(name, loud); } }
  // A pair of tweezers, so big. turn: how far round whoever looks is.
  tweezers(into, size, turn = 0) { const t = new Tweezers(into, size); t.g.rotation.y += turn; return t; }
  // Where they are: their tips at (x, y, z), or `off` of the way from there to out of the picture, and so far apart. They come down on what they take, and go up from it. under: there is something over them, so they go out from under that first. more: how many times as far off that is, for whoever looks from further away. Returns how far they are from there.
  hold(t, x, y, z, wide, off = 0, { under = false, more = 1 } = {}) { const { g } = t, k = g.scale.x * more, a = g.rotation.y, out = REACH[0] * k * (under ? off : off * off), up = REACH[1] * k * (under ? off * off : off); g.visible = off < 1; g.position.set(x + Math.sin(a) * out, y + up, z + Math.cos(a) * out); t.open(wide); return Q.set(Math.sin(a) * out, up, Math.cos(a) * out); }
  // The hook: k of the way from out of the picture to where the door hangs in it.
  grab(k) { const { door, hook } = this, i = Math.max(1, HOOKED.findIndex(([at]) => k <= at)), [a, b] = [HOOKED[i - 1], HOOKED[i]], q = ease(part(k, a[0], b[0] - a[0])), up = mix(a[1], b[1], q), out = mix(a[2], b[2], q); hook.visible = k > 0; door.updateMatrix(); hook.position.set(...HANDLE).applyMatrix4(door.matrix); hook.position.x += Math.sin(LEFT) * out * K; hook.position.y += up * K; hook.position.z += Math.cos(LEFT) * out * K; }

  // ---- out of the dungeon, on the stage of the game ----
  out() {
    this.stage.awake = true; const { me, spotAt: at, stood } = this, b = new THREE.Box3().setFromObject(me), g = (this.taking = new THREE.Group()); this.high = Math.max(0.2, b.max.y); this.born = null; g.position.set(at.x + (stood.x || 0), 0, at.z + (stood.z || 0)); this.body = new THREE.Group(); this.body.rotation.y = stood.turn || 0; this.body.add(me); g.add(this.body); this.grip = this.tweezers(g, MINI, this.stage.angle || 0); this.share = this.shareOf(g.position); this.stage.scene.add(g); this.held = grasp(this.body, this.grip.g.rotation.y); this.body.worldToLocal(this.held.at); this.slump = this.limp ? Slump.on(me, { seed: 1 }) : null; this.slump?.pose(slumped(1)); this.stage.dirty = true;
  }
  // How much of the height of the picture the hero takes up, who stands at p.
  shareOf(p) { const { camera: c } = this.stage, far = c ? c.position.distanceTo(p) : 0; return far > 0.1 ? this.high / (2 * far * Math.tan(THREE.MathUtils.degToRad(c.fov / 2))) : 0; }
  take() {
    this.born ??= this.stage.time; const t = this.stage.time - this.born, { body, held, high } = this, come = ease(part(t, 0, 0.7)), more = this.slump ? DRAWN : 0, lies = this.slump ? 1 - ease(part(t, 0.85, 0.75)) : 0, up = part(t, 0.95 + more, 0.85) ** 2, y = this.stood.y || 0, nip = part(t, 0.7, 0.12), form = slumped(lies); this.slump?.pose(form);
    // Whoever lies there is held where that point of them lies now, and drawn up straight by it.
    const by = held.at.clone(); by.y *= form.tall; bent(by, form.wilt || 0, high * form.tall, form.side); const wide = held.wide * (1 - 0.06 * nip) * (lies ? form.wide : 1);
    body.scale.set(1 - 0.06 * nip, 1 + 0.08 * nip * (1 + 2 * up), 1 - 0.06 * nip); const { x, y: h, z } = P.copy(by).multiply(body.scale).applyEuler(body.rotation.set(0, this.stood.turn || 0, 0)), top = y + up * 9 + h; body.rotation.z = 0.1 * Math.sin(t * 9) * part(t, 0.95 + more, 0.3) * (1 - up); hang(body, by, x, top, z); this.hold(this.grip, x, top, z, wide * (1 + WIDER * (1 - nip)), 1 - come);
    this.hear('squelch', 60, t, 0.72); this.hear('swoosh', 70, t, 1 + more); this.stage.renderer.toneMappingExposure = 1 - part(t, 1.45 + more, TAKE - 1.45); this.stage.stale = false; this.stage.dirty = true; if (t >= TAKE + more) { this.leave(); this.start(false); }
  }
  leave() { if (!this.taking) return; this.slump?.end(); this.slump = null; this.grip.clear(); this.taking.removeFromParent(); this.body?.remove(this.me); this.taking = null; }

  // ---- in the clay class (plinth.js) ----
  // If the sculpture can't be made, the player must not be left with nothing to press.
  start(quick) { this.attempt(() => this.begins(quick)); }
  attempt(f) { const { failed } = this, lost = (e) => { try { this.close(); } catch (more) { console.error(more); } failed(e); }; try { f()?.catch(lost); return true; } catch (e) { lost(e); return false; } }
  // Everything the kiln and the sculpture need is laid out while the dungeon is still to be seen and nothing in it moves, just before the tweezers come, and the graphics card gets to know it all from then on (warm.js).
  make(quick) {
    const { run, game } = this, opened = this.open(game, true); Object.assign(this, { run, playing: true, isReady: false, hurry: this.hurry || quick }); this.build(); const { won } = this.trophy; this.fateOf = won.posed ? 'glazed' : won.end; if (!quick && this.me && this.fateOf === 'burst') this.shards(); this.strange = false; if (!quick) this.know();
    return (this.made = opened.then(async (t) => { if (!t || this.run !== run) return; this.isReady = true; if (this.keep) this.kept = this.keeping(t).catch((e) => console.warn('The piece could not be kept:', e)); }));
  }
  // As soon as all of it is there, it is pressed into the small mesh that goes on the shelf afterwards (keepsake.js), a little at a time, while the kiln is on.
  async keeping(trophy) { const gone = () => trophy.gone, { cave } = trophy; while (!gone() && cave && !cave.built && this.waited < SLOW) await turn(); if (gone()) return; const go = keepsake(trophy); let t = performance.now(); for (;;) { const { done, value } = go.next(); if (done) { await this.keep(value); return; } if (performance.now() - t > 5) { await turn(); t = performance.now(); if (gone()) return; } } }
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
    const k = (this.shop = new THREE.Group()), oven = (this.oven = new THREE.Group()), { plan } = this.trophy, put = (name, x, y, z, turn = 0) => { const o = this.models[name].clone(); o.position.set(x, y, z); o.rotation.y = turn; o.traverse((q) => { if (q.isMesh) q.castShadow = q.receiveShadow = true; }); oven.add(o); return o; }, small = (o) => { o.scale.setScalar(K); return o; }; this.tall = (this.me ? highOf(this.me) : 1) * HERO;      // they are as big here as they were in the dungeon, and as they will be on the sculpture
    k.position.set(AWAY, 0, 0); oven.position.y = BENCH; k.add(oven); this.corner = new Room(() => { this.stage.dirty = true; }); this.corner.u.uHome.value.makeTranslation(-AWAY, 0, 0); this.corner.raise(paned(kilnCorner(venueOf(this.game.place)), this.day.pane), (o, t) => this.placed(o, t)); k.add(this.corner.g); small(put('kiln', 0, 0, 0)); small(put('board', 0, IN[1], SHELF)); this.cones = ['cones', 'bent'].map((n) => put(n, IN[0] + CONES[0], IN[1], IN[2] + CONES[1], -0.35)); for (const c of this.cones) c.scale.setScalar(CONES[2]); this.cones[1].visible = false; this.door = small(put('door', ...DOOR.off.slice(0, 3))); this.lamp = new THREE.PointLight(0xff7a2a, LAMP, 3, 1.4); this.lamp.position.set(0.12, 1, 0.78); oven.add(this.lamp); this.glow = new THREE.PointLight(0xffa040, 0, 4, 1.4); this.glow.position.set(0, 0.6, 1.4); oven.add(this.glow);
    this.guest = new THREE.Group(); oven.add(this.guest); this.carry = this.tweezers(oven, 1); this.hook = small(put('hook', 0, 0, 0, LEFT)); this.hook.visible = false; this.scene.add(k); if (this.me) { this.guest.add(this.stood_(this.me.clone())); this.caught = this.by(); }      // it is still in the dungeon, and this one is only for the card to know it by
    const c = (this.crew = new THREE.Group()); this.setter = this.tweezers(c, 1, INSIDE[0]); this.scene.add(c);
  }
  // Where whoever is in the kiln is held, as they stand there.
  by() { const c = grasp(this.guest.children[0], this.carry.g.rotation.y); this.guest.worldToLocal(c.at); return c; }
  // The hero as they stand in the kiln. They are never made to be just so high: somebody with a tall hat is higher than the rest.
  stood_(me) { me.scale.setScalar(1); const b = new THREE.Box3().setFromObject(me), s = HERO; me.scale.multiplyScalar(s); me.position.set(0, -b.min.y * s, 0); return me; }
  // What is left of them if they burst.
  shards() {
    const { pieces, low, tall: was } = shatter(this.me.clone(), { many: 17, seed: this.trophy.won.seed || 7, pale: 0.38 }), g = (this.burst = new THREE.Group()), { tall: TALL } = this; g.visible = false; this.oven.add(g);
    this.bits = pieces.map((p, i) => { const a = i * 2.39996; g.add(p.o); return { o: p.o, from: [p.c.x, p.c.y - low, p.c.z].map((v) => (v * TALL) / was), k: TALL / was, size: Math.min(p.size.x, p.size.y, p.size.z) * 0.5 * (TALL / was), v: (p.head ? [-0.5, 3.6, 2] : [Math.cos(a) * (1.4 + (i % 3) * 0.7), 1.6 + 2.2 * ((i * 7) % 5) / 5, 0.9 + (i % 4) * 0.5]).map((q) => q * TALL), spin: p.head ? [1.5, 2, 1] : [a, a * 1.7, a * 0.6] }; });
  }
  enter(name) {
    this.phase = name; this.away = name === 'kiln'; this.t = this.burnt = 0; this.heard.clear(); if (name === 'kiln') { this.look(0); }
    this.show(name !== 'kiln');
    if (name === 'set') { this.shop.removeFromParent(); this.dim(); this.light = 1; this.stage.renderer.toneMappingExposure = 0; this.hero = this.trophy.room.things.get('hero') || null; if (this.hero) this.hero.visible = this.plan.burst; this.at = this.far(...FIRST); this.goal = this.far(); this.pace = 0.5; this.going = false; if (!this.trophy.cave) { this.t = LOOK - 0.4; this.goIn(); this.at = { ...this.goal }; } this.put(this.t - LOOK); }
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
    else if (phase === 'kiln') { this.look(Math.min(this.t, ready ? Infinity : SHUT + FIRE)); if (this.t > SHUT + FIRE && !ready && t < SHUT + FIRE + OPEN) this.t = SHUT + FIRE; if (t > SHUT + FIRE + OPEN + SHOW) { this.enter(ready ? 'set' : 'wait'); } else this.stage.renderer.toneMappingExposure = Math.min(part(t, 0, 0.35), 1 - part(t, SHUT + FIRE + OPEN + SHOW - 0.35, 0.3)); }
    else if (phase === 'set') { this.stage.renderer.toneMappingExposure = this.exposure * part(t, 0, 0.6); if (t > LOOK && !this.going) this.goIn(); if (t > LOOK + (this.hero ? SET : PLAIN)) { this.finish(); return true; } } return phase === 'kiln' || phase === 'set';
  }
  goIn() { this.going = true; this.from = this.at.far; this.goal = this.fit(this.room, ...INSIDE); this.goal.turn = near(this.at.turn, this.goal.turn); this.pace = 3.4; }
  dim() { this.lamp.intensity = this.glow.intensity = 0; this.scene.add(this.lamp, this.glow); }
  // How everything is at this moment, twelve times a second.
  draw() { const { t, phase } = this; if (phase === 'kiln') this.kiln(t, this.burnt); else if (phase === 'set') this.put(t - LOOK); }

  // The camera at the kiln, which is a great deal bigger than who is in it: close to the hero while they are put there, back until all of the kiln is in the picture, to shut it, and close again once it is open. out: how much of that way.
  // So far off that the same part of the way always makes things smaller by as much, and it looks less at the hero, the further off it is, so that they stay where they are in the picture at first.
  look(t) {
    const out = ease(part(t, 1.55, 1.05)) * (1 - ease(part(t, SHUT + FIRE + OPEN * 0.5, 1.1))), near = this.tall / Math.max(SEEN[0], Math.min(SEEN[1], this.share || SEEN[1])) / (2 * tan), all = 5.6 * (this.wide ? 1 : 1.35), far = near * (all / near) ** out, k = (far - near) / (all - near);
    this.out = out; this.at = { x: AWAY + mix(IN[0] + (this.wide ? 0.07 : 0.03) * near, this.wide ? -0.1 : 0, k), y: BENCH + mix(IN[1] + 0.14 * near, 0.85, k), z: mix(IN[2], 0.4, k), tilt: 0.16, turn: 0.12, far }; this.goal = { ...this.at };
  }
  get small() { return this.phase === 'kiln' ? 0.8 * (1 - 0.5 * this.out) : super.small; }
  // t: how far the acting is. burnt: how long the kiln has been on the screen, which is longer if the fire had to wait.
  kiln(t, burnt = t) {
    const shut = ease(part(t, 2.5, 0.75)), hot = part(t, SHUT, 1.2), open = ease(part(t, SHUT + FIRE, OPEN)), after = t - SHUT - FIRE - OPEN - ARRIVES, d = shut * (1 - open), at = DOOR.off.map((v, i) => mix(v, DOOR.on[i], d)), lift = Math.sin(Math.PI * d) * 0.3, { tall: TALL } = this;
    // Down onto the shelf, just inside the arch. There they are let go of, and the tweezers go out the same way.
    const down = ease(part(t, 0.05, 0.95)), set = ease(part(t, 0.98, 0.14)), { caught } = this; if (caught && t < SHUT) {
      const { guest: g } = this; g.rotation.z = 0.1 * Math.sin(t * 9) * (1 - down); const { x, y, z } = caught.at; hang(g, caught.at, IN[0] + x, IN[1] + y + (1 - down) * DROP[0] + 0.1 * (1 - set) * TALL, IN[2] + z + DROP[1] * (1 - down)); const loose = part(t, 1.14, 0.1); this.hold(this.carry, IN[0] + x, g.position.y + P.y, IN[2] + z + DROP[1] * (1 - down), caught.wide * (1 + WIDER * loose), ease(part(t, 1.2, 0.5)), { under: true });
    } else this.carry.g.visible = false;
    this.door.position.set(at[0], at[1] + lift, at[2] + 0.7 * Math.sin(Math.PI * d)); this.door.rotation.y = at[3]; this.grab(t < SHUT + FIRE / 2 ? Math.min(part(t, 1.75, 0.72), 1 - part(t, 3.27, 0.7)) : Math.min(part(t, SHUT + FIRE - 0.75, 0.72), 1 - part(t, SHUT + FIRE + OPEN + 0.02, 0.5)));
    const f = 1 + 0.2 * Math.sin(burnt * 23) + 0.12 * Math.sin(burnt * 37), inside = 1 - open; this.light = mix(1, 0.4, hot * inside); this.lamp.intensity = LAMP * (1 + 1.4 * hot * f); this.glow.intensity = 2.2 * hot * f * (0.35 + 0.65 * inside); this.oven.position.y = BENCH + (hot * inside && t <= SHUT + FIRE ? 0.006 * Math.sin(burnt * 60) : 0);
    if (this.cones) { const fired = t > SHUT + FIRE / 2; this.cones[0].visible = !fired; this.cones[1].visible = fired; }      // it is shut by then, so nobody sees them bend
    this.hear('squelch', 40, t, 1.12); this.hear('thud', 60, t, 3.2); this.hear('rumbling', 60, t, SHUT + 0.2); this.hear('rumbling', 80, t, SHUT + 1.6); this.hear('thud', 50, t, SHUT + FIRE); if (after >= 0) this.fate(after);
  }
  // What the kiln made of them.
  fate(t) {
    const how = this.fateOf, { room } = this.trophy; if (!this.fated) {
      this.fated = { t: 0 }; if (how === 'burst') { if (!this.bits) this.shards(); this.fated.bits = this.bits; this.guest.clear(); this.guest.add(this.burst); this.burst.visible = true; }
      else { const s = room.things?.get('hero'); if (s) { const o = s.clone(), { hx, hz } = this.plan, b = s.userData.box, k = 1 / this.k; o.position.set(-hx * k, -b.min.y * k, -hz * k); o.scale.setScalar(k); this.guest.clear(); this.guest.position.set(...IN); this.guest.add(o); } if (this.guest.children.length) this.fated.by = this.by(); }
    }
    this.guest.position.set(...IN); if (how === 'burst') { const g = 9 * this.tall; for (const b of this.fated.bits) { const at = b.from.map((q, i) => q + b.v[i] * t), ground = b.size * 0.6; let y = b.from[1] + b.v[1] * t - (g * t * t) / 2; const lands = (b.v[1] + Math.sqrt(b.v[1] ** 2 + 2 * g * Math.max(0, b.from[1]))) / g, s = Math.min(t, lands); if (t > lands) { at[0] = b.from[0] + b.v[0] * lands; at[2] = b.from[2] + b.v[2] * lands; } y = Math.max(ground, y); b.o.position.set(at[0], y, at[2]); b.o.rotation.set(...b.spin.map((q) => q * s)); b.o.scale.setScalar(b.k); } this.hear('loud_pop', 100, t, 0); this.hear('potion_crash_and_break', 80, t, 0.06); this.hear('bone_rattle', 50, t, 0.6); }
    else if (this.fetched(t - LEAVES)) return;
    else if (how === 'cracked') { this.guest.rotation.z = t < 0.7 ? 0.03 * Math.sin(t * 50) : 0; this.hear('sharp_crack', 90, t, 0); this.hear('sharp_crack', 70, t, 0.35); this.hear('bone_rattle', 40, t, 0.6); } else { this.guest.scale.setScalar(over(part(t, 0, 0.5)) * 0.06 + 0.94); this.hear('clay_feat', 80, t, 0.1); }
  }

  // They have been fired, and the tweezers come for them, the same way as before. Next they are seen over the place where they belong. Returns whether the tweezers have them.
  fetched(t) {
    const { by } = this.fated, { guest: g, tall } = this; if (!by || t < 0) return false; const nip = part(t, 0.5, 0.1), up = ease(part(t, 0.62, 0.55)), { x, y, z } = by.at; g.rotation.z = 0.1 * Math.sin(t * 9) * up; g.scale.setScalar(1); hang(g, by.at, IN[0] + x, IN[1] + y + DROP[0] * up, IN[2] + z + DROP[1] * up);
    this.hold(this.carry, IN[0] + x, g.position.y + P.y, IN[2] + z + DROP[1] * up, by.wide * (1 + WIDER * (1 - nip)), 1 - ease(part(t, 0, 0.5)), { under: true }); this.hear('thud', 40, t, 0.55); return nip > 0;
  }

  // ---- the finished sculpture ----
  // First all of it is seen, and then, in the treasure room, the tweezers set the hero down in their place. They have been fired, so they do not give: they knock and stand. Of whoever burst it is the face that is still missing.
  put(t) {
    const s = this.hero, { setter: w } = this; if (!s) return; if (!this.last) this.last = this.lastOf(s); const { o, home, by, wide } = this.last; s.visible = true; if (!o) return;
    const off = 1 - ease(part(t, 0.1, 0.85)), loose = part(t, 1, 0.12), held = t < 1, go = ease(part(t, 1.12, 0.6)), { x, y, z } = this.hold(w, by.x, by.y, by.z, wide * (1 + WIDER * loose), held ? off : go, { more: held ? Math.max(1, (1.2 * (this.from || 0)) / (REACH[0] * w.g.scale.x)) : 1 }); o.visible = w.g.visible || !held; if (held) o.position.set(home.x + x, home.y + y, home.z + z); else o.position.copy(home); this.hear(this.fateOf === 'burst' ? 'bone_rattle' : 'thud', 70, t, 0.95);
  }
  // What is set down last, and where it is held. In the sculpture nothing is turned, or any other size than here.
  lastOf(s) {
    const { hx, hz, F, big, rings, burst } = this.plan, o = burst ? s.getObjectByName('face') : s, top = F + rings * 0.085, yaw = this.setter.g.rotation.y, half = big * 0.3; if (!o) return {}; const { at, wide } = grasp(o, yaw, burst ? null : new THREE.Box3(new THREE.Vector3(hx - half, top, hz - half), new THREE.Vector3(hx + half, top + big * 1.3, hz + half))); this.setter.g.scale.setScalar(this.k); return { o, home: o.position.clone(), by: at, wide };
  }
  finish() {
    if (!this.playing) return; this.playing = false; this.act = this.posed = null; this.light = 1; this.stage.renderer.toneMappingExposure = this.exposure; this.show(true); this.shop.removeFromParent(); this.corner.clear(); this.dim(); this.setter.clear(); this.carry.clear(); this.crew.removeFromParent(); this.shop = null; const s = this.trophy.room.things.get('hero'); if (s) { s.visible = true; s.position.set(0, 0, 0); } const { o, home } = this.last || {}; if (o) { o.visible = true; o.position.copy(home); } this.trophy.first?.catch?.(() => {}); this.sound('clay_end', 70); this.begin(this.home + 1); this.done(); this.stage.dirty = true;
  }
}
