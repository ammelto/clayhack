// The sculptors at work around the hero: while the game is played, hands come in over the slab and build the world of diorama.js on it, a building or a path at a time.
// They work the way a potter joins clay to a slab. A fork scratches the foot of the piece crosswise, a brush puts slip on the scratches, two hands
// press the piece down with a wiggle, a finger works a coil into the seam, and then what belongs on it is set on, one part at a time. A path is pressed in pebble by pebble, and what stands in a yard is pinched on.
//
// How far the towns may grow goes by how much has been explored (planOf() in diorama.js). When they have come that far the hands stay away until more is found. If the player finds things faster than one
// pair of hands can keep up with, more of them come, but no more than two are ever in the picture (SHOWN).
//
// They must never be in the way of the game. Each arm leans so that it covers neither the hero nor a floor round them (arms.js), and where it cannot, nobody works. When a large room is
// found whoever is in the picture finishes what is in their hands and goes, and nobody comes for a while.
//
// If a floor is found under a building it is not thrown away. A wire is drawn through under it, two hands lift it with all that stands on it, and carry it to another
// spot. Other hands rib the scar smooth, and score and slip the new spot, and there it is pressed down again. A path that is in the way is rubbed back into the clay with a
// finger. Only one thing is put right at a time: when more than that is in the way, the rest of it just sinks back into the clay. If it happens while something is still being made, whatever a hand is just holding goes back out with that hand first, so nothing is ever left in the air.
//
// Wild land is pinched up in stretches, wherever no town is going to be soon. If a building or a path does need the room, a finger rubs out what is in its way first, and
// if a floor is found there only what stands too close to it goes.
//
// Clay that is left over between what was found comes first when it is in the picture: whoever rests gets up for it, and it is ribbed, given a texture and filled with small things
// at once, so that the player sees it done while they are there (trimTask in diorama.js). They keep out of the way for that as for anything else.
//
// All of it is for show. It makes no sound, takes no turn and answers no key. The hands keep away from the hero, and stop when there is a fight.
// What they have built is kept with the game (atlas.js), and is there at once when the hero comes back.
import * as THREE from 'three';
import { COLS } from '../protocol.js';
import * as shelf from '../models/shelf.js';
import { decorNamed, sceneryNamed } from '../models/registry.js';
import { TOP, heightAt } from './dig.js';
import { bareOf, centreOf, clear, emptyWorld, found, GROUND, handsFor, inTheWay, isTrim, isWild, liftAt, lieOf, middleOf, modelsOf, moveTimes, moving, nextTask, owing, placeFor, progress, seatOf, setAt, sizeOf, spotsOf, stepClear, strokes, styleOf, survey, trimsLeft, wide, wildRoom, workOf } from './diorama.js';
import { SLOTS } from './slab.js';
import { all, told } from './garnish.js';
import { LEANS, NEVER, armOf, covers, inPicture, leanFor, wayOut } from './arms.js';
import { tones } from './tablet.js';
import { handOf } from './sculptor.js';
import { hash } from './themes.js';

const ENTER = 0.4, FIRST = 5, REST = 9, STILL = 6, HOLD = 6, SETTLED = 40, BREATH = 0.3, AGAIN = 0.35;      // seconds: how long hands take to come in and to go, before the first visit to a level, how long a pair stays away between two visits, how long nothing may have been found near a new place, how long they wait after a blow, and how long nothing may have been found at all before the towns count as done and wild land comes right up to them, how long it is between two visits at least when there is clay to trim in the picture, and how soon they look again if there was no way to get at it
const NEAR = 2.4, BACK = 0.5, PAIRS = 9, STEP = 0.34, SETTLE = 0.62, RUB = 0.14, GROOM = 1.7, SWELL = 0.055, BESIDE = 1.1, GOING = 0.6;      // how far from the hero hands stay, how long it takes to take back what is in a hand, how many pairs there are for when several places must move at once, how long a step of a path takes to lay, how long a crag or a tree does, how long a step takes to rub out, how long it takes to work the ground of a stretch, how far that moves at each pose, and how near the hero they come to trim clay, as long as no arm covers them, and for how long after a step they count as walking on
const TELL = 9, FINE = 2, SOME = 6, TOOMUCH = 8, TURN = 0.17, SHOWN = 2, ROOM = 12, PAUSE = 5, WIDE = 0.42, DROP = 2.6;      // after how many poses the map is told of what is new, how much of the floors an arm may cover when it comes in, how much if it is to trim clay that has floors all round it (two of them at the most, and never one beside the hero), and when it has to go, how fast an arm swings over, how many pairs may be in the picture at once, how much floor found at one go is a room, for how long nobody comes in then, what is so wide that it takes two hands, and from how high up a part comes down
const PATCH = 5, ACROSS = 17, DEEP = 5, patch = (x, z) => Math.max(0, Math.min(DEEP - 1, Math.floor((z + 2) / PATCH))) * ACROSS + Math.max(0, Math.min(ACROSS - 1, Math.floor((x + 2) / PATCH)));      // the squares in which it is kept when something was last found
const HANDS = ['hand-fork', 'hand-brush', 'hand-set', 'hand-smooth', 'hand-pinch', 'hand-rib', 'hand-wire'], V = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const specOf = (name) => ({ kind: sceneryNamed(name) ? 'scenery' : 'decor', name }), defOf = (name) => sceneryNamed(name) || decorNamed(name), unit = (t) => Math.max(0, Math.min(1, t)), ease = (t) => { t = unit(t); return t * t * (3 - 2 * t); };
const M = new THREE.Matrix4(), O = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler();
const NONE = [0, 0, 0], HOLDS = { y: 1.7, z: -1.9 };      // where a piece is held while its new place is made ready: over it, and behind

// How long it takes to work the ground of a stretch, and to set one thing down there: on clay that is trimmed they are quick, for the player has just come round it and is about to go on.
const groomOf = (w) => (isTrim(w) ? 0.9 : GROOM), settleOf = (w) => (isTrim(w) ? 0.36 : SETTLE);
// Where on the map a piece of work is, a building or a road: a stretch may have nothing on it but its ground.
const spotOf = (w) => { if (!w.steps) return w; if (w.steps[0]) return { x: w.steps[0][0], z: w.steps[0][1] }; if (w.cut) return centreOf(w.cut); if (w.at) { const [x, z] = middleOf(w.at); return { x, z }; } return { x: 0, z: 0 }; };
// How far out the foot of a model goes, all the way round, in 32 directions from +x towards +z. The coil goes round just that.
export function footOf(model) {
  const out = new Float32Array(32), v = new THREE.Vector3(); model.updateMatrixWorld(true);
  model.traverse((m) => { const p = m.geometry?.attributes.position; if (p) for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); if (v.y < 0.07) { const k = (Math.round(Math.atan2(v.z, v.x) / Math.PI * 16) + 32) % 32; out[k] = Math.max(out[k], Math.hypot(v.x, v.z)); } } });
  const most = Math.max(...out), full = out.map((r, k) => r || Math.max(out[(k + 1) % 32], out[(k + 31) % 32], most * 0.5)); return full.map((r, k) => Math.max(r, (full[(k + 1) % 32] + full[(k + 31) % 32]) / 2 * 0.92));      // a coil does not go into a crack
}

// An arm is long and the lamp is low: its shadow would lie right across the rooms. So only what is near the clay, the hand and what it holds, has one.
const LOWEST = TOP + 1.25, SHADE = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
SHADE.onBeforeCompile = (s) => { s.vertexShader = `varying float vHigh;\n${s.vertexShader}`.replace('#include <project_vertex>', '#include <project_vertex>\nvHigh = (modelMatrix * vec4(transformed, 1.0)).y;'); s.fragmentShader = `varying float vHigh;\n${s.fragmentShader}`.replace('void main() {', `void main() {\n  if (vHigh > ${LOWEST.toFixed(2)}) discard;`); };
// One pair of hands, with a tool of each kind to hand.
class Pair {
  constructor(root) { this.root = root; this.held = new Map(); this.job = null; this.rest = 0; this.lean = new THREE.Quaternion(); this.to = this.lean.clone(); this.cost = 0; this.arms = []; this.last = []; }      // arms: those that are shown now, as armOf() has them, and those that were shown last. kept: the last hand shown, and where
  // How far the arm leans over: so much higher must a hand on the side of something be, or its own arm would be in the clay.
  get over() { return 0.02 + 0.3 * Math.sin(this.lean.angleTo(LEANS[0])); }
  // Shows one hand with its fingertips at x, y, z. side: which way its arm goes, 1 is right. How it leans is up to the crew (steer).
  // off: how far it still is from there, and out: which way that is, as for wayOut.
  show(name, x, y, z, { side = 1, off = 0, turn = 0, key = name, out = side } = {}) {
    const hand = handOf(name), own = `${key} ${hand.by || ''}`; let g = this.held.get(own); if (!g) { g = new THREE.Group(); this.held.set(own, g); this.root.add(g); const add = (m) => { const o = m.clone(); o.traverse((q) => { if (q.isMesh) q.customDepthMaterial = SHADE; }); g.add(o); }, m = shelf.get(hand, add); if (m) add(m); }
    // hand-set is a left hand, so that its own arm goes left.
    const flip = name === 'hand-set' ? -side : side; g.scale.x = flip; g.quaternion.setFromAxisAngle(UP, turn).premultiply(this.lean); g.position.set(x, y, z).addScaledVector(wayOut(out, this.lean, V), off); g.visible = true; this.kept = { name, x, y, z, turn }; this.arms.push(armOf(name, x, y, z, side, turn));
  }
  // The wire between two toggles.
  wire(a, b, y, z) { let w = this.held.get('wire'); if (!w) { w = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1, 6).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xd9dee6, metalness: 0.6, roughness: 0.35 })); this.held.set('wire', w); this.root.add(w); } w.position.set((a + b) / 2, y, z); w.scale.x = b - a; w.visible = true; }
  hide() { for (const g of this.held.values()) g.visible = false; if (this.arms.length) { this.last = this.arms; this.arms = []; } }
}

export class Crew {
  constructor(terrain) {
    this.terrain = terrain; this.stage = terrain.stage; this.works = new Map(); this.roads = new Map(); this.root = new THREE.Group(); terrain.slab.root.add(this.root); this.pairs = Array.from({ length: PAIRS }, () => new Pair(this.root)); this.jobs = []; this.feet = new Map(); this.touched = true; this.now = 0; this.wait = 0; this.halt = 0; this.asked = null; this.visits = 0;
    this.budget = 0; this.idle = false; this.retry = 0; this.land = null; this.counts = new Uint16Array(ACROSS * DEEP); this.stirred = new Float32Array(ACROSS * DEEP).fill(-99); this.spare = emptyWorld(); this.bare = 0; this.news = 0; this.loose = 0; this.beat = 0; this.floors = null; this.low = new Map(); this.high = new Float32Array(GROUND.w * GROUND.h); this.worn = new Float32Array(GROUND.w * GROUND.h); this.lie = null; this.uneven = true;
    this.book = () => null;      // the world on this level, kept with the game. main.js says
    this.game = () => 0;      // the game's own number
    this.onChange = null;      // told when there is something else to see on the map: main.js says
    this.others = () => [];      // where creatures stand: actors.js says
  }
  get world() { return this.book() || this.spare; }
  touch() { this.touched = true; }
  // There was a blow: nobody wants a hand in the picture now.
  hold(s = HOLD) { this.halt = this.wait = Math.max(this.wait, this.now + s); }
  // Another level, or another way of looking at this one.
  reset() { for (const w of this.works.values()) this.strip(w); for (const r of this.roads.values()) this.lift(r); this.works.clear(); this.roads.clear(); for (const j of [...this.jobs]) this.leave(j); this.touched = true; this.asked = null; this.floors = null; this.view = null; this.from = null; this.counts.fill(0); this.stirred.fill(-99); this.spare = emptyWorld(); this.bare = 0; this.news = -99; this.low.clear(); this.high.fill(0); this.worn.fill(0); this.lie = null; this.uneven = this.fast = true; this.seenOf = null; this.terrain.slab.ground(this.high, this.worn); for (const p of this.pairs) p.rest = 0; this.wait = this.now + FIRST; }
  // Nothing is still on its way: whoever is at work lets go, and all that has been built stands where it belongs. The level may be about to be carried off (Terrain.leave).
  hurry() {
    if (!this.on) return; for (const j of [...this.jobs]) this.leave(j); for (const w of [...this.works.values()]) this.drop(w); for (const r of this.roads.values()) this.lift(r); this.roads.clear(); this.low.clear(); this.plan(); if (!this.budget) return;
    for (const w of this.works.values()) if (!w.lost) this.fill(w); for (const r of this.roads.values()) if (!r.lost) this.fillRoad(r); this.uneven = this.fast = true; this.grade();
  }
  // What stands on this slab stays on it, and goes where it goes. The next one is another piece of work.
  forget() { this.works.clear(); this.roads.clear(); this.low.clear(); }
  get on() { const { slab, tall } = this.terrain; return slab.on && !tall; }

  // Twelve times a second.
  pose(t) {
    const dt = Math.min(0.25, Math.max(0, t - this.now)); this.now = t; if (!this.stage.renderer) return; if (this.stage.shot) { if (!this.terrain.kept) { this.root.visible = false; return; } this.hold(FIRST); }      // on the way to another level what has been built there is set out, and nobody works
    if (this.root.visible !== this.on) { this.root.visible = this.on; for (const w of this.works.values()) this.place(w); for (const r of this.roads.values()) this.pave(r); this.stage.dirty = true; } if (!this.on) return;
    if (this.touched) { const first = !this.budget; this.plan(); this.fast ||= first; } if (!this.budget) return; this.fetch(); this.duck(); this.grade();
    for (const r of this.roads.values()) if (r.sink) this.sink(r, dt); for (const j of [...this.jobs]) { j.a.hide(); j.b?.hide(); this.stage.dirty = true; for (const p of [j.a, j.b]) if (p) { this.steer(p, j); if (p.cost > TOOMUCH) this.withdraw(j); } this[j.kind === 'move' ? 'carry' : j.kind](j, dt); if (isTrim(j.w) && this.jobs.includes(j) && j.a.arms.some((arm) => covers(arm, j.a.lean, this.picture, this.stage.camera, NEVER - 1) >= NEVER)) this.vanish(j); } for (const w of [...this.works.values()]) if (w.sunk !== undefined) this.sinkIn(w, dt); this.beat++; this.give();
    if (this.beat % TELL === 0 && this.onChange) { const { mark } = this.standing(this.world); if (mark !== this.toldOf) { this.toldOf = mark; this.onChange(); } }
  }
  // What stands on this level at this moment, and not what is still to be set down or is in a hand. Of another one: all that it has.
  standing(world) {
    if (!world || world !== this.world || !this.budget) return all(world); const plots = [], steps = []; for (const w of this.works.values()) if (w.put.has(0) && !w.at && w.sunk === undefined) plots.push({ id: w.id, name: w.name, x: w.x, z: w.z, turn: w.turn, n: w.put.size - 1 });
    for (const r of this.roads.values()) if (!r.sink) for (const [i, [up]] of r.put) if (!up) steps.push(r.steps[i]); return told(plots, steps);
  }
  // Takes in what is known by now: how much more may be built, and what stands where it may not stay.
  plan() {
    this.touched = false; const { terrain: T, world } = this, { theme } = T, game = this.game(), known = found(T.cell), lie = [known.floors, known.walls].map((l) => l.reduce((n, [x, y]) => (n * 31 + y * 80 + x) % 1e9, l.length)).join(); if (lie !== this.seenOf) { this.seenOf = lie; this.idle = false; this.land = null; this.uneven = true; } const counts = new Uint16Array(ACROSS * DEEP); this.budget = known.floors.length; if (this.floors && known.floors.length >= this.floors.length + ROOM) { this.wait = Math.max(this.wait, this.now + PAUSE); for (const j of this.jobs) if (!isTrim(j.w) && !this.out(spotOf(j.w))) this.withdraw(j); } this.floors = known.floors;
    if (T.known.size) this.asked ||= [...modelsOf(theme, styleOf(theme, game))];
    for (const list of [known.floors, known.walls]) for (const [x, y] of list) counts[patch(x, y)]++; const news = !this.counts.some((n) => n); counts.forEach((n, k) => { if (n !== this.counts[k] && !news) this.stirred[k] = this.news = this.now; }); this.counts = counts;
    for (const [id, k] of [...world.plots]) { if (this.works.has(id)) continue; const w = k.n >= 0 && workOf(k, theme, game); if (w) this.add(w); else world.plots.delete(id); }
    for (const [id, r] of [...world.roads]) if (!this.roads.has(id)) this.roads.set(id, { ...r, put: new Map() });
    for (const w of this.works.values()) if (!clear(w.x, w.z, w.r, w.tall, known)) w.lost = true;
    for (const r of [...this.roads.values()]) if (isWild(r) && !r.loose) { const bad = r.steps.flatMap((q, i) => (stepClear(r, q, known, T.cell) ? [] : [i])); if (bad.length) { if (r.job) r.lost = r.steps[bad[0]]; else this.apart([[r, bad]]); } }
    for (const r of this.roads.values()) { if (isWild(r)) continue; const cut = r.ends.find(([id, x, z]) => { const p = world.plots.get(id); return !p || Math.hypot(p.x - x, p.z - z) > 0.1; }), bad = r.steps.filter((q) => !stepClear(r, q, known)); if (bad.length || cut) r.lost = bad[0] || [cut[1], cut[2]]; }
  }
  add(w) { const o = { ...w, t: setAt(Math.max(0, w.n)), flat: 0, home: w.x, at: null, twist: 0, squash: 0, slot: this.slot(), put: new Map() }; this.works.set(w.id, o); return o; }
  // Takes these things out of the wild land: they are a piece of work of their own then, to be rubbed out. [[road, [which steps]]]. then: what is waiting for the room.
  apart(list, then = null, spot = null) {
    const out = { id: `loose${this.loose++}`, a: null, b: null, ends: [], steps: [], put: new Map(), loose: true, then, spot }, { roads } = this.world;
    for (const [r, which] of list) { const no = new Set(which), had = r.steps.map((_, i) => r.put.has(i)); this.lift(r); which.forEach((i) => { if (had[i]) out.steps.push(r.steps[i]); }); r.steps = r.steps.filter((_, i) => !no.has(i)); if (roads.has(r.id)) roads.get(r.id).steps = r.steps; if (!r.steps.length && !r.at && !r.cut) { roads.delete(r.id); this.roads.delete(r.id); } else if (had.some(Boolean)) this.fillRoad(r); }
    for (let i = 0; i < out.steps.length; i++) this.step(out, i); out.lost = out.steps[0] || [0, 0]; this.roads.set(out.id, out); return out;
  }
  // What of the wild land is in the way of these spots, or null if somebody is still working there.
  hindrance(spots) { const list = []; for (const r of this.roads.values()) if (isWild(r) && !r.loose && r.a !== 'rails') { const which = inTheWay(r, spots); if (!which.length) continue; if (r.job) return null; list.push([r, which]); } return list; }
  // A joint of its own on the slab, for as long as there is something to be seen of it.
  slot() { const taken = new Set([...this.works.values(), ...this.jobs.map((j) => j.scar)].map((o) => o?.slot)); for (let s = 0; s < SLOTS; s++) if (!taken.has(s)) return s; return SLOTS - 1; }
  // Whether nothing was found just now near a spot: where something was, more may follow.
  quiet(x, z) { const cell = patch(x, z), a = cell % ACROSS, b = Math.floor(cell / ACROSS); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (a + i >= 0 && a + i < ACROSS && b + j >= 0 && b + j < DEEP && this.now - this.stirred[(b + j) * ACROSS + a + i] < STILL) return false; return true; }
  // The ground moves to where it should be by now, and what stands on it goes with it.
  grade() {
    if (this.uneven) { this.uneven = false; const { world } = this; this.lie = lieOf(world, this.land ||= survey(this.terrain.cell), this.terrain.theme, [...this.roads.values()].filter((r) => !(r.job?.kind === 'lay' && r.job.t < -groomOf(r)))); }
    if (!this.lie) return; const { high, worn } = this, { high: H, worn: W } = this.lie, { w, x0, z0, step } = GROUND, by = this.fast || this.stage.calm ? 9 : SWELL, box = [1e9, 1e9, -1e9, -1e9]; this.fast = false; let more = false;
    for (let k = 0; k < high.length; k++) { const a = H[k] - high[k], b = W[k] - worn[k]; if (!a && !b) continue; high[k] = Math.abs(a) <= by ? H[k] : high[k] + Math.sign(a) * by; worn[k] = Math.abs(b) <= by * 2 ? W[k] : worn[k] + Math.sign(b) * by * 2; more = true; const i = k % w, j = Math.floor(k / w); box[0] = Math.min(box[0], i); box[1] = Math.min(box[1], j); box[2] = Math.max(box[2], i); box[3] = Math.max(box[3], j); }
    if (!more) { this.lie = null; return; } const [a, b, c, d] = box.map((v, i) => (i % 2 ? z0 : x0) + v * step + (i < 2 ? -1 : 1)); this.terrain.slab.ground(high, worn, [a, b, c, d]); const in_ = (x, z) => x > a - 1 && x < c + 1 && z > b - 1 && z < d + 1;
    for (const o of this.works.values()) if (in_(o.x, o.z)) this.place(o); for (const r of this.roads.values()) for (const [i, [up, thin, far]] of r.put) if (in_(r.steps[i][0], r.steps[i][1])) this.step(r, i, up, thin, far);
  }
  // Models are made one at a time, and only when nothing the game itself needs is waiting.
  fetch() { if (this.asked?.length && !shelf.busy()) { shelf.get(specOf(this.asked.shift())); } else if (this.asked && !this.asked.length && !shelf.busy()) HANDS.every((name) => shelf.get(handOf(name))); }
  ready(w) { return [w.base, ...w.parts.map((p) => p.model)].every((n) => shelf.get(specOf(n))); }
  get equipped() { return HANDS.every((name) => shelf.get(handOf(name))); }
  // Whether a place is in the picture, so that work there can be followed, and whether it is so far out of it that nothing of it shows.
  seen(w) { V.set(w.x, TOP, w.z).project(this.stage.camera); return Math.abs(V.x) < 0.9 && V.y < 0.88 && V.y > -0.8; }
  out(w) { V.set(w.x, TOP, w.z).project(this.stage.camera); return Math.abs(V.x) > 1.3 || V.y > 1.35 || V.y < -1.5; }
  far(w) { const { goal } = this.stage; return Math.hypot(w.x - goal.x, w.z - goal.z); }
  // Which way the arms come in to a place, so that they do not cross the hero.
  aim(w) { const { goal } = this.stage; w.side = Math.abs(w.x - goal.x) < 1 ? (hash(w.id, 3, 5) < 0.5 ? -1 : 1) : Math.sign(w.x - goal.x); return w; }

  // ---- Keeping out of the way: an arm never lies over the hero, nor over the floors round them, if there is any way for it to lean (arms.js), and if there is none the hand is not there.
  // Where the hero is about to be, if they are walking: the next squares that way, so that nobody reaches in just where they are going.
  get ahead() {
    const { x, z } = this.stage.goal, was = this.trod; if (!was || was.x !== x || was.z !== z) { const dx = x - (was?.x ?? x), dz = z - (was?.z ?? z), one = Math.max(Math.abs(dx), Math.abs(dz)); this.trod = { x, z, at: this.now, dx: one <= 2 ? Math.sign(dx) : 0, dz: one <= 2 ? Math.sign(dz) : 0 }; }
    const { at, dx, dz } = this.trod; return (dx || dz) && this.now - at < GOING ? [1, 2].map((n) => ({ x: x + n * dx, z: z + n * dz })) : [];
  }
  // What must be seen, as it is in the picture now.
  get picture() {
    if (this.drawn === this.now && this.view) return this.view; this.drawn = this.now; const { goal, camera } = this.stage, near = (x, y) => Math.hypot(x - goal.x, y - goal.z); camera.updateMatrixWorld();
    return this.view = inPicture([{ x: goal.x, y: 0.6, z: goal.z, r: 1.25, cost: NEVER }, ...this.ahead.map(({ x, z }) => ({ x, y: 0.6, z, r: 0.8, cost: 12 })), ...(this.floors || []).map(([x, y]) => { const d = near(x, y); return { x, y: 0.2, z: y, r: 0.4, cost: d < 2.6 ? 12 : d < 9 ? 3 : 0.5 }; })], camera);
  }
  // Whether hands can get at a spot without that. two: for something this wide it takes both. Kept for a patch of clay at a time, for as long as the hero stays where they are.
  // most: how much of the floors may be covered for it.
  reachable(x, z, two = 0, most = FINE) {
    const { goal, zoom } = this.stage, here = `${Math.round(goal.x)},${Math.round(goal.z)},${zoom.toFixed(1)},${this.floors?.length},${this.ahead.map((p) => `${p.x} ${p.z}`)}`; if (here !== this.from) { this.from = here; this.ways = new Map(); } const a = Math.floor(x / 1.5), b = Math.floor(z / 1.5), key = `${a},${b},${two > WIDE ? Math.round(two * 2) : 0}`; let cost = this.ways.get(key);
    if (cost === undefined) { const u = (a + 0.5) * 1.5, v = (b + 0.5) * 1.5; ({ cost } = leanFor(this.gripped(u, TOP, v, two, Math.sign(u - goal.x) || 1), this.picture, this.stage.camera, null, FINE)); this.ways.set(key, cost); } return cost <= most;
  }
  // Nobody can get at this spot after all, as long as the hero stays where they are.
  shun(x, z) { this.reachable(x, z); this.ways.set(`${Math.floor(x / 1.5)},${Math.floor(z / 1.5)},0`, NEVER); }
  // The arms it takes to set something down that is r wide, up in the air and when it is there: two for what is big, one for what is not.
  gripped(x, y, z, r, side) { return [y + DROP, y].flatMap((h) => (r > WIDE ? [-1, 1].map((s) => armOf('hand-set', x + s * r, h, z, s)) : [armOf('hand-pinch', x, h, z, side)])); }
  // One hand at work on the clay itself.
  finger(x, z, side) { return armOf('hand-pinch', x, TOP + 0.4, z, side); }
  // How to lean to trim a piece of clay. There are floors all round it, so there may be no way to get at all of it from where the hero stands: this is the way that gets at the most, and whatever else there is
  // waits until they are somewhere else. { q, ok(x, z) }: whether that spot can be got at like that. null: next to nothing can.
  leanOver(spots, side) {
    const { picture, stage: { camera } } = this, fits = (q, [x, z]) => covers(this.finger(x, z, side), q, picture, camera, SOME) <= SOME, some = spots.filter((_, i) => i % Math.ceil(spots.length / 16) === 0); let best = null, most = some.length * 0.3;
    for (const q of LEANS) { const n = some.filter((p) => fits(q, p)).length; if (n > most) { best = q; most = n; } if (n === some.length) break; } return best && { q: best, ok: (x, z) => fits(best, [x, z]) };
  }
  // Every arm that a pair needs for a job from here on: those it has in the picture now, and those that come next. all: for the whole of the job.
  needs(pair, j, all) {
    const { w } = j, out = [...pair.last]; if (j.kind === 'build') { for (let n = w.n + 1; n <= Math.min(j.until, all ? 99 : w.n + 1); n++) { const { x, y, z, h, r } = this.size(w, n); out.push(...this.gripped(x, y + (r > WIDE ? 0 : h * 0.86), z, r, w.side)); } }
    else if (all && j.kind === 'move') for (const o of j.to ? [j.scar, w] : [j.scar]) out.push(...this.gripped(o.x, TOP, o.z, pair === j.a ? w.r : 0, j.scar.side));
    else if (j.kind === 'lay' && isTrim(w)) { const n = Math.floor(Math.max(0, j.t) / settleOf(w)), k = Math.max(0, Math.floor((1 + j.t / groomOf(w)) * j.way.length)); for (const [x, z] of j.t < 0 && j.way.length ? [...j.way.slice(k, k + 6), ...w.steps.slice(0, 1)] : w.steps.slice(n, n + 2)) out.push(this.finger(x, z, j.side)); }
    if (!out.length) { const { x, z } = spotOf(w); out.push(...this.gripped(x, TOP, z, 0, j.side ?? w.side ?? 1)); } return out;
  }
  steer(pair, j, first = false) {
    if (j.lean) { if (first) { pair.to = j.lean; pair.cost = 0; } else { const best = leanFor(this.needs(pair, j, false), this.picture, this.stage.camera, pair.to, SOME); pair.to = best.q; pair.cost = best.cost; } } else if (first || (this.beat + this.pairs.indexOf(pair)) % 4 === 0) { const best = leanFor(this.needs(pair, j, first), this.picture, this.stage.camera, first ? null : pair.to, first ? 0 : FINE); pair.to = best.q; pair.cost = best.cost; }
    if (first) pair.lean.copy(pair.to); else pair.lean.rotateTowards(pair.to, TURN);
  }
  // It finishes what it is just putting down and goes.
  withdraw(j) {
    if (j.quit) return; j.quit = true; const { w } = j; if (j.kind === 'build') { const s = progress(w, w.t); j.until = Math.min(j.until, s.doing === 'set' ? s.on : s.doing ? 0 : j.until); }
    else if (j.kind === 'lay' && isWild(w) && w.a !== 'rails') { const trim = isTrim(w), n = trim && j.t < 0 ? 0 : Math.max(0, Math.floor(j.t / settleOf(w)) + 1); if (trim) { j.away = 0; this.uneven = true; } if (n < w.steps.length) { for (let i = n; i < w.steps.length; i++) if (w.put.has(i)) this.unstep(w, i); w.steps = w.steps.slice(0, n); const kept = this.world.roads.get(w.id); if (kept) kept.steps = w.steps; } }
  }
  // An arm that trims would be over the hero: it is not there any more, before anybody has seen it there. What it was setting down is down.
  vanish(j) { this.withdraw(j); this.fillRoad(j.w); this.leave(j); }

  // ---- Who does what
  get free() { return this.pairs.filter((p) => !p.job); }
  start(kind, w, more = {}) { const { free } = this, a = free.sort((p, q) => p.rest - q.rest)[0], j = { kind, w, a, ...more }; j.a.job = j; if (kind === 'move') { j.b = free[1]; j.b.job = j; } w.job = j; this.jobs.push(j); for (const p of [j.a, j.b]) if (p) { p.arms = []; p.last = []; p.kept = null; this.steer(p, j, true); } return j; }
  leave(j) { for (const p of [j.a, j.b]) if (p) { p.job = null; p.hide(); if (j.kind === 'build' || j.kind === 'lay') p.rest = this.now + REST * (this.left > 36 ? 0.5 : 1) * (0.7 + 0.6 * hash(this.visits++, 7, 3)); } j.w.job = null; this.jobs = this.jobs.filter((o) => o !== j); if (j.kind === 'lay' && !j.w.steps.length && !j.w.at && !j.w.cut) { this.roads.delete(j.w.id); this.world.roads.delete(j.w.id); } this.idle = false; this.stale = true; this.went = this.now; }
  // How much there is still to do that nobody is at.
  get left() { let n = owing(this.world, this.land ||= survey(this.terrain.cell), this.terrain.theme, this.game(), this.budget); for (const j of this.jobs) if (j.kind === 'build') n -= j.w.parts.length - Math.max(0, j.w.n); return n; }
  // Whether somebody is putting something right already. One is enough to look at: whatever else has lost its clay goes down with it.
  get mending() { return this.jobs.some((j) => j.kind === 'move' || j.kind === 'rub'); }
  sinkIn(w, dt) { w.sunk += dt; const p = w.sunk / 0.4; if (p < 1) { w.squash = 0.95 * p; this.place(w); return; } this.world.plots.delete(w.id); this.drop(w); this.touch(); }
  get settled() { return this.now - this.news > SETTLED; }
  // How much bare clay there is that should not be, in the same measure as what is to be done for the towns.
  wildLeft(avoid) { const now = this.settled; this.land ||= survey(this.terrain.cell); if (this.stale || this.land !== this.told || now !== this.was) { this.stale = false; this.was = now; this.told = this.land; this.trims = trimsLeft(this.world, this.land, this.terrain.theme, this.game(), this.budget); this.bare = bareOf(wildRoom(this.world, this.land, { avoid, settled: now })); } return now && this.bare ? Math.max(3, this.bare / 12) : this.bare / 12; }
  give() {
    const { calm } = this.stage, { terrain: T, world } = this;
    for (const w of [...this.works.values()]) { if (w.job) continue; if (w.sunk !== undefined) continue; if (w.lost) { if (this.mending && w.put.size) { w.lost = false; w.sunk = 0; } else this.move(w); } else if (!w.put.size) this.fill(w); } for (const r of [...this.roads.values()]) { if (r.job) continue; if (r.lost) this.unmake(r); else if (!r.loose && r.put.size < r.steps.length) this.fillRoad(r); }
    if ((this.idle && this.now < this.retry) || (!calm && (this.now < this.halt || !this.equipped))) return; const early = !calm && this.now < this.wait;
    for (let i = calm ? 20 : 1; i--;) {
      // One pair is enough as a rule, and it rests between visits, but there are more when a great deal has been found. What is hardly worth coming for waits until there is more of it.
      const avoid = [...this.jobs.filter((j) => j.scar).map((j) => j.scar), ...[...this.roads.values()].filter((r) => r.spot).map((r) => r.spot)], left = this.left, at = this.jobs.filter((j) => j.kind === 'build' || j.kind === 'lay').length, busy = at + this.free.filter((p) => p.rest > this.now).length; const shown = this.jobs.filter((j) => !this.out(spotOf(j.w))).length >= SHOWN; const more = this.wildLeft(avoid), trim = at < SHOWN && !this.mending && this.now - (this.went ?? -99) > BREATH && this.trims.some((c) => this.seen(c)); const tired = !calm && busy >= handsFor(Math.max(0, left) + more + 6 * at); const only = tired || early; if (!calm && ((only && !trim) || !this.free.length)) return;      // only: they get up to trim and for nothing else
      const { goal } = this.stage, away = (x, z) => Math.hypot(x - goal.x, z - goal.z), known = [...this.works.values()].filter((w) => w.job || w.lost || !w.put.size);
      const task = nextTask(world, this.land ||= survey(T.cell), T.theme, this.game(), { paid: this.budget, busy: new Set(known.map((w) => w.id)), avoid, settled: calm || this.settled, like: (x, z) => (calm ? 0 : (this.seen({ x, z }) ? 3 : 0) - Math.min(4, away(x, z) / 12)), only, quiet: (x, z) => calm || this.land.shut(x, z) || this.quiet(x, z), may: (x, z, r, two = false, trim = false) => calm || (away(x, z) > (trim ? BESIDE : NEAR) + r && (!shown || this.out({ x, z })) && this.reachable(x, z, two ? r : 0, trim ? SOME : FINE)) }); if (!task) { this.idle = true; this.retry = this.now + (trim ? AGAIN : only ? 0 : 3); return; } this.stale = true;
      if (task.kind !== 'grow' && !(task.road && isWild(task.road) && task.road.a !== 'rails')) {
        const list = this.hindrance(spotsOf(task)); if (!list) return; if (list.length) { if (task.kind === 'plot' && !this.ready(workOf(task.plot, T.theme, this.game()))) return; const { plot } = task, spot = plot && { ...plot, r: workOf(plot, T.theme, this.game()).r }; this.unmake(this.apart(list, plot && (() => this.begin(plot)), spot)); if (calm) continue; return; }
      }
      if (task.kind === 'road') { const r = { ...task.road, put: new Map() }; if (!this.paved(r)) return;
        const { x, z } = r.cut || !r.at ? spotOf({ ...r, steps: r.cut ? [] : r.steps }) : spotOf({ ...r, steps: [] }), own = r.cut && new Set(r.cut), ground = r.at || r.cut, side = Math.sign(x - goal.x) || 1, whole = own ? (a, b) => own.has(Math.round(b) * COLS + Math.round(a)) : (a, b) => this.land.wild[Math.round((b - GROUND.z0) / GROUND.step) * GROUND.w + Math.round((a - GROUND.x0) / GROUND.step)] > 0;
        let lean = null, way = ground && !calm ? strokes({ x, z, r: own ? Math.max(...r.cut.map((q) => Math.hypot(q % COLS - x, Math.floor(q / COLS) - z))) + 0.4 : GROUND.wide * 0.42 }, (a, b) => away(a, b) > (own ? BESIDE : NEAR) && whole(a, b)) : [];
        if (isTrim(r) && !calm) { const all = [...way, ...r.steps], how = this.leanOver(all.length ? all : [[x, z]], side); if (!how) { for (const [a, b] of [[x, z], ...r.steps]) this.shun(a, b); this.stale = true; return; } lean = how.q; way = way.filter(([a, b]) => how.ok(a, b)); r.steps = task.road.steps = r.steps.filter(([a, b]) => how.ok(a, b)); }
        world.next = r.id + 1; if (task.yard) world.plots.get(task.yard).yard = true; if (!r.steps.length && !r.at && !r.cut) continue; world.roads.set(r.id, task.road); this.roads.set(r.id, r); if (r.at || r.cut) this.uneven = true; if (calm) { this.fillRoad(r); continue; }
        this.start('lay', r, { t: -ENTER - (ground ? groomOf(r) : 0), way, side, lean }); continue; }
      let w = this.works.get(task.id); if (task.kind === 'plot') { const probe = workOf(task.plot, T.theme, this.game()); if (!this.ready(probe)) return; this.begin(task.plot); continue; }
      if (!this.ready(w)) return; const until = w.parts.length; if (calm) { w.n = until; w.t = setAt(until); this.save(w); this.fill(w); } else this.start('build', this.aim(w), { into: ENTER, until });
    }
  }
  // Begins a building.
  begin(plot) {
    const { world, terrain: T } = this, p = { ...plot, id: world.next }, w = workOf(p, T.theme, this.game()); if (!clear(p.x, p.z, w.r, w.tall, found(T.cell))) return; world.next++; world.plots.set(p.id, p); const o = this.add(w), until = o.parts.length; this.uneven = true;
    if (this.stage.calm || !this.free.length) { o.n = until; o.t = setAt(until); this.save(o); this.fill(o); } else { o.t = 0; this.start('build', this.aim(o), { into: ENTER, until }); }
  }
  // What is kept of a place.
  save(w) { const k = this.world.plots.get(w.id); if (k) Object.assign(k, { x: w.x, z: w.z, n: w.n }); }
  // All of a place that has been made already, at once.
  fill(w) { if (w.n < 0 || !this.ready(w)) return; for (let n = 0; n <= w.n; n++) this.set(w, n); w.t = setAt(w.n); this.mark(w, 3); }

  // ---- Building
  build(j, dt) {
    const { w, a, until } = j, end = setAt(until); if (w.lost) { this.giveUp(j); return; }
    if (j.into > 0) j.into -= dt; else w.t += dt; const over = w.t >= end, s = over ? { doing: null, p: 1, clay: 3, on: until + 1 } : progress(w, w.t), out = j.into > 0 ? j.into / ENTER : over ? (w.t - end) / ENTER : 0;
    this.mark(w, s.clay); if (out < 1) this.hands(a, w, s, out * out); if (s.on && s.on - 1 > w.n) { w.n = s.on - 1; this.save(w); } if (over && w.t >= end + ENTER) { w.t = end; this.leave(j); }
  }
  // The ground is dug away under what is being made. What a hand is just holding goes out with it. The rest, if there is a base to lift it by, is moved.
  giveUp(j) { const { w } = j, s = w.t >= setAt(j.until) ? { doing: null } : progress(w, w.t), n = s.doing === 'press' ? 0 : s.doing === 'set' ? s.on : -1, held = n >= 0 && w.put.has(n) && (n === 0 || s.p < 0.8) ? { n, up: w.put.get(n).up } : null; this.leave(j); this.move(w, held); }
  // Where the hands are, and what is in them.
  hands(pair, w, { doing, p, on = 0 }, out) {
    const { side } = w, foot = this.foot(w), hop = Math.max(0, 1 - p * 7, 1 - (1 - p) * 7) * 0.09, one = { side, off: out + hop }, round = (a) => { const k = (((a / Math.PI) * 16) % 32 + 32) % 32, i = Math.floor(k); return foot[i] + (foot[(i + 1) % 32] - foot[i]) * (k - i); };
    for (let i = 0; i < on; i++) this.set(w, i);
    if (doing === 'score' || doing === 'slip') {
      // To and fro across the foot, one way and then, for scratches, the other.
      const n = doing === 'score' ? 2 : 1, half = Math.min(n - 1, Math.floor(p * n)), k = p * n - half, across = 2 * k - 1, along = Math.sin(k * Math.PI * (doing === 'score' ? 7 : 4)), way = half ? -0.7 : 0.7, c = Math.cos(way), s = Math.sin(way), r = w.r * 0.82, room = Math.sqrt(1 - across * across * 0.8);
      pair.show(doing === 'score' ? 'hand-fork' : 'hand-brush', w.x + r * (across * c - along * room * s), this.top(w.x, w.z) + 0.02, w.z + r * (across * s + along * room * c), one); return;
    }
    if (doing === 'seam') { const a = p * 4 * Math.PI - 1, r = round(a) + 0.05; pair.show('hand-smooth', w.x + Math.cos(a) * r, this.top(w.x, w.z) + 0.05, w.z + Math.sin(a) * r, one); return; }
    if (doing === null) { this.settle(pair, w, on - 1, 0, 1, out); return; }
    this.settle(pair, w, doing === 'press' ? 0 : on, p, 0, out);
  }
  // Puts down part n (0 is the base), p of the way through: down from above, a wiggle to press the slip out, and the clay gives a little. Then the hands let go.
  settle(pair, w, n, p, gone, out) {
    const down = ease(p / 0.45), press = unit((p - 0.45) / 0.4), wiggle = press > 0 && press < 1 ? Math.sin(press * Math.PI * 4) * 0.05 : 0, y = (1 - down) * DROP, give = Math.sin(press * Math.PI) * 0.09, off = gone ? out : Math.max(0, (p - 0.88) / 0.12) * 0.06;
    if (!gone) this.set(w, n, y, wiggle, give); this.grip(pair, w, n, y, { off, turn: wiggle, give });
  }
  // Hands on part n, which is `up` above its place: two for what is big, finger and thumb for what is not. out: they go away together with it.
  grip(pair, w, n, up, { off = 0, turn = 0, give = 0, together = false } = {}) {
    const { side } = w, { x, z, h, r, y } = this.size(w, n), top = y + up;
    if (r > WIDE) for (const s of [-1, 1]) pair.show('hand-set', x + s * (r * 0.97 + 0.02), top + pair.over, z, { side: s, off, turn, key: `set${s}`, out: together ? 0 : s });
    else pair.show('hand-pinch', x, top + h * 0.86 * (1 - give), z, { side, off, turn });
  }
  sizeFor(model) { const key = `${model}#`; let b = this.feet.get(key); if (!b) { const box = new THREE.Box3().setFromObject(shelf.get(specOf(model))); b = { h: box.max.y, r: Math.max(box.max.x, -box.min.x) }; this.feet.set(key, b); } return b; }
  // How big part n is and where it stands, on the map.
  size(w, n) {
    const p = n ? w.parts[n - 1] : { model: w.base, x: 0, z: 0, big: w.big, y: 0 }, c = Math.cos(w.turn), s = Math.sin(w.turn), b = this.sizeFor(p.model);
    return { x: w.x + p.x * c + p.z * s, z: w.z + p.z * c - p.x * s, y: this.top(w.x, w.z) + p.y, h: b.h * p.big, r: b.r * p.big };
  }
  // The outline of the base, turned as it stands.
  foot(w) { if (w.foot) return w.foot; let f = this.feet.get(w.base); if (!f) this.feet.set(w.base, f = footOf(shelf.get(specOf(w.base)))); const by = (w.turn / Math.PI) * 16; return w.foot = f.map((_, k) => { const at = ((k + by) % 32 + 32) % 32, i = Math.floor(at); return (f[i] + (f[(i + 1) % 32] - f[i]) * (at - i)) * w.big; }); }
  mark(w, stage) { if (w.clay === stage) return; w.clay = stage; this.terrain.slab.mark(w, stage, this.foot(w)); }

  // ---- Moving
  // A piece has to go from where it is. held: the part of it that is still in a hand, and how high.
  move(w, held = null) {
    const { terrain: T, stage } = this, joined = w.put.has(0) && held?.n !== 0, unseen = stage.calm || !this.equipped || this.out(w), free = this.free.length; if (!unseen && free < 2 && !held) return;      // as soon as somebody has a hand free
    const scar = { slot: w.slot, x: w.x, z: w.z, r: w.r, foot: w.foot, clay: w.clay || 0, smooth: 0 }, from = { x: w.x, z: w.z }; w.lost = false; this.touch(); let to = null;
    const stood = joined || (w.n >= 0 && !w.put.size); if (stood) to = placeFor(w, this.land ||= survey(T.cell), this.world, stage.goal, [scar, ...this.jobs.filter((j) => j.scar).map((j) => j.scar)], T.theme.seed);
    if (to) { const list = this.hindrance([[to.x, to.z, w.r + 0.15]]); if (list?.length) { const out = this.apart(list); out.lost = null; out.sink = { t: 0, list: new Set(out.put.keys()), flat: true }; } w.home = from.x; w.slot = this.slot(); Object.assign(w, to); this.world.plots.get(w.id).yard = false; w.at = [from.x - w.x, 0, from.z - w.z]; w.clay = 0; w.at[1] = this.top(from.x, from.z) - this.top(w.x, w.z); w.n = Math.max(0, stood && !w.put.size ? w.n : w.put.size - 1 - (held ? 1 : 0)); this.save(w); this.uneven = true; } else this.world.plots.delete(w.id);
    if (unseen || free < 2 || !w.put.size && !scar.clay) { if (scar.clay) T.slab.mark(scar, 0); w.at = null; if (to) { this.strip(w); w.home = w.x; this.fill(w); } else { w.clay = 0; this.drop(w); } return; }
    const { goal } = stage, way = strokes(scar, (x, z) => heightAt(x, z, T.cell) > TOP - 0.2 && Math.hypot(x - goal.x, z - goal.z) > 1.5), m = moveTimes({ joined, wipe: way.length > 0 && scar.clay > 0, to: !!to });
    this.aim(Object.assign(scar, { id: w.id })); this.aim(w); this.start('move', w, { scar, held, way, m, to, t: held ? -BACK - ENTER : -ENTER });
  }
  scarred(j, smooth) { const { scar } = j, torn = !!j.torn; if (scar.smooth === smooth && scar.was === torn) return; scar.smooth = smooth; scar.was = torn; this.terrain.slab.mark(scar, smooth >= 1 ? 0 : scar.clay, scar.foot, smooth, torn); }
  carry(j, dt) {
    const { w, a, b, scar, m, way, to } = j; j.t += dt; const { t } = j, s = moving(Math.max(0, t), m), here = { side: scar.side };
    if (this.out(w) && this.out(scar)) { this.moved(j); return; }
    // What was in the hand goes away with it.
    if (j.held) {
      const { n, up } = j.held, p = (t + BACK + ENTER) / BACK, put = w.put.get(n), big = this.size(w, n).r > WIDE, off = unit(p) ** 2, side = w.side; w.side = scar.side;
      if (p < 1) { const [ox, , oz] = w.at || [0, 0, 0]; put.far = wayOut(big ? 0 : scar.side, a.lean).toArray().map((v) => v * off); this.show(w, n); const keep = [w.x, w.z]; w.x += ox; w.z += oz; this.grip(a, w, n, up, { off, together: true }); [w.x, w.z] = keep; } else { this.takeOff(w, n); j.held = null; }
      w.side = side; if (t < 0) return;
    }
    // Under it goes the wire, from the back to the front, and then it is loose.
    if (m.joined && s.cut < 1) { const R = w.r + 0.32, z = scar.z - w.r - 0.1 + (2 * w.r + 0.2) * ease(s.cut), into = t < 0 ? (t / ENTER) ** 2 : 0, y = this.top(scar.x, scar.z) + 0.05; for (const e of [-1, 1]) a.show('hand-wire', scar.x + e * R, y, z, { side: e, off: into, key: `wire${e}` }); if (!into) a.wire(scar.x - R, scar.x + R, y + 0.08, z); }
    else if (m.joined) {
      const g = ease(s.go), press = s.join?.doing === 'press' ? s.join.p : s.join?.doing === 'seam' ? 1 : 0, x0 = scar.x - w.x, z0 = scar.z - w.z, lift = 0.9 * ease(s.up) + (this.top(scar.x, scar.z) - this.top(w.x, w.z)) * (1 - g); let x = x0, y = lift, z = z0, off = Math.max(0, 1 - s.up * 3) * 0.08, twist = 0, squash = 0;
      if (to) {
        // Held up behind the new place until that is ready, and then lowered onto it.
        x = x0 * (1 - g); z = z0 + (HOLDS.z - z0) * g; y = lift + (HOLDS.y - 0.9) * g + 0.9 * Math.sin(Math.PI * g);
        if (press > 0) { const q = unit((press - 0.5) / 0.38); z = HOLDS.z * (1 - ease(press / 0.35)); y = HOLDS.y * (1 - ease((press - 0.15) / 0.35)); twist = q > 0 && q < 1 ? Math.sin(q * Math.PI * 4) * 0.05 : 0; squash = Math.sin(q * Math.PI) * 0.07; off = Math.max(0, (press - 0.9) / 0.1) * 0.06; }
        if (s.join?.doing === 'seam') off = 0.06 + ((t - m.seam) / ENTER) ** 2; if (g > 0.5 && w.home !== w.x) this.rehome(w);
      } else { const o = wayOut(0, a.lean); x += o.x * s.go ** 2; y += o.y * s.go ** 2; z += o.z * s.go ** 2; }
      if (s.up > 0) { j.torn = true; w.at = [x, y, z]; w.twist = twist; w.squash = squash; } if (w.put.size) this.place(w);
      if (!to && s.go >= 1) this.strip(w); else if (off < 1) { const R = this.size(w, 0).r + 0.02; for (const e of [-1, 1]) a.show('hand-set', w.x + x + e * R, this.top(w.x, w.z) + y + a.over, w.z + z, { side: e, off, turn: twist, key: `set${e}` }); }
    }
    // Somebody else sees to the clay: the scar, and then the new place.
    if (m.wipe && t > m.smooth - ENTER && t < m.clean + ENTER) {
      const k = s.smooth * (way.length - 1), i = Math.min(way.length - 1, Math.floor(k)), q = way[Math.min(way.length - 1, i + 1)], o = way[i], jump = Math.hypot(q[0] - o[0], q[1] - o[1]) > 1 ? 0 : k - i, off = t < m.smooth ? (m.smooth - t) / ENTER : t > m.clean ? (t - m.clean) / ENTER : 0;
      if (off < 1) b.show('hand-rib', o[0] + (q[0] - o[0]) * jump, this.top(o[0], o[1]) + 0.02, o[1] + (q[1] - o[1]) * jump, { ...here, off: off * off, turn: -0.7 }); this.scarred(j, s.smooth >= 1 ? 1 : s.smooth > 0 ? Math.max(scar.smooth, o[2]) : 0);
    } else this.scarred(j, t >= m.clean ? 1 : 0);
    if (s.join) { this.mark(w, s.join.clay); if (s.join.doing !== 'press') this.hands(b, w, s.join, t > m.end ? ((t - m.end) / ENTER) ** 2 : t < m.score + ENTER && !m.wipe ? unit(1 - (t - m.score) / ENTER) ** 2 : 0); }
    if (t >= m.end + ENTER) this.moved(j);
  }
  // It stands where it belongs now, or it is gone.
  moved(j) {
    const { w, to, scar } = j; this.leave(j); if (scar.smooth < 1) this.terrain.slab.mark(scar, 0); w.at = null; w.twist = w.squash = 0; if (!to) { w.clay = 0; this.drop(w); this.touch(); return; }
    if (j.held) { this.takeOff(w, j.held.n); j.held = null; } if (w.home !== w.x) this.rehome(w); this.mark(w, 3); this.place(w); this.touch();
    w.t = setAt(w.n);      // and what it still lacks comes later
  }

  // ---- Paths
  paved(r) { return ['cobbles', ...new Set(r.steps.map((s) => s[3]).filter(Boolean))].every((n) => shelf.get(specOf(n))); }
  // Shows step i of a road, `up` above the clay, and thin: how far it has been rubbed away.
  step(r, i, up = 0, thin = 0, far = NONE) {
    const [x, z, turn, model = 'cobbles', k = 1] = r.steps[i], m = shelf.get(specOf(model)); if (!m) return; r.put.set(i, [up, thin, far]); const def = defOf(model), big = r.steps[i][3] ? sizeOf(model, k) : 1.05 + 0.14 * hash(i, r.id, 3), on = this.root.visible ? 1 : 1e-4;
    M.compose(P.set(x + far[0], this.sits(r, i) + up + far[1], z + far[2]), Q.setFromEuler(E.set(0, turn, 0)), S.set(big * (1 + thin * 0.35), Math.max(1e-4, big * on * (1 - thin)), big * (1 + thin * 0.35))); this.terrain.crowd(model, x, m, def).put(`road${r.id}:${i}`, M, sceneryNamed(model) && def.tint ? this.clay({ id: Math.round(x * 9) }, Math.round(z * 9)) : null); this.stage.dirty = true;
  }
  pave(r) { for (const [i, [up, thin, far]] of r.put) this.step(r, i, up, thin, far); }
  unstep(r, i) { const [x, , , model = 'cobbles'] = r.steps[i]; this.terrain.crowds.get(this.terrain.crowdKey(model, x))?.take(`road${r.id}:${i}`); r.put.delete(i); this.stage.dirty = true; }
  lift(r) { for (const i of [...r.put.keys()]) this.unstep(r, i); }
  fillRoad(r) { if (this.paved(r)) for (let i = 0; i < r.steps.length; i++) if (!r.put.has(i)) this.step(r, i); }
  // Pebbles are pressed in one handful after another, and then what stands in the yard is set down.
  lay(j, dt) {
    const pace = isWild(j.w) && j.w.a !== 'rails' ? settleOf(j.w) : STEP, groom = groomOf(j.w), ground = j.w.at || j.w.cut, { w: r, a, side, way } = j, was = j.t; j.t += dt; if (ground && was < -groom && j.t >= -groom) this.uneven = true; const k = Math.floor(Math.max(0, j.t) / pace), p = Math.max(0, j.t) / pace - k, n = r.steps.length; if (r.lost) { this.leave(j); const i = Math.min(n - 1, k); this.unmake(r, r.put.has(i) && p < 0.5 && j.t < n * pace ? i : -1, side); return; }
    // Somebody is about to walk under the arm that trims there: it lets go of what it has and is gone. Whatever is left to do is done on another visit.
    if (j.away !== undefined) { for (let i = 0; i < n; i++) if (!r.put.has(i) || r.put.get(i)[0]) this.step(r, i); const q = a.kept; j.away += dt / (ENTER / 2); if (j.away >= 1 || !q) this.leave(j); else a.show(q.name, q.x, q.y, q.z, { side, off: j.away * 5, turn: q.turn }); return; }
    // First the ground: a rib goes over it, and it comes up or goes down under that.
    if (j.t < 0 && ground) { if (way.length) { const q = way[Math.max(0, Math.min(way.length - 1, Math.floor((1 + j.t / groom) * way.length)))], off = Math.max(0, -j.t - groom) / ENTER; a.show('hand-rib', q[0], this.top(q[0], q[1]) + 0.02, q[1], { side, off: off * off, turn: -0.7 }); } return; }
    if (!n) { this.leave(j); return; }
    for (let i = 0; i < Math.min(k, n); i++) if (!r.put.has(i) || r.put.get(i)[0]) this.step(r, i);
    const i = Math.min(k, n - 1), over = j.t >= n * pace, up = over ? 0 : (1 - ease(p / 0.55)) * 0.55, off = j.t < 0 ? (j.t / ENTER) ** 2 : over ? ((j.t - n * pace) / ENTER) ** 2 : 0, [x, z] = r.steps[i]; if (!over) this.step(r, i, up); if (off < 1) a.show('hand-pinch', x, this.sits(r, i) + up + this.held(r, i), z, { side, off }); if (j.t >= n * pace + ENTER) this.leave(j);
  }
  // How high the ground is, and where step i of a path sits on it.
  top(x, z) { return TOP + liftAt(this.high, x, z); }
  sits(r, i) { const [x, z, , model, k] = r.steps[i]; return TOP + (model && model !== 'track' && model !== 'track-cart' ? seatOf(this.high, x, z, wide(r.steps[i])) : liftAt(this.high, x, z)); }
  // How high up step i of a path is held.
  held(r, i) { const [, , , model, k] = r.steps[i]; return model ? this.sizeFor(model).h * sizeOf(model, k) * 0.86 : 0.07; }
  // What has no clay under it any more goes down with it, and does not wait for a finger.
  sink(r, dt) { r.sink.t += dt; const p = r.sink.t / 0.4; for (const i of r.sink.list) if (r.put.has(i)) { if (p < 1) this.step(r, i, 0, r.sink.flat ? 0.95 * p : 0.5 * p, r.sink.flat ? NONE : [0, -1.3 * p * p, 0]); else this.unstep(r, i); } if (p >= 1) { r.sink = null; if (r.loose && !r.put.size && !r.job) { this.roads.delete(r.id); r.then?.(); } } }
  // A path that cannot stay. held: the step that is still in a hand.
  unmake(r, held = -1, side = 1) {
    const [x, z] = r.lost, { goal } = this.stage, mid = r.steps[Math.floor(r.steps.length / 2)] || r.lost, gone = () => { this.lift(r); this.roads.delete(r.id); this.touch(); r.then?.(); }; this.world.roads.delete(r.id); if (this.stage.calm || !this.equipped || !r.put.size || (!this.free.length && held >= 0) || this.out({ x: mid[0], z: mid[1] })) { gone(); return; }
    const under = new Set([...r.put.keys()].filter((i) => i !== held && heightAt(r.steps[i][0], r.steps[i][1], this.terrain.cell) < TOP - 0.2)); if (under.size && !r.sink) r.sink = { t: 0, list: under }; const list = [...r.put.keys()].filter((i) => i !== held && !under.has(i)).sort((a, b) => Math.hypot(r.steps[a][0] - x, r.steps[a][1] - z) - Math.hypot(r.steps[b][0] - x, r.steps[b][1] - z)); if (this.mending && held < 0) { r.sink = { t: 0, list: new Set(r.put.keys()), flat: true }; r.loose = true; r.b = null; r.lost = null; return; } if (!this.free.length) return; this.start('rub', r, { t: held >= 0 ? -BACK - ENTER : -ENTER, held, was: { side }, list, side: Math.sign(x - goal.x) || 1, gone });
  }
  rub(j, dt) {
    const { w: r, a, list, side } = j; j.t += dt;
    if (j.held >= 0) { const p = (j.t + BACK + ENTER) / BACK, off = unit(p) ** 2, [x, z] = r.steps[j.held], [up] = r.put.get(j.held); if (p < 1) { this.step(r, j.held, up, 0, wayOut(j.was.side, a.lean).toArray().map((v) => v * off)); a.show('hand-pinch', x, this.sits(r, j.held) + up + this.held(r, j.held), z, { ...j.was, off }); return; } this.unstep(r, j.held); j.held = -1; }
    const k = Math.max(0, j.t) / RUB, n = Math.floor(k); for (let i = 0; i < Math.min(n, list.length); i++) if (r.put.has(list[i])) this.unstep(r, list[i]); if (n < list.length) this.step(r, list[n], 0, Math.min(0.9, k - n));
    const end = list.length * RUB, off = j.t < 0 ? (j.t / ENTER) ** 2 : j.t > end ? ((j.t - end) / ENTER) ** 2 : 0, at = r.steps[list[Math.min(n, list.length - 1)] ?? 0]; if (off < 1) a.show('hand-smooth', at[0] + 0.1 * Math.sin(k * 9), this.top(at[0], at[1]) + 0.03, at[1], { side, off }); if (j.t >= end + ENTER) { this.leave(j); j.gone(); }
  }

  // ---- What is to be seen
  // Shows part n of a piece where it stands, or `up` above that; give: how far it is squashed.
  set(w, n, up = 0, wiggle = 0, give = 0) { const was = w.put.get(n); if (was && was.up === up && was.wiggle === wiggle && was.give === give) return; w.put.set(n, { up, wiggle, give }); this.show(w, n); }
  // w.at: how far all of it is from its place, while it is carried.
  show(w, n) {
    const part = n ? w.parts[n - 1] : { model: w.base, x: 0, z: 0, turn: 0, big: w.big, y: 0 }, m = shelf.get(specOf(part.model)); if (!m) return; const def = defOf(part.model), { up, wiggle, give, far = NONE } = w.put.get(n), [x, y, z] = w.at || NONE, crowd = this.terrain.crowd(part.model, w.home, m, def), flat = this.root.visible ? 1 - 0.9 * w.flat : 0;
    O.compose(P.set(w.x + x + far[0], this.top(w.x, w.z) + y + far[1], w.z + z + far[2]), Q.setFromEuler(E.set(0, w.turn + w.twist, 0)), S.set(1 + w.squash * 0.4, Math.max(1e-4, flat * (1 - w.squash)), 1 + w.squash * 0.4)); M.compose(P.set(part.x, part.y + up, part.z), Q.setFromEuler(E.set(0, part.turn + wiggle, 0)), S.set(part.big * (1 + give * 0.5), part.big * (1 - give), part.big * (1 + give * 0.5))); crowd.put(`crew${w.id}:${n}`, O.multiply(M), sceneryNamed(part.model) && def.tint ? this.clay(w, n) : null); this.stage.dirty = true;
  }
  place(w) { for (const n of w.put.keys()) this.show(w, n); }
  // The clay of the level, fresher than the slab, and never quite the same from one lump to the next.
  clay(w, n) { const t = this.terrain.theme; if (this.wears !== t) { this.wears = t; const { pale, cream } = tones(t); this.fresh = pale.clone().lerp(cream, 0.14); } return this.fresh.clone().multiplyScalar(1.02 + 0.12 * hash(w.id, n, 7)).getHex(); }
  unshow(w, n) { this.terrain.crowds.get(this.terrain.crowdKey(n ? w.parts[n - 1].model : w.base, w.home))?.take(`crew${w.id}:${n}`); this.stage.dirty = true; }
  takeOff(w, n) { this.unshow(w, n); w.put.delete(n); }
  strip(w) { for (const n of w.put.keys()) this.unshow(w, n); w.put.clear(); }
  // What stands on the map is drawn in strips, and what is carried goes from one to another.
  rehome(w) { for (const n of w.put.keys()) this.unshow(w, n); w.home = w.x; this.place(w); }
  drop(w) { this.strip(w); if (w.clay) this.terrain.slab.mark(w, 0); this.works.delete(w.id); }
  // Somebody the hero can only sense may be inside the clay a piece stands on. They come first: it is pressed flat while they are there.
  duck() {
    const all = this.others(); for (const w of this.works.values()) if (w.put.size && w.job?.kind !== 'move') { const to = all.some((o) => Math.hypot(o.x - w.x, o.y - w.z) < w.r + 0.6 || (o.y < w.z && w.z - o.y < w.r + 1.3 && Math.abs(o.x - w.x) < w.r + 0.3)) ? 1 : 0; if (w.flat !== to) { w.flat += Math.max(-0.34, Math.min(0.34, to - w.flat)); if (Math.abs(w.flat - to) < 0.03) w.flat = to; this.place(w); } }
    if (!all.length && !this.low.size) return; const low = new Map(); for (const o of all) for (const r of this.roads.values()) if (!r.job && !r.sink) r.steps.forEach((q, i) => { if (q[3] && r.put.has(i) && Math.hypot(o.x - q[0], o.y - q[1]) < 1.5) low.set(`${r.id}:${i}`, [r, i]); });
    for (const [k, [r, i]] of this.low) if (!low.has(k) && r.put.has(i) && !r.job && !r.sink && this.roads.get(r.id) === r) this.step(r, i); for (const [k, [r, i]] of low) if (!this.low.has(k) || !r.put.get(i)[1]) this.step(r, i, 0, 0.9); this.low = low;
  }
}
