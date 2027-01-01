// The world of diorama.js as it comes up round the hero while the game is played. This is the sculptor's imagination, so nobody is at work here and no hand is ever seen: the clay does it by itself. The more
// of the land round a place has been explored, the more of what belongs there is there (sharesOf in diorama.js). It is made fast and in the same stop motion as the walls when they are found (stir.js), in step with the hero.
// It comes in two goes. The first is as large as what was found: a small thing now and then in a passage, and round a room a good many (first). All the rest comes over time, for whoever stops to watch (work).
// Both are the work of one pair of hands, that go from spot to spot, and at each from what is large to what is small: making.js says what comes next. So at any time there is one place where something is being made.
// It is made the way a potter makes it, as if by hands you can't see (grip.js): where a building is going to be the clay is scored and slipped, its foot is pinched up out of the slab, drawn up and drawn up again, and its roof is stuck on top and worked in.
// A tree or a rock is pinched up in two goes, and the pebbles of a path are pushed in with a thumb.
// The game waits for none of it. The barer the clay, the more there is still to find near it, and once a level is known all of it stands there.
//
// What is kept with the game (atlas.js) is what belongs there by now. This only sees to it that the same is there to be seen: what is new comes up, and what is gone is pressed back into the clay.
//   - If a floor is found under a building, it is pressed flat and comes up again in another spot. What lies by the way is pushed along before the hero, and rolled and smeared into the clay there (plough.js). The cobbles of a path are pushed in.
//   - What is small and out of the picture is there at once, and so is everything on a level the hero comes back to.
//   - When the hero does a great deed, the class they belong to takes over a part of every level (claim.js). What stands there is squeezed down, and out of the same clay comes what it is from now on. What is kept with the game does not know of it: it says what
//     the place was meant to be.
//
// To see what is ripe and what belongs there takes a moment, so it is spread over a few poses (SLICE), and over the pictures between them (think). All of it is for show. It makes no sound, takes no turn and answers no key.
import * as THREE from 'three';
import { COLS } from '../protocol.js';
import * as shelf from '../models/shelf.js';
import { decorNamed, sceneryNamed } from '../models/registry.js';
import { colorOf } from '../models/bodies/dented.js';
import { isCenter } from './centers.js';
import { asOf, holdings, stepOf } from './claim.js';
import { TOP, heightAt } from './dig.js';
import { BITS, GROUND, LOTS, clear, emptyWorld, found, growing, isSmall, liftAt, lieOf, modelsOf, nearer, placeFor, planOf, seatOf, sizeOf, stepClear, stoodIn, styleOf, survey, wide, workOf } from './diorama.js';
import { OFF } from './rigs.js';
import { RULE } from './unseen.js';
import { all, told } from './garnish.js';
import { Grip, PUSHES, STICKS, flattened, made, makes, outOf, pinched, pinches, pushed, stuck, wayOf } from './grip.js';
import { PRESSED, PUSHES as TIMES, aheadOf, heldAt, ploughed, turnedBy } from './plough.js';
import { SLOTS } from './slab.js';
import { ROAM, besideOf, inSight, looseOf, nextAt, roundFor, spotFor } from './making.js';
import { delay, opening } from './stir.js';
import { Strokes } from './scratches.js';
import { tones } from './tablet.js';
import { LATE, PUSHED, pushedTo } from './heaps.js';
import { hash } from './themes.js';

const SOON = 0.25, SLICE = 6, HOLD = 6, TELL = 9, SWELL = 0.055, WORKS = 0.34, NOWHERE = [0, 0], STRIDE = 8, WAY = 9, LUMP = 0.22, DIPS = 0.3, SKIN = 0.72, HEAPED = [1, 0.6, 0.3, 0.1], PUSHED_IN = 0.16, ROUND = 1.1;      // how long after the hero has come to another level it is worked out what is ripe, how many milliseconds of a pose that may take, how many seconds nothing turns into something else after a blow, after how many poses the map is told of what is new, and how far the ground moves at each pose. How far the hero goes at one time at the most, so that it is a way they went and not a leap, how near something has to be to them to be in their way, how wide the place is that a lump needs, how far it sinks at the most where the clay opens under it, how bright the skin of the slab is, how much what many small things become still is of the size of their heap, pose by pose, how deep a cobble is pushed in, and how high a heap is for how far out it goes
const FPS = 12, SPEED = 15, LATEST = 1.2, LUCK = 0.16, REACH = 4.5, OUTWARD = 20, LAG = 1 / 12, FRESH = 1.5, NARROW = 8, STEPS = [0.5, 2], ROOM = { lasts: 4, small: [5, 12], large: [10, 6], home: 3, near: 6 }, GOES = { center: 0.25, home: 0.25, large: 0.25, small: 0.12 }, SETTLES = { center: 1, other: 3 }, LASTS = { center: 2.8, home: 2.8, large: 2.2, path: 0.6, small: 0.75 }, STANDS = [1.6, 0.3, 3.4], PREPARED = [2, 1.2], BESIDE = 0.35, THOUGHT = 1, AWAY = [45, 15], KNOWN = 0.9, SOONER = 2.5, BARE = [1, 3.5], CROWDED = [2, 5], PACES = 1 / 6, SCORED = 3, RUBBED = 3, HOUSE = 3, SMALL = 2, AFTER = 2, DOWN = 5;      // how many squares the last ripple goes in a second, how late it is at the most, and by how much no two are alike. How near to a wall the hero has to be for what is behind it to come up, how many squares a second that goes on from there, how much later than the wall it begins, and for how many seconds a wall counts as just found. Up to how many new floors it is a passage or a dark corner, and how many small things come with each of them, and at the most. For how long after a room was found things come with it, for how many floors there is one more small thing and one more large one, how many there are at the most, how many buildings, and how near to the room those may be; and how long after each of those the next one begins, in seconds. For how long all the rest waits at the least, how long the hands are at each thing before they go on to the next, and for how long they stand back from a spot that is finished: at the least, for each thing that was made there, and at the most. How far round the middle of a spot the ground is worked before anything is made on it, and how long that is waited for. How long the hands are kept from it by a small thing in a passage. How long the small things round a room wait for the large ones at the most, while it is still being worked out what belongs there. How long something large that nobody can see is kept for somebody to watch, and how long if there is nowhere left to look. How much of what lies round it has to be explored for a thing to come up sooner than that, and how much sooner. How far it is to anything where the clay counts as bare, and where it is as bare as can be. How long small things that stand too close together are left as they are before they are pressed together, and how much longer at the most. How far apart the steps of a path are laid. Then in poses: how long the clay is scored and slipped, how long it takes to rub the seam of what is not a building away again, how many pinches a building takes and how many a small thing, how much later each part is stuck on than the one before it, and how long it takes to press something flat
const V = new THREE.Vector3(), M = new THREE.Matrix4(), O = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler(), C = new THREE.Color();
const specOf = (name) => ({ kind: sceneryNamed(name) ? 'scenery' : 'decor', name }), defOf = (name) => sceneryNamed(name) || decorNamed(name);

// How far out the foot of a model goes, all the way round, in 32 directions from +x towards +z. The seam goes round just that.
export function footOf(model) {
  const out = new Float32Array(32), v = new THREE.Vector3(); model.updateMatrixWorld(true);
  model.traverse((m) => { const p = m.geometry?.attributes.position; if (p) for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); if (v.y < 0.07) { const k = (Math.round(Math.atan2(v.z, v.x) / Math.PI * 16) + 32) % 32; out[k] = Math.max(out[k], Math.hypot(v.x, v.z)); } } });
  const most = Math.max(...out), full = out.map((r, k) => r || Math.max(out[(k + 1) % 32], out[(k + 31) % 32], most * 0.5)); return full.map((r, k) => Math.max(r, (full[(k + 1) % 32] + full[(k + 31) % 32]) / 2 * 0.92));      // a coil does not go into a crack
}

// One piece while it is being formed: a copy of its model that is really squeezed, in the place of the one that the crowd would show. It wears the very clay of the crowd, so nobody can tell when the one takes
// the place of the other. color: that of its first part, if it takes the colour of the level. Null if there is too much being formed already.
class Piece {
  static of(root, crowd, model, size, seed, color, land, ground) { const body = model.clone(), all = []; body.traverse((m) => { if (m.isMesh) all.push(m); }); if (color !== null && crowd.tint) { const c = all[0].material = all[0].material.clone(); c.color.multiply(C.set(color)); } const grip = Grip.on(body, { size, seed, land, ground }); return grip && new Piece(root, crowd, all, grip); }
  constructor(root, crowd, all, grip) { this.grip = grip; this.crowd = crowd; this.meshes = crowd.parts.map(([{ mesh }], i) => { const o = new THREE.InstancedMesh(all[i].geometry, mesh.material, 1); o.castShadow = mesh.castShadow; o.receiveShadow = true; o.frustumCulled = false; root.add(o); return o; }); }
  pose(form, matrix, color) { this.grip.pose(form); this.crowd.parts.forEach(([, own], i) => { const o = this.meshes[i]; o.setMatrixAt(0, O.multiplyMatrices(matrix, own)); o.setColorAt(0, C.set(color !== null && this.crowd.tint && !i ? color : 0xffffff)); o.instanceMatrix.needsUpdate = o.instanceColor.needsUpdate = true; }); }
  end() { this.grip.end(); for (const o of this.meshes) { o.removeFromParent(); o.dispose(); } }
}

// What there is to be seen of one building or one small thing: { key, kept: what it is in the world of the level, x, z, r, parts: its models, go: how it is changing, or null, put: whether anything of it is there }.
// go: { at: when it begins, or now: whether it is just there, down: whether it goes away, and fall: how far it goes down with the clay if there is none left under it, turn: whether it becomes something else on the way }.
export class Crew {
  constructor(terrain) {
    this.terrain = terrain; this.stage = terrain.stage; this.root = new THREE.Group(); terrain.slab.root.add(this.root); this.works = new Map(); this.things = new Map(); this.going = new Set(); this.feet = new Map(); this.count = 0; this.now = 0; this.still = 0; this.clock = null; this.halt = 0; this.beat = 0; this.spare = emptyWorld();
    this.high = new Float32Array(GROUND.w * GROUND.h); this.other = new Float32Array(GROUND.w * GROUND.h); this.merges = new Map(); this.merged = new WeakSet(); this.strokes = new Strokes(GROUND); this.begin();
    this.book = () => null;      // the world on this level, kept with the game. main.js says
    this.game = () => 0;      // the game's own number
    this.claim = () => null;      // what the hero has made their own: { who, deeds } (claim.js)
    this.onChange = null;      // told when there is something else to see on the map: main.js says
    this.hero = () => null;      // the square the hero is on: actors.js says
    this.others = () => [];      // where creatures stand: actors.js says
    this.paused = () => false;      // whether somebody looks at the map: there the world is only being thought about, and nothing new comes up. main.js says
  }
  // Nothing is known of the level yet. seen: what of it has been taken in, looked: how many squares that was with the clay, lost: buildings that need another place, late: when to work out what is ripe, more: that being done, since: what was found while it is, ripe, share and plan: how that came out the last time. walked: where the hero has been, opened: when each square that was just found opens, and bare: the land as if they had not walked there. wave: what comes with the room that was just found ({ from: since when, until, sq: its squares, small, large and home: how many of each there still are, mid: the middle of it, at: when the next of them begins, homes: the buildings that were begun with it }), credit: how many small things come with the passage, hand: where the hands are, free: when they are done with what they are at, spot: what they are working at ({ x, z, from: since when, n: how many things they have made there, far: how far away the hero may be before they leave it }), wants: whether anything waits for them, pressed: whether the last thing they did was to press a heap together, and laid: the paths that are being laid, and since when.
  begin() { this.done = this.had = false; this.heading = null; this.was = null; this.merges.clear(); this.touched = true; this.asked = null; this.seen = new Map(); this.floors = this.looked = 0; this.at_ = -1; this.lost = []; this.late = null; this.more = null; this.ripe = null; this.plan_ = ''; this.land = null; this.lie = null; this.uneven = this.fast = true; this.claimed = undefined; this.walked = new Set(); this.opened = new Map(); this.bare = null; this.wave = null; this.credit = 0; this.hand = this.spot = null; this.free = 0; this.wants = this.pressed = false; this.laid = new Map(); }
  get world() { return this.book() || this.spare; }
  get on() { return this.terrain.slab.on; }
  get shown() { return [...this.works.values(), ...this.things.values()]; }
  touch() { this.touched = true; }
  // The square the hero is on.
  get me() { const at = this.hero(), { goal } = this.stage; return at ? { x: at.x, z: at.y } : { x: Math.round(goal.x), z: Math.round(goal.z) }; }
  // There was a blow: nothing turns into anything else now.
  hold(s = HOLD) { this.halt = Math.max(this.halt, this.now + s); }
  // Another level, or another way of looking at this one.
  reset() { for (const o of [...this.shown, ...this.going]) this.drop(o); this.works.clear(); this.things.clear(); this.going.clear(); this.spare = emptyWorld(); this.high.fill(0); this.other.fill(0); this.strokes.reset(); this.begin(); this.terrain.slab.ground(this.high, this.strokes); }
  // Nothing is still on its way: all there is by now stands where it belongs. The level may be about to be carried off (Terrain.leave).
  hurry() {
    if (!this.on) return; this.plan(); if (!this.floors) return; if (this.late !== null) this.late = this.now; while (this.late !== null || this.more) this.grow(Infinity);
    for (const m of [...this.merges.values()]) this.become_(m, true); for (const o of this.going) this.drop(o); this.going.clear(); for (const o of this.works.values()) if (o.n !== o.kept.n && !o.go) { this.strip(o); this.dress(o); this.draw(o); } for (const o of this.shown) if (o.go) this.settle(o); this.uneven = this.fast = true; this.grade();
  }
  // What stands on this slab stays on it, and goes where it goes. The next one is another piece of work.
  forget() { this.merges.clear(); for (const o of [...this.shown, ...this.going]) this.melt(o); this.works.clear(); this.things.clear(); this.going.clear(); }

  // Twelve times a second.
  pose(t) {
    // While the map is open time stands still here.
    const { stage } = this; if (this.paused()) { this.still += t - (this.clock ?? t); this.clock = t; return; } this.clock = t; this.now = t = t - this.still; if (!stage.renderer) return; if (stage.shot && !this.terrain.kept) { this.root.visible = false; return; }      // on the way to another level what has been built there is set out, and nothing more comes up
    if (this.root.visible !== this.on) { this.root.visible = this.on; for (const o of this.shown) if (o.put) this.draw(o); stage.dirty = true; } if (!this.on) return;
    this.head(); if (this.touched) this.plan(); if (!this.floors) return; this.walk(); if (stage.shot && this.late !== null) this.late = Math.max(this.late, t + SOON);
    this.fetch(); this.change(); this.grow(stage.calm ? 40 : SLICE); this.duck(); for (const o of this.shown) if (o.go?.wait) this.later(o); this.gather(); this.grade(); this.first(); this.work(); for (const o of this.works.values()) if (!o.go && o.n !== o.kept.n) this.raise(o); for (const o of this.shown) if (o.go && !o.go.merge) this.move(o); for (const o of this.going) this.move(o);
    if (++this.beat % TELL === 0 && this.onChange) { const { mark } = this.standing(this.world); if (mark !== this.toldOf) { this.toldOf = mark; this.onChange(); } }
  }
  // What stands on this level, as it is by now. Of another one: all that it has.
  standing(world) {
    if (!world || world !== this.world || !this.floors) return all(world); const plots = [...world.plots.values()].filter((p) => !this.works.get(p.id)?.go?.wait).map((p) => ({ ...p, n: this.works.get(p.id)?.n ?? p.n, as: this.works.get(p.id)?.as })), steps = [...world.roads.values()].flatMap((r) => (this.merges.has(r) ? r.from : r.steps).filter((s) => !this.things.get(s)?.go?.wait).map((s) => this.things.get(s)?.to ?? s)); return { ...told(plots, steps), now: true };
  }

  // ---- What belongs there
  // The way the hero is going.
  head() { const { me, was } = this; if (was && me.x === was.x && me.z === was.z) return; const dx = was ? me.x - was.x : 0, dz = was ? me.z - was.z : 0, d = Math.hypot(dx, dz); this.heading = d && d <= STRIDE ? [dx / d, dz / d] : null; this.was = me; }
  // Takes in what is known by now, and lets go at once of whatever stands on it.
  plan() {
    this.touched = false; const { terrain: T, world } = this, first = !this.floors, real = found(T.cell), now = new Map(), news = { floors: [], walls: [] }; for (const how of ['floors', 'walls']) for (const at of real[how]) { const sq = at[1] * COLS + at[0]; now.set(sq, how); if (this.seen.get(sq) !== how) news[how].push(at); } const gone = [...this.seen.keys()].some((sq) => !now.has(sq)); this.seen = now; this.floors = real.floors.length;
    if (T.known.size) this.asked ||= [...holdings(this.claim()), ...modelsOf(T.theme, styleOf(T.theme, this.game()), this.game())]; if (!this.floors) return;
    // Where the hero looked and there was only clay, there is less left to look for.
    let looked = 0; for (const c of T.known.values()) if (c.terrain && !c.terrain.unknown) looked++; const more = looked !== this.looked; this.looked = looked; if (!gone && !news.floors.length && !news.walls.length) { if (more) { this.bare = null; this.late ??= this.now; } return; }
    const back = first && world.plots.size + world.roads.size > 0; for (const p of world.plots.values()) { if (!LOTS[p.name]) world.plots.delete(p.id); else if (!isCenter(p.name)) p.n = LOTS[p.name].parts.length; }      // in games from before, some were not finished
    if (this.more) for (const how of ['floors', 'walls']) this.since[how].push(...news[how]); this.lose(news); this.bare = null;
    // What was found opens just as terrain.js has it, and what is behind it comes up with it.
    const { x, z } = this.me, t = this.now; for (const [sq, at] of this.opened) if (t - at > FRESH) this.opened.delete(sq); if (!back) for (const how of ['floors', 'walls']) for (const [X, Y] of news[how]) this.opened.set(Y * COLS + X, t + delay(Math.hypot(X - x, Y - z))); for (const o of this.shown) if (o.go?.wait) o.by = null;
    if (!back) { if (first) this.fast = false; this.discover(news.floors, news.walls); this.sync(); this.push(); this.late ??= t; return; }
    this.late = this.now; while (this.late !== null || this.more) this.grow(Infinity, true); this.sync(true);
  }
  // The hero is on a square they have not been on: more of what is round it belongs there now.
  // And when they have gone away from what is left over there, it is known that they leave it at that.
  walk() {
    const { x, z } = this.me, sq = z * COLS + x; if (sq === this.at_) return; this.at_ = sq; if (this.bare?.held.some(([a, b]) => Math.max(Math.abs(a - x), Math.abs(b - z)) > RULE.beside)) { this.bare = null; this.late ??= this.now; }
    if (this.walked.has(sq) || !this.seen.has(sq)) return; this.walked.add(sq); this.late ??= this.now;
  }
  // A floor was found under these. A building gets another place as soon as it is known where there is one. A path that led to it is of no use any more.
  lose(news) {
    const { world, terrain: T } = this, none = new Set(); for (const p of [...world.plots.values()]) { const w = workOf(p, T.theme, this.game()); if (clear(p.x, p.z, w.r, w.tall, news)) continue; none.add(p.id); world.plots.delete(p.id); if (!isCenter(p.name)) this.lost.push(p); }
    // Where there is a floor after all nothing is pressed together, and the ground does not rise there.
    for (const r of world.roads.values()) if (r.from) { if (this.merges.has(r) && !r.from.every((s) => stepClear(r, s, news))) { this.merges.delete(r); this.merged.add(r); } if (r.lie && !clear(r.lie.x, r.lie.z, r.lie.r * 0.5, 0, news, 'trim')) delete r.lie; }
    for (const r of [...world.roads.values()]) { if (r.ends?.some(([id, x, z]) => { const p = world.plots.get(id); return none.has(id) || !p || Math.hypot(p.x - x, p.z - z) > 0.1; })) { world.roads.delete(r.id); for (const id of [r.a, r.b]) if (world.plots.has(id) && r.b === id) world.plots.get(id).yard = false; continue; } if (r.steps.some((s) => !stepClear(r, s, news, T.cell))) r.steps = r.steps.filter((s) => stepClear(r, s, news, T.cell)); if (!r.steps.length && !r.cut && !r.at && !r.lie) world.roads.delete(r.id); }
  }
  // Works out what is ripe, and lets grow what belongs there, for so many milliseconds. at_once: nobody sees it come up.
  // Between two poses: only what is to be there is worked out. It is seen from the next pose on.
  think(ms) { if (!this.more || this.done || !this.on || this.paused()) return; const began = performance.now(); do { if (this.more.next().done) { this.done = true; break; } this.had = true; } while (performance.now() - began < ms); }
  grow(ms, at_once = false) {
    const { world, terrain: T } = this, theme = T.theme, game = this.game(), began = performance.now(); let { had } = this; this.had = false; if (this.done) { this.done = false; this.more = null; if (had) this.grown_(at_once); return; }
    if (!this.more) {
      if (this.late === null || this.now < this.late) return; this.late = null; const land = this.land = nearer(this.bare ||= survey(T.cell, false, { x: this.me.x, y: this.me.z }), this.walked), plan = `${planOf(land, theme, game, stoodIn(world)).sure.length} ${land.open}`; this.uneven = true;
      for (const p of this.lost.splice(0)) { const w = workOf(p, theme, game), to = placeFor(w, land, world, this.stage.goal, [{ x: p.x, z: p.z, r: w.r }], theme.seed); if (!to) continue; world.plots.set(p.id, { ...p, x: to.x, z: to.z, yard: false }); had = true; }
      if (!had && this.ripe && plan === this.plan_ && !land.may.some((is, q) => is && (!this.ripe[q] || land.share[q] > this.share[q] + 0.01))) return; this.ripe = land.may; this.share = land.share; this.plan_ = plan; this.more = growing(world, land, theme, game); this.since = { floors: [], walls: [] }; if (performance.now() - began > ms) { if (had) this.sync(at_once); return; }
    }
    do { if (this.more.next().done) { this.more = null; break; } had = true; } while (performance.now() - began < ms); if (had) this.grown_(at_once);
  }
  grown_(at_once) { if (this.since.floors.length + this.since.walls.length) this.lose(this.since); this.uneven = true; this.sync(at_once); }
  // Whatever is in the world and not to be seen yet comes up, and whatever is to be seen and not in the world any more goes.
  sync(at_once = false) {
    const { world } = this, there = new Set(); for (const [id, o] of this.works) { const p = world.plots.get(id); if (!p || Math.hypot(p.x - o.x, p.z - o.z) > 0.01) { this.works.delete(id); this.away(o, at_once); } } for (const p of world.plots.values()) if (!this.works.has(p.id)) { const o = this.house(p); this.works.set(p.id, o); this.rise(o, at_once); }
    // What is pressed together takes its time: first the small things come up like any others, and what they become waits for that.
    for (const r of world.roads.values()) if (r.from && !this.merged.has(r) && !this.merges.has(r)) { if (at_once || this.stage.calm) { this.merged.add(r); continue; } const loose = { a: r.a, b: null, steps: [] }, parts = r.from.map((s) => { let o = this.things.get(s); if (!o) { o = this.thing(s, loose); this.things.set(s, o); this.rise(o); } return o; }); const x = r.lie?.x ?? r.steps[0][0], z = r.lie?.z ?? r.steps[0][1]; this.merges.set(r, { road: r, parts, x, z, r: 1.5, small: false }); }
    for (const [r, m] of this.merges) if (world.roads.get(r.id) !== r) { this.merges.delete(r); this.merged.add(r); } else for (const o of m.parts) there.add(o.kept);
    for (const r of world.roads.values()) for (const s of r.steps) { there.add(s); if (!this.things.has(s)) { const o = this.thing(s, r); this.things.set(s, o); this.rise(o, at_once); } } for (const [s, o] of this.things) if (!there.has(s)) { this.things.delete(s); this.away(o, at_once); }
  }
  // What a building or a small thing is by now: that of the class of the hero, where they have taken over.
  house(kept) { return this.dress({ key: `crew${this.count++}`, kept, x: kept.x, z: kept.z, flat: 0, slot: this.slot(), forms: new Map(), put: false, go: null }); }
  thing(kept, road) { return this.dress({ key: `road${this.count++}`, kept, road, small: isSmall(road, kept), x: kept[0], z: kept[1], step: true, flat: 0, forms: new Map(), put: false, go: null }); }
  now_(o) { const { theme } = this.terrain, game = this.game(), claim = this.claim(); return o.step ? stepOf(o.kept, theme, game, claim) : asOf(o.kept, theme, game, claim); }
  dress(o, is = this.now_(o)) {
    if (o.step) { const [x, z, turn, model = 'cobbles', k = 1] = is, big = model === 'cobbles' ? 1.05 + 0.14 * hash(Math.round(x * 9), Math.round(z * 9), 3) : sizeOf(model, k); return Object.assign(o, { to: is, turn, r: wide(is), parts: [{ model, x: 0, y: 0, z: 0, turn: 0, big }], flat_: /^track/.test(model) || model === 'cobbles', way: wayOf((BITS[model]?.[2] ?? 1), wide(is) / k) }); }
    const { theme } = this.terrain, w = workOf({ ...o.kept, as: is }, theme, this.game()); return Object.assign(o, { as: is, n: o.kept.n, turn: w.turn || 0, r: w.r, foot: null, big: w.big, parts: [{ model: w.base, x: 0, y: 0, z: 0, turn: 0, big: w.big }, ...(isCenter(o.kept.name) ? w.parts.slice(0, o.kept.n) : w.parts)] });
  }
  // A joint of its own on the slab, for as long as there is something to be seen of it.
  slot() { const taken = new Set([...this.shown, ...this.going].map((o) => o.slot)); for (let s = 0; s < SLOTS; s++) if (!taken.has(s)) return s; return SLOTS - 1; }

  // ---- How it comes and goes
  // How long the ripple takes to get to a place.
  ripple(o) { const { goal } = this.stage; return Math.min(LATEST, Math.max(0, Math.hypot(o.x - goal.x, o.z - goal.z) - o.r) / SPEED) + LUCK * hash(Math.round(o.x * 9), Math.round(o.z * 9), 4); }
  rise(o, at_once) { const now = at_once || this.stage.calm; o.go = { at: this.now, now, wait: !now }; if (now) { if (this.ready(o)) this.settle(o); } }
  // The square something stands behind: the nearest that was found.
  behind(o) { if (o.by) return o.by; let far = 1e9, sq = -1; for (const q of this.seen.keys()) { const d = (q % COLS - o.x) ** 2 + (Math.floor(q / COLS) - o.z) ** 2; if (d < far) { far = d; sq = q; } } return o.by = { sq, x: sq % COLS, z: Math.floor(sq / COLS), far: Math.max(0, Math.sqrt(far) - o.r - 0.5) }; }
  // Something was found, and how much comes with it goes by how much that is: in a passage a small thing now and then, and round a room all at once, the buildings near it first, then larger things and small ones. It is only what is going to stay there (diorama.js).
  discover(floors, walls) {
    const n = floors.length, { now } = this; if (n <= NARROW) { this.credit = Math.min(STEPS[1], this.credit + n * STEPS[0]); return; } const had = this.wave && now < this.wave.until ? this.wave : { sq: new Set(), small: 0, large: 0, home: 0 }, more = (what, [by, most]) => Math.min(most, had[what] + Math.round(n / by));
    const sq = new Set([...had.sq, ...[...floors, ...walls].map(([x, y]) => y * COLS + x)]), mid = { x: 0, z: 0 }; for (const q of sq) { mid.x += (q % COLS) / sq.size; mid.z += Math.floor(q / COLS) / sq.size; }
    this.wave = { from: now, until: now + ROOM.lasts, sq, mid, at: had.at ?? now, begun: had.begun, small: more('small', ROOM.small), large: more('large', ROOM.large), home: ROOM.home, homes: had.homes || [] }; this.wave.shares = { home: ROOM.home, large: Math.max(had.shares?.large ?? 0, this.wave.large), small: Math.max(had.shares?.small ?? 0, this.wave.small) }; this.spot = null; this.free = Math.max(this.free, this.wave.until);
  }
  // Whether a building is near the room that was just found. It only belongs where the land round it is known, so what it stands behind has nearly always been found before: whoever looks at the room sees it as a part of that all the same.
  byRoom(o) { for (const q of this.wave.sq) if (Math.hypot(q % COLS - o.x, Math.floor(q / COLS) - o.z) - o.r <= ROOM.near) return true; return false; }
  // Whether one of the buildings that came with the room is still going up, where it can be seen. What is small is there when the roof is on, and not before.
  building() { return this.wave.homes.some((o) => o.go && !o.go.down && !this.off(o) && this.now < o.go.at + (this.posesOf(o) - SCORED) / FPS); }
  // What comes up with a discovery, in step with the walls that open: round a room one thing after another, and in a passage what is beside the hero.
  first() {
    if (this.wave && this.now >= this.wave.until) this.wave = null; const { wave, me, now } = this; if (!wave && this.credit < 1) return; const all = []; for (const o of this.shown) { if (!o.go?.wait || this.pathOf(o) || this.merges.has(o.road) || (!wave && !o.small)) continue; const by = this.behind(o); if (wave ? wave.sq.has(by.sq) || (!o.step && this.byRoom(o)) : this.opened.has(by.sq) || Math.hypot(by.x - me.x, by.z - me.z) <= REACH) if (!this.out(o)) all.push(this.seenAs(o)); } if (!all.length) return; const large = this.shown.filter((o) => o.go?.wait && !o.small && !this.pathOf(o)).map((o) => this.seenAs(o));
    const opens = ({ o }) => { const by = this.behind(o), at = this.opened.get(by.sq); return at === undefined ? now : at + LAG + Math.min(LATEST, by.far / OUTWARD); }, take = (is, at) => { all.splice(all.indexOf(is), 1); this.begins(is, at, true); return at; };
    if (!wave) { let at = now; while (this.credit >= 1 && all.length) { const is = besideOf(looseOf(inSight(all), large), me, this.hand); this.credit--; at = take(is, Math.max(at, opens(is))) + GOES.small; this.free = Math.max(this.free, at + BESIDE); } return; }
    const what = ({ kind }) => (kind === 'center' ? 'home' : kind); for (wave.at = Math.max(wave.at, now); wave.at < now + 1 / FPS;) { const may = all.filter((is) => wave[what(is)] > 0), forms = may.filter((is) => is.kind !== 'small'), big = forms.length > 0, left = inSight(big ? forms : may); if (!left.length) break; if (!big && ((now < wave.from + THOUGHT && (this.more || this.done || this.late !== null)) || this.building())) break;
      const sort = !big ? 'small' : left.some((is) => what(is) === 'home') ? 'home' : 'large', is = roundFor(big ? left : looseOf(left, large.filter(({ o }) => o.go.wait)), wave.mid, wave.begun ? this.hand : me, wave.shares[sort], wave[sort]), at = take(is, Math.max(wave.at, opens(is))); wave.begun = true; wave[sort]--; wave.at = at + GOES[is.kind]; if (sort !== 'home') continue;
      wave.homes.push(is.o); wave.until = Math.max(wave.until, at + this.posesOf(is.o) / FPS + wave.small * GOES.small); this.free = Math.max(this.free, wave.until);      // there is still time for what is small after it
    }
  }
  // Something begins, and there the hands are from now on.
  begins({ o, x, z }, at, quick = false) { Object.assign(o.go, { wait: false, at, quick }); this.hand = { x, z }; }
  // How the hands see it (making.js).
  seenAs(o) { return { o, x: o.x, z: o.z, r: o.r, kind: this.pathOf(o) ? 'path' : o.small ? 'small' : o.step ? 'large' : isCenter(o.kept.name) ? 'center' : 'home', off: this.off(o) }; }
  // The path or the rails it is a step of.
  pathOf(o) { return o.step && (o.road.b !== null || o.road.a === 'rails') ? o.road : null; }
  // How much sooner it comes up: where all that lies round it has been explored, filling it in is what the player gets for that. And the wider the bare clay is that it stands in, the sooner.
  known(o) { return (this.land?.share?.[Math.round(o.z) * COLS + Math.round(o.x)] ?? 0) >= KNOWN; }
  sooner(o) { return this.known(o) ? SOONER : 1 + (SOONER - 1) * this.bareAt(o); }
  // How bare the clay is round something that waits, from 0 to 1: how far it is to the nearest thing that stands there, or to what was found. It is worked out again every so often.
  bareAt(o) {
    if (o.bare && this.now < o.bare.until) return o.bare.much; let far = this.behind(o).far + o.r; for (const q of this.shown) if (q !== o && q.put && !q.flat_) far = Math.min(far, Math.hypot(q.x - o.x, q.z - o.z) - q.r); const much = Math.max(0, Math.min(1, (far - BARE[0]) / (BARE[1] - BARE[0]))); o.bare = { until: this.now + 1, much }; return much;
  }
  // What waits. What is small and out of the picture is just there, and so is what is large in the end. The steps of a path come one after another, once it has been begun. All else waits for the hands.
  later(o) {
    if (this.merges.has(o.road)) return; const { go } = o, r = this.pathOf(o), start = (at) => { go.wait = false; go.at = at; }; if (r && this.laid.has(r.id)) { start(Math.max(this.now, this.laid.get(r.id) + PACES * r.steps.indexOf(o.kept))); return; }
    if (this.out(o)) { go.due = null; go.ready ??= this.now; if (o.small || this.now > go.ready + AWAY[(this.land && !this.land.open) || this.known(o) ? 1 : 0]) { start(this.now); go.now = true; } return; } go.due ??= this.now + (!o.step && isCenter(o.kept.name) ? SETTLES.center : SETTLES.other) / this.sooner(o);
  }
  // Whether the hands are free, and it is no time of war.
  get idle() { return !this.wave && this.now >= Math.max(this.free, this.halt); }
  // All the rest comes up over time, for whoever stays to watch: the hands work at one spot until it is finished, and then go on to the next. A path is laid when what it leads to is there.
  work() {
    if (!this.idle) return; const { me, now } = this, all = []; this.wants = false; for (const o of this.shown) { if (!o.go?.wait || o.go.due == null || this.merges.has(o.road)) continue; const r = this.pathOf(o); if (!r || ![r.a, r.b].some((id) => this.works.get(id)?.go?.wait)) all.push(this.seenAs(o)); }
    if (this.spot && (Math.hypot(this.spot.x - me.x, this.spot.z - me.z) > this.spot.far || this.out(this.spot))) this.spot = null;
    if (!this.spot) { const due = all.filter(({ o }) => now >= o.go.due), at = spotFor(due, me, this.hand, ({ o }) => this.bareAt(o), all); if (!at) return; this.wants = true; this.spot = { ...at, from: now, n: 0, far: Math.max(ROAM, Math.hypot(at.x - me.x, at.z - me.z) + 3) }; }
    const { spot } = this, is = nextAt(spot, inSight(all), spot.n ? this.hand : null); if (!is) { this.spot = null; this.free = now + Math.min(STANDS[2], STANDS[0] + STANDS[1] * spot.n) / (spot.sooner || 1); return; }
    if (!spot.n && now < spot.from + PREPARED[1] && this.strokes.waits(spot, PREPARED[0])) return;      // the ground comes first
    const { o, kind } = is, r = this.pathOf(o); spot.n++; spot.sooner = this.sooner(o); this.pressed = false; this.free = now + LASTS[kind] / spot.sooner; if (!r) { this.begins(is, now); return; }
    this.laid.set(r.id, now); const end = r.steps.at(-1); this.hand = { x: end[0], z: end[1] }; this.free += PACES * r.steps.length;
  }
  // Small things that stand too close together are pressed into one (heaps.js), one heap after the other, when the hands have finished a spot, and none during a fight: they get soft, their clay is pushed together, and what comes of it is drawn up out of that, or the ground is.
  gather() {
    if (!this.merges.size) return; const { me } = this, far = (m) => Math.hypot(m.x - me.x, m.z - me.z); for (const m of [...this.merges.values()].sort((a, b) => far(a) - far(b))) {
      if (m.at === undefined) {
        if (m.parts.some((o) => o.go)) continue; const to = [...this.things.values()].filter((o) => o.road === m.road); if (!to.every((o) => this.ready(o))) continue; if (this.out(m)) { m.ready ??= this.now; if (this.now > m.ready + AWAY[this.land && !this.land.open ? 1 : 0]) this.become_(m, true); continue; }
        m.due ??= this.now + CROWDED[0] + CROWDED[1] * hash(Math.round(m.x * 9), Math.round(m.z * 9), 9); if (this.now < m.due || !this.idle || this.spot || (this.pressed && this.wants) || [...this.merges.values()].some((o) => o.at !== undefined)) continue; this.pressed = true; this.hand = { x: m.x, z: m.z }; this.free = this.now + PUSHED / FPS + STANDS[0];
        m.at = this.now; const by = m.parts.map((o) => Math.hypot(o.x - m.x, o.z - m.z)), most = Math.max(0.1, ...by); m.parts.forEach((o, i) => { o.go = { at: this.now, merge: true, late: Math.round(LATE * (1 - by[i] / most)) }; });      // the farthest first, so that they get there together
      }
      const n = Math.floor((this.now - m.at) * FPS + 1e-6); if (n === m.n) continue; m.n = n; if (n >= PUSHED + 1) { this.become_(m); continue; }
      for (const o of m.parts) { const { way, form } = pushedTo(n, o.go.late, !!m.road.lie); if (!form) continue; const dx = m.x - o.x, dz = m.z - o.z, d = Math.hypot(dx, dz) || 1, stop = m.road.lie ? 0.3 : 0.12; o.shift = [dx * way * Math.max(0, 1 - stop / d), dz * way * Math.max(0, 1 - stop / d)]; const L = this.lumpOf(o); if (d > stop) o.spin = { x: dx, z: dz, by: L ? turnedBy(way, d - stop, (L.r + L.high / 2) / 2) : 0 }; this.draw(o, () => form); }
      if (m.road.lie && n === PUSHED - 3) { m.open = true; this.uneven = true; }      // the ground begins to move while they sink into it
    }
  }
  // They are one now. at_once: nobody saw it.
  become_(m, at_once = false) { const { road } = m, all = m.parts.map((o) => this.lumpOf(o)).filter(Boolean), r = Math.cbrt(all.reduce((n, l) => n + l.r * l.r * l.high, 0) / ROUND), heap = r ? { r, high: r * ROUND } : null;      // as much clay as there was in all of them
    this.merges.delete(road); this.merged.add(road); for (const o of m.parts) { this.things.delete(o.kept); this.drop(o); } for (const o of this.things.values()) if (o.road === road && o.go) o.go = { at: this.now, wait: false, now: at_once, heap: at_once ? null : heap || { r: 0.4, high: 0.4 * ROUND } }; if (road.lie && !m.open) this.uneven = true; this.stage.dirty = true; }
  // A column, a stair or a tower goes on when more is known of what lies round it (centers.js).
  raise(o) { const seen = !this.stage.calm && o.put && !this.out(o); if (seen && !this.idle) return; if (seen) { this.hand = { x: o.x, z: o.z }; this.free = this.now + LASTS.center / this.sooner(o); } const from = o.parts.length; this.dress(o); if (seen) o.go = { at: this.now, from }; else if (o.put) this.settle(o); }
  // What is small or of middling size is pushed on by whoever digs there (plough.js), and what is large is pressed flat where it stands: it comes up again somewhere else.
  away(o, at_once) {
    if (!o.put || at_once || this.stage.calm) { this.drop(o); return; } if (o.step && !o.flat_ && this.inWay(o) && this.plough(o)) { this.going.add(o); return; } o.go = { at: this.now, down: true, fall: heightAt(o.x, o.z, this.terrain.cell) < TOP - 0.2 ? 1.3 : 0 }; this.going.add(o);
  }
  // Whether it is in the way of who digs there. What only belonged to something that is not there any more is pressed in where it stands.
  inWay(o) { const { me } = this; return Math.hypot(o.x - me.x, o.z - me.z) < WAY && !stepClear(o.road, o.kept, this.nearBy(o.x, o.z, 5), this.terrain.cell); }
  nearBy(x, z, far = 3) { const real = found(this.terrain.cell), near = (list) => list.filter(([a, b]) => Math.abs(a - x) < far && Math.abs(b - z) < far); return { floors: near(real.floors), walls: near(real.walls) }; }
  // Which way a thing is pushed, and how far. on: it is a lump already, and is pushed on.
  plough(o, on = false) {
    const [sx, sz] = o.shift || NOWHERE, at = { x: o.x + sx, z: o.z + sz }, { me } = this, d = Math.hypot(at.x - me.x, at.z - me.z) || 1, heading = this.heading || [(at.x - me.x) / d, (at.z - me.z) / d], known = this.nearBy(at.x, at.z, 7);
    const others = this.shown.filter((q) => q !== o && q.put && !q.flat_ && Math.hypot(q.x - at.x, q.z - at.z) < 7), to = aheadOf(at, heading, (x, z) => (clear(x, z, LUMP, 0.1, known, 'trim') ? others.reduce((n, q) => n + (Math.hypot(q.x - x, q.z - z) < q.r + LUMP ? 1.2 : 0), 0) : Infinity)); if (!to) return false;
    const sq = Math.round(at.z) * COLS + Math.round(at.x), opens = this.opened.get(sq) ?? this.now, was = o.go?.plough; o.go = { at: on ? this.now - PRESSED / FPS : Math.max(this.now, Math.min(this.now + 0.6, opens - 1 / FPS)), down: true, plough: { from: [sx, sz], to: [to.x - o.x, to.z - o.z], far: to.far, turned: on ? was?.turned_ ?? 0 : 0, pushes: on ? was.pushes + 1 : 0 } }; return true;
  }
  // They dug on, into the place it was being pushed to.
  push() { for (const o of this.going) { const { plough: p } = o.go; if (!p) continue; const x = o.x + p.to[0], z = o.z + p.to[1]; if (!clear(x, z, LUMP, 0.1, this.nearBy(x, z), 'trim') && p.pushes < TIMES) this.plough(o, this.now > o.go.at); } }
  // One pose of that.
  roll(o) {
    const { go } = o, p = go.plough, n = Math.floor((this.now - go.at) * FPS + 1e-6); if (n === go.n) return; go.n = n; const is = n < 0 ? null : ploughed(n, p.far, p.pushes); if (n < 0) return; if (!is || this.out(o)) { this.going.delete(o); this.drop(o); return; }
    const { way, form, rub } = is, [ax, az] = p.from, [bx, bz] = p.to; o.shift = [ax + (bx - ax) * way, az + (bz - az) * way]; const L = this.lumpOf(o); p.turned_ = p.turned + (L ? turnedBy(way, p.far, (L.r + L.high / 2) / 2, p.turned) : 0); o.spin = { x: bx - ax, z: bz - az, by: p.turned_ }; this.draw(o, () => form); if (rub !== null) this.rub(o, rub, form.wide);
  }
  // The lump that it is by now, as large as it is to be seen.
  lumpOf(o) { const g = o.forms.get(0)?.grip.lump, { big } = o.parts[0]; return g ? { r: g.r * big, high: g.high * big } : null; }
  // Where it goes into the clay its seam is rubbed away.
  rub(o, rub, wide) { const L = this.lumpOf(o), [dx, dz] = o.shift; if (!L) return; if (!o.rub) { this.loose(o); const slot = this.slot(); if (slot >= SLOTS - 1) return; o.slot = slot; } const r = L.r * wide * 0.8; o.rub = { slot: o.slot, x: o.x + dx, z: o.z + dz, r }; this.terrain.slab.mark(o.rub, 3, new Float32Array(32).fill(r), rub); }
  move(o) {
    if (o.go.plough) { this.roll(o); return; } const { go } = o; if (go.wait || this.now < go.at) return; const out = go.now || this.out(o); if (!go.down && !go.half && !this.ready(go.turn ? { parts: go.turn.parts } : o)) { go.at = this.now; return; } this.stage.dirty = true; let n = Math.floor((this.now - go.at) * (go.down || go.turn || go.quick || o.small || (o.step && !o.to[3]) ? FPS : FPS / 2) + 1e-6);      // what is large holds every pose for two, so that there is something to watch
    if (go.down || go.turn) { if (!out && n < DOWN) { if (n !== go.n) this.draw(o, () => ({ ...flattened((n + 1) / (DOWN + 1)), wide: 1 }), n / DOWN); go.n = n; return; } if (go.down) { this.going.delete(o); this.drop(o); return; } this.become(o); n -= DOWN; }
    if (out || n >= this.posesOf(o)) { this.settle(o); return; } if (n !== go.n || go.half) { go.n = n; this.draw(o, (k) => this.formOf(o, k, n)); }
  }
  // How part k of it is at pose n, and how many poses it takes until all of it is there.
  formOf(o, k, n) { const { from } = o.go; if (o.go.heap) { const f = pinched(n, SMALL); return f && n < HEAPED.length ? { ...f, of: o.go.heap, much: HEAPED[n] } : f; } if (from) return k < from ? null : stuck(n - AFTER * (k - from)); if (o.step) return this.laidIn(o) ? pushed(n) : o.small ? outOf(made(o.way, n - SCORED), n - SCORED) : outOf(pinched(n - SCORED, SMALL), n - SCORED); return k ? stuck(n - SCORED - pinches(HOUSE) + AFTER - AFTER * k) : outOf(pinched(n - SCORED, HOUSE), n - SCORED); }
  posesOf(o) { if (o.go.heap) return pinches(SMALL); if (o.go.from) return AFTER * (o.parts.length - o.go.from - 1) + STICKS; return o.step ? (this.laidIn(o) ? PUSHES : SCORED + this.shapes(o) + RUBBED) : SCORED + pinches(HOUSE) + (o.parts.length > 1 ? AFTER * (o.parts.length - 2) + STICKS : 0); }
  // A stone of a path, or a rail: that is only pushed into the clay. All else is joined on. And for how many poses it is given its shape.
  laidIn(o) { return o.step && o.flat_; }
  shapes(o) { return o.small ? makes(o.way) : pinches(SMALL); }
  // From here on it is what it is by now.
  become(o) { const { go } = o; if (!go?.turn || go.half) return; go.half = true; this.strip(o); this.dress(o, go.turn.is); }
  // It is there, and the crowd has all of it.
  settle(o) { if (!this.ready(o)) { o.go = { at: this.now, now: true }; return; } o.go = null; this.loose(o); this.draw(o); }
  melt(o) { for (const f of o.forms.values()) f?.end(); o.forms.clear(); }
  strip(o) { this.melt(o); if (o.put) o.parts.forEach((p, n) => this.terrain.crowds.get(this.terrain.crowdKey(p.model, o.x))?.take(`${o.key}:${n}`)); o.put = false; this.stage.dirty = true; }
  drop(o) { this.strip(o); this.loose(o); if (o.clay) this.terrain.slab.mark(o, 0); o.clay = 0; }
  // The seam of what is small is rubbed away, and its joint is free again.
  loose(o) { if (o.rub) { this.terrain.slab.mark(o.rub, 0); o.rub = null; o.slot = undefined; o.clay = 0; } if (!o.step || o.slot === undefined) return; if (o.clay) this.terrain.slab.mark(o, 0); o.clay = 0; o.slot = undefined; o.foot = null; }
  // What stands here turns into what it is by now, if the hero has made more of the level their own.
  change() {
    const claim = this.claim(), key = claim ? `${claim.who} ${claim.deeds}` : ''; if (key === this.claimed || this.now < this.halt) return; const first = this.claimed === undefined; this.claimed = key; if (first) return; this.asked = [...holdings(claim), ...(this.asked || [])];
    for (const o of this.shown) { const is = this.now_(o); if (`${is}` === `${o.step ? o.to : o.as}`) continue; if (o.go?.merge) continue; if (!o.put || o.go) { this.strip(o); this.dress(o, is); this.rise(o); continue; } const then = this.dress({ ...o }, is); o.go = { at: this.now + (this.stage.calm ? 0 : this.ripple(o)), now: this.stage.calm, turn: { is, parts: then.parts } }; }
  }
  // Models are made one at a time, and only when nothing the game itself needs is waiting.
  fetch() { if (this.asked?.length && !shelf.busy()) { shelf.get(specOf(this.asked.shift())); } }
  ready(o) { return o.parts.every((p) => shelf.get(specOf(p.model))); }
  // Whether a place is so far out of the picture that nothing of it shows.
  out(o) { const [dx, dz] = o.shift || NOWHERE; V.set(o.x + dx, TOP, o.z + dz).project(this.stage.camera); return Math.abs(V.x) > 1.3 || V.y > 1.35 || V.y < -1.5; }

  // Whether it is so near the edge of the picture, or under the bench, that nobody would watch it being made.
  off(o) { V.set(o.x, TOP, o.z).project(this.stage.camera); return Math.abs(V.x) > 0.95 || V.y > 0.92 || V.y < -0.8; }

  // ---- What is to be seen
  // The ground moves to where it should be by now, and what stands on it goes with it.
  grade() {
    const { strokes, high } = this, at_once = this.fast || this.stage.calm; if (this.uneven && this.land) { this.uneven = false; this.lie = lieOf(this.world, this.land, this.terrain.theme, [...this.world.roads.values()].map((r) => (r.lie && this.merges.has(r) && !this.merges.get(r).open ? { ...r, lie: null } : r))); strokes.aim(this.lie.worn); if (at_once) strokes.finish(); }
    const hand = at_once ? null : strokes.step(this.spot || this.me, (m) => this.out(m)); if (!this.lie) { if (hand) this.terrain.slab.ground(high, strokes, hand, this.other); return; } const { high: H, other: G } = this.lie, { other } = this, { w, x0, z0, step } = GROUND, by = at_once ? 9 : SWELL, box = [1e9, 1e9, -1e9, -1e9]; this.fast = false; let more = false;
    for (let k = 0; k < high.length; k++) { const a = H[k] - high[k]; if (!a) continue; high[k] = Math.abs(a) <= by ? H[k] : high[k] + Math.sign(a) * by; more = true; const i = k % w, j = Math.floor(k / w); box[0] = Math.min(box[0], i); box[1] = Math.min(box[1], j); box[2] = Math.max(box[2], i); box[3] = Math.max(box[3], j); }
    // The other tool begins in the middle, and goes outwards from what it has done.
    const was = at_once ? null : other.slice(); for (let k = 0; k < other.length; k++) { if (G[k] === other[k]) continue; const mid = G[k] > 0.98 && !(G[k - 1] < 0.98 || G[k + 1] < 0.98 || G[k - w] < 0.98 || G[k + w] < 0.98); if (was && !mid && G[k] > other[k] && ![k - 1, k + 1, k - w, k + w].some((n) => was[n] > 0.5)) { more = true; continue; } other[k] = at_once || Math.abs(G[k] - other[k]) <= WORKS ? G[k] : other[k] + Math.sign(G[k] - other[k]) * WORKS; more = true; const i = k % w, j = Math.floor(k / w); box[0] = Math.min(box[0], i); box[1] = Math.min(box[1], j); box[2] = Math.max(box[2], i); box[3] = Math.max(box[3], j); }
    const stuck_ = more && box[2] < 0; if (stuck_) other.set(G); if (!more || stuck_) { this.lie = null; if (stuck_) this.terrain.slab.ground(high, strokes, null, other); else if (hand || at_once) this.terrain.slab.ground(high, strokes, hand, other); return; } const [a, b, c, d] = box.map((v, i) => (i % 2 ? z0 : x0) + v * step + (i < 2 ? -1 : 1)); this.terrain.slab.ground(high, strokes, at_once ? null : hand ? [Math.min(a, hand[0]), Math.min(b, hand[1]), Math.max(c, hand[2]), Math.max(d, hand[3])] : [a, b, c, d], other); for (const o of this.shown) if (o.put && !o.go && o.x > a - 1 && o.x < c + 1 && o.z > b - 1 && o.z < d + 1) this.draw(o);
  }
  // Where a thing sits.
  // While the clay under a lump sinks open it is held up by whoever pushes it, but for a little.
  sits(o) { const [dx, dz] = o.shift || NOWHERE; if (o.go?.plough) { const x = o.x + dx, z = o.z + dz, a = this.opened.get(Math.round(z) * COLS + Math.round(x)), deep = heightAt(x, z, this.terrain.cell) - TOP; return TOP + liftAt(this.high, x, z) + Math.max(-DIPS, deep * (a === undefined ? 1 : opening(this.now - a))); } return TOP + (o.step && !o.flat_ ? seatOf(this.high, o.x + dx, o.z + dz, o.r) : liftAt(this.high, o.x + dx, o.z + dz)); }
  // Shows it where it stands. how(k): what is being done to its part k (grip.js), if anything still is. p: how far it has gone down by now.
  draw(o, how = null, p = 0) {
    if (!o.step || (how && !o.go?.down && !o.go?.merge && !o.go?.heap && !this.laidIn(o))) this.join(o, how && !o.go?.from && !o.go?.down && !(o.go?.turn && !o.go.half) ? o.go?.n ?? 99 : 99); o.put = true; this.stage.dirty = true; const on = this.root.visible ? 1 - 0.9 * o.flat : 1e-4, foot = how?.(0), lift = foot ? foot.tall : 1; if (!how) this.melt(o);
    const [dx, dz] = o.shift || NOWHERE; O.compose(P.set(o.x + dx, this.sits(o) - (o.go?.fall || 0) * p * p - (o.go?.down && o.flat_ ? PUSHED_IN * p : 0), o.z + dz), Q.setFromEuler(E.set(0, o.turn, 0)), S.set(1, on, 1)); const stands = O.clone();
    if (o.spin && foot) { const L = this.lumpOf(o), { x, z, by } = o.spin, d = Math.hypot(x, z); if (L && d > 1e-3) { const half = (L.high * foot.tall) / 2, up = heldAt(by, half, L.r * (foot.wide ?? 1)); stands.makeRotationFromQuaternion(Q.setFromAxisAngle(P.set(z / d, 0, -x / d), by)).multiply(M.makeRotationY(o.turn).setPosition(0, -half, 0)); stands.premultiply(M.makeScale(1, on, 1).setPosition(o.x + dx, this.sits(o) + up * on, o.z + dz)); } }
    o.parts.forEach((part, k) => {
      const m = shelf.get(specOf(part.model)); if (!m) return; const { model, big } = part, def = defOf(model), crowd = this.terrain.crowd(model, o.x, m, def), key = `${o.key}:${k}`, color = sceneryNamed(model) && def.tint ? this.clay(o, k) : null, form = how ? how(k) : null; if (form === undefined) { crowd.take(key); return; }
      if (form && on > 0.5 && !o.forms.has(k)) o.forms.set(k, model === 'cobbles' ? null : Piece.of(this.root, crowd, m, big, hash(k, o.x, 5) * 6.28, color, o.go?.merge || o.go?.down ? 'heap' : o.step ? 'small' : 'big', this.ground(o))); if (!form && o.forms.has(k)) { o.forms.get(k)?.end(); o.forms.delete(k); }
      const piece = form && o.forms.get(k), tall = form && !piece ? form.tall : 1, wide = form && !piece ? form.wide : 1; M.compose(P.set(part.x, part.y * lift, part.z), Q.setFromEuler(E.set(0, part.turn, 0)), S.set(big * wide, big * tall, big * wide)).premultiply(stands); if (piece) { crowd.take(key); const { lump } = piece.grip, { of, much } = form, mix = (a, b) => a + (b - a) * much; piece.pose(of ? { ...form, tall: mix(form.tall, of.high / (lump.high * big)), wide: mix(form.wide, of.r / (lump.r * big)) } : form, M, color); } else crowd.put(key, M, color);
    });
  }
  // Where it is joined to the slab: scored crosswise, slipped, and in the end the seam is worked in (slab.js).
  join(o, n) {
    if (o.step) {
      if (o.slot === undefined) { const s = this.slot(); if (s >= SLOTS - 1) return; o.slot = s; } const k = this.shapes(o), m = n - SCORED - k, stage = m >= 0 ? 3 : n < SCORED ? [0.5, 1, 1.8][n] : 2 + (n - SCORED + 1) / k, rubbed = m < 0 ? 0 : (m + 1) / (RUBBED + 1), now = stage + rubbed; if (n > 90 || o.clay === now) return; o.clay = now; this.terrain.slab.mark(o, stage, this.foot(o), rubbed); return;
    }
    const stage = n < SCORED ? [0.6, 1, 1.8][n] : n < SCORED + pinches(HOUSE) ? 2 + (n - SCORED) / pinches(HOUSE) : 3; if (o.clay === stage) return; o.clay = stage; this.terrain.slab.mark(o, stage, this.foot(o));
  }
  // The outline of the foot of a building, turned as it stands.
  foot(o) { if (o.foot) return o.foot; const { model, big } = o.parts[0]; let f = this.feet.get(model); if (!f) this.feet.set(model, f = footOf(shelf.get(specOf(model)))); const by = (o.turn / Math.PI) * 16; return o.foot = f.map((_, k) => { const at = ((k + by) % 32 + 32) % 32, i = Math.floor(at); return (f[i] + (f[(i + 1) % 32] - f[i]) * (at - i)) * big; }); }
  // The colour of the clay a piece comes out of or goes into: that of the slab, or of what it is pressed together into.
  ground(o) { const { theme } = this.terrain; if (this.skinned !== theme) { this.skinned = theme; this.skin = tones(theme).base.clone().multiplyScalar(SKIN).getHex(); } const m = o.go?.merge && [...this.merges.values()].find((q) => q.parts.includes(o)), to = m && !m.road.lie && [...this.things.values()].find((q) => q.road === m.road), model = to && shelf.get(specOf(to.parts[0].model)); if (!model) return this.skin; const c = new THREE.Color(colorOf(model)); if (defOf(to.parts[0].model).tint && sceneryNamed(to.parts[0].model)) c.multiply(C.set(this.clay(to, 0))); return c.getHex(); }
  // The clay of the level, fresher than the slab, and never quite the same from one lump to the next.
  clay(o, n) { const t = this.terrain.theme; if (this.wears !== t) { this.wears = t; const { pale, cream } = tones(t); this.fresh = pale.clone().lerp(cream, 0.14); } return this.fresh.clone().multiplyScalar(1.02 + 0.12 * (o.step ? hash(Math.round(o.x * 9), Math.round(o.z * 9), 7) : hash(o.kept.id, n, 7))).getHex(); }
  // From right behind the hero what stands between them and the camera would hide them: whether something so big at x, z does. null when it is not that near.
  before() { const { close, angle, goal, back } = this.stage; if (!(close > 0.5)) return null; const a = Math.sin(angle), b = Math.cos(angle), far = OFF * back; return (x, z, r) => { const dx = x - goal.x, dz = z - goal.z, on = dx * a + dz * b; return on > -0.4 * r && on < far + r && Math.abs(dx * b - dz * a) < r + 0.5 + 0.2 * Math.max(0, on); }; }
  // Somebody the hero can only sense may be inside the clay a piece stands on. They come first: it is pressed flat while they are there, and so is what hides the hero from a camera behind them.
  duck() {
    const all = this.others(), before = this.before(); for (const o of this.shown) { if (!o.put || o.go || (!all.length && !before && !o.flat) || (o.step && !o.to[3])) continue; const to = all.some((c) => { const d = Math.hypot(c.x - o.x, c.y - o.z); return o.step ? d < 1.5 : d < o.r + 0.6 || (c.y < o.z && o.z - c.y < o.r + 1.3 && Math.abs(c.x - o.x) < o.r + 0.3); }) || before?.(o.x, o.z, o.step ? Math.max(0.3, o.r) : o.r) ? 1 : 0; if (o.flat === to) continue; o.flat += Math.max(-0.34, Math.min(0.34, to - o.flat)); if (Math.abs(o.flat - to) < 0.03) o.flat = to; this.draw(o); }
  }
}
