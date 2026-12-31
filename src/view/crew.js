// The world of diorama.js as it comes up round the hero while the game is played. This is the sculptor's imagination, so nobody is at work here and no hand is ever seen: the clay does it by itself. The more
// of the land round a place has been explored, the more of what belongs there is there (sharesOf in diorama.js). It is made fast and in the same stop motion as the walls when they are found (stir.js), in step with the hero.
// It comes in two goes. The first is as large as what was found: a small thing now and then in a passage, and round a room a good many at once (first). All the rest comes over time, one after another, for whoever stops to watch (later).
// It is made the way a potter makes it, as if by hands you can't see (grip.js): where a building is going to be the clay is scored and slipped, its foot is pinched up out of the slab, drawn up and drawn up again, and its roof is stuck on top and worked in.
// A tree or a rock is pinched up in two goes, and the pebbles of a path are pushed in with a thumb.
// The game waits for none of it. The barer the clay, the more there is still to find near it, and once a level is known all of it stands there.
//
// What is kept with the game (atlas.js) is what belongs there by now. This only sees to it that the same is there to be seen: what is new comes up, and what is gone is pressed back into the clay.
//   - If a floor is found under a building, it is pressed flat and comes up again in another spot. What lies by the way, and the cobbles of a path, are just gone.
//   - What is small and out of the picture is there at once, and so is everything on a level the hero comes back to.
//   - When the hero does a great deed, the class they belong to takes over a part of every level (claim.js). What stands there is squeezed down, and out of the same clay comes what it is from now on. What is kept with the game does not know of it: it says what
//     the place was meant to be.
//
// To see what is ripe and what belongs there takes a moment, so it is spread over a few poses (SLICE). All of it is for show. It makes no sound, takes no turn and answers no key.
import * as THREE from 'three';
import { COLS } from '../protocol.js';
import * as shelf from '../models/shelf.js';
import { decorNamed, sceneryNamed } from '../models/registry.js';
import { isCenter } from './centers.js';
import { asOf, holdings, stepOf } from './claim.js';
import { TOP, heightAt } from './dig.js';
import { GROUND, LOTS, clear, emptyWorld, found, growing, isSmall, liftAt, lieOf, modelsOf, nearer, placeFor, planOf, seatOf, sizeOf, stepClear, styleOf, survey, wide, workOf } from './diorama.js';
import { RULE } from './unseen.js';
import { all, told } from './garnish.js';
import { Grip, PUSHES, STICKS, SWELLS, flattened, pinched, pinches, pushed, stuck, swelled } from './grip.js';
import { SLOTS } from './slab.js';
import { delay } from './stir.js';
import { tones } from './tablet.js';
import { hash } from './themes.js';

const SOON = 0.25, SLICE = 24, HOLD = 6, TELL = 9, SWELL = 0.055;      // how long after the hero has come to another level it is worked out what is ripe, how many milliseconds of a pose that may take, how many seconds nothing turns into something else after a blow, after how many poses the map is told of what is new, and how far the ground moves at each pose
const FPS = 12, SPEED = 15, LATEST = 1.2, LUCK = 0.16, REACH = 4.5, OUTWARD = 20, LAG = 1 / 12, FRESH = 1.5, NARROW = 8, STEPS = [0.5, 2], ROOM = { lasts: 4, small: [5, 12], large: [10, 6], home: 30 }, CLOSE = 0.05, SETTLES = { small: [3, 10], large: [6, 24] }, GAP = { small: [1, 1], large: [3.5, 3.5] }, AWAY = [90, 25], PACES = 0.25, SCORED = 3, HOUSE = 3, SMALL = 2, AFTER = 2, DOWN = 5;      // how many squares the last ripple goes in a second, how late it is at the most, and by how much no two are alike. How near to a wall the hero has to be for what is behind it to come up, how many squares a second that goes on from there, how much later than the wall it begins, and for how many seconds a wall counts as just found. Up to how many new floors it is a passage or a dark corner, and how many small things come with each of them, and at the most. For how long after a room was found things come with it, for how many floors there is one more small thing and one more large one, how many there are at the most, and from how many floors on there is a building as well; and how far apart those are, in seconds. For how long all the rest waits (at least, and how much more), how far apart that comes up, how long something large that nobody can see is kept for somebody to watch, and how long if there is nowhere left to look, and how far apart the steps of a path are laid. Then in poses: how long the clay is scored and slipped, how many pinches a building takes and how many a small thing, how much later each part is stuck on than the one before it, and how long it takes to press something flat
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
  static of(root, crowd, model, size, seed, color, land) { const body = model.clone(), all = []; body.traverse((m) => { if (m.isMesh) all.push(m); }); if (color !== null && crowd.tint) { const c = all[0].material = all[0].material.clone(); c.color.multiply(C.set(color)); } const grip = Grip.on(body, { size, seed, land }); return grip && new Piece(root, crowd, all, grip); }
  constructor(root, crowd, all, grip) { this.grip = grip; this.crowd = crowd; this.meshes = crowd.parts.map(([{ mesh }], i) => { const o = new THREE.InstancedMesh(all[i].geometry, mesh.material, 1); o.castShadow = mesh.castShadow; o.receiveShadow = true; o.frustumCulled = false; root.add(o); return o; }); }
  pose(form, matrix, color) { this.grip.pose(form); this.crowd.parts.forEach(([, own], i) => { const o = this.meshes[i]; o.setMatrixAt(0, O.multiplyMatrices(matrix, own)); o.setColorAt(0, C.set(color !== null && this.crowd.tint && !i ? color : 0xffffff)); o.instanceMatrix.needsUpdate = o.instanceColor.needsUpdate = true; }); }
  end() { this.grip.end(); for (const o of this.meshes) { o.removeFromParent(); o.dispose(); } }
}

// What there is to be seen of one building or one small thing: { key, kept: what it is in the world of the level, x, z, r, parts: its models, go: how it is changing, or null, put: whether anything of it is there }.
// go: { at: when it begins, or now: whether it is just there, down: whether it goes away, and fall: how far it goes down with the clay if there is none left under it, turn: whether it becomes something else on the way }.
export class Crew {
  constructor(terrain) {
    this.terrain = terrain; this.stage = terrain.stage; this.root = new THREE.Group(); terrain.slab.root.add(this.root); this.works = new Map(); this.things = new Map(); this.going = new Set(); this.feet = new Map(); this.count = 0; this.now = 0; this.still = 0; this.clock = null; this.halt = 0; this.beat = 0; this.spare = emptyWorld();
    this.high = new Float32Array(GROUND.w * GROUND.h); this.worn = new Float32Array(GROUND.w * GROUND.h); this.begin();
    this.book = () => null;      // the world on this level, kept with the game. main.js says
    this.game = () => 0;      // the game's own number
    this.claim = () => null;      // what the hero has made their own: { who, deeds } (claim.js)
    this.onChange = null;      // told when there is something else to see on the map: main.js says
    this.hero = () => null;      // the square the hero is on: actors.js says
    this.others = () => [];      // where creatures stand: actors.js says
    this.paused = () => false;      // whether somebody looks at the map: there the world is only being thought about, and nothing new comes up. main.js says
  }
  // Nothing is known of the level yet. seen: what of it has been taken in, looked: how many squares that was with the clay, lost: buildings that need another place, late: when to work out what is ripe, more: that being done, since: what was found while it is, ripe, share and plan: how that came out the last time. walked: where the hero has been, opened: when each square that was just found opens, and bare: the land as if they had not walked there. wave: what comes with the room that was just found ({ until, sq: its squares, small, large and home: how many of each there still are }), credit: how many small things come with the passage, next: when the next of all the rest may come up, and laid: the paths that are being laid, and since when.
  begin() { this.touched = true; this.asked = null; this.seen = new Map(); this.floors = this.looked = 0; this.at_ = -1; this.lost = []; this.late = null; this.more = null; this.ripe = null; this.plan_ = ''; this.land = null; this.lie = null; this.uneven = this.fast = true; this.claimed = undefined; this.walked = new Set(); this.opened = new Map(); this.bare = null; this.wave = null; this.credit = this.next = 0; this.laid = new Map(); }
  get world() { return this.book() || this.spare; }
  get on() { const { slab, tall } = this.terrain; return slab.on && !tall; }
  get shown() { return [...this.works.values(), ...this.things.values()]; }
  touch() { this.touched = true; }
  // The square the hero is on.
  get me() { const at = this.hero(), { goal } = this.stage; return at ? { x: at.x, z: at.y } : { x: Math.round(goal.x), z: Math.round(goal.z) }; }
  // There was a blow: nothing turns into anything else now.
  hold(s = HOLD) { this.halt = Math.max(this.halt, this.now + s); }
  // Another level, or another way of looking at this one.
  reset() { for (const o of [...this.shown, ...this.going]) this.drop(o); this.works.clear(); this.things.clear(); this.going.clear(); this.spare = emptyWorld(); this.high.fill(0); this.worn.fill(0); this.begin(); this.terrain.slab.ground(this.high, this.worn); }
  // Nothing is still on its way: all there is by now stands where it belongs. The level may be about to be carried off (Terrain.leave).
  hurry() {
    if (!this.on) return; this.plan(); if (!this.floors) return; if (this.late !== null) this.late = this.now; while (this.late !== null || this.more) this.grow(Infinity);
    for (const o of this.going) this.drop(o); this.going.clear(); for (const o of this.works.values()) if (o.n !== o.kept.n && !o.go) { this.strip(o); this.dress(o); this.draw(o); } for (const o of this.shown) if (o.go) this.settle(o); this.uneven = this.fast = true; this.grade();
  }
  // What stands on this slab stays on it, and goes where it goes. The next one is another piece of work.
  forget() { for (const o of [...this.shown, ...this.going]) this.melt(o); this.works.clear(); this.things.clear(); this.going.clear(); }

  // Twelve times a second.
  pose(t) {
    // While the map is open time stands still here.
    const { stage } = this; if (this.paused()) { this.still += t - (this.clock ?? t); this.clock = t; return; } this.clock = t; this.now = t = t - this.still; if (!stage.renderer) return; if (stage.shot && !this.terrain.kept) { this.root.visible = false; return; }      // on the way to another level what has been built there is set out, and nothing more comes up
    if (this.root.visible !== this.on) { this.root.visible = this.on; for (const o of this.shown) if (o.put) this.draw(o); stage.dirty = true; } if (!this.on) return;
    if (this.touched) this.plan(); if (!this.floors) return; this.walk(); if (stage.shot && this.late !== null) this.late = Math.max(this.late, t + SOON);
    this.fetch(); this.change(); this.grow(stage.calm ? 40 : SLICE); this.duck(); this.grade(); this.first(); for (const o of this.works.values()) if (!o.go && o.n !== o.kept.n) this.raise(o); for (const o of this.shown) if (o.go) this.move(o); for (const o of this.going) this.move(o);
    if (++this.beat % TELL === 0 && this.onChange) { const { mark } = this.standing(this.world); if (mark !== this.toldOf) { this.toldOf = mark; this.onChange(); } }
  }
  // What stands on this level, as it is by now. Of another one: all that it has.
  standing(world) {
    if (!world || world !== this.world || !this.floors) return all(world); const plots = [...world.plots.values()].filter((p) => !this.works.get(p.id)?.go?.wait).map((p) => ({ ...p, n: this.works.get(p.id)?.n ?? p.n, as: this.works.get(p.id)?.as })), steps = [...world.roads.values()].flatMap((r) => r.steps.filter((s) => !this.things.get(s)?.go?.wait).map((s) => this.things.get(s)?.to ?? s)); return { ...told(plots, steps), now: true };
  }

  // ---- What belongs there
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
    if (!back) { this.discover(news.floors, news.walls); this.sync(); this.late ??= t; return; }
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
    for (const r of [...world.roads.values()]) { if (r.ends?.some(([id, x, z]) => { const p = world.plots.get(id); return none.has(id) || !p || Math.hypot(p.x - x, p.z - z) > 0.1; })) { world.roads.delete(r.id); for (const id of [r.a, r.b]) if (world.plots.has(id) && r.b === id) world.plots.get(id).yard = false; continue; } if (r.steps.some((s) => !stepClear(r, s, news, T.cell))) r.steps = r.steps.filter((s) => stepClear(r, s, news, T.cell)); if (!r.steps.length && !r.cut && !r.at) world.roads.delete(r.id); }
  }
  // Works out what is ripe, and lets grow what belongs there, for so many milliseconds. at_once: nobody sees it come up.
  grow(ms, at_once = false) {
    const { world, terrain: T } = this, theme = T.theme, game = this.game(), began = performance.now(); let had = false;
    if (!this.more) {
      if (this.late === null || this.now < this.late) return; this.late = null; const land = this.land = nearer(this.bare ||= survey(T.cell, false, { x: this.me.x, y: this.me.z }), this.walked), plan = `${planOf(land, theme, game).sure.length} ${land.open}`; this.uneven = true;
      for (const p of this.lost.splice(0)) { const w = workOf(p, theme, game), to = placeFor(w, land, world, this.stage.goal, [{ x: p.x, z: p.z, r: w.r }], theme.seed); if (!to) continue; world.plots.set(p.id, { ...p, x: to.x, z: to.z, yard: false }); had = true; }
      if (!had && this.ripe && plan === this.plan_ && !land.may.some((is, q) => is && (!this.ripe[q] || land.share[q] > this.share[q] + 0.01))) return; this.ripe = land.may; this.share = land.share; this.plan_ = plan; this.more = growing(world, land, theme, game); this.since = { floors: [], walls: [] }; if (performance.now() - began > ms) { if (had) this.sync(at_once); return; }
    }
    do { if (this.more.next().done) { this.more = null; break; } had = true; } while (performance.now() - began < ms); if (had) { if (this.since.floors.length + this.since.walls.length) this.lose(this.since); this.uneven = true; this.sync(at_once); }
  }
  // Whatever is in the world and not to be seen yet comes up, and whatever is to be seen and not in the world any more goes.
  sync(at_once = false) {
    const { world } = this, there = new Set(); for (const [id, o] of this.works) { const p = world.plots.get(id); if (!p || Math.hypot(p.x - o.x, p.z - o.z) > 0.01) { this.works.delete(id); this.away(o, at_once); } } for (const p of world.plots.values()) if (!this.works.has(p.id)) { const o = this.house(p); this.works.set(p.id, o); this.rise(o, at_once); }
    for (const r of world.roads.values()) for (const s of r.steps) { there.add(s); if (!this.things.has(s)) { const o = this.thing(s, r); this.things.set(s, o); this.rise(o, at_once); } } for (const [s, o] of this.things) if (!there.has(s)) { this.things.delete(s); this.away(o, at_once); }
  }
  // What a building or a small thing is by now: that of the class of the hero, where they have taken over.
  house(kept) { return this.dress({ key: `crew${this.count++}`, kept, x: kept.x, z: kept.z, flat: 0, slot: this.slot(), forms: new Map(), put: false, go: null }); }
  thing(kept, road) { return this.dress({ key: `road${this.count++}`, kept, road, small: isSmall(road, kept), x: kept[0], z: kept[1], step: true, flat: 0, forms: new Map(), put: false, go: null }); }
  now_(o) { const { theme } = this.terrain, game = this.game(), claim = this.claim(); return o.step ? stepOf(o.kept, theme, game, claim) : asOf(o.kept, theme, game, claim); }
  dress(o, is = this.now_(o)) {
    if (o.step) { const [x, z, turn, model = 'cobbles', k = 1] = is, big = model === 'cobbles' ? 1.05 + 0.14 * hash(Math.round(x * 9), Math.round(z * 9), 3) : sizeOf(model, k); return Object.assign(o, { to: is, turn, r: wide(is), parts: [{ model, x: 0, y: 0, z: 0, turn: 0, big }], flat_: /^track/.test(model) || model === 'cobbles' }); }
    const { theme } = this.terrain, w = workOf({ ...o.kept, as: is }, theme, this.game()); return Object.assign(o, { as: is, n: o.kept.n, turn: w.turn || 0, r: w.r, foot: null, big: w.big, parts: [{ model: w.base, x: 0, y: 0, z: 0, turn: 0, big: w.big }, ...(isCenter(o.kept.name) ? w.parts.slice(0, o.kept.n) : w.parts)] });
  }
  // A joint of its own on the slab, for as long as there is something to be seen of it.
  slot() { const taken = new Set([...this.works.values(), ...this.going].map((o) => o.slot)); for (let s = 0; s < SLOTS; s++) if (!taken.has(s)) return s; return SLOTS - 1; }

  // ---- How it comes and goes
  // How long the ripple takes to get to a place.
  ripple(o) { const { goal } = this.stage; return Math.min(LATEST, Math.max(0, Math.hypot(o.x - goal.x, o.z - goal.z) - o.r) / SPEED) + LUCK * hash(Math.round(o.x * 9), Math.round(o.z * 9), 4); }
  rise(o, at_once) { const now = at_once || this.stage.calm; o.go = { at: this.now, now, wait: !now }; if (now) { if (this.ready(o)) this.settle(o); } }
  // The square something stands behind: the nearest that was found.
  behind(o) { if (o.by) return o.by; let far = 1e9, sq = -1; for (const q of this.seen.keys()) { const d = (q % COLS - o.x) ** 2 + (Math.floor(q / COLS) - o.z) ** 2; if (d < far) { far = d; sq = q; } } return o.by = { sq, x: sq % COLS, z: Math.floor(sq / COLS), far: Math.max(0, Math.sqrt(far) - o.r - 0.5) }; }
  // Something was found, and how much comes with it goes by how much that is: in a passage a small thing now and then, and round a room all at once, larger things among them and a building if the room is large. It is only what is going to stay there (diorama.js).
  discover(floors, walls) {
    const n = floors.length, { now } = this; if (n <= NARROW) { this.credit = Math.min(STEPS[1], this.credit + n * STEPS[0]); return; } const had = this.wave && now < this.wave.until ? this.wave : { sq: new Set(), small: 0, large: 0, home: 0 }, more = (what, [by, most]) => Math.min(most, had[what] + Math.round(n / by));
    this.wave = { until: now + ROOM.lasts, sq: new Set([...had.sq, ...[...floors, ...walls].map(([x, y]) => y * COLS + x)]), small: more('small', ROOM.small), large: more('large', ROOM.large), home: Math.max(had.home, n >= ROOM.home ? 1 : 0) }; this.next = Math.max(this.next, this.wave.until);
  }
  // What comes up with a discovery, the nearest first, in step with the walls that open.
  first() {
    if (this.wave && this.now >= this.wave.until) this.wave = null; const { wave, me } = this; if (!wave && this.credit < 1) return; const all = []; for (const o of this.shown) { if (!o.go?.wait || this.pathOf(o) || (!wave && !o.small)) continue; const by = this.behind(o); if (wave ? wave.sq.has(by.sq) : this.opened.has(by.sq) || Math.hypot(by.x - me.x, by.z - me.z) <= REACH) if (!this.out(o)) all.push([Math.hypot(o.x - me.x, o.z - me.z), o]); }
    let last = 0; for (const [, o] of all.sort((a, b) => a[0] - b[0])) { if (wave) { const what = o.small ? 'small' : o.step ? 'large' : 'home'; if (!wave[what]) continue; wave[what]--; } else if (this.credit < 1) break; else this.credit--; const by = this.behind(o); last = Math.max(last + CLOSE, this.now, (this.opened.get(by.sq) ?? this.now) + LAG + Math.min(LATEST, by.far / OUTWARD) + LUCK * hash(Math.round(o.x * 9), Math.round(o.z * 9), 4)); Object.assign(o.go, { wait: false, at: last, quick: true }); }
  }
  // The path or the rails it is a step of.
  pathOf(o) { return o.step && (o.road.b !== null || o.road.a === 'rails') ? o.road : null; }
  // All the rest comes up over time: one after another, and none during a fight. A path is laid step by step when what it leads to is there. What is small and out of the picture is just there.
  later(o) {
    const { go } = o, r = this.pathOf(o), what = o.small ? 'small' : 'large', luck = (n) => hash(Math.round(o.x * 9), Math.round(o.z * 9), n), start = (at) => { go.wait = false; go.at = at; }; if (r && this.laid.has(r.id)) { start(Math.max(this.now, this.laid.get(r.id) + PACES * r.steps.indexOf(o.kept))); return; }
    if (this.out(o)) { go.ready ??= this.now; if (o.small || this.now > go.ready + AWAY[this.land && !this.land.open ? 1 : 0]) { start(this.now); go.now = true; } return; }
    go.due ??= this.now + (r ? 1 : SETTLES[what][0] + SETTLES[what][1] * luck(6)); if (this.now < go.due || (r && [r.a, r.b].some((id) => this.works.get(id)?.go?.wait)) || !this.turn(what, luck(8))) return; if (r) this.laid.set(r.id, this.now); start(this.now);
  }
  // Whether it is the turn of something now, and then nothing else has it for a while.
  turn(what, luck) { if (this.now < Math.max(this.next, this.halt)) return false; this.next = this.now + GAP[what][0] + GAP[what][1] * luck; return true; }
  // A column, a stair or a tower goes on when more is known of what lies round it (centers.js).
  raise(o) { const seen = !this.stage.calm && o.put && !this.out(o); if (seen && !this.turn('large', 0.5)) return; const from = o.parts.length; this.dress(o); if (seen) o.go = { at: this.now, from }; else if (o.put) this.settle(o); }
  away(o, at_once) { if (!o.put || at_once || this.stage.calm) { this.drop(o); return; } o.go = { at: this.now, down: true, fall: heightAt(o.x, o.z, this.terrain.cell) < TOP - 0.2 ? 1.3 : 0 }; this.going.add(o); }
  move(o) {
    const { go } = o; if (go.wait) this.later(o); if (go.wait || this.now < go.at) return; const out = go.now || this.out(o); if (!go.down && !go.half && !this.ready(go.turn ? { parts: go.turn.parts } : o)) { go.at = this.now; return; } this.stage.dirty = true; let n = Math.floor((this.now - go.at) * (go.down || go.turn || go.quick || o.small || (o.step && !o.to[3]) ? FPS : FPS / 2) + 1e-6);      // what is large holds every pose for two, so that there is something to watch
    if (go.down || go.turn) { if (!out && n < DOWN) { if (n !== go.n) this.draw(o, () => ({ ...flattened((n + 1) / (DOWN + 1)), wide: 1 }), n / DOWN); go.n = n; return; } if (go.down) { this.going.delete(o); this.drop(o); return; } this.become(o); n -= DOWN; }
    if (out || n >= this.posesOf(o)) { this.settle(o); return; } if (n !== go.n || go.half) { go.n = n; this.draw(o, (k) => this.formOf(o, k, n)); }
  }
  // How part k of it is at pose n, and how many poses it takes until all of it is there.
  formOf(o, k, n) { const { from } = o.go; if (from) return k < from ? null : stuck(n - AFTER * (k - from)); if (o.step) return o.small ? swelled(n) : o.to[3] ? pinched(n, SMALL) : pushed(n); return k ? stuck(n - SCORED - pinches(HOUSE) + AFTER - AFTER * k) : pinched(n - SCORED, HOUSE); }
  posesOf(o) { if (o.go.from) return AFTER * (o.parts.length - o.go.from - 1) + STICKS; return o.step ? (o.small ? SWELLS : o.to[3] ? pinches(SMALL) : PUSHES) : SCORED + pinches(HOUSE) + (o.parts.length > 1 ? AFTER * (o.parts.length - 2) + STICKS : 0); }
  // From here on it is what it is by now.
  become(o) { const { go } = o; if (!go?.turn || go.half) return; go.half = true; this.strip(o); this.dress(o, go.turn.is); }
  // It is there, and the crowd has all of it.
  settle(o) { if (!this.ready(o)) { o.go = { at: this.now, now: true }; return; } o.go = null; this.draw(o); }
  melt(o) { for (const f of o.forms.values()) f?.end(); o.forms.clear(); }
  strip(o) { this.melt(o); if (o.put) o.parts.forEach((p, n) => this.terrain.crowds.get(this.terrain.crowdKey(p.model, o.x))?.take(`${o.key}:${n}`)); o.put = false; this.stage.dirty = true; }
  drop(o) { this.strip(o); if (o.clay) this.terrain.slab.mark(o, 0); o.clay = 0; }
  // What stands here turns into what it is by now, if the hero has made more of the level their own.
  change() {
    const claim = this.claim(), key = claim ? `${claim.who} ${claim.deeds}` : ''; if (key === this.claimed || this.now < this.halt) return; const first = this.claimed === undefined; this.claimed = key; if (first) return; this.asked = [...holdings(claim), ...(this.asked || [])];
    for (const o of this.shown) { const is = this.now_(o); if (`${is}` === `${o.step ? o.to : o.as}`) continue; if (!o.put || o.go) { this.strip(o); this.dress(o, is); this.rise(o); continue; } const then = this.dress({ ...o }, is); o.go = { at: this.now + (this.stage.calm ? 0 : this.ripple(o)), now: this.stage.calm, turn: { is, parts: then.parts } }; }
  }
  // Models are made one at a time, and only when nothing the game itself needs is waiting.
  fetch() { if (this.asked?.length && !shelf.busy()) { shelf.get(specOf(this.asked.shift())); } }
  ready(o) { return o.parts.every((p) => shelf.get(specOf(p.model))); }
  // Whether a place is so far out of the picture that nothing of it shows.
  out(o) { V.set(o.x, TOP, o.z).project(this.stage.camera); return Math.abs(V.x) > 1.3 || V.y > 1.35 || V.y < -1.5; }

  // ---- What is to be seen
  // The ground moves to where it should be by now, and what stands on it goes with it.
  grade() {
    if (this.uneven && this.land) { this.uneven = false; this.lie = lieOf(this.world, this.land, this.terrain.theme); }
    if (!this.lie) return; const { high, worn } = this, { high: H, worn: W } = this.lie, { w, x0, z0, step } = GROUND, by = this.fast || this.stage.calm ? 9 : SWELL, box = [1e9, 1e9, -1e9, -1e9]; this.fast = false; let more = false;
    for (let k = 0; k < high.length; k++) { const a = H[k] - high[k], b = W[k] - worn[k]; if (!a && !b) continue; high[k] = Math.abs(a) <= by ? H[k] : high[k] + Math.sign(a) * by; worn[k] = Math.abs(b) <= by * 2 ? W[k] : worn[k] + Math.sign(b) * by * 2; more = true; const i = k % w, j = Math.floor(k / w); box[0] = Math.min(box[0], i); box[1] = Math.min(box[1], j); box[2] = Math.max(box[2], i); box[3] = Math.max(box[3], j); }
    if (!more) { this.lie = null; return; } const [a, b, c, d] = box.map((v, i) => (i % 2 ? z0 : x0) + v * step + (i < 2 ? -1 : 1)); this.terrain.slab.ground(high, worn, [a, b, c, d]); for (const o of this.shown) if (o.put && !o.go && o.x > a - 1 && o.x < c + 1 && o.z > b - 1 && o.z < d + 1) this.draw(o);
  }
  // Where a thing sits.
  sits(o) { return TOP + (o.step && !o.flat_ ? seatOf(this.high, o.x, o.z, o.r) : liftAt(this.high, o.x, o.z)); }
  // Shows it where it stands. how(k): what is being done to its part k (grip.js), if anything still is. p: how far it has gone down by now.
  draw(o, how = null, p = 0) {
    if (!o.step) this.join(o, how && !o.go?.from && !o.go?.down && !(o.go?.turn && !o.go.half) ? o.go?.n ?? 99 : 99); o.put = true; this.stage.dirty = true; const on = this.root.visible ? 1 - 0.9 * o.flat : 1e-4, foot = how?.(0), lift = foot ? foot.tall : 1; if (!how) this.melt(o);
    O.compose(P.set(o.x, this.sits(o) - (o.go?.fall || 0) * p * p, o.z), Q.setFromEuler(E.set(0, o.turn, 0)), S.set(1, on, 1)); const stands = O.clone();
    o.parts.forEach((part, k) => {
      const m = shelf.get(specOf(part.model)); if (!m) return; const { model, big } = part, def = defOf(model), crowd = this.terrain.crowd(model, o.x, m, def), key = `${o.key}:${k}`, color = sceneryNamed(model) && def.tint ? this.clay(o, k) : null, form = how ? how(k) : null; if (form === undefined) { crowd.take(key); return; }
      if (form && on > 0.5 && !o.forms.has(k)) o.forms.set(k, model === 'cobbles' ? null : Piece.of(this.root, crowd, m, big, hash(k, o.x, 5) * 6.28, color, o.step ? 'small' : 'big')); if (!form && o.forms.has(k)) { o.forms.get(k)?.end(); o.forms.delete(k); }
      const piece = form && o.forms.get(k), tall = form && !piece ? form.tall : 1, wide = form && !piece ? form.wide : 1; M.compose(P.set(part.x, part.y * lift, part.z), Q.setFromEuler(E.set(0, part.turn, 0)), S.set(big * wide, big * tall, big * wide)).premultiply(stands); if (piece) { crowd.take(key); piece.pose(form, M, color); } else crowd.put(key, M, color);
    });
  }
  // Where it is joined to the slab: scored crosswise, slipped, and in the end the seam is worked in (slab.js).
  join(o, n) { const stage = n < SCORED ? [0.6, 1, 1.8][n] : n < SCORED + pinches(HOUSE) ? 2 + (n - SCORED) / pinches(HOUSE) : 3; if (o.clay === stage) return; o.clay = stage; this.terrain.slab.mark(o, stage, this.foot(o)); }
  // The outline of the foot of a building, turned as it stands.
  foot(o) { if (o.foot) return o.foot; const { model, big } = o.parts[0]; let f = this.feet.get(model); if (!f) this.feet.set(model, f = footOf(shelf.get(specOf(model)))); const by = (o.turn / Math.PI) * 16; return o.foot = f.map((_, k) => { const at = ((k + by) % 32 + 32) % 32, i = Math.floor(at); return (f[i] + (f[(i + 1) % 32] - f[i]) * (at - i)) * big; }); }
  // The clay of the level, fresher than the slab, and never quite the same from one lump to the next.
  clay(o, n) { const t = this.terrain.theme; if (this.wears !== t) { this.wears = t; const { pale, cream } = tones(t); this.fresh = pale.clone().lerp(cream, 0.14); } return this.fresh.clone().multiplyScalar(1.02 + 0.12 * (o.step ? hash(Math.round(o.x * 9), Math.round(o.z * 9), 7) : hash(o.kept.id, n, 7))).getHex(); }
  // Somebody the hero can only sense may be inside the clay a piece stands on. They come first: it is pressed flat while they are there.
  duck() {
    const all = this.others(); for (const o of this.shown) { if (!o.put || o.go || (!all.length && !o.flat) || (o.step && !o.to[3])) continue; const to = all.some((c) => { const d = Math.hypot(c.x - o.x, c.y - o.z); return o.step ? d < 1.5 : d < o.r + 0.6 || (c.y < o.z && o.z - c.y < o.r + 1.3 && Math.abs(c.x - o.x) < o.r + 0.3); }) ? 1 : 0; if (o.flat === to) continue; o.flat += Math.max(-0.34, Math.min(0.34, to - o.flat)); if (Math.abs(o.flat - to) < 0.03) o.flat = to; this.draw(o); }
  }
}
