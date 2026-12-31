// The world of diorama.js is built around the hero while the game is played, a building or a path at a time. Nobody is seen at it. This is the sculptor's imagination, so the clay does it by itself, as if it
// were gripped by something you can't see (grip.js): it is scratched and wetted where a piece is going to be, as a potter does it, and the piece is pinched up out of it, one part after another. A path
// comes up pebble by pebble, and so does what stands in a yard.
//
// How far the towns may grow goes by how much has been explored (planOf() in diorama.js). When they have come that far it stops until more is found. If the player finds things faster than one place at a time
// can keep up with, there are more of them, but no more than two are ever in the picture (SHOWN).
//
// It must never be in the way of the game: it keeps away from the hero, and stops when there is a fight. When a large room is found, whatever is being made in the picture is finished as far as the part
// that is coming up, and nothing more happens there for a while.
//
// If a floor is found under a building it is not thrown away. It is pressed back into the clay, the place is smoothed over, and it comes up again in another spot. A path that is in the way is rubbed back
// into the clay. Only one thing is put right at a time: when more than that is in the way, the rest of it just sinks back.
//
// Wild land is pinched up in stretches, wherever no town is going to be soon. If a building or a path does need the room, what is in its way is rubbed out first, and
// if a floor is found there only what stands too close to it goes.
//
// Clay that is left over between what was found comes first when it is in the picture: it is ribbed, given a texture and filled with small things at once, so that the player sees it done while they are
// there (trimTask in diorama.js). It keeps out of the way for that as for anything else.
//
// When the hero does a great deed, the class they belong to takes over a part of every level (claim.js), and what stands there becomes theirs. Out of sight that is so at once. What is in the picture is squeezed down, and what it is
// from now on comes up out of the same clay, the buildings before what lies by the way, the nearest first and no more than two at a time, never right beside the hero and never in a fight. What is kept with the game does not know of it: it says what the place was meant to be.
//
// All of it is for show. It makes no sound, takes no turn and answers no key. What has been built is kept with the game (atlas.js), and is there at once when the hero comes back.
import * as THREE from 'three';
import { COLS } from '../protocol.js';
import * as shelf from '../models/shelf.js';
import { decorNamed, sceneryNamed } from '../models/registry.js';
import { asOf, holdings, stepOf } from './claim.js';
import { TOP, heightAt } from './dig.js';
import { OFF } from './rigs.js';
import { LOTS, bareOf, centreOf, clear, dueOn, emptyWorld, found, GROUND, handsFor, inTheWay, isTrim, isWild, liftAt, lieOf, middleOf, modelsOf, nextTask, owing, placeFor, progress, seatOf, setAt, sizeOf, spotsOf, stepClear, styleOf, survey, trimsLeft, wide, wildRoom, workOf } from './diorama.js';
import { SLOTS } from './slab.js';
import { all, told } from './garnish.js';
import { Grip, raised } from './grip.js';
import { tones } from './tablet.js';
import { hash } from './themes.js';

const FIRST = 5, REST = 9, STILL = 6, HOLD = 6, SETTLED = 40, BREATH = 0.3, AGAIN = 0.35;      // seconds: how long it is before anything is made on a new level, how long it rests between two pieces of work, how long nothing may have been found near a new place, how long it waits after a blow, and how long nothing may have been found at all before the towns count as done and wild land comes right up to them, how long it is between two pieces of work at least when there is clay to trim in the picture, and how soon it looks again if there was no room for it
const NEAR = 2.4, GRIPS = 9, STEP = 0.34, SETTLE = 0.62, RUB = 0.14, GROOM = 1.7, SWELL = 0.055, BESIDE = 1.1, PRESSED = 0.6, SMOOTHED = 1.1, REBORN = 1.3, DOWN = 0.2, UP = 0.42;      // how far from the hero it keeps, in how many places it can go on when several must move at once, how long a step of a path takes to come up, how long a crag or a tree does, how long a step takes to rub out, how long it takes to work the ground of a stretch, how far that moves at each pose, how near the hero clay is trimmed, and how long it takes until a building is pressed back into the clay, until nothing is left to see of it, and until what a building has turned into has come up, and how long it takes a thing by the way to go down, and what it turns into to come up
const TELL = 9, SHOWN = 2, ROOM = 12, PAUSE = 5;      // after how many poses the map is told of what is new, in how many places of the picture it may go on at once, how much floor found at one go is a room, and for how long nothing begins there then
const PATCH = 5, ACROSS = 17, DEEP = 5, patch = (x, z) => Math.max(0, Math.min(DEEP - 1, Math.floor((z + 2) / PATCH))) * ACROSS + Math.max(0, Math.min(ACROSS - 1, Math.floor((x + 2) / PATCH)));      // the squares in which it is kept when something was last found
const V = new THREE.Vector3();
const specOf = (name) => ({ kind: sceneryNamed(name) ? 'scenery' : 'decor', name }), defOf = (name) => sceneryNamed(name) || decorNamed(name), unit = (t) => Math.max(0, Math.min(1, t)), ease = (t) => { t = unit(t); return t * t * (3 - 2 * t); };
const M = new THREE.Matrix4(), O = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler(), C = new THREE.Color();
const WHOLE = {};      // how a step of a path is when nothing is being done to it

// How long it takes to work the ground of a stretch, and to set one thing down there: on clay that is trimmed they are quick, for the player has just come round it and is about to go on.
const groomOf = (w) => (isTrim(w) ? 0.9 : GROOM), settleOf = (w) => (isTrim(w) ? 0.36 : SETTLE);
// Where on the map a piece of work is, a building or a road: a stretch may have nothing on it but its ground.
const spotOf = (w) => { if (!w.steps) return w; if (w.steps[0]) return { x: w.steps[0][0], z: w.steps[0][1] }; if (w.cut) return centreOf(w.cut); if (w.at) { const [x, z] = middleOf(w.at); return { x, z }; } return { x: 0, z: 0 }; };
// How far out the foot of a model goes, all the way round, in 32 directions from +x towards +z. The seam goes round just that.
export function footOf(model) {
  const out = new Float32Array(32), v = new THREE.Vector3(); model.updateMatrixWorld(true);
  model.traverse((m) => { const p = m.geometry?.attributes.position; if (p) for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); if (v.y < 0.07) { const k = (Math.round(Math.atan2(v.z, v.x) / Math.PI * 16) + 32) % 32; out[k] = Math.max(out[k], Math.hypot(v.x, v.z)); } } });
  const most = Math.max(...out), full = out.map((r, k) => r || Math.max(out[(k + 1) % 32], out[(k + 31) % 32], most * 0.5)); return full.map((r, k) => Math.max(r, (full[(k + 1) % 32] + full[(k + 31) % 32]) / 2 * 0.92));      // a coil does not go into a crack
}

// One piece while it is being formed: a copy of its model that is really squeezed, in the place of the one that the crowd would show. It wears the very clay of the crowd, so nobody can tell when the one takes
// the place of the other. color: that of its first part, if it takes the colour of the level. Null if there is too much being formed already.
class Piece {
  static of(root, crowd, model, size, seed, color) { const body = model.clone(), all = []; body.traverse((m) => { if (m.isMesh) all.push(m); }); if (color !== null && crowd.tint) { const c = all[0].material = all[0].material.clone(); c.color.multiply(C.set(color)); } const grip = Grip.on(body, { size, seed }); return grip && new Piece(root, crowd, all, grip); }
  constructor(root, crowd, all, grip) { this.grip = grip; this.crowd = crowd; this.meshes = crowd.parts.map(([{ mesh }], i) => { const o = new THREE.InstancedMesh(all[i].geometry, mesh.material, 1); o.castShadow = mesh.castShadow; o.receiveShadow = true; o.frustumCulled = false; root.add(o); return o; }); }
  pose(form, matrix, color) { this.grip.pose(form); this.crowd.parts.forEach(([, own], i) => { const o = this.meshes[i]; o.setMatrixAt(0, O.multiplyMatrices(matrix, own)); o.setColorAt(0, C.set(color !== null && this.crowd.tint && !i ? color : 0xffffff)); o.instanceMatrix.needsUpdate = o.instanceColor.needsUpdate = true; }); }
  end() { this.grip.end(); for (const o of this.meshes) { o.removeFromParent(); o.dispose(); } }
}

export class Crew {
  constructor(terrain) {
    this.terrain = terrain; this.stage = terrain.stage; this.works = new Map(); this.roads = new Map(); this.root = new THREE.Group(); terrain.slab.root.add(this.root); this.grips = Array.from({ length: GRIPS }, () => ({ job: null, rest: 0 })); this.jobs = []; this.feet = new Map(); this.touched = true; this.now = 0; this.wait = 0; this.halt = 0; this.asked = null; this.visits = 0;
    this.budget = 0; this.idle = false; this.retry = 0; this.land = null; this.counts = new Uint16Array(ACROSS * DEEP); this.stirred = new Float32Array(ACROSS * DEEP).fill(-99); this.spare = emptyWorld(); this.bare = 0; this.news = 0; this.loose = 0; this.beat = 0; this.floors = null; this.low = new Map(); this.high = new Float32Array(GROUND.w * GROUND.h); this.worn = new Float32Array(GROUND.w * GROUND.h); this.lie = null; this.uneven = true;
    this.book = () => null;      // the world on this level, kept with the game. main.js says
    this.game = () => 0;      // the game's own number
    this.claim = () => null;      // what the hero has made their own: { who, deeds } (claim.js)
    this.guise = new WeakMap(); this.claimed = undefined; this.due = new Set();      // what each thing by the way is shown as, for which claim all that stands here was made, and what still has to turn into something else
    this.onChange = null;      // told when there is something else to see on the map: main.js says
    this.others = () => [];      // where creatures stand: actors.js says
  }
  get world() { return this.book() || this.spare; }
  touch() { this.touched = true; }
  // There was a blow: nobody wants to look at anything else now.
  hold(s = HOLD) { this.halt = this.wait = Math.max(this.wait, this.now + s); }
  // Another level, or another way of looking at this one.
  reset() { for (const w of this.works.values()) this.strip(w); for (const r of this.roads.values()) this.lift(r); this.works.clear(); this.roads.clear(); for (const j of [...this.jobs]) this.leave(j); this.touched = true; this.asked = null; this.floors = null; this.counts.fill(0); this.stirred.fill(-99); this.spare = emptyWorld(); this.bare = 0; this.news = -99; this.low.clear(); this.high.fill(0); this.worn.fill(0); this.lie = null; this.uneven = this.fast = true; this.seenOf = null; this.plain(); this.terrain.slab.ground(this.high, this.worn); for (const p of this.grips) p.rest = 0; this.wait = this.now + FIRST; }
  // Nothing is still on its way: whatever is being made is left, and all that has been built stands where it belongs. The level may be about to be carried off (Terrain.leave).
  hurry() {
    if (!this.on) return; for (const j of [...this.jobs]) this.leave(j); for (const w of [...this.works.values()]) this.drop(w); for (const r of this.roads.values()) this.lift(r); this.roads.clear(); this.low.clear(); this.plain(); this.plan(); if (!this.budget) return;
    for (const w of this.works.values()) if (!w.lost) this.fill(w); for (const r of this.roads.values()) if (!r.lost) this.fillRoad(r); this.uneven = this.fast = true; this.grade();
  }
  // What stands on this slab stays on it, and goes where it goes. The next one is another piece of work.
  forget() { for (const j of [...this.jobs]) this.leave(j); this.works.clear(); this.roads.clear(); this.low.clear(); this.plain(); }
  get on() { return this.terrain.slab.on; }

  // Twelve times a second.
  pose(t) {
    const dt = Math.min(0.25, Math.max(0, t - this.now)); this.now = t; if (!this.stage.renderer) return; if (this.stage.shot) { if (!this.terrain.kept) { this.root.visible = false; return; } this.hold(FIRST); }      // on the way to another level what has been built there is set out, and nothing is made
    if (this.root.visible !== this.on) { this.root.visible = this.on; for (const w of this.works.values()) this.place(w); for (const r of this.roads.values()) this.pave(r); this.stage.dirty = true; } if (!this.on) return;
    if (this.touched) { const first = !this.budget; this.plan(); this.fast ||= first; } if (!this.budget) return; this.fetch(); this.duck(); this.grade();
    for (const r of this.roads.values()) if (r.sink) this.sink(r, dt); for (const j of [...this.jobs]) { this.stage.dirty = true; this[j.kind](j, dt); } for (const w of [...this.works.values()]) if (w.sunk !== undefined) this.sinkIn(w, dt); this.beat++; this.give();
    if (this.beat % TELL === 0 && this.onChange) { const { mark } = this.standing(this.world); if (mark !== this.toldOf) { this.toldOf = mark; this.onChange(); } }
  }
  // What stands on this level at this moment, and not what is still to come up. Of another one: all that it has.
  standing(world) {
    if (!world || world !== this.world || !this.budget) return all(world); const plots = [], steps = []; for (const w of this.works.values()) if (w.put.has(0) && w.job?.kind !== 'press' && w.sunk === undefined) plots.push({ id: w.id, name: w.name, x: w.x, z: w.z, turn: w.turn, n: w.put.size - 1, as: w.as });
    for (const r of this.roads.values()) if (!r.sink) for (const [i, how] of r.put) if (!how.form) steps.push(this.look(r.steps[i])); return { ...told(plots, steps), now: true };
  }
  // Takes in what is known by now: how much more may be built, and what stands where it may not stay.
  plan() {
    this.touched = false; const { terrain: T, world } = this, { theme } = T, game = this.game(), known = found(T.cell), lie = [known.floors, known.walls].map((l) => l.reduce((n, [x, y]) => (n * 31 + y * 80 + x) % 1e9, l.length)).join(); if (lie !== this.seenOf) { this.seenOf = lie; this.idle = false; this.land = null; this.uneven = true; } const counts = new Uint16Array(ACROSS * DEEP); this.budget = known.floors.length; if (this.floors && known.floors.length >= this.floors.length + ROOM) { this.wait = Math.max(this.wait, this.now + PAUSE); for (const j of this.jobs) if (!isTrim(j.w) && !this.out(spotOf(j.w))) this.withdraw(j); } this.floors = known.floors;
    if (T.known.size) this.asked ||= [...holdings(this.claim()), ...modelsOf(theme, styleOf(theme, game), game)];
    for (const list of [known.floors, known.walls]) for (const [x, y] of list) counts[patch(x, y)]++; const news = !this.counts.some((n) => n); counts.forEach((n, k) => { if (n !== this.counts[k] && !news) this.stirred[k] = this.news = this.now; }); this.counts = counts;
    for (const [id, k] of [...world.plots]) { if (this.works.has(id)) continue; const w = k.n >= 0 && this.work(k); if (w) this.add(w); else world.plots.delete(id); }
    for (const [id, r] of [...world.roads]) if (!this.roads.has(id)) this.roads.set(id, { ...r, put: new Map() });
    for (const w of this.works.values()) if (!clear(w.x, w.z, w.r, w.tall, known)) w.lost = true;
    for (const r of [...this.roads.values()]) if (isWild(r) && !r.loose) { const bad = r.steps.flatMap((q, i) => (stepClear(r, q, known, T.cell) ? [] : [i])); if (bad.length) { if (r.job) r.lost = r.steps[bad[0]]; else this.apart([[r, bad]]); } }
    for (const r of this.roads.values()) { if (isWild(r)) continue; const cut = r.ends.find(([id, x, z]) => { const p = world.plots.get(id); return !p || Math.hypot(p.x - x, p.z - z) > 0.1; }), bad = r.steps.filter((q) => !stepClear(r, q, known)); if (bad.length || cut) r.lost = bad[0] || [cut[1], cut[2]]; }
  }
  // A building in full, as it is by now, from what is kept of it: that of the class of the hero, where they have taken over. look: the same for a thing by the way, which stays what it is until it is turned.
  work(kept) { const { theme } = this.terrain, game = this.game(); return workOf({ ...kept, as: asOf(kept, theme, game, this.claim()) }, theme, game); }
  look(step) { if (!step[3]) return step; let s = this.guise.get(step); if (!s) this.guise.set(step, s = stepOf(step, this.terrain.theme, this.game(), this.claim())); return s; }
  plain() { this.guise = new WeakMap(); this.claimed = undefined; this.due.clear(); }
  add(w) { const o = { ...w, t: setAt(Math.max(0, w.n)), flat: 0, home: w.x, squash: 0, slot: this.slot(), put: new Map() }; this.works.set(w.id, o); return o; }
  // Takes these things out of the wild land: they are a piece of work of their own then, to be rubbed out. [[road, [which steps]]]. then: what is waiting for the room.
  apart(list, then = null, spot = null) {
    const out = { id: `loose${this.loose++}`, a: null, b: null, ends: [], steps: [], put: new Map(), loose: true, then, spot }, { roads } = this.world;
    for (const [r, which] of list) { const no = new Set(which), had = r.steps.map((_, i) => r.put.has(i)); this.lift(r); which.forEach((i) => { if (had[i]) out.steps.push(r.steps[i]); }); r.steps = r.steps.filter((_, i) => !no.has(i)); if (roads.has(r.id)) roads.get(r.id).steps = r.steps; if (!r.steps.length && !r.at && !r.cut) { roads.delete(r.id); this.roads.delete(r.id); } else if (had.some(Boolean)) this.fillRoad(r); }
    for (let i = 0; i < out.steps.length; i++) this.step(out, i); out.lost = out.steps[0] || [0, 0]; this.roads.set(out.id, out); return out;
  }
  // What of the wild land is in the way of these spots, or null if somebody is still working there.
  hindrance(spots) { const list = []; for (const r of this.roads.values()) if (isWild(r) && !r.loose && r.a !== 'rails') { const which = inTheWay(r, spots); if (!which.length) continue; if (r.job) return null; list.push([r, which]); } return list; }
  // A joint of its own on the slab, for as long as there is something to be seen of it.
  slot() { const taken = new Set([...this.works.values()].map((o) => o.slot)); for (let s = 0; s < SLOTS; s++) if (!taken.has(s)) return s; return SLOTS - 1; }
  // Whether nothing was found just now near a spot: where something was, more may follow.
  quiet(x, z) { const cell = patch(x, z), a = cell % ACROSS, b = Math.floor(cell / ACROSS); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (a + i >= 0 && a + i < ACROSS && b + j >= 0 && b + j < DEEP && this.now - this.stirred[(b + j) * ACROSS + a + i] < STILL) return false; return true; }
  // The ground moves to where it should be by now, and what stands on it goes with it.
  grade() {
    if (this.uneven) { this.uneven = false; const { world } = this; this.lie = lieOf(world, this.land ||= survey(this.terrain.cell), this.terrain.theme, [...this.roads.values()]); }
    if (!this.lie) return; const { high, worn } = this, { high: H, worn: W } = this.lie, { w, x0, z0, step } = GROUND, by = this.fast || this.stage.calm ? 9 : SWELL, box = [1e9, 1e9, -1e9, -1e9]; this.fast = false; let more = false;
    for (let k = 0; k < high.length; k++) { const a = H[k] - high[k], b = W[k] - worn[k]; if (!a && !b) continue; high[k] = Math.abs(a) <= by ? H[k] : high[k] + Math.sign(a) * by; worn[k] = Math.abs(b) <= by * 2 ? W[k] : worn[k] + Math.sign(b) * by * 2; more = true; const i = k % w, j = Math.floor(k / w); box[0] = Math.min(box[0], i); box[1] = Math.min(box[1], j); box[2] = Math.max(box[2], i); box[3] = Math.max(box[3], j); }
    if (!more) { this.lie = null; return; } const [a, b, c, d] = box.map((v, i) => (i % 2 ? z0 : x0) + v * step + (i < 2 ? -1 : 1)); this.terrain.slab.ground(high, worn, [a, b, c, d]); const in_ = (x, z) => x > a - 1 && x < c + 1 && z > b - 1 && z < d + 1;
    for (const o of this.works.values()) if (in_(o.x, o.z)) this.place(o); for (const r of this.roads.values()) for (const [i, how] of r.put) if (in_(r.steps[i][0], r.steps[i][1])) this.step(r, i, how);
  }
  // Models are made one at a time, and only when nothing the game itself needs is waiting.
  fetch() { if (this.asked?.length && !shelf.busy()) { shelf.get(specOf(this.asked.shift())); } }
  ready(w) { return [w.base, ...w.parts.map((p) => p.model)].every((n) => shelf.get(specOf(n))); }
  // Whether a place is in the picture, so that work there can be followed, and whether it is so far out of it that nothing of it shows.
  seen(w) { V.set(w.x, TOP, w.z).project(this.stage.camera); return Math.abs(V.x) < 0.9 && V.y < 0.88 && V.y > -0.8; }
  out(w) { V.set(w.x, TOP, w.z).project(this.stage.camera); return Math.abs(V.x) > 1.3 || V.y > 1.35 || V.y < -1.5; }
  far(w) { const { goal } = this.stage; return Math.hypot(w.x - goal.x, w.z - goal.z); }
  // The part that is coming up is finished, and nothing after it.
  withdraw(j) {
    if (j.quit) return; j.quit = true; const { w } = j; if (j.kind === 'build') { const s = progress(w, w.t); j.until = Math.min(j.until, s.doing === 'set' ? s.on : s.doing ? 0 : j.until); }
    else if (j.kind === 'lay' && isWild(w) && w.a !== 'rails') { const trim = isTrim(w), n = trim && j.t < 0 ? 0 : Math.max(0, Math.floor(j.t / settleOf(w)) + 1); if (trim) this.uneven = true; if (n < w.steps.length) { for (let i = n; i < w.steps.length; i++) if (w.put.has(i)) this.unstep(w, i); w.steps = w.steps.slice(0, n); const kept = this.world.roads.get(w.id); if (kept) kept.steps = w.steps; } }
  }

  // ---- What is done where
  get free() { return this.grips.filter((p) => !p.job); }
  start(kind, w, more = {}) { const a = this.free.sort((p, q) => p.rest - q.rest)[0], j = { kind, w, a, ...more }; a.job = w.job = j; this.jobs.push(j); return j; }
  leave(j) { const { a, w } = j; a.job = w.job = null; if (j.kind === 'build' || j.kind === 'lay') a.rest = this.now + REST * (this.left > 36 ? 0.5 : 1) * (0.7 + 0.6 * hash(this.visits++, 7, 3)); this.done(w); this.jobs = this.jobs.filter((o) => o !== j); if (j.kind === 'lay' && !w.steps.length && !w.at && !w.cut) { this.roads.delete(w.id); this.world.roads.delete(w.id); } this.idle = false; this.stale = true; this.went = this.now; }
  // The part that is being formed is there, as far as the eye can tell, and the crowd has it again.
  done(o) { const { form } = o; if (!form) return; if (o.put.has(form.n)) { if (o.steps) this.step(o, form.n); else this.set(o, form.n); } this.ended(o); }
  ended(o) { o.form?.piece?.end(); o.form = null; }
  // What shows part n of something while it is formed, `size` as big as its model. Null if only the crowd can.
  pieceOf(o, n, crowd, model, size, color) { if (o.form?.n !== n) { this.ended(o); o.form = { n, piece: Piece.of(this.root, crowd, model, size, hash(n, this.visits, 5) * 6.28, color) }; } return o.form.piece; }
  // How much there is still to do that has not been begun.
  get left() { let n = owing(this.world, this.land ||= survey(this.terrain.cell), this.terrain.theme, this.game(), this.budget); for (const j of this.jobs) if (j.kind === 'build') n -= Math.max(0, this.reach(j.w) - Math.max(0, j.w.n)); return n; }
  // Whether something is being put right already. One is enough to look at: whatever else has lost its clay goes down with it.
  get mending() { return this.jobs.some((j) => j.kind === 'press' || j.kind === 'rub'); }
  sinkIn(w, dt) { w.sunk += dt; const p = w.sunk / 0.4; if (p < 1) { w.squash = 0.95 * p; this.place(w); return; } this.world.plots.delete(w.id); this.drop(w); this.touch(); }
  get settled() { return this.now - this.news > SETTLED; }
  // How much bare clay there is that should not be, in the same measure as what is to be done for the towns.
  wildLeft(avoid) { const now = this.settled; this.land ||= survey(this.terrain.cell); if (this.stale || this.land !== this.told || now !== this.was) { this.stale = false; this.was = now; this.told = this.land; this.trims = trimsLeft(this.world, this.land, this.terrain.theme, this.game(), this.budget); this.bare = bareOf(wildRoom(this.world, this.land, { avoid, settled: now })); } return now && this.bare ? Math.max(3, this.bare / 12) : this.bare / 12; }
  give() {
    const { calm } = this.stage, { terrain: T, world } = this;
    for (const w of [...this.works.values()]) { if (w.job) continue; if (w.sunk !== undefined) continue; if (w.lost) { if (this.mending && w.put.size) { w.lost = false; w.sunk = 0; } else this.move(w); } else if (!w.put.size) this.fill(w); } for (const r of [...this.roads.values()]) { if (r.job) continue; if (r.lost) this.unmake(r); else if (!r.loose && r.put.size < r.steps.length) this.fillRoad(r); }
    this.change();
    if ((this.idle && this.now < this.retry) || (!calm && (this.now < this.halt))) return; const early = !calm && this.now < this.wait;
    for (let i = calm ? 20 : 1; i--;) {
      // One place at a time is enough as a rule, with a rest in between, but there are more when a great deal has been found. What is hardly worth beginning waits until there is more of it.
      const avoid = [...this.jobs.filter((j) => j.scar).map((j) => j.scar), ...[...this.roads.values()].filter((r) => r.spot).map((r) => r.spot)], left = this.left, at = this.jobs.filter((j) => j.kind === 'build' || j.kind === 'lay').length, busy = at + this.free.filter((p) => p.rest > this.now).length; const shown = this.jobs.filter((j) => !this.out(spotOf(j.w))).length >= SHOWN; const more = this.wildLeft(avoid), trim = at < SHOWN && !this.mending && this.now - (this.went ?? -99) > BREATH && this.trims.some((c) => this.seen(c)); const tired = !calm && busy >= handsFor(Math.max(0, left) + more + 6 * at); const only = tired || early; if (!calm && ((only && !trim) || !this.free.length)) return;      // only: clay is trimmed, and nothing else
      const { goal } = this.stage, away = (x, z) => Math.hypot(x - goal.x, z - goal.z), known = [...this.works.values()].filter((w) => w.job || w.lost || !w.put.size);
      const task = nextTask(world, this.land ||= survey(T.cell), T.theme, this.game(), { paid: this.budget, busy: new Set(known.map((w) => w.id)), avoid, settled: calm || this.settled, like: (x, z) => (calm ? 0 : (this.seen({ x, z }) ? 3 : 0) - Math.min(4, away(x, z) / 12)), only, quiet: (x, z) => calm || this.land.shut(x, z) || this.quiet(x, z), may: (x, z, r, two = false, trim = false) => calm || (away(x, z) > (trim ? BESIDE : NEAR) + r && (!shown || this.out({ x, z }))) }); if (!task) { this.idle = true; this.retry = this.now + (trim ? AGAIN : only ? 0 : 3); return; } this.stale = true;
      if (task.kind !== 'grow' && !(task.road && isWild(task.road) && task.road.a !== 'rails')) {
        const list = this.hindrance(spotsOf(task)); if (!list) return; if (list.length) { if (task.kind === 'plot' && !this.ready(this.work(task.plot))) return; const { plot } = task, spot = plot && { ...plot, r: workOf(plot, T.theme, this.game()).r }; this.unmake(this.apart(list, plot && (() => this.begin(plot)), spot)); if (calm) continue; return; }
      }
      if (task.kind === 'road') { const r = { ...task.road, put: new Map() }; if (!this.paved(r)) return;
        world.next = r.id + 1; if (task.yard) world.plots.get(task.yard).yard = true; if (!r.steps.length && !r.at && !r.cut) continue; world.roads.set(r.id, task.road); this.roads.set(r.id, r); if (r.at || r.cut) this.uneven = true; if (calm) { this.fillRoad(r); continue; }
        this.start('lay', r, { t: r.at || r.cut ? -groomOf(r) : 0 }); continue; }
      let w = this.works.get(task.id); if (task.kind === 'plot') { const probe = this.work(task.plot); if (!this.ready(probe)) return; this.begin(task.plot); continue; }
      if (!this.ready(w)) return; const until = this.reach(w); if (calm) { w.n = until; w.t = setAt(until); this.save(w); this.fill(w); } else this.start('build', w, { until });
    }
  }
  // What stands here turns into what it is by now, if the hero has made more of the level their own.
  change() {
    const claim = this.claim(), key = claim ? `${claim.who} ${claim.deeds}` : ''; if (key !== this.claimed) { const first = this.claimed === undefined; this.claimed = key; if (!first && claim) { this.asked = [...holdings(claim), ...(this.asked || [])]; for (const o of [...this.works.values(), ...this.roads.values()]) this.due.add(o); } }
    if (!this.due.size) return; const { calm, goal } = this.stage, away = (x, z) => Math.hypot(x - goal.x, z - goal.z), seen = [];
    for (const o of [...this.due]) {
      if (o.steps ? this.roads.get(o.id) !== o || o.loose : this.works.get(o.id) !== o) { this.due.delete(o); continue; } if (o.job || o.lost || o.sink || o.sunk !== undefined) continue;
      if (!o.steps) { const to = this.work(o); if (!o.put.size) continue; if (`${to.as}` === `${o.as ?? null}`) { this.due.delete(o); continue; } if (!this.ready(to)) continue; if (calm || this.out(o)) { this.strip(o); this.become(o); this.fill(o); this.due.delete(o); } else seen.push([away(o.x, o.z) - o.r, o]); continue; }
      const list = o.steps.flatMap((s, i) => { if (!o.put.has(i) || !s[3]) return []; const to = stepOf(s, this.terrain.theme, this.game(), claim); return `${to}` === `${this.look(s)}` ? [] : [[i, to]]; }); if (!list.length) { if (o.put.size === o.steps.length) this.due.delete(o); continue; } if (!list.every(([, to]) => shelf.get(specOf(to[3])))) continue;
      const near = []; for (const [i, to] of list) { const at = { x: to[0], z: to[1] }; if (calm || this.out(at)) { this.unstep(o, i); this.guise.set(o.steps[i], to); this.step(o, i); } else if (away(at.x, at.z) > NEAR + wide(o.steps[i])) near.push([away(at.x, at.z), i, to]); } if (near.length) { near.sort((a, b) => a[0] - b[0]); seen.push([near[0][0], o, near.map(([, i, to]) => [i, to])]); }
    }
    if (this.now < this.halt) return; seen.sort((a, b) => !!a[2] - !!b[2] || a[0] - b[0]); for (const [d, o, list] of seen) { if (!this.free.length || this.jobs.filter((j) => !this.out(spotOf(j.w))).length >= SHOWN) return; if (list) this.start('swap', o, { t: 0, list }); else if (d > NEAR) this.start('turn', o, { t: 0 }); }
  }
  // From here on a place is what it is by now. Nothing of it is to be seen at this moment.
  become(w) { const { as, base, big, parts, n } = this.work({ ...w, n: LOTS[w.name].parts.length }); Object.assign(w, { as, base, big, parts, n, foot: null, clay: 0, squash: 0, t: setAt(n) }); this.save(w); }
  turn(j, dt) {
    const { w } = j; j.t += dt; if (j.t < PRESSED && !w.lost) { w.squash = 0.93 * ease(j.t / PRESSED); this.place(w); return; } if (!j.new) { j.new = true; this.strip(w); this.become(w); this.mark(w, 3); }
    const p = (j.t - PRESSED) / REBORN; if (p < 1 && !w.lost) { this.set(w, 0, raised(p)); return; } this.leave(j); this.fill(w);
  }
  // The same for what lies by the way, one thing after another.
  swap(j, dt) {
    const { w: r, list } = j; j.t += dt; const [i, to] = list[0], s = r.steps[i]; if (!j.new && j.t < DOWN && !r.lost) { this.step(r, i, { thin: 0.9 * (j.t / DOWN) }); return; } if (!j.new) { j.new = true; this.unstep(r, i); this.guise.set(s, to); }
    const p = (j.t - DOWN) / UP; if (p < 1 && !r.lost) { this.step(r, i, { form: raised(p, 2) }); return; } this.step(r, i); list.shift(); j.t = 0; j.new = false; if (!list.length || r.lost || this.now < this.halt) this.leave(j);
  }
  // Begins a building.
  begin(plot) {
    const { world, terrain: T } = this, p = { ...plot, id: world.next }, w = this.work(p); if (!clear(p.x, p.z, w.r, w.tall, found(T.cell))) return; world.next++; world.plots.set(p.id, p); const o = this.add(w), until = this.reach(o); this.uneven = true;
    if (this.stage.calm || !this.free.length) { o.n = until; o.t = setAt(until); this.save(o); this.fill(o); } else { o.t = 0; this.start('build', o, { until }); }
  }
  // How many of its parts may be on by now.
  reach(w) { return dueOn(w, w, this.budget); }
  // What is kept of a place.
  save(w) { const k = this.world.plots.get(w.id); if (k) Object.assign(k, { x: w.x, z: w.z, n: w.as && w.n >= 0 ? LOTS[w.name].parts.length : w.n }); }
  // All of a place that has been made already, at once.
  fill(w) { if (w.n < 0 || !this.ready(w)) return; for (let n = 0; n <= w.n; n++) this.set(w, n); w.t = setAt(w.n); this.mark(w, 3); }

  // ---- Building
  build(j, dt) {
    const { w, until } = j, end = setAt(until); if (w.lost) { this.leave(j); this.move(w); return; }
    w.t += dt; const over = w.t >= end, s = over ? { doing: null, clay: 3, on: until + 1 } : progress(w, w.t); this.mark(w, s.clay); for (let i = 0; i < s.on; i++) this.set(w, i);
    if (s.doing === 'press') this.set(w, 0, raised(s.p)); else if (s.doing === 'set') this.set(w, s.on, raised(s.p)); if (s.on - 1 > w.n) { w.n = s.on - 1; this.save(w); } if (over) { w.t = end; this.leave(j); }
  }
  // The outline of the base, turned as it stands.
  foot(w) { if (w.foot) return w.foot; let f = this.feet.get(w.base); if (!f) this.feet.set(w.base, f = footOf(shelf.get(specOf(w.base)))); const by = (w.turn / Math.PI) * 16; return w.foot = f.map((_, k) => { const at = ((k + by) % 32 + 32) % 32, i = Math.floor(at); return (f[i] + (f[(i + 1) % 32] - f[i]) * (at - i)) * w.big; }); }
  mark(w, stage) { if (w.clay === stage) return; w.clay = stage; this.terrain.slab.mark(w, stage, this.foot(w)); }

  // ---- Moving
  // A piece has to go from where it is. The place it will have is taken at once, but it stays where it was until it has been pressed back into the clay.
  move(w) {
    const { terrain: T, stage } = this, unseen = stage.calm || this.out(w), { x, z, r } = w, scar = { x, z, r }; if (!unseen && !this.free.length) return; w.lost = false; this.touch();
    const to = w.n >= 0 ? placeFor(w, this.land ||= survey(T.cell), this.world, stage.goal, [scar, ...this.jobs.filter((j) => j.scar).map((j) => j.scar)], T.theme.seed) : null;
    if (to) { const list = this.hindrance([[to.x, to.z, r + 0.15]]); if (list?.length) { const out = this.apart(list); out.lost = null; out.sink = { t: 0, list: new Set(out.put.keys()), flat: true }; } Object.assign(this.world.plots.get(w.id), { x: to.x, z: to.z, n: w.n, yard: false }); this.uneven = true; } else this.world.plots.delete(w.id);
    if (unseen || !w.put.size) this.moved(w, to, false); else this.start('press', w, { t: 0, scar, to });
  }
  press(j, dt) {
    const { w, to } = j; j.t += dt; const p = j.t / PRESSED, smooth = w.clay ? unit((j.t - PRESSED) / SMOOTHED) : 1; if (p < 1 && !this.out(w)) { w.squash = 0.97 * ease(p); this.place(w); return; }
    if (w.put.size) this.strip(w); if (smooth < 1 && !this.out(w)) { this.terrain.slab.mark(w, w.clay, this.foot(w), smooth, true); return; } this.leave(j); this.moved(w, to, true);
  }
  // Nothing is left of it there. It comes up again where it belongs now, or it is gone.
  moved(w, to, seen) { this.mark(w, 0); this.strip(w); w.squash = 0; w.lost = false; this.touch(); if (!to) { this.works.delete(w.id); return; } Object.assign(w, to); const { as, base, big, parts, n } = this.work({ ...w, n: this.world.plots.get(w.id)?.n ?? w.n }); Object.assign(w, { as, base, big, parts, n, foot: null }); w.home = w.x; w.t = 0; if (seen && this.free.length) this.start('build', w, { until: w.n }); else this.fill(w); }

  // ---- Paths
  paved(r) { return ['cobbles', ...new Set(r.steps.map((s) => this.look(s)[3]).filter(Boolean))].every((n) => shelf.get(specOf(n))); }
  // Shows step i of a road. thin: how far it has been rubbed away, down: how far it has sunk, form: how it is squeezed as it comes up.
  step(r, i, how = WHOLE) {
    const [x, z, turn, model = 'cobbles', k = 1] = this.look(r.steps[i]), m = shelf.get(specOf(model)); if (!m) return; r.put.set(i, how); const { thin = 0, down = 0, form = null } = how, def = defOf(model), own = r.steps[i][3], big = own ? sizeOf(model, k) : 1.05 + 0.14 * hash(i, r.id, 3), on = this.root.visible ? 1 : 1e-4;
    const crowd = this.terrain.crowd(model, x, m, def), key = `road${r.id}:${i}`, color = sceneryNamed(model) && def.tint ? this.clay({ id: Math.round(x * 9) }, Math.round(z * 9)) : null, piece = form && own && on === 1 && this.pieceOf(r, i, crowd, m, big, color), low = form && !piece ? form.tall : 1; if (!form && r.form?.n === i) this.ended(r);
    M.compose(P.set(x, this.sits(r, i) - down, z), Q.setFromEuler(E.set(0, turn, 0)), S.set(big * (1 + thin * 0.35), Math.max(1e-4, big * on * low * (1 - thin)), big * (1 + thin * 0.35))); if (piece) { crowd.take(key); piece.pose(form, M, color); } else crowd.put(key, M, color); this.stage.dirty = true;
  }
  pave(r) { for (const [i, how] of r.put) this.step(r, i, how); }
  unstep(r, i) { if (r.form?.n === i) this.ended(r); const [x, , , model = 'cobbles'] = this.look(r.steps[i]); this.terrain.crowds.get(this.terrain.crowdKey(model, x))?.take(`road${r.id}:${i}`); r.put.delete(i); this.stage.dirty = true; }
  lift(r) { for (const i of [...r.put.keys()]) this.unstep(r, i); }
  fillRoad(r) { if (this.paved(r)) for (let i = 0; i < r.steps.length; i++) if (!r.put.has(i)) this.step(r, i); }
  // First the ground: it comes up or goes down by itself (grade). Then the pebbles come up, one handful after another, and what stands in the yard.
  lay(j, dt) {
    const { w: r } = j, pace = isWild(r) && r.a !== 'rails' ? settleOf(r) : STEP, n = r.steps.length; if (r.lost) { this.leave(j); this.unmake(r); return; } j.t += dt; if (j.t < 0) return;
    const k = Math.min(n, Math.floor(j.t / pace)); for (let i = 0; i < k; i++) if (!r.put.has(i) || r.put.get(i).form) this.step(r, i); if (k < n) this.step(r, k, { form: raised(j.t / pace - k, 2) }); else this.leave(j);
  }
  // How high the ground is, and where step i of a path sits on it.
  top(x, z) { return TOP + liftAt(this.high, x, z); }
  sits(r, i) { const [x, z, , model] = this.look(r.steps[i]); return TOP + (model && model !== 'track' && model !== 'track-cart' ? seatOf(this.high, x, z, wide(this.look(r.steps[i]))) : liftAt(this.high, x, z)); }
  // What has no clay under it any more goes down with it at once.
  sink(r, dt) { r.sink.t += dt; const p = r.sink.t / 0.4; for (const i of r.sink.list) if (r.put.has(i)) { if (p < 1) this.step(r, i, r.sink.flat ? { thin: 0.95 * p } : { thin: 0.5 * p, down: 1.3 * p * p }); else this.unstep(r, i); } if (p >= 1) { r.sink = null; if (r.loose && !r.put.size && !r.job) { this.roads.delete(r.id); r.then?.(); } } }
  // A path that cannot stay: it is rubbed out, beginning where it is in the way.
  unmake(r) {
    const [x, z] = r.lost, mid = r.steps[Math.floor(r.steps.length / 2)] || r.lost, gone = () => { this.lift(r); this.roads.delete(r.id); this.touch(); r.then?.(); }; this.world.roads.delete(r.id); if (this.stage.calm || !r.put.size || this.out({ x: mid[0], z: mid[1] })) { gone(); return; }
    const under = new Set([...r.put.keys()].filter((i) => heightAt(r.steps[i][0], r.steps[i][1], this.terrain.cell) < TOP - 0.2)); if (under.size && !r.sink) r.sink = { t: 0, list: under }; const list = [...r.put.keys()].filter((i) => !under.has(i)).sort((a, b) => Math.hypot(r.steps[a][0] - x, r.steps[a][1] - z) - Math.hypot(r.steps[b][0] - x, r.steps[b][1] - z)); if (this.mending) { r.sink = { t: 0, list: new Set(r.put.keys()), flat: true }; r.loose = true; r.b = null; r.lost = null; return; } if (this.free.length) this.start('rub', r, { t: 0, list, gone });
  }
  rub(j, dt) { const { w: r, list } = j; j.t += dt; const k = j.t / RUB, n = Math.floor(k); for (let i = 0; i < Math.min(n, list.length); i++) if (r.put.has(list[i])) this.unstep(r, list[i]); if (n < list.length) this.step(r, list[n], { thin: Math.min(0.9, k - n) }); else { this.leave(j); j.gone(); } }

  // ---- What is to be seen
  // Shows part n of a piece where it stands. form: how it is squeezed as it comes up, or null once it is there.
  set(w, n, form = null) { if (w.put.has(n) && w.put.get(n) === form) return; w.put.set(n, form); this.show(w, n); }
  show(w, n) {
    const part = n ? w.parts[n - 1] : { model: w.base, x: 0, z: 0, turn: 0, big: w.big, y: 0 }, m = shelf.get(specOf(part.model)); if (!m) return; const def = defOf(part.model), form = w.put.get(n), crowd = this.terrain.crowd(part.model, w.home, m, def), key = `crew${w.id}:${n}`, color = sceneryNamed(part.model) && def.tint ? this.clay(w, n) : null, flat = this.root.visible ? 1 - 0.9 * w.flat : 0;
    const piece = form && flat && this.pieceOf(w, n, crowd, m, part.big, color), low = form && !piece ? form.tall : 1; if (!form && w.form?.n === n) this.ended(w);
    O.compose(P.set(w.x, this.top(w.x, w.z), w.z), Q.setFromEuler(E.set(0, w.turn, 0)), S.set(1 + w.squash * 0.4, Math.max(1e-4, flat * (1 - w.squash)), 1 + w.squash * 0.4)); M.compose(P.set(part.x, part.y, part.z), Q.setFromEuler(E.set(0, part.turn, 0)), S.set(part.big, part.big * low, part.big)).premultiply(O); if (piece) { crowd.take(key); piece.pose(form, M, color); } else crowd.put(key, M, color); this.stage.dirty = true;
  }
  place(w) { for (const n of w.put.keys()) this.show(w, n); }
  // The clay of the level, fresher than the slab, and never quite the same from one lump to the next.
  clay(w, n) { const t = this.terrain.theme; if (this.wears !== t) { this.wears = t; const { pale, cream } = tones(t); this.fresh = pale.clone().lerp(cream, 0.14); } return this.fresh.clone().multiplyScalar(1.02 + 0.12 * hash(w.id, n, 7)).getHex(); }
  unshow(w, n) { if (w.form?.n === n) this.ended(w); this.terrain.crowds.get(this.terrain.crowdKey(n ? w.parts[n - 1].model : w.base, w.home))?.take(`crew${w.id}:${n}`); this.stage.dirty = true; }
  strip(w) { for (const n of w.put.keys()) this.unshow(w, n); w.put.clear(); }
  drop(w) { this.strip(w); if (w.clay) this.terrain.slab.mark(w, 0); this.works.delete(w.id); }
  // From right behind the hero what stands between them and the camera would hide them: whether something so big at x, z does. null when it is not that near.
  before() { const { close, angle, goal, back } = this.stage; if (!(close > 0.5)) return null; const a = Math.sin(angle), b = Math.cos(angle), far = OFF * back; return (x, z, r) => { const dx = x - goal.x, dz = z - goal.z, on = dx * a + dz * b; return on > -0.4 * r && on < far + r && Math.abs(dx * b - dz * a) < r + 0.5 + 0.2 * Math.max(0, on); }; }
  // Somebody the hero can only sense may be inside the clay a piece stands on. They come first: it is pressed flat while they are there, and so is what hides the hero from a camera behind them.
  duck() {
    const all = this.others(), before = this.before(); for (const w of this.works.values()) if (w.put.size && w.job?.kind !== 'press') { const to = all.some((o) => Math.hypot(o.x - w.x, o.y - w.z) < w.r + 0.6 || (o.y < w.z && w.z - o.y < w.r + 1.3 && Math.abs(o.x - w.x) < w.r + 0.3)) || before?.(w.x, w.z, w.r) ? 1 : 0; if (w.flat !== to) { w.flat += Math.max(-0.34, Math.min(0.34, to - w.flat)); if (Math.abs(w.flat - to) < 0.03) w.flat = to; this.place(w); } }
    if (!all.length && !this.low.size && !before) return; const low = new Map(); for (const r of this.roads.values()) if (!r.job && !r.sink) r.steps.forEach((q, i) => { if (q[3] && r.put.has(i) && (all.some((o) => Math.hypot(o.x - q[0], o.y - q[1]) < 1.5) || before?.(q[0], q[1], 0.3))) low.set(`${r.id}:${i}`, [r, i]); });
    for (const [k, [r, i]] of this.low) if (!low.has(k) && r.put.has(i) && !r.job && !r.sink && this.roads.get(r.id) === r) this.step(r, i); for (const [k, [r, i]] of low) if (!this.low.has(k) || !r.put.get(i).thin) this.step(r, i, { thin: 0.9 }); this.low = low;
  }
}
