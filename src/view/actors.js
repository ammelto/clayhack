// Creatures, and the acting out of cues from the director. The game never waits for this: calling play() again
// hurries whatever is still going on to its end, and everyone carries on from where they visibly are.
import * as THREE from 'three';
import { hop, squash } from 'claymation/kit';
import { COLS, HERO } from '../protocol.js';
import { castOf, colorOf, dent, heal, worn } from '../models/bodies/dented.js';
import { Fall } from '../models/bodies/laid.js';
import { eyesOf, fidget } from '../models/bodies/eyes.js';
import * as shelf from '../models/shelf.js';
import { aim, aimed, swing } from './aim.js';
import { arm, thin } from './hands.js';
import { tint } from './tint.js';
import { DELTA } from '../ui/controls/schemes.js';
import { WAIT, inspect, partly, wayFor } from './inspect.js';
import { Legs, planted, solesOf, stepping } from './feet.js';
import { RATE, SETTLES, gaitFor, learning, learnt, plain, step as stepped } from './gaits.js';
import { Grip, flattened, kneaded, poured } from './grip.js';
import { startFor } from './giveway.js';
import { Limber } from './limber.js';
import { gaitOf } from './memory.js';
import { Missiles, THROW } from './missiles.js';
import { HIT, TRAIL, pose as strike, styleFor } from './moves.js';
import { MOST, RUSH, lasts, pocket, trip } from './pocket.js';
import { FALLS, LIES, RISES, Slump, raised, slumped } from './slump.js';
import { Ways } from './ways.js';

const LAST = { move: 0.25, attack: 0.5, die: 0.55, beat: 0.09, enter: 5 / 12 };      // seconds each kind of cue takes
const GAP = { move: 0.17, attack: 0.36, die: 0.3, beat: 0.09, enter: 0.08 };        // and how long until the next step
const TURNS = { growth: 0.7, magic: 0.85 };      // how long it takes until one shape has turned into another. The game goes on meanwhile
const SIZE = [0.72, 0.85, 1, 1.18, 1.35, 1.5, 1.5, 1.7];
const turnTo = (a, b, t) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * t; };
const ease = (was, to, by) => was + Math.max(-by, Math.min(by, to - was));
const JOINTS = { right: 'arm-right', left: 'arm-left', head: 'head', tail: 'tail', ear: 'ear' }, BITS = [['swipe', 15], ['scratch', 15], ['chomp', 15], ['pow', 11], ['spark', 7]], bit = ([name, color]) => ({ kind: 'effect', name, color });
// Dying, pose by pose: a start, and then over, the way a figure falls off its feet. DOWN is how far they have fallen, 0 to 1, and THUD how tall that has them.
// Then their corpse is there in their place, just as they lie. If there is none they lie for one pose more, and SINK into the floor.
const DOWN = [0, 0.06, 0.25, 0.62, 1, 1, 1], THUD = [1.08, 1, 1, 1, 0.86, 1.03, 1], SINK = 4, WAITS = 3;      // WAITS: seconds, for a corpse that is still on the sculptor's bench
// A twitch has four poses. How far each kind of joint goes in it.
const JERK = [0.7, 1, -0.35, 0.12], HABITS = { ear: (k) => ({ ear: [0, 0, 0.55 * k] }), tail: (k) => ({ tail: [0, 0.4 * k, 0] }), head: (k) => ({ head: [0, 0.1 * k, 0.2 * k] }) }, FLICK = [0.7, 1.25, 0.4, 1];
const MAKE_ROOM = 0.8;      // how far whoever stands there steps back from what lies there, for each step it was nudged
const IN_HAND = 0.42;      // how big a thing can be and still be held up without hiding whoever holds it
let ball;

class Actor {
  // blows: those it has taken so far (memory.js), a list that goes on growing. gear, level: what the hero has on, and their level of experience, which their shape goes by. kin(): what else it goes by.
  constructor(who, scene, blows = [], gear = null, level = 1, kin = null) {
    this.who = who; this.blows = blows; this.gear = gear; this.level = level; this.kin = kin; this.group = new THREE.Group(); this.body = new THREE.Group(); this.group.add(this.body); scene.add(this.group); this.group.userData.alive = true;
    this.from = new THREE.Vector2(who.x, who.y); this.to = this.from.clone(); this.seen = this.from.clone(); this.facing = this.yaw = who.hero ? 0.35 : 0.2; this.acts = []; this.soles = []; this.lead = 1; this.aside = this.interest = 0; this.phase = Math.random() * 9;
    this.high = 1; this.set = false;      // high: how much of the way up whoever flies is. set: they stand still, as solid clay
    this.dress(who);
  }
  // cause: why they have another shape now, if they have (director.js).
  dress(who, gear = this.gear, cause = null) {
    this.gear = gear; this.who = who; const has = (f) => !!gear?.flags.includes(f), ghostly = who.detected || has('invisible'), wears = who.hero && gear?.worn, spec = { kind: 'creature', name: who.name, letter: who.letter, color: who.color, ...(who.hero && { level: this.level, kin: this.kin?.() }), ...(wears && { wears }) };
    this.aloft = has('floating') || has('flying'); const kind = `${who.name}:${who.color}:${who.steed?.name || ''}:${who.steed?.tint}:${who.pet}:${ghostly}:${who.tint}`, key = `${kind} ${shelf.keyOf(spec)}`;
    if (key === this.wearing) { this.hold(); return; } const same = kind === this.kind && !!this.me; this.wearing = key; this.kind = kind; this.mount = null; if (same) this.hold(); else { this.past = this.me || this.past; this.me = null; }      // the old shape, or the old clothes, stay on until the new are ready
    const wear = (m) => {
      if (this.wearing !== key || this.fallen) return; this.formed(); this.limp(); const old = this.me || this.past, turns = !!old && !!TURNS[cause] && !who.steed && !old.position.y; this.past = null; this.body.clear(); if (turns) this.body.add(old); else if (old) heal(old); const o = this.me = tint(m.clone(), who.tint), size = SIZE[who.size] ?? 1; o.scale.multiplyScalar(size);
      if (ghostly) thin(o, 0.4); this.body.add(o); this.whole = m; this.big = size; for (const b of this.blows) dent(o, b); this.flat = !!m.userData.facesCamera; this.findJoints(); this.eyes = eyesOf(o).map((e) => ({ e, was: e.scale.y })); this.tongue = o.getObjectByName('tongue'); this.legs = who.steed ? null : Legs.of(o); this.stands = null; if (!who.steed) { this.soles = solesOf(m); this.size = size; } this.held = null; this.hold(); this.ride(); if (turns) { o.visible = false; this.act('change', { cause, old }); } else if (!old) this.act('enter');
      if (who.pet) { const put = (h) => { if (this.me !== o) return; const t = h.clone(); t.position.y = new THREE.Box3().setFromObject(m).max.y * size + 0.17; this.body.add(t); }, h = shelf.get({ kind: 'effect', name: 'heart', color: 13 }, put); if (h) put(h); }
    };
    if (who.steed) { const get = (m) => { if (this.wearing !== key) return; this.mount = m; this.ride(); }, m = shelf.get({ kind: 'creature', name: who.steed.name, letter: who.steed.letter, color: who.steed.color }, get); if (m) this.mount = m; }
    const m = shelf.get(spec, wear); if (m) wear(m); else if (!same) { ball ||= shelf.get({ kind: 'object', name: 'clay', cls: 'rock', color: 7 }); if (ball) this.body.add(ball.clone()); }
  }
  // Sit on the steed: a little below its highest point, which is its head.
  ride() { if (!this.mount || !this.me) return; this.limp(); this.soles = solesOf(this.mount); this.size = SIZE[this.who.steed.size] ?? 1; const s = tint(this.mount.clone(), this.who.steed.tint), size = SIZE[this.who.steed.size] ?? 1; s.scale.multiplyScalar(size); this.me.position.y = new THREE.Box3().setFromObject(this.mount).max.y * size * 0.52; this.me.position.z = -0.06; this.me.scale.multiplyScalar(0.85); this.body.add(s); this.steed = s; this.mount = null; }
  // The hero carries what the hero really carries.
  hold() { if (!this.gear || !this.me) return; const { weapon, shield } = this.gear.worn, now = JSON.stringify([weapon, shield]); if (now === this.held) return; this.held = now; arm(this.me, (slot) => this.gear.worn[slot], true); }
  // The joints this body has. How each hangs at rest is kept, and every pose is turned from there.
  findJoints() { this.joints = {}; this.bent = false; for (const [k, name] of Object.entries(JOINTS)) { const o = this.me.getObjectByName(name); if (!o) continue; const frame = new THREE.Quaternion(); for (let up = o.parent; up && up !== this.me.parent; up = up.parent) frame.premultiply(up.quaternion); this.joints[k] = { o, rest: o.quaternion.clone(), frame, back: frame.clone().invert() }; } }
  // `fix` and `w`: what aim.js adds to it.
  bend(pose, fix = null, w = 0) { if (!pose && !this.bent) return; this.bent = !!pose; for (const [k, j] of Object.entries(this.joints || {})) { const a = pose?.[k], aims = fix?.joint === k; if (!a && !aims) j.o.quaternion.copy(j.rest); else swing(j, a, aims ? fix.turn : null, w); } }
  // One pose of clay that is being formed: whoever turns up is squeezed out of a lump, and whoever changes goes back into one and comes out as something else (grip.js). Says whether there is more to come.
  forms(k, t, calm) {
    const long = k.kind === 'enter' ? LAST.enter : TURNS[k.cause]; if (calm || !this.me || t >= long - 1e-6) { this.formed(); return false; }
    if (!k.grip) {
      this.limber?.rest(); const { old } = k, magic = k.cause === 'magic', seed = this.phase; if (old) { old.visible = this.me.visible = true; } const a = old && colorOf(old), b = old && colorOf(this.me), was = old && Grip.on(old, { seed, size: old.scale.x, other: b, magic });
      k.grip = old && !was ? null : Grip.on(this.who.steed ? this.body : this.me, { seed, size: this.who.steed ? 1 : this.big, ...(old && { colour: a, other: b, magic }) }); k.was = was; if (!k.grip) { this.formed(); return false; } was?.meets(k.grip);
    }
    if (!k.old) { k.grip.pose(kneaded(t / long), t); return true; }
    const half = long / 2, out = t < half, p = out ? t / half : (t - half) / half; k.old.visible = out; this.me.visible = !out; if (k.cause === 'magic') (out ? k.was : k.grip).pose(poured(p, out), t); else (out ? k.was : k.grip).pose(kneaded(out ? 1 - p : p), t); return true;
  }
  // Whatever is still being formed is done.
  formed() { for (const k of this.acts) if (k.kind === 'enter' || k.kind === 'change') { k.over = true; k.grip?.end(); k.was?.end(); if (k.old) { k.old.removeFromParent(); heal(k.old); k.old = null; if (this.me) this.me.visible = true; } } this.acts = this.acts.filter((k) => !k.over); }
  // At rest, as the sculptor made them.
  settle() { this.limber?.rest(); this.bend(null); this.legs?.rest(); for (const { e, was } of this.eyes || []) e.scale.y = was; this.tongue?.scale.setScalar(this.tongue.userData.kept ? 0.001 : 1); }
  // How much of their walk the hero has earned, 0 to 3. Everybody else knows how to go, and so does a hero in the shape of something else, or on a horse.
  get walks() { const { hero, letter, steed } = this.who; return hero && letter === '@' && !steed ? learnt(this.level) : 3; }
  // One pose of a step, `u` poses into it (gaits.js). Whoever rides goes the way the steed does.
  goes(u) { const { steed } = this.who, own = { legs: !!this.legs, arms: !!this.joints?.right, flat: this.flat }; return learning(stepped(this.aloft && !steed ? 'drift' : gaitFor(steed || this.who, steed ? {} : own), u, this.lead), this.walks); }
  // Bends the clay that way, or lets it be as it was made. Clay that is in somebody's hands is left alone.
  flex(clay) {
    const root = this.who.steed ? this.steed : this.me; if (!clay || !root || this.fallen || this.acts.some((k) => k.grip)) { this.limber?.rest(); return; }
    if (this.limber && (this.limber.root !== root || !this.limber.fits(!!clay.whole))) this.limp(); if (!this.limber) { this.bend(null); this.limber = new Limber(root, !!clay.whole); } this.limber.pose(clay);
  }
  limp() { this.limber?.end(); this.limber = null; }
  // Where the body is once it has come to rest on its square: next to what lies there, if anything does.
  spot(here) { const by = here ? MAKE_ROOM : 0; return { x: this.to.x - (here?.to.x || 0) * by, z: this.to.y - (here?.to.z || 0) * by }; }
  // Chooses where the feet will come down there. `lead`: which goes first, or 0 to stand square.
  plan(here, lead) { const { x, z } = this.spot(here); return planted(this.soles, x, z, this.flat ? Math.sin(this.facing) * 0.4 : this.facing, lead, this.size); }
  // They have come down: that is what presses the clay.
  land(terrain, press = true) {
    if (!this.next) return; const gait = gaitOf(this.who); this.stands = this.next; this.next = null; this.stoodAt = this.facing; if (!press || this.aloft || !gait) return;
    if (gait === 'feet') for (const s of this.stands) if (terrain.takes(s.x, s.z)) terrain.memory.tread(this.who, s, s.x, s.z, s.turn);
  }
  // Whoever has no feet is drawn along the floor, and leaves a furrow as far as they have got.
  crawl(terrain, x, z) {
    if (this.aloft || gaitOf(this.who) !== 'belly' || !terrain.takes(this.from.x, this.from.y) || !terrain.takes(this.to.x, this.to.y)) return;
    const w = Math.min(0.3, Math.max(0.08, 0.8 * (this.soles[0]?.w ?? 0.15) * (this.size ?? 1))); this.furrow = terrain.memory.drag(this.furrow, w, { x: this.from.x, z: this.from.y }, { x, z });
  }
  // The next step begins before this one was seen to end: it ends now.
  finish(terrain) { const k = this.acts.find((a) => a.kind === 'move'); if (k && !k.down) { k.down = true; this.crawl(terrain, this.to.x, this.to.y); this.land(terrain); } this.furrow = null; }
  // How it strikes this time, given what it fights with and what is in its hands.
  style(far) {
    const hand = this.me?.getObjectByName('weapon'), own = this.gear ? this.gear.worn.weapon?.name : hand?.children.length > 0; this.struck = (this.struck ?? -1) + 1; this.side = this.struck % 2 ? -1 : 1;
    return styleFor({ fights: this.who.fights, n: this.struck, far, holds: own, hands: !!this.joints?.right });
  }
  // Standing on something: everyone makes room for it.
  share(here) { this.aside = ease(this.aside, here ? 1 : 0, 0.34); if (here) this.room = here.to; }
  // And after a moment the hero turns to it and looks it over. Returns the pose, or null.
  regard(now, here, calm) {
    const sig = here && `${here.thing.kind}:${here.thing.name}:${here.thing.color}`;
    if (this.acts.length || sig !== this.lies) { this.lies = sig; this.rested = now; } const way = now - this.rested >= WAIT ? wayFor(here?.thing, this.gear?.flags.includes('blind')) : null;
    if (way && way !== this.way) { this.way = way; this.since = now; } if (way) this.facing = Math.atan2(here.to.x, here.to.z);
    this.interest = ease(this.interest, way ? 1 : 0, way ? 0.2 : 0.34); if (!this.interest) this.way = null; if (!this.way) return null;
    const { weapon, shield } = this.gear?.worn || {}, w = this.interest; return partly(inspect(this.way, now - this.since, { free: weapon && !shield ? 'left' : 'right', up: this.aloft || !!this.who.steed, calm, head: !!this.joints?.head }), w * w * (3 - 2 * w));
  }
  // What whoever stands still does: a blink now and then, and once in a while a twitch of whatever they have to twitch. Never the same wait
  // twice, and in between they do not move at all. Returns { tall, lean, pose }.
  idle(now, busy, calm) {
    const t = now + this.phase * 7.7, f = fidget(t); for (const { e, was } of this.eyes || []) e.scale.y = was * (busy ? 1 : f.lid);
    const round = Math.floor(t / 3.4), pose = busy || calm || f.tall === 1 ? -1 : [1.08, 0.93, 1.04, 0.985].indexOf(f.tall), kept = this.tongue?.userData.kept, flick = pose >= 0 && this.tongue && round % 4 !== 1;
    if (this.tongue) this.tongue.scale.set(kept && !flick ? 0.001 : 1, kept && !flick ? 0.001 : 1, flick ? FLICK[pose] : kept ? 0.001 : 1);
    if (pose < 0 || flick) return { tall: 1, lean: 0, pose: null }; const has = Object.keys(HABITS).filter((k) => this.joints?.[k]), pick = has[(round >> 1) % (has.length + (has.length < 2 ? 1 : 0))];
    return pick ? { tall: 1, lean: 0, pose: HABITS[pick](JERK[pose] * (round % 4 > 1 ? -1 : 1)) } : { tall: f.tall, lean: f.lean, pose: null };
  }
  // What aim.js has to know of them. `place`: where they stand.
  poise(place) { return { me: this.me, at: place, yaw: this.flat ? Math.sin(this.facing) * 0.4 : this.facing, joints: this.joints, size: this.who.size }; }
  // A blow lands, once: `hit` is what goes on between two of them (Actors.strike). Its dent is there from now on, but never in the hero, who has a game to finish.
  wound(hit) { if (hit.landed) return; hit.landed = true; const b = hit.aim?.blow; if (!b || !this.me || this.who.hero) return; this.formed(); this.blows.push(b); this.settle(); dent(this.me, b); }
  // The end: from now on this body only falls. Whatever was about to hit them has.
  drop() { this.formed(); for (const k of this.acts) if (k.kind === 'flinch' && k.hit) { k.hit.solve(); this.wound(k.hit); } this.acts = this.acts.filter((k) => k.kind === 'flinch'); this.facing = this.yaw; if (!this.me || this.who.steed) return; this.settle(); this.body.clear(); this.body.add(this.me); this.body.rotation.set(0, 0, 0); }
  away() { this.formed(); this.limp(); this.sunk?.end(); this.group.removeFromParent(); this.fallen?.dispose(); if (this.me) heal(this.me); this.me = null; this.wearing = ''; }
  // Whoever has landed is done with that step, whatever their clay still does.
  act(kind, data = {}) { this.acts = this.acts.filter((k) => k.kind !== 'move' || !k.down); this.acts.push({ kind, t: 0, start: null, ...data }); }
  face(dx, dy) { if (dx || dy) this.facing = Math.atan2(dx, dy); }
}

export class Actors {
  constructor(stage, terrain) {
    this.stage = stage; this.terrain = terrain; if (terrain.crew) terrain.crew.hero = () => this.all.get(HERO)?.to; if (terrain.crew) terrain.crew.others = () => [...this.all.values()].map((a) => a.to).filter((at) => terrain.clay(at.x, at.y) > 0); this.all = new Map(); this.leaving = new Set(); this.queue = []; this.wait = 0; this.now = 0;
    stage.onPose.push((t) => this.pose(t)); this.onStep = null;
    this.marker = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.035, 8, 40).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffe08a })); this.marker.visible = false; stage.scene.add(this.marker); this.ways = new Ways(stage, terrain); this.ways.tall = (x, y) => this.tall(x, y);
    this.kin = () => null;      // the race, gender and alignment of the hero, as they are now (kinOf in game/roles.js)
    this.gear = null; this.level = 1; this.hidden = null; this.pockets = new Set(); this.bits = new Set(); for (const b of BITS) shelf.get(bit(b)); this.missiles = new Missiles(this); this.onCue = () => {};      // told about everything but the map as its moment comes, for sounds and announcements
  }
  get busy() { return this.queue.length > 0; }
  // Whoever and whatever moves belongs to the level it is on.
  get scene() { return this.terrain.scene || this.stage.scene; }

  // Whoever was still being formed is done too: the player has gone on.
  play(steps) { if (this.held) { this.queue.push(...steps); return; } while (this.queue.length) this.step(this.queue.shift(), true); for (const a of this.all.values()) a.formed(); this.queue.push(...steps); this.wait = this.now; this.advance(); }
  // While the hero comes back to life nothing else happens yet: what the game has done meanwhile waits, and is then seen from the start.
  get held() { return !!this.stage.returns || (!!this.death && !this.death.down); }
  finish() { while (this.queue.length) this.step(this.queue.shift(), true); this.missiles.finish(); }

  advance() {
    if (this.held) { this.wait = this.now; return; }
    while (this.queue.length && this.now >= this.wait - 1e-6) {
      if (this.unmade(this.queue)) return;
      const step = this.queue.shift(), dur = this.step(step, false);
      this.wait = Math.max(this.wait, this.now - 1 / 12) + dur;      // counted from when it was due, so poses do not add up to delays
    }
  }

  // A beam or an arrow is gone in a moment, so give the sculptor half a second to have it ready.
  unmade(q) {
    if (!q[0].some((c) => (c.do === 'throw' && !this.missiles.ready(c)) || (c.do === 'cell' && !this.missiles.passes(c) && (c.fly || c.cell.thing?.kind === 'effect') && !this.terrain.ready(c.cell)))) { this.since = null; return false; }
    this.since ??= this.now; return this.now - this.since < 0.5;
  }

  // Start one step. Returns how long to hold before the next.
  step(cues, hurry) {
    let hold = 0; const need = (k) => { hold = Math.max(hold, GAP[k]); };
    // Whoever turns into something else does so to the end before the next thing happens to them, or it would be over before anybody has seen it. Everybody else goes on, and a key ends it.
    const turns = (key, cause) => { if (!hurry && !this.stage.calm && TURNS[cause] && this.queue.some((s) => s.some((c) => c.key === key || c.target === key))) hold = Math.max(hold, TURNS[cause] + 1 / 12); };
    for (const c of cues) {
      if (c.do !== 'cell') this.onCue(c, hurry);
      const a = this.all.get(c.key);
      switch (c.do) {
        case 'reset': { if (this.death) { this.death.body?.end(); this.death.body = this.death.me = null; } this.missiles.finish(); const kept = this.terrain.leave(c.place); if (kept) { kept.actors = [...this.all.values()]; kept.hero = this.all.get(HERO) || null; for (const x of kept.actors) this.still(x); } else for (const x of this.all.values()) x.away(); this.all.clear(); for (const x of this.leaving) x.away(); this.leaving.clear(); for (const b of this.bits) this.scene.remove(b.o); this.bits.clear(); for (const p of this.pockets) this.empty(p); this.terrain.reset(c.place); this.fresh = true; break; }
        case 'cell': if (this.missiles.passes(c) || this.missiles.keep(c)) break; this.missiles.clear(c.cell); this.terrain.set(c.cell, hurry ? null : c.fly, c.ends ? null : c.landed); break;      // ends: missiles.js has seen to its dent
        case 'throw': if (hurry) this.missiles.skip(c); else hold = Math.max(hold, this.missiles.start(c)); break;
        case 'level': this.terrain.enter(c.style ?? this.terrain.style, c.name); break;
        case 'grow': { this.level = c.level || 1; const h = this.all.get(HERO); if (h) { h.level = this.level; h.dress(h.who, h.gear, 'growth'); } break; }
        case 'gear': this.gear = c.gear || c; this.all.get(HERO)?.dress(this.all.get(HERO).who, this.gear); this.stage.mood(this.gear.flags); break;
        case 'enter': { let n = this.all.get(c.who.key); if (n) { n.dress(c.who); this.put(n, c.who.x, c.who.y); } else { n = new Actor(c.who, this.scene, this.terrain.memory.blows(c.who.key), c.who.key === HERO ? this.gear : null, this.level, () => this.kin()); this.all.set(c.who.key, n); } if (c.who.key === HERO) { n.dress(c.who, this.gear); this.follow(n, this.fresh); } else this.meet(c.who); break; }
        case 'change': { const n = this.all.get(c.who.key); n?.dress(c.who, n.gear, c.cause); turns(c.who.key, c.cause); break; }
        case 'move': {
          if (c.key === HERO && this.death && !this.death.down) { const { next } = this.death; this.revive(); next?.(); }
          const m = this.all.get(c.key) || new Actor({ ...c.who, x: c.from.x, y: c.from.y }, this.scene, this.terrain.memory.blows(c.key), null, this.level, () => this.kin()); this.all.set(c.key, m); m.dress(c.who, m.gear, c.cause); turns(c.key, c.cause);
          m.finish(this.terrain); this.rush(m, c.far); m.face(c.to.x - c.from.x, c.to.y - c.from.y);
          if (c.far) this.put(m, c.to.x, c.to.y); else { // Carry on from where it is seen, unless it has fallen behind: then from the last square, not through walls.
            if (m.seen.distanceTo(m.to) < 0.7) m.from.copy(m.seen); else m.from.copy(m.to); m.to.set(c.to.x, c.to.y); m.acts = m.acts.filter((x) => x.kind !== 'move'); m.act('move'); m.lead = -m.lead; m.next = m.plan(this.terrain.under(c.to.x, c.to.y), m.lead); need('move'); if (c.key === HERO) this.terrain.memory.tick(); if (!m.aloft) this.terrain.brush(c.to.x, c.to.y); this.meet(c.who); if (!m.aloft) this.terrain.spring(c.to.x, c.to.y, hurry ? 0 : LAST.move); }
          if (c.key === HERO) { this.follow(m, c.far && m.from.distanceTo(m.to) > 14); } break;
        }
        case 'attack': {
          this.terrain.crew?.hold();
          const t = this.all.get(c.target); if (a && t) { a.face(t.to.x - a.to.x, t.to.y - a.to.y); if (c.hit && !t.aloft && gaitOf(t.who)) this.terrain.memory.blow(t.to.x, t.to.y, t.to.x - a.to.x, t.to.y - a.to.y, t.who); }
          if (hurry && c.hit && t) { const hit = this.strike(a, t, t.to.x - (a || t).to.x, t.to.y - (a || t).to.y); hit.solve(); t.wound(hit); }
          if (!hurry) {
            const dx = t && a ? t.to.x - a.to.x : a ? Math.sin(a.facing) : 0, dy = t && a ? t.to.y - a.to.y : a ? Math.cos(a.facing) : 1, far = Math.max(Math.abs(dx), Math.abs(dy)) > 1.5, land = LAST.attack * HIT;
            const hit = c.hit && t ? this.strike(a, t, dx, dy, far) : null; if (a) { const style = hit?.style || a.style(far); a.act('attack', { dx, dy, style, side: a.side, hit }); if (TRAIL[style]) this.bit(TRAIL[style], a, dx, dy, a.side, land - 0.05); }
            t?.act(c.hit ? 'flinch' : 'dodge', { delay: land, dx, dy, hit }); if (t && c.hit) this.bit('pow', t, -dx, -dy, 1, land, hit); need('attack');
          }
          break;
        }
        case 'pickup': if (a && !hurry) this.take(a, c); break;
        case 'hurt': if (!hurry && a) a.act('flinch', { dx: 0, dy: 0 }); break;
        case 'die': if (a) {
          this.all.delete(c.key); a.drop(); this.terrain.fell(a.who, a.to.x, a.to.y, a.yaw, a.me && castOf(a.me, a.whole)); if (hurry) { if (this.terrain.known.get(a.to.y * COLS + a.to.x)?.thing?.kind !== 'corpse') this.sinks(a); a.away(); break; }
          a.act('die'); this.leaving.add(a); this.terrain.hold(a.to.x, a.to.y, a); if (a.me && !a.who.steed) a.fallen = new Fall(a.body, a.me, a.big, a.whole, this.terrain.remains(a.to.x, a.to.y)?.big); need('die');
        } break;
        case 'exit': if (a) { this.all.delete(c.key); a.away(); } break;
        case 'beat': if (!c.air) need('beat'); break;
        default:
      }
    }
    if (cues.some((c) => c.do === 'cell')) this.fresh = false;
    this.stage.dirty = true; return hold;
  }
  // Whatever they were doing, they are done with it, and stand where it left them.
  still(a) { if (!a.acts.length) return; a.formed(); a.acts = []; a.settle(); const { x, z } = a.spot(this.terrain.under(a.to.x, a.to.y)); a.body.rotation.set(0, 0, 0); a.group.position.set(x, this.footing(a), z); a.group.visible = true; }
  // How high they stand on their square.
  footing(a) { return a.aloft ? 0.32 : this.terrain.height(a.to.x, a.to.y, a.who.letter === ';'); }
  // One blow between two of them. Where it lands is worked out when it is wanted: by then both are where they strike from. `a` may be nobody that can be seen.
  strike(a, t, dx, dy, far = Math.max(Math.abs(dx), Math.abs(dy)) > 1.5) {
    const style = a ? a.style(far) : 'butt', side = a?.side ?? 1, at = (o) => this.where(o), n = (this.hits = (this.hits || 0) + 1), hit = { style, aim: null };
    hit.solve = () => { hit.solve = () => {}; t.formed(); if (t.me) hit.aim = aim({ by: a?.me ? a.poise(at(a)) : a && { size: a.who.size }, on: t.poise(at(t)), dx, dy, style, side, far, n, weapon: a?.gear?.worn.weapon?.name }); }; return hit;
  }
  // Where they stand, for aim.js.
  where(o) { return { ...o.spot(this.terrain.under(o.to.x, o.to.y)), y: o.aloft ? 0.32 : this.terrain.height(o.to.x, o.to.y, o.who.letter === ';') }; }
  // They leave nothing, so the floor takes them in, and keeps some of their colour.
  sinks(a) { if (a.me && !a.who.detected) this.terrain.memory.smear(a.to.x, a.to.y, colorOf(a.me), a.who); }
  // Something to see in the air for a moment, in front of whoever it is: the sweep of a blade, a snap of teeth, a clay star where a blow lands (`hit`: which one).
  bit(name, who, dx, dy, side, wait, hit = null) {
    const m = shelf.get(name === 'puff' ? { kind: 'effect', name: 'cloud', color: who.who.color ?? 7 } : bit([name, BITS.find(([n]) => n === name)[1]])); if (!m) return;
    const l = Math.hypot(dx, dy) || 1, size = Math.min(1.3, SIZE[who.who.size] ?? 1), near = name === 'pow' ? 0.28 : name === 'spark' ? 0.9 : 0.58; const o = m.clone(); o.visible = false; o.traverse((x) => { x.castShadow = false; }); this.scene.add(o);
    this.bits.add({ o, name, side, at: this.now + wait, x: who.to.x + dx / l * near, z: who.to.y + dy / l * near, y: name === 'pow' ? 0.5 : name === 'spark' && !dx && !dy ? 0 : 0.36 * size + (who.aloft ? 0.32 : 0), turn: Math.atan2(dx, dy), size, hit });
  }
  poseBits(now) {
    for (const b of this.bits) {
      const p = (now - b.at) / (b.name === 'pow' ? 0.26 : 0.25); b.o.visible = p >= 0; if (p < 0) continue; const spot = b.hit?.aim?.spot; if (spot) { b.x = spot.x; b.y = spot.y; b.z = spot.z; b.hit = null; }      // right where it landed
      if (p >= 1) { this.scene.remove(b.o); this.bits.delete(b); continue; }
      const swell = b.name === 'pow' ? 0.55 + 0.6 * Math.sin((0.25 + p * 0.75) * Math.PI) : 1; b.o.position.set(b.x, b.y, b.z); b.o.rotation.set(b.name === 'pow' ? -0.7 : 0, b.name === 'pow' ? 0 : b.turn + (b.name === 'swipe' ? b.side * (0.7 - 1.4 * p) : 0), b.name === 'pow' ? p * 0.6 + b.x : b.name === 'scratch' ? b.side * 0.35 : 0);
      b.o.scale.setScalar(b.size * swell * (b.name === 'puff' || b.name === 'spark' ? 0.4 + 0.4 * p : 1)); if (b.side < 0 && b.name !== 'pow') b.o.scale.x *= -1;
      if (b.name === 'chomp') { const open = 0.17 * Math.max(0, 1 - p * 2.4); b.o.getObjectByName('upper').position.y = open; b.o.getObjectByName('lower').position.y = -open; }
    }
  }
  // The hero takes something off the floor. What is taken in the same moment goes the same way, one after another.
  take(a, { x, y, thing }) {
    let p = [...this.pockets].find((k) => k.who === a && k.act.start === null && k.x === x && k.y === y);
    if (!p) { this.rush(a); const { weapon, shield } = a.gear?.worn || {}, delay = a.acts.some((k) => k.kind === 'move' && !k.down) ? LAST.move : 0; p = { who: a, x, y, ...this.terrain.rest(x, y, thing), free: weapon && !shield ? 'left' : 'right', items: [], act: null }; a.act('pocket', { p, delay }); p.act = a.acts.at(-1); this.pockets.add(p); }
    if (p.items.length >= MOST) return; const n = p.items.length, it = { o: new THREE.Group(), dx: n ? Math.cos(n * 2.4) * 0.12 : 0, dz: n ? Math.sin(n * 2.4) * 0.12 : 0, turn: p.turn + n * 1.3, size: n ? this.terrain.rest(x, y, thing).size : p.size }; p.items.push(it); this.lay(p, it); this.scene.add(it.o);
    const put = (m) => { if (it.home) return; const b = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3()); it.fit = Math.min(1, IN_HAND / Math.max(b.x, b.y, b.z)); const o = tint(m.clone(), thing.tint); worn(o, n ? null : p.body); it.o.add(o); }, { kind, name, cls, letter, color } = thing || {}, m = thing && shelf.get(kind === 'object' ? { kind, name, cls, color } : { kind, name, letter, color }, put); if (m) put(m);
  }
  // Where it lay, with whatever lay beside it round about.
  lay(p, it) { it.o.position.set(p.x + p.to.x * p.by + it.dx, p.floor, p.y + p.to.z * p.by + it.dz); it.o.rotation.y = it.turn; it.o.scale.setScalar(it.size); }
  // Walking off: nobody bends down any more, and what is still out goes straight home. `drop`: they are somewhere else altogether.
  rush(a, drop) { for (const p of this.pockets) if (p.who === a) { if (drop) this.empty(p); else p.rushed ??= this.now; } a.acts = a.acts.filter((k) => k.kind !== 'pocket'); }
  empty(p) { for (const it of p.items) { this.scene.remove(it.o); heal(it.o); } this.pockets.delete(p); }
  // Where a hand and a pocket are, now that the body is in its pose.
  reachOf(a, free) {
    a.group.updateWorldMatrix(true, true); const side = free === 'right' ? 1 : -1, h = a.joints?.[free] && a.me?.getObjectByName(side > 0 ? 'weapon' : 'shield'), size = a.who.steed ? 1 : a.size ?? 1, body = (x, y, z) => a.body.localToWorld(new THREE.Vector3(x * size, y * size + (a.who.steed ? a.me?.position.y || 0 : 0), z * size));
    const hand = h ? h.getWorldPosition(new THREE.Vector3()) : body(0, 0.4, 0.3); hand.y += 0.03; return { hand, pocket: body(side * 0.15, 0.24, 0.05) };
  }
  posePockets(now) {
    for (const p of this.pockets) {
      const { who: a, act, items } = p, t = act.start === null ? -1 : now - act.start, { hand, pocket: home } = this.reachOf(a, p.free); p.by = Math.min(1, p.by + 0.35); let out = 0;
      items.forEach((it, i) => {
        if (it.home) return; const w = p.rushed == null ? null : (now - p.rushed) / RUSH, k = w === null ? trip(t, i, items.length) : w < 1 ? { held: true } : null;
        if (!k) { it.home = true; this.scene.remove(it.o); heal(it.o); this.onCue({ do: 'pocketed' }); return; } out++; if (k.held && !it.held) { it.held = true; if (w === null && i === items.length - 1) this.onCue({ do: 'plucked' }); }
        if (w !== null) { it.from ??= { at: it.o.position.clone(), size: it.o.scale.x }; it.o.position.lerpVectors(it.from.at, home, w); it.o.scale.setScalar(it.from.size * (1 - 0.7 * w)); return; }
        const s = it.size * k.size * (1 + ((it.fit ?? 1) - 1) * Math.max(k.off, k.home)); this.lay(p, it); it.o.position.lerp(hand, k.off).lerp(home, k.home); it.o.position.y += k.hop; it.o.scale.set(s / Math.sqrt(k.tall), s * k.tall, s / Math.sqrt(k.tall));
      });
      this.stage.dirty = true; if (!out) this.pockets.delete(p);
    }
  }
  // Who they are may tell the player what kind of room this is, unless nothing is what it seems.
  meet(who) { if (!this.gear?.flags?.includes('hallucinating')) this.terrain.meet(who, who.x, who.y); }
  put(a, x, y) { a.from.set(x, y); a.to.set(x, y); a.seen.set(x, y); a.acts = a.acts.filter((k) => k.kind !== 'move'); a.stands = a.next = a.furrow = null; }
  follow(a, jump) { this.stage.look(a.to.x, a.to.y, jump); }
  // The ring that shows where the hero is aiming. The camera goes along, and comes back when it is over.
  // Takes somebody off the map, just as they stand there, for a hand to carry away (view/ending.js). Nobody is left behind.
  lift(key) { const a = this.all.get(key); if (!a) return null; if (key === HERO) this.revive(); a.formed(); this.all.delete(key); a.group.removeFromParent(); return a; }
  mark(at) { this.aiming = !!at; const was = this.marker.visible, me = this.all.get(HERO); this.marker.visible = !!at; if (at) { this.marker.position.set(at.x, 0.12 + this.terrain.clay(at.x, at.y), at.y); this.stage.look(at.x, at.y); } else if (was && me) this.follow(me); this.stage.dirty = true; }

  // The ring on the square beside the hero where a step, a kick or a throw would go: a gamepad's stick, or a thumb, points there. step: 0 to 7, clockwise from straight on, or null. up: which way straight on is on the map, or it goes by the picture.
  point(step, up = null) { this.pointed = step === null ? null : { step, up }; if (step === null) { if (!this.aiming) this.marker.visible = false; } this.stage.dirty = true; }
  ahead(a) { const { step, up } = this.pointed, [dx, dy] = DELTA[(step + (up ?? this.stage.facing ?? 0)) % 8], x = a.to.x + dx, y = a.to.y + dy; this.marker.visible = !this.aiming && !this.ways.on; this.marker.position.set(x, 0.05 + this.terrain.height(x, y), y); }
  // The same as one of the eight ways on the map, for the arrows (ways.js).
  get way() { const p = this.pointed; return p ? (p.step + (p.up ?? this.stage.facing ?? 0)) % 8 : null; }
  // How high whoever stands on a square is, or 0, for a click on them.
  tall(x, y) { let most = 0; for (const a of this.all.values()) if (a.to.x === x && a.to.y === y && !this.hidden?.has(a.who.key)) most = Math.max(most, 0.95 * Math.min(1.35, SIZE[a.who.size] ?? 1) + (a.who.steed ? 0.35 : 0) + (a.aloft ? 0.32 : 0)); return most; }

  // While a boulder rolls, whoever would meet it on their way waits until it is past, and whoever it rolled over comes back up behind it.
  giveWay(now) {
    const rolls = [...this.terrain.rolling?.values() || []]; if (!rolls.length) return;
    for (const a of this.all.values()) {
      const move = a.acts.find((k) => k.kind === 'move' && !k.down), enter = a.acts.find((k) => k.kind === 'enter'), k = move || enter; if (!k) continue; if (move && enter?.start > now) enter.start = now;
      const begun = k.start !== null && k.start <= now, point = (v) => ({ x: v.x, y: v.y }); if (begun && !move) continue;
      k.start = startFor({ from: point(move ? a.from : a.to), to: point(a.to), last: move ? LAST.move : 0, unseen: !move }, begun ? k.start : now - 1 / 24, rolls, now, begun);
    }
  }

  // The hero dies: once whatever did it has been seen, they sink down where they stand, and then done() is called, once. They stay down until they rise(), or are taken away. begun: called as they begin to. Whoever is still coming up from the last time is let up first.
  slump(done, begun = () => {}) { const d = this.death; if (d && !d.down && !this.stage.calm) { d.next = () => this.slump(done, begun); return; } this.revive(); this.death = { begun, done, start: null, since: this.now, down: true, p: 0, body: null, me: null }; this.stage.dirty = true; }
  // after: in how many seconds. Whoever goes somewhere before that is up at once.
  rise(after = 0) { const d = this.death; if (!d) return; if (d.start === null) { this.revive(); return; } d.down = false; d.start = this.now + after; }
  // At once: whoever lay there stands again.
  revive() { const d = this.death; this.death = null; d?.body?.end(); this.stage.dirty = true; }
  // The hero's body as it was sculpted, standing up, for whoever takes it away.
  model() { const a = this.all.get(HERO), d = this.death; if (!a) return null; d?.body?.end(); a.settle(); const c = a.me?.clone() || null; if (d) { d.body = d.me = null; this.dying(a, this.now); } return c; }
  dying(a, now) {
    const d = this.death, { calm } = this.stage; if (d.start === null) { if (d.down && !calm && now - d.since < 3 && (this.queue.length || a.acts.some((k) => !k.down) || this.missiles.busy)) return; if (d.down) a.acts = a.acts.filter((k) => !k.down); d.start = now; if (d.down) d.begun(); }
    if (d.me !== a.me) { d.body?.end(); a.formed(); a.settle(); d.me = a.me; d.body = a.me && !a.who.steed ? Slump.on(a.me, { seed: a.phase }) : null; }      // whoever rides has the horse to hold them
    const t = now - d.start, p = calm ? 1 : Math.max(0, Math.min(1, t / (d.down ? FALLS : RISES))); if (!d.down && p >= 1) { this.revive(); d.next?.(); return; } if (!d.down || !a.set) d.body?.pose(d.down ? slumped(p) : raised(p), t);
    if (d.down && d.done && (calm || t >= FALLS + LIES)) { const { done } = d; d.done = null; done(); }
  }

  // Twelve times a second, put everyone in their next pose.
  pose(now) {
    this.now = now; this.advance(); this.giveWay(now); this.poseBits(now);
    for (const a of [...this.all.values(), ...this.leaving]) {
      const set = this.sets(a, now); if (set && a.set) { if (a.who.key === HERO && this.death) this.dying(a, now); continue; }      // solid clay, and just as it was
      const swims = a.who.letter === ';', on = (at) => (a.aloft ? 0 : this.terrain.height(at.x, at.y, swims)); let base = on(a.to), x = a.to.x, z = a.to.y, y = 0, s = 1, scale = 1, lean = 0, roll = 0, turn = 0, bent = null, aims = null, much = 0, going = null, feet = null, clay = null, unseen = false, thud = 1;
      a.acts = a.acts.filter((k) => {
        if (k.over) return false; k.start ??= now - 1 / 24 + (k.delay || 0); const t = now - k.start; if (t < 0) { if (k.kind === 'move') { x = a.from.x; z = a.from.y; base = on(a.from); } else if (k.kind === 'enter') unseen = true; return true; }
        if (k.kind === 'move') { const p = Math.min(1, t / LAST.move); x = a.from.x + (a.to.x - a.from.x) * p; z = a.from.y + (a.to.y - a.from.y) * p; base = on(a.from) * (1 - p) + base * p; if (!k.down) { a.crawl(this.terrain, x, z); going = p; } if (p >= 1 && !k.down) { k.down = true; a.furrow = null; a.next = a.plan(this.terrain.under(a.to.x, a.to.y), a.lead); a.land(this.terrain); }
          const hops = this.stage.calm || !a.walks, b = hops ? plain(t * RATE, !a.aloft && gaitOf(a.who) === 'belly') : a.goes(t * RATE); if (!hops) bent = b; y = b.y || 0; s = b.s ?? 1; lean = b.lean || 0; roll = b.roll || 0; turn = b.turn || 0; feet = b.feet; clay = b.clay; return t < LAST.move + (hops ? 0.06 : SETTLES / RATE); }
        if (k.kind === 'attack') { let p = Math.min(1, t / LAST.attack); if (Math.abs(p - HIT) < 0.5 / 12 / LAST.attack) p = HIT; k.hit?.solve(); const fix = k.hit?.aim?.fix, w = fix ? aimed(p) : 0, b = strike(k.style, p, k.side, a.joints || {}), l = Math.hypot(k.dx, k.dy) || 1, reach = (b.reach || 0) + (fix?.reach || 0) * w; if (fix) { aims = fix; much = w; } x += k.dx / l * reach; z += k.dy / l * reach; y = b.y || 0; s = b.s ?? 1; scale = b.grow ?? 1; lean = b.lean || 0; roll = b.roll || 0; turn = b.turn || 0; bent = b; clay = null; return p < 1; }
        if (k.kind === 'throw') { const p = Math.min(1, t / THROW), b = strike(k.style, p, k.side, a.joints || {}), reach = b.reach || 0; x += k.dx * reach; z += k.dy * reach; y = b.y || 0; s = b.s ?? 1; scale = b.grow ?? 1; lean = b.lean || 0; turn = b.turn || 0; bent = b; return p < 1; }
        if (k.kind === 'pocket') { const n = k.p.items.length, b = pocket(t, n, { free: k.p.free, up: a.aloft || !!a.who.steed || this.stage.calm, head: !!a.joints?.head }); a.facing = Math.atan2(k.p.to.x, k.p.to.z); lean = b.lean; roll = b.roll || 0; s = b.s; bent = b; return t < lasts(n); }
        if (k.kind === 'flinch') { if (k.hit) { k.hit.solve(); a.wound(k.hit); } const p = Math.min(1, t / 0.34), w = Math.sin(p * Math.PI), l = Math.hypot(k.dx, k.dy) || 1; x += k.dx / l * 0.2 * w; z += k.dy / l * 0.2 * w; s = 1 - 0.32 * w; roll = 0.22 * w * (a.phase > 4 ? 1 : -1); return p < 1; }
        if (k.kind === 'dodge') { const p = Math.min(1, t / 0.32), w = Math.sin(p * Math.PI), l = Math.hypot(k.dx, k.dy) || 1; x += -k.dy / l * 0.16 * w; z += k.dx / l * 0.16 * w; roll = 0.2 * w; return p < 1; }
        if (k.kind === 'die') {
          const n = Math.floor(t * 12 + 1e-6), left = this.terrain.remains(a.to.x, a.to.y), down = DOWN.length - 1; if (!a.fallen) { s = n < 2 ? 1.1 : Math.max(0.12, 1.1 - n / 6); if (n > 5) a.gone = true; return !a.gone; }
          a.down = DOWN[n] ?? 1; a.fallen.fall(a.down); thud = THUD[n] ?? 1; if (n < down) return true; if (left && (left.made || t > WAITS)) { a.gone = true; return false; } if (left) return true;
          // Nothing is left of them: they are pressed flat where they lie, and the floor keeps the smear.
          const p = (n - down) / SINK; if (n === down) this.sinks(a); if (a.sunk === undefined) { a.body.updateMatrix(); a.me.updateMatrix(); a.sunk = this.stage.calm ? null : Grip.on(a.me, { seed: a.phase, frame: a.body.matrix.clone().multiply(a.me.matrix) }); } if (a.sunk) a.sunk.pose(flattened(p), t); else y = -(a.fallen.high + 0.02) * p; a.gone = p >= 1; return !a.gone;
        }
        if (k.kind === 'enter' || k.kind === 'change') { if (k.cause === 'magic' && !k.grip && !this.stage.calm) this.bit('spark', a, 0, 0, 1, 0); return a.forms(k, t, this.stage.calm); }
        return false;
      });
      if (a.gone) { this.terrain.release(a.to.x, a.to.y, a); a.away(); this.leaving.delete(a); continue; }
      a.seen.set(x, z); const hero = a.who.key === HERO, under = this.terrain.under(a.to.x, a.to.y), here = under || a.acts.find((k) => k.kind === 'pocket')?.p || null, look = hero && !this.death && a.regard(now, under, this.stage.calm); a.share(here);
      if (a.aside) { x -= a.room.x * MAKE_ROOM * a.aside; z -= a.room.z * MAKE_ROOM * a.aside; } if (look) { lean += look.lean || 0; roll += look.roll || 0; y += look.y || 0; s *= look.s ?? 1; bent ||= look; }
      if (a.aloft) { const to = set || (hero && this.death?.down && this.death.start !== null) ? 0 : 1; a.high = this.stage.calm ? to : a.high + Math.max(-0.34, Math.min(0.34, to - a.high)); base += (1 - a.high) * this.terrain.height(a.to.x, a.to.y, swims); y += (0.32 + 0.05 * Math.sin(now * 2.4)) * (1 - (a.down || 0)) * a.high; } a.set = set && (!a.aloft || !a.high);
      if (hero && this.death) this.dying(a, now); const limp = hero && !!this.death?.body, still = a.fallen || limp ? { tall: 1, lean: 0, pose: null } : a.idle(now, a.acts.length > 0 || set, this.stage.calm); if (still.pose && !bent) bent = still.pose; if (!look) lean += still.lean; y += this.terrain.lift(Math.round(x), Math.round(z));
      a.group.visible = !unseen && !this.hidden?.has(a.who.key);
      a.yaw = turnTo(a.yaw, a.fallen ? a.yaw : !a.flat ? a.facing : this.stage.angle + Math.sin(a.facing - this.stage.angle) * 0.4, 0.55);
      a.group.position.set(x, y + base, z); a.group.rotation.y = a.yaw; if (a.fallen) squash(a.group, thud); else { a.body.rotation.set(lean, turn, roll); a.flex(limp ? null : clay); a.bend(bent, aims, much); squash(a.body, s * (look ? 1 : still.tall)); a.body.scale.multiplyScalar(scale); }
      if (!limp) this.stance(a, here, base + this.terrain.lift(a.to.x, a.to.y), going, feet);
      if (hero) { this.stage.torch.position.set(x, 2.1, z + 0.9); this.ways.pose(a.to, this.way); if (this.pointed) this.ahead(a); }
    }
    this.posePockets(now); this.missiles.pose(now);
  }
  // Whether somebody is only a figure of clay by now, which nobody imagines moving: whatever they were doing they have done. Whoever floats is set down, since clay does not stay up by itself. The hero falls first.
  sets(a, now) { if (a.acts.length || a.fallen || !this.stage.solid?.(a.to.x, a.to.y)) return false; const d = this.death; return a.who.key !== HERO || !!(d?.down && d.start !== null && (this.stage.calm || now - d.start > FALLS)); }
  // Puts the feet where they belong, now that the body is in its pose. `going`: how far through a step it is, or null, and `feet`: where they are in the middle of it.
  stance(a, here, floor, going, feet) {
    if (a.fallen || !a.me) return; if (a.aloft) { a.stands = null; if (going !== null && feet) a.legs?.swing(feet, a.lead); else a.legs?.rest(); return; }
    if (going === null && a.acts.every((k) => k.kind === 'pocket')) {      // at rest: whoever has shuffled aside, or turned round, puts their feet down anew
      const { x, z } = a.spot(here), at = a.stands?.at, moved = at && Math.hypot(at.x - x, at.z - z) > 0.06, turned = Math.abs(Math.sin((a.facing - (a.stoodAt ?? a.facing)) / 2)) > 0.24;
      if (!a.stands || ((moved || turned) && a.aside === (here ? 1 : 0))) { a.next = a.plan(here, 0); a.land(this.terrain, !!moved); }
    }
    if (a.stands && !a.stands.at) a.stands.at = a.spot(here); if (a.legs && a.acts.some((k) => k.grip)) a.legs.rest(); else if (a.legs && going !== null && feet) a.legs.swing(feet, a.lead); else if (a.legs && (a.next || a.stands)) a.legs.reach(going === null || !a.next ? a.stands || a.next : stepping(a.stands, a.next, a.lead, going), floor, a.size);
  }
}
