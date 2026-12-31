// The dungeon floor, walls, furniture and the things lying about.
import * as THREE from 'three';
import { COLS, ROWS } from '../protocol.js';
import { COPIES, joined } from '../models/form/wall.js';
import { DOWN, PIT } from '../models/form/way.js';
import { decorNamed, terrainFor } from '../models/registry.js';
import { TRAP } from '../game/state.js';
import { heal, worn } from '../models/bodies/dented.js';
import { LAIN } from '../models/bodies/laid.js';
import * as shelf from '../models/shelf.js';
import { clayColor } from '../models/palette.js';
import { tint } from './tint.js';
import { takesWords } from '../game/carvings.js';
import { inscribe } from './inscribe.js';
import { wipe } from './plaque.js';
import { flow, flowing, run } from './liquid.js';
import { COURSE, SOUTH, blank, courseOf, heightAt, leftOf, lowAt, nearOf, sunkOf } from './dig.js';
import { Memory, MOST, liquid as runs } from './memory.js';
import { roomTrims } from './rooms.js';
import { Crew } from './crew.js';
import { Slab, hang } from './slab.js';
import { BURIED, STIRS, TAKES, delay, rise, shoving, stir, takeAt } from './stir.js';
import { rollBy, seat } from './boulder.js';
import { toolOf } from './sculptor.js';
import { builtOf, decorFor, hash, markFor, roofFor, themeFor } from './themes.js';
import { Pictures, elsewhere, soak, useTool, wear, worked } from './worked.js';

// How each of NetHack's passing symbols is shown: which model, and which way it is turned.
const Q8 = Math.PI / 4;
function effect(t) {
  const s = t.sym, at = (name, turn = 0, more) => ({ spec: { kind: 'effect', name, color: t.color }, turn, ...more });
  if (s === 'S_vbeam') return at('beam'); if (s === 'S_hbeam') return at('beam', Math.PI / 2); if (s === 'S_lslant') return at('beam', Q8, { long: 1.42 }); if (s === 'S_rslant') return at('beam', -Q8, { long: 1.42 });
  if (s === 'S_digbeam') return at('dust'); if (s === 'S_flashbeam') return at('flash'); if (/boom/.test(s)) return { spec: { kind: 'object', name: 'boomerang', cls: 'weapon', color: 3 }, turn: /left/.test(s) ? 0 : 2.4, lift: 0.45 };
  if (/^S_ss/.test(s)) return at('spark', +s.at(-1) * 0.4); if (s === 'S_goodpos') return at('spot'); if (s === 'S_expl_mc') return at('burst'); if (/expl/.test(s)) return at('blast', s.charCodeAt(7) + s.charCodeAt(8));
  // Parts of a swallower go round from the top left, row by row, leaving out the hero in the middle.
  if (t.part !== undefined) { const i = t.part < 4 ? t.part : t.part + 1, dx = (i % 3) - 1, dy = Math.floor(i / 3) - 1; return at('gullet', Math.atan2(-dx, -dy), { long: 1, wide: dx && dy ? 1.25 : 1 }); }
  return at('cloud', 1);
}
// Each part of the dungeon has clay of its own (themes.js): what a tile's own colour is multiplied by to get the theme's.
const base = (want, have) => { const a = new THREE.Color(want), b = new THREE.Color(have); return [a.r / b.r, a.g / b.g, a.b / b.b]; }, PLAIN = [1, 1, 1], SOOT = new THREE.Color(0x2a1c18), WHITE = new THREE.Color(0xffffff);
// Seen from above, walls and hallways are lighter than the clay they are set in, so that they stand out from it.
const OUTSIDE = { walls: [1.22, 1.18, 1.12], halls: [1.4, 1.38, 1.42] }, D = new THREE.Color();      // how much lighter walls are from above
const lit = (c, by) => c.map((v, i) => v * by[i]), colours = (t, inside) => { const walls = base(t.wall, 0x8f82b0), halls = base(new THREE.Color(t.wall).lerp(new THREE.Color(0x84788c), 0.45), 0x84788c); return { walls: inside ? walls : lit(walls, OUTSIDE.walls), floors: base(t.floor, 0xd6b48c), halls: inside ? halls : lit(halls, OUTSIDE.halls) }; };
// How high the top of the furniture is: whoever or whatever is on that square is on top of it, not inside it.
const TOP = { S_altar: 0.5, S_throne: 0.41, S_sink: 0.44, S_fountain: 0.26, S_grave: 0.08, S_vodbridge: 0.05, S_hodbridge: 0.05, S_upstair: 0.42, S_brupstair: 0.42 };
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), V = new THREE.Vector3(), E = new THREE.Euler(), C = new THREE.Color();

// The map is drawn in strips this many squares wide, so that what is out of sight costs nothing.
const STRIP = 10, strip = (x) => Math.floor(x / STRIP);

// Every square of a strip that shows one kind of tile, drawn in one go.
class Tiles {
  constructor(ground, mesh, most = STRIP * ROWS, liquid = null, sort = 'plain') {
    if (liquid) flowing(mesh.material, liquid); this.ground = ground; this.most = most;
    this.mesh = new THREE.InstancedMesh(mesh.geometry, liquid ? mesh.material : elsewhere(mesh.material, sort, ground.u), most); this.mesh.count = 0;
    this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.slots = new Map(); this.squares = [];
    if (liquid && liquid !== 'cloud') this.mesh.castShadow = false; ground.group.add(this.mesh);
  }
  put(sq, matrix, color) {
    let i = this.slots.get(sq); if (i === undefined) { if (this.mesh.count >= this.most) return; if (!this.mesh.count) this.mesh.visible = true; i = this.mesh.count++; this.slots.set(sq, i); this.squares[i] = sq; }
    this.mesh.setMatrixAt(i, matrix); if (this.ground.sag) this.mesh.instanceMatrix.array[i * 16 + 13] -= this.ground.sag * hang(matrix.elements[12]); this.mesh.setColorAt(i, color); this.mesh.instanceMatrix.needsUpdate = this.mesh.instanceColor.needsUpdate = true;
  }
  take(sq) {
    const i = this.slots.get(sq); if (i === undefined) return;
    const last = --this.mesh.count, moved = this.squares[last];
    if (i !== last) { this.mesh.getMatrixAt(last, M); this.mesh.setMatrixAt(i, M); this.mesh.getColorAt(last, C); this.mesh.setColorAt(i, C); this.squares[i] = moved; this.slots.set(moved, i); }
    this.slots.delete(sq); this.mesh.instanceMatrix.needsUpdate = this.mesh.instanceColor.needsUpdate = true;
  }
  empty() { this.mesh.count = 0; this.slots.clear(); this.squares.length = 0; }
  bend(by) { const a = this.mesh.instanceMatrix.array; for (let i = 0; i < this.mesh.count; i++) a[i * 16 + 13] += by * hang(a[i * 16 + 12]); this.mesh.instanceMatrix.needsUpdate = true; }
}

// Which version of a flame shows. Each copy goes its own way, so that two torches never flicker together.
const swap = { uTake: { value: 0 } };
function takes(material, n) {
  if (material.userData.take !== undefined) return; material.userData.take = n; const compile = material.onBeforeCompile, key = material.customProgramCacheKey;
  material.onBeforeCompile = (s, r) => { compile(s, r); s.uniforms.uTake = swap.uTake; s.vertexShader = s.vertexShader.replace('void main() {', `uniform float uTake;\nvoid main() {`).replace('#include <project_vertex>', `#ifdef USE_INSTANCING
{ float me = floor(clayHash(vec3(instanceMatrix[3].xz, 1.0)) * 31.0), t = uTake + me, now = floor(clayHash(vec3(t, me, 2.0)) * ${TAKES - 1}.0) + t; if (abs(mod(now, ${TAKES}.0) - ${n}.0) > 0.5) transformed = vec3(0.0); }
#endif\n#include <project_vertex>`); };
  material.customProgramCacheKey = () => `${key.call(material)}take${n}`;
}

// Every copy of one piece of decor. Its model may be several pieces of clay, each a different colour.
class Crowd {
  constructor(ground, model, def) {
    this.tint = !!def.tint; this.parts = []; model.updateMatrixWorld(true);
    model.traverse((m) => {
      if (!m.isMesh) return; const n = this.parts.length, t = new Tiles(ground, m, 700); this.parts.push([t, m.matrixWorld.clone()]); if (def.overhead) t.mesh.castShadow = false;      // the lamps of the set hang above it
      if (m.userData.take !== undefined) takes(m.material, m.userData.take);
      if (def.glow?.includes(n) || m.userData.take !== undefined) { const { material: k } = m, own = (k.userData.own ||= k.color.clone()); k.color.copy(own).multiplyScalar(0.3); k.emissive.copy(own).lerp(new THREE.Color(0xff6a10), 0.35); k.emissiveIntensity = 0.8; t.mesh.castShadow = false; }      // a lamp stands right in it, and would bleach it
    });
  }
  put(key, matrix, color) { this.parts.forEach(([t, own], i) => t.put(key, W.multiplyMatrices(matrix, own), color !== null && this.tint && !i ? C.set(color) : C.setRGB(1, 1, 1))); }
  take(key) { for (const [t] of this.parts) t.take(key); }
}
// Everything there is to see of one level: its slab, its tiles and all that is on them, in a group of its own. There are two of these, so that the level
// the hero leaves can still be seen while the next one is made beside it (passage.js). u: what has been done to its clay (worked.js).
class Ground {
  constructor(terrain, u) { this.u = u; this.group = new THREE.Group(); this.tiles = new Map(); this.crowds = new Map(); this.slab = new Slab(terrain); this.group.add(this.slab.root); this.pictures = null; this.sag = 0; terrain.stage.scene.add(this.group); }
  get all() { return [...this.tiles.values(), ...[...this.crowds.values()].flatMap((c) => c.parts.map(([t]) => t))]; }
  // Puts something at a height above the slab as it hangs just now. What is only finished while it hangs goes through here too, or it would be left in the air.
  set(o, y) { o.position.y = y - this.sag * hang(o.position.x); }
  // Held by its ends it hangs through in the middle, by so much, with all that stands on it. Whoever is alive is moved by passage.js.
  bend(much) { const by = this.sag - much; if (!by) return; this.sag = much; this.slab.bend(much); for (const t of this.all) t.bend(by); for (const o of this.group.children) if (!o.isInstancedMesh && o !== this.slab.root && !o.userData.alive) o.position.y += by * hang(o.position.x); }
}
// Where a thing goes while the hero stands on its square, from the middle: beside them, and a little nearer the camera. They turn to it, so
// from there their face and hands can still be seen. What is as tall as they are goes further, and does not hide them.
const ASIDE = { x: 0.26, z: 0.2 }, TALL = { x: 0.32, z: -0.04 }, tall = (t) => t.kind === 'statue' || t.name === 'boulder';
const W = new THREE.Matrix4(), L = new THREE.Matrix4(), R = new THREE.Matrix4(), INNER = 0.74, TRODDEN = /room$|corr$|door$/;

export class Terrain {
  constructor(stage) {
    this.stage = stage; this.squares = new Map(); this.known = new Map(); this.decor = new Map(); this.movers = new Map(); this.due = new Map(); this.aims = new Map(); this.shoved = new Map(); this.held = new Map(); this.memory = new Memory(); this.newly = new Map(); this.rolling = new Map(); this.lies = new Map(); this.push = null; this.stirring = new Map(); this.soaked = false; this.trims = new Map(); this.seeds = new Map(); this.stood = new Set(); this.style = 'main'; this.name = ''; this.spare = this.kept = null; this.keeping = false;
    this.written = () => null;      // what is known to be written on a square (game/carvings.js): main.js says
    this.cell = (x, y) => (x < 0 || x >= COLS ? undefined : this.known.get(y * COLS + x));
    this.at = (x, y) => { const c = this.known.get(y * COLS + x); return !c || c.terrain.unknown || x < 0 || x >= COLS ? null : { sym: c.terrain.sym, thing: c.thing }; };
    this.tall = false; this.up = 1; this.near = SOUTH; this.round = false;      // round: the camera is not where it is as a rule, so other walls than those south of a floor are in the way
    this.perched = new Set(); this.use(new Ground(this, worked)); this.crew = new Crew(this); this.dressUp(); stage.onPose.push((t) => { this.goRound(); flow.time.value = (stage.calm ? 0.3 : 1) * t; flow.glow.value = 0.35 + 0.65 * stage.dark; this.cull(); this.move(t); this.makeRoom(); this.turnFlats(); this.live(t); this.crew.pose(t); this.slab.pose(); }); stage.onView.push((first) => { this.tall = first; this.up = first ? 0 : 1; this.dressUp(); this.hang(); }); stage.onDeep.push((up) => this.grow(up));
  }

  use(ground) { this.ground = ground; this.scene = ground.group; this.tiles = ground.tiles; this.crowds = ground.crowds; this.slab = ground.slab; this.slab.facing(this.near); if (this.crew) this.slab.root.add(this.crew.root); ground.group.visible = true; }

  // The hero is about to go to `place`. If that is to be shown (`keeping`), the level they are on stays as it is now, and the next is made beside it.
  // Returns what is kept: its Ground, the squares of it, its fires, the dark around it, and where the camera was. Whoever was there is for actors.js to add.
  leave(place) {
    const s = this.stage; if (!this.keeping || place == null || place === this.memory.place || !this.known.size) return null; this.keeping = false; this.drop();
    this.hurry(); const reach = s.reach; s.reach = COLS; this.slab.pose(); this.cull(); this.picture(); s.reach = reach;
    this.kept = { ground: this.ground, squares: this.squares, fires: s.fires, night: s.scene.fog?.color.clone(), at: s.at.clone(), actors: [], hero: null }; this.crew.forget(); this.use(this.spare || new Ground(this, wear())); this.spare = null;
    this.squares = new Map(); this.decor = new Map(); this.movers = new Map(); s.fires = new Map(); useTool(toolOf(), this.ground.u); return this.kept;
  }
  // It is out of sight.
  drop() {
    const k = this.kept; if (!k) return; this.kept = null; const g = this.spare = k.ground; g.bend(0); for (const sq of k.squares.values()) for (const o of sq.props) this.scrap(o); for (const a of k.actors) a.away(); for (const t of g.all) t.empty(); g.group.position.set(0, 0, 0); g.group.visible = false;
  }
  // Nothing is still on its way: all of it is as it is going to be.
  hurry() {
    for (const r of this.rolling.values()) r.at = -99; this.trundle(); const up = [...this.newly.keys()], shaken = [...this.stirring.keys()]; this.newly.clear(); this.stirring.clear(); for (const sq of up) this.heave(sq); for (const sq of shaken) this.heave(sq, true); this.slab.fresh = this.slab.touched = true; this.crew.hurry();
  }
  // What the clay remembers. Says whether it had to be drawn again.
  picture() { return !!this.stage.renderer && (this.ground.pictures ||= new Pictures(this.stage.renderer, MOST, this.ground.u)).draw(this.memory); }

  // Go somewhere else: `style` is the kind of wall NetHack draws there, `name` what the status line calls the level.
  enter(style, name = this.name) { if (style === this.style && name === this.name) return; this.style = style; this.name = name; this.dressUp(); }
  dressUp() {
    const t = themeFor(this.style, this.name), tool = toolOf(), key = JSON.stringify(t) + this.tall + tool; if (key === this.wearing) return; this.wearing = key; this.stage.stale = true; this.theme = t; useTool(tool, this.ground.u); this.colours = colours(t, this.tall); this.stage.setting(t); this.slab.reset(); this.crew.reset(); this.rolling.clear(); this.push = null;
    for (const sq of [...this.squares.keys()]) this.clear(sq); this.strip(); for (const cell of this.known.values()) { this.draw(cell); this.dress(cell.x, cell.y); }
  }

  // Traps that have been found, and fountains, keep moving a little. What they do goes by the clock and the square alone. What `runs` keeps time with the liquids.
  move(t) {
    this.now = t; for (const [sq, m] of this.movers) { const go = m.at === null ? 0 : (t - m.at) / 0.9; if (go >= 1) m.at = null; m.def.move(m.part, m.def.runs ? flow.time.value : (this.stage.calm ? 0.4 : 1) * t + (sq % 17) * 0.7, go > 0 && go < 1 ? go : 0); }
  }
  // What only shows: squares that come up, decor that was stirred, flames, and what the clay remembers.
  live(t) {
    this.now = t; swap.uTake.value = takeAt(Math.round(t * 12), this.stage.calm ? 9 : 2) % 997;
    if (this.soaked) { this.soaked = false; soak([...this.known.values()].filter((c) => runs(c.terrain.sym)).map((c) => ({ x: c.x, y: c.y, sym: c.terrain.sym })), this.ground.u); }
    if (this.recheck) { this.recheck = false; this.trim(); }
    if (this.picture()) this.stage.dirty = true;
    this.trundle();
    const me = this.stage.goal;
    for (const [sq, was] of this.newly) { let at = was; if (at === null) this.newly.set(sq, at = t + delay(Math.hypot((sq % COLS) - me.x, Math.floor(sq / COLS) - me.z))); if (!rise(t - at, false)) this.newly.delete(sq); this.heave(sq); }
    for (const [sq, s] of this.stirring) { const list = this.decor.get(sq)?.put || []; if (!list.some((d) => stir(d.model, s.how, t - s.at, s.luck))) this.stirring.delete(sq); this.heave(sq, true); }
  }
  // A boulder went from one square to the next. It turns over as it goes, and keeps lying the way it came to lie. `fresh`: nothing had been dug where it goes.
  // One that has fallen behind goes on from the last square, as creatures do (actors.js), or it would roll through whoever pushes it.
  roll(from, to, fresh) {
    const a = from.y * COLS + from.x, sq = to.y * COLS + to.x, on = this.rolling.get(a), was = on && Math.hypot(on.now.x - from.x, on.now.y - from.y) < 0.7 ? on : null, start = was ? was.now : { x: from.x, y: from.y }, lay = was?.lay || this.lies.get(a) || seat.yaw(this.yawOf(from.x, from.y)); this.rolling.delete(a); this.lies.delete(a);
    if (on && !on.done && !was) this.memory.roll(on.from, on.to, on.groove);      // it had not been seen to get here, but its groove goes all the way
    const dx = to.x - start.x, dy = to.y - start.y; this.lies.set(sq, rollBy(lay, dx, dy)); this.brush(to.x, to.y, 'shake', 2); if (this.stage.calm) { this.memory.roll(from, to); return; }
    if (this.push) { const { sq: b } = this.push; if (this.slab.to[b]) this.slab.open[b] = Math.max(0.88, this.slab.open[b]); this.slab.shove(null); this.push = null; }
    const r = { from: start, to, dx, dy, first: lay, lay, now: start, at: (this.now || 0) - 1 / 24, groove: null }; this.rolling.set(sq, r); if (fresh || (dx && dy)) this.push = r; r.sq = sq; r.p = 0; if (this.newly.delete(sq)) this.heave(sq);
  }
  yawOf(x, y) { return (hash(x, y, 8) - 0.5) * 4.8; }
  // Every boulder that is on its way, where it is by now.
  trundle() {
    for (const [sq, r] of this.rolling) {
      const s = shoving(this.now - r.at), shoves = this.push === r; r.p = s ? s.p : 1; r.now = { x: r.from.x + r.dx * r.p, y: r.from.y + r.dy * r.p }; r.lay = rollBy(r.first, r.dx * r.p, r.dy * r.p); this.stage.dirty = true;
      for (const o of this.squares.get(sq)?.props || []) if (o.userData.boulder) { const { x, y, z } = seat(o, r.lay); o.position.set(r.now.x + x, o.userData.rest - o.userData.seated + y, r.now.y + z); }
      if (!r.done) r.groove = this.memory.roll(r.from, r.now, r.groove); r.done = r.p === 1;
      if (shoves) { if (s) this.slab.shove({ x: r.from.x + (r.now.x - r.from.x) * s.tail, y: r.from.y + (r.now.y - r.from.y) * s.tail }, r.now, r.to, s.open, s.heap); else { this.slab.shove(null); this.push = null; } }
      if (!s || (r.done && !shoves)) { this.rolling.delete(sq); if (this.shoved.has(sq)) this.shove(sq); }
    }
  }
  // On the way into the hero's head (view/dive.js) what was cut low, so that one could see over it, comes up to its full height, all walls take the colour they have from inside, and the roof comes down.
  // up: how far that is, from 0, where it looks as it did from above, to 1.
  grow(up) {
    if (!this.tall || up === this.up) return; this.up = up; this.hang(); const { x, z } = this.stage.at, near = 18;
    for (const sq of this.squares.keys()) if (this.raised(sq) && Math.abs((sq % COLS) - x) < near && Math.abs(Math.floor(sq / COLS) - z) < near) this.heave(sq);
  }
  hang() { for (const [key, c] of this.crowds) if (key.startsWith('roof')) for (const [t] of c.parts) { t.mesh.position.y = 1.5 * (1 - this.up); t.mesh.castShadow = false; } }
  // The camera has gone round the hero: what is in front of a floor now sinks into the slab, and what no longer is comes up again.
  goRound() {
    const round = !this.tall && Math.abs(Math.sin(this.stage.angle / 2)) > 1e-3, was = this.round; if (!round && !was) return; const near = round ? nearOf(this.stage.angle) : SOUTH; if (round === was && near.every((v, i) => Math.abs(v - this.near[i]) < 0.004)) return;
    this.near = near; this.round = round; this.stage.dirty = true; this.slab.facing(near); for (const [sq, c] of this.known) if (!blank(c.terrain) && this.raised(sq)) { if (round !== was) { this.draw(c); this.dress(sq % COLS, Math.floor(sq / COLS)); } this.heave(sq); }
    if (this.perched.size) for (const sq of this.perched) this.perch(sq);
  }
  growing(sq) {
    if (this.round) { if (!this.raised(sq)) return null; const x = sq % COLS, y = Math.floor(sq / COLS), sunk = sunkOf(x, y, this.cell, this.near); return sunk ? { y: 0, tall: 1 - sunk * (1 - leftOf(x, y, this.cell)), wide: 1, sunk } : null; }
    if (!this.tall || this.up === 1 || !this.raised(sq)) return null; const x = sq % COLS, y = Math.floor(sq / COLS), low = lowAt(x, y, this.cell) ? (courseOf(x, y, this.cell) ? 0.55 : 0.33) : 1; return { y: 0, tall: low + (1 - low) * this.up, wide: 1 };
  }
  // Its colour, on the way from what it is from above.
  tinted(one) { if (!one.form || !this.tall || this.up === 1) return one.color; const by = OUTSIDE[one.form], k = 1 - this.up; return D.setRGB(one.color.r * (1 + (by[0] - 1) * k), one.color.g * (1 + (by[1] - 1) * k), one.color.b * (1 + (by[2] - 1) * k)); }
  // How a square that is on its way up stands just now, or null.
  rising(sq, wall) { const at = this.newly.get(sq); return at === undefined ? null : rise(at === null ? -1 : this.now - at, wall); }
  // How far below or above its place the floor of a square is, for whoever stands there.
  lift(x, y) { return this.newly.size ? this.rising(y * COLS + x, false)?.y || 0 : 0; }
  // Puts all that is on a square where it belongs at this moment.
  heave(sq, decor = false) {
    this.stage.dirty = true; const have = this.squares.get(sq), wall = this.raised(sq);
    if (!decor && have) { const r = this.rising(sq, wall) || this.growing(sq), up = this.rising(sq, false)?.y || 0; for (const one of have.laid) this.tiles.get(one.key)?.put(one.slot, this.lifted(one.own, r, one.up), this.tinted(one)); for (const o of have.props) this.ground.set(o, o.userData.rest + up); }
    for (const d of this.decor.get(sq)?.put || []) this.crowds.get(d.crowd)?.put(d.key, this.leant(d, sq, wall), d.color);
  }
  raised(sq) { const c = this.known.get(sq); return !!c && !!terrainFor(c.terrain.sym).raised; }
  lifted(own, r, course = 0) { return r ? L.makeTranslation(0, r.y + course * (r.tall - 1), 0).multiply(own).multiply(R.makeScale(r.wide, r.tall, r.wide)) : own; }
  // Decor goes along with what it stands on or hangs from, and gives when it is stirred. A roof comes down to meet the walls.
  leant(d, sq, wall) {
    const r = this.rising(sq, wall) || (d.over ? null : this.growing(sq)), s = this.stirring.get(sq), g = s && stir(d.model, s.how, this.now - s.at, s.luck); if (!r && !g) return d.own;
    L.copy(d.own); if (r) L.premultiply(R.makeTranslation(0, r.y === BURIED ? BURIED : d.over ? 0.6 * (1 - r.tall) - r.y : r.y + (wall ? Math.max(0.7, d.own.elements[13]) * (r.tall - 1) : 0), 0)); if (r?.sunk) L.multiply(R.makeScale(...Array(3).fill(Math.max(1e-3, 1 - 1.6 * r.sunk))));      // nothing hangs on a wall that is out of the way
    if (g) L.multiply(R.makeTranslation(0, g.at + g.up, 0)).multiply(R.makeRotationFromEuler(E.set(g.x, 0, g.z))).multiply(R.makeScale(1 / Math.sqrt(g.tall), g.tall, 1 / Math.sqrt(g.tall))).multiply(R.makeTranslation(0, -g.at, 0)); return L;
  }
  // Somebody went by, or the ground shook: decor within reach of it that can give does.
  brush(x, y, how = 'pass', reach = 1) {
    if (this.stage.calm) return; const n = Math.ceil(reach);
    for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const far = Math.hypot(i, j), sq = (y + j) * COLS + x + i; if (far > reach + 0.5 || this.stirring.has(sq) || !this.decor.get(sq)?.put.some((d) => STIRS[d.model]?.[how])) continue; this.stirring.set(sq, { how, at: (this.now || 0) + (how === 'shake' ? far * 0.05 : 0), luck: hash(x + i, y + j, Math.floor((this.now || 0) * 3) + 40) }); }
  }
  // Whether the clay of a square takes a mark: if it is a floor, and hallways and rooms are.
  takes(x, y) { return TRODDEN.test(this.known.get(Math.round(y) * COLS + Math.round(x))?.terrain.sym || ''); }
  // Something that was thrown comes down in the middle of a square. The hollow has the shape of the thing, as it lies there (thing()).
  impact(x, y, t) {
    if (!this.takes(x, y)) return; const m = shelf.get({ kind: 'object', name: t.name, cls: t.cls, color: t.color }), b = m && new THREE.Box3().setFromObject(m), half = (a, c) => Math.min(0.42, Math.max(0.07, 0.5 * 0.95 * (c - a) + 0.015));
    this.memory.pit(x, y, (hash(x, y, 8) - 0.5) * 1.2 * (t.name === 'boulder' ? 4 : 1), b ? half(b.min.x, b.max.x) : 0.13, b ? half(b.min.z, b.max.z) : 0.13, t.heft);
  }
  // A keeper was seen among their goods, or a priest at their altar: now the player knows what this room is.
  meet(who, x, y) { const what = who.detected ? null : who.name === 'shopkeeper' ? 'shop' : /^(aligned|high) cleric$/.test(who.name) ? 'temple' : null; if (!what || this.seeds.has(who.key)) return; this.seeds.set(who.key, { what, x, y }); this.recheck = true; }
  trim() {
    const now = roomTrims(this.at, [...this.seeds.values(), ...[...this.known.values()].filter((c) => c.terrain.sym === 'S_throne').map((c) => ({ what: 'throne', x: c.x, y: c.y }))]), was = this.trims; this.trims = now;
    for (const sq of new Set([...was.keys(), ...now.keys()])) if (was.get(sq) !== now.get(sq)) this.dress(sq % COLS, Math.floor(sq / COLS));
  }

  // Something has set foot on this square, or a trap has just come to light there: if there is a trap to be seen, it goes off.
  // One that has only just been found may still be on the sculptor's bench. Then it goes off as soon as it is put down.
  spring(x, y, wait = 0) {
    const sq = y * COLS + x, sym = this.known.get(sq)?.terrain.sym || ''; if (!TRAP.test(sym)) return;
    const at = (this.now || 0) + wait, m = this.movers.get(sq); if (m?.sym === sym) m.at = at; else this.due.set(sq, { at, sym, late: true });
  }

  cull() {
    const reach = this.stage.reach || 14, x = this.stage.at.x, seen = (key) => { const at = +key.slice(key.lastIndexOf('|') + 1) * STRIP; return at + STRIP > x - reach && at < x + reach; };
    for (const [key, t] of this.tiles) t.mesh.visible = t.mesh.count > 0 && seen(key); for (const [key, c] of this.crowds) for (const [t] of c.parts) t.mesh.visible = t.mesh.count > 0 && seen(key);
  }

  // What lies where someone stands is nudged aside so that both can be seen, and slides back when they go.
  makeRoom() {
    for (const sq of this.stood) if (!this.shoved.has(sq)) this.shoved.set(sq, 0);
    for (const [sq, was] of this.shoved) { const to = this.shared(sq) ? 1 : 0, now = was + Math.max(-0.35, Math.min(0.35, to - was)); if (now) this.shoved.set(sq, now); else this.shoved.delete(sq); if (now !== was) this.shove(sq); }
  }
  shove(sq) { const by = this.shoved.get(sq) || 0; for (const { o, x, z, to } of this.squares.get(sq)?.lying || []) { o.position.x = x + to.x * by; o.position.z = z + to.z * by; this.stage.dirty = true; } }
  // Whether what lies on a square has someone next to it. Whoever dies there stays until they are down.
  shared(sq) { return this.stood.has(sq) || (this.held.has(sq) && !this.hidden(sq)); }
  // While someone (`by`) dies on a square, what they leave there is kept out of sight: a corpse is not to be seen next to the body it was.
  // What was there before them, next to them all along, stays.
  hold(x, y, by) { const sq = y * COLS + x; this.held.set(sq, by); this.unveil(sq); }
  release(x, y, by) { const sq = y * COLS + x; if (this.held.get(sq) !== by) return; this.held.delete(sq); this.unveil(sq); }      // someone else may have died there since
  hidden(sq) { return this.held.has(sq) && !this.squares.get(sq)?.stood; }
  unveil(sq) { for (const o of this.squares.get(sq)?.loose || []) o.visible = !this.hidden(sq); this.stage.dirty = true; }
  // The corpse that whoever dies on this square leaves: { big, made }, how big it is and whether it can be shown yet, or null if there is none.
  remains(x, y) { const sq = y * COLS + x, t = this.known.get(sq)?.thing; return t?.kind === 'corpse' && this.hidden(sq) ? { big: LAIN[t.size] ?? 1, made: !!this.squares.get(sq)?.loose.length } : null; }
  // Who died here, for their corpse to lie as they fell and with their dents, now or as soon as it shows. A corpse they stood on is not theirs.
  fell(who, x, y, turn, cast) { const sq = y * COLS + x, c = this.known.get(sq), body = c?.thing?.kind === 'corpse'; if (body && this.squares.get(sq)?.stood) { this.memory.hurt.delete(who.key); return; } this.memory.fell(who.key, sq, body ? c.thing.name : who.name, turn, cast); if (body) this.recut(sq); }
  // What lies under whoever stands here, and which way it was nudged, if it is something to look at.
  under(x, y) { const sq = y * COLS + x, c = this.known.get(sq), thing = this.shared(sq) && c && (c.thing?.kind === 'effect' ? c.under : c.thing); return thing && ['object', 'corpse', 'statue'].includes(thing.kind) ? { thing, to: this.aside(x, y, thing) } : null; }

  // How what lies there is lying: how high, which way it is turned, how big it is, and how far it has been nudged aside so far (0 to 1). `body`: whose corpse it is, if they fell here.
  rest(x, y, t) { const body = this.bodyOf(y * COLS + x, t); return { body, floor: this.inPit(x, y) ? PIT : Math.max(this.bed(x, y), this.clay(x, y)), turn: body?.turn ?? (hash(x, y, 8) - 0.5) * 1.2, size: t?.kind === 'corpse' ? LAIN[t.size] ?? 1 : 0.95, by: this.shoved.get(y * COLS + x) || 0, to: this.aside(x, y, t) }; }

  // `place` is the level that comes next: the clay remembers each of them.
  reset(place = null) { this.stage.stale = true; this.memory.enter(place); this.newly.clear(); this.rolling.clear(); this.lies.clear(); this.push = null; this.stirring.clear(); this.seeds.clear(); this.trims.clear(); this.perched.clear(); this.slab.reset(); this.crew.reset(); this.soaked = true; this.known.clear(); this.shoved.clear(); this.held.clear(); this.stood.clear(); this.aims.clear(); this.frame(); for (const sq of [...this.squares.keys()]) this.clear(sq); this.due.clear(); this.strip(); }
  strip() { for (const sq of [...this.decor.keys()]) this.undress(sq); }
  undress(sq) { const d = this.decor.get(sq); if (!d) return; for (const { crowd, key } of d.put) this.crowds.get(crowd)?.take(key); this.decor.delete(sq); this.stage.fires.delete(sq); }
  // What stood on a wall stands on its upper block. Where there is a roof over the hero it rests on the walls, so nothing stands there.
  raise(list, x, y) { const up = this.course(x, y), high = list.filter((d) => d.y <= 0.5 || !this.tall || !this.theme.roof).map((d) => (d.y > 0.5 ? { ...d, y: d.y + up } : d)); return this.tall ? high.concat(roofFor(x, y, this.at, this.theme)) : high; }
  // Letters and marks are flat: from inside, they turn to whoever is looking.
  turnFlats() { const { x, z } = this.stage.at, { angle } = this.stage; if (!this.tall) { if (!angle && !this.turned) return; this.turned = angle; for (const sq of this.squares.values()) for (const o of sq.props) if (o.userData.facesCamera) o.rotation.y = angle; return; } this.turned = null; for (const sq of this.squares.values()) for (const o of sq.props) if (o.userData.facesCamera) o.rotation.y = Math.atan2(x - o.position.x, z - o.position.z); }
  // Whether something on a square, or the clay it is in, is in the way of a look that passes over it at this height.
  stops(x, y, h) { const c = this.known.get(y * COLS + x); if (!c || c.terrain.unknown) return false; const s = c.terrain.sym; return s === 'S_stone' || terrainFor(s).raised || /cdoor$|tree|bars|cdbridge$/.test(s) ? h < 2 : (c.thing && h < (c.thing.name === 'boulder' || c.thing.kind === 'statue' ? 0.8 : 0.3)) || h < (TOP[s] || 0); }
  // Whoever goes round to the other side finds something on the walls there too. No lamps: a floor is as light as it was.
  adorned(x, y) { const trim = this.trims.get(y * COLS + x), list = decorFor(x, y, this.at, this.theme, trim); return this.round && !list.length && lowAt(x, y, this.cell) ? decorFor(x, y, this.at, this.theme, trim, 1).filter((d) => !/torch|lantern/.test(d.model)) : list; }
  // Puts up the decor themes.js asks for on this square, if that has changed.
  dress(x, y) {
    const sq = y * COLS + x, list = this.raise(this.adorned(x, y), x, y), sig = list.length ? JSON.stringify(list) : ''; if ((this.decor.get(sq)?.sig || '') === sig) return;
    this.undress(sq); this.stage.dirty = true; if (!list.length) return; const have = { sig, put: [] }; this.decor.set(sq, have);
    const fires = list.filter((d) => d.light).map((d) => ({ x: d.x + Math.sin(d.turn) * 0.3, y: d.y + 0.75, z: d.z + Math.cos(d.turn) * 0.3, power: d.light })); if (fires.length) this.stage.fires.set(sq, fires);
    list.forEach((d, i) => {
      const key = `${sq}:${i}`, crowd = `${d.model}|${strip(x)}`, made = (model) => {
        if (!this.crowds.has(crowd)) { this.crowds.set(crowd, new Crowd(this.ground, model, decorNamed(d.model))); this.hang(); } if (this.decor.get(sq) !== have) return;
        const one = { crowd, key, model: d.model, color: d.color, over: /^roof/.test(d.model), own: new THREE.Matrix4().compose(P.set(d.x, d.y, d.z), Q.setFromEuler(E.set(0, d.turn, 0)), V.set(1, d.tall, 1)) };
        have.put.push(one); this.crowds.get(crowd).put(key, this.leant(one, sq, this.raised(sq)), d.color); this.stage.dirty = true;
      }, m = shelf.get({ kind: 'decor', name: d.model }, made); if (m) made(m);
    });
  }
  // Where the copies of one model near x are kept, and what that is called. For what is built on the clay (crew.js).
  crowdKey(name, x) { return `built ${name}|${strip(Math.round(x))}`; }
  crowd(name, x, model, def) { const key = this.crowdKey(name, x); if (!this.crowds.has(key)) { const c = new Crowd(this.ground, model, def); for (const [t] of c.parts) t.mesh.userData.rides = true; this.crowds.set(key, c); } return this.crowds.get(key); }
  clear(sq) {
    const have = this.squares.get(sq); if (!have) return;
    for (const [t, slot] of have.tiles) this.tiles.get(t)?.take(slot);
    for (const o of have.props) this.scrap(o);
    const m = this.movers.get(sq); if (m && m.at !== null) this.due.set(sq, { at: m.at, sym: m.sym });      // drawn again half way through: carry on
    this.squares.delete(sq); this.perched.delete(sq); this.movers.delete(sq); this.stage.fires.delete(`lava${sq}`);
  }

  scrap(o) { o.removeFromParent(); if (o.userData.plaque) wipe(o); if (o.userData.dented) heal(o); }

  // A pale frame round each square that will do, while the player aims. Drawn like the cursor, not like clay: it is not a thing.
  frame() {
    if (!this.frames) { if (!this.aims.size) return; this.frames = new THREE.InstancedMesh(new THREE.RingGeometry(0.56, 0.62, 4, 1, Math.PI / 4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x9fe3ff, transparent: true, opacity: 0.85, depthWrite: false }), COLS * ROWS); this.frames.frustumCulled = false; this.stage.scene.add(this.frames); }
    let n = 0; for (const { x, y } of this.aims.values()) this.frames.setMatrixAt(n++, M.makeTranslation(x, 0.05 + this.clay(x, y), y)); this.frames.count = n; this.frames.visible = n > 0; this.frames.instanceMatrix.needsUpdate = true; this.stage.dirty = true;
  }

  // `fly` is { dx, dy } while an object is in the air, and `landed` when it has just come down.
  set(cell, fly = null, landed = null) {
    const sq = cell.y * COLS + cell.x, old = this.known.get(sq), was = old?.terrain; this.known.set(sq, { ...cell }); this.happened(cell, old);
    if (blank(was) && !blank(cell.terrain) && !this.stage.calm && !this.rolling.has(sq)) this.newly.set(sq, null); if (cell.stood) this.stood.add(sq); else this.stood.delete(sq); if (cell.aim ? !this.aims.has(sq) : this.aims.delete(sq)) { if (cell.aim) this.aims.set(sq, cell); this.frame(); } if (cell.terrain.style) this.enter(cell.terrain.style); this.draw(cell, fly); if (this.rolling.size) this.trundle(); if (landed) this.impact(cell.x, cell.y, cell.thing); if (was && !was.unknown && was.sym !== cell.terrain.sym) this.spring(cell.x, cell.y, 0.1);
    for (const [i, j] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const next = this.cell(cell.x + i, cell.y + j); if (next && this.raised((cell.y + j) * COLS + cell.x + i)) this.draw(next); }      // a wall may need to duck, or stand up again, and goes on into the one beside it
    this.slab.touch(); this.crew.touch(); for (const sq of this.perched) this.perch(sq);
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (this.known.has((cell.y + j) * COLS + cell.x + i)) this.dress(cell.x + i, cell.y + j);
  }
  // What a change of one square says has happened there, for the clay to remember.
  happened({ x, y, terrain, thing }, old) {
    if (terrain.sym !== old?.terrain.sym) { this.recheck = true; if (runs(terrain.sym) || runs(old?.terrain.sym)) this.soaked = true; }
    // A boulder that is gone from one square and there on the next was rolled. The two may be told in either order.
    const rock = (t) => t?.name === 'boulder' && t.kind === 'object', is = rock(thing), was = rock(old?.thing), now = this.now || 0;
    if (is !== was) { const p = this.rolled; if (p && p.is !== is && p.at === now && Math.max(Math.abs(p.x - x), Math.abs(p.y - y)) === 1) { this.rolled = null; const a = { x, y, fresh: blank(old?.terrain) }, [from, to] = is ? [p, a] : [a, p]; this.roll({ x: from.x, y: from.y }, { x: to.x, y: to.y }, to.fresh); } else this.rolled = { x, y, is, at: now, fresh: blank(old?.terrain) }; }
    if (thing?.kind === 'effect' && thing.sym === 'S_expl_mc' && !(this.blew?.x === x && this.blew.y === y && now - this.blew.at < 1)) { this.blew = { x, y, at: now }; C.set(clayColor(thing.color ?? 1)); const fire = [1, 9, 11].includes(thing.color); this.memory.blast(x, y, C.lerp(SOOT, fire ? 0.9 : 0.35).getHex()); this.brush(x, y, 'shake', 3.5); }
  }
  // How high what lies on a square lies: on top of what stands there, across stairs that go down, and at the bottom of a pit. And where it makes room for whoever steps on it: in a pit there is less.
  bed(x, y) { return TOP[this.known.get(y * COLS + x)?.terrain.sym] ?? (this.inPit(x, y) ? PIT : 0); }
  inPit(x, y) { return terrainFor(this.known.get(y * COLS + x)?.terrain.sym || '').hole === 'pit'; }
  aside(x, y, t) { const to = t && tall(t) ? TALL : ASIDE; return this.inPit(x, y) ? { x: to.x * 0.55, z: to.z * 0.55 } : to; }
  // Where a creature's feet go. Things that swim sit down in the water. On some stairs that go down one stands a little lower, but what lies there lies across them. In a pit both are at the bottom.
  height(x, y, swims) { const s = this.known.get(y * COLS + x)?.terrain.sym; return TOP[s] ?? (s && { well: DOWN, pit: PIT }[terrainFor(s).hole]) ?? (swims && /pool|water|lava$/.test(s) ? -0.18 : this.clay(x, y)); }
  // How high the clay is where nothing has been dug, for whatever shows up on top of it. 0 where something has.
  clay(x, y) { return blank(this.cell(x, y)?.terrain) ? Math.max(0, heightAt(x, y, this.cell, this.tall, this.near)) : 0; }
  // What lies on top of the clay goes down with it when something is dug close by.
  perch(sq) { const up = this.clay(sq % COLS, Math.floor(sq / COLS)); for (const o of this.squares.get(sq)?.props || []) { o.userData.rest += up - o.userData.perch; o.position.y += up - o.userData.perch; o.userData.perch = up; } }
  // A wall between the camera and a floor is cut low, so nobody hides behind it.
  low(x, y) { return !this.tall && !this.round && lowAt(x, y, this.cell); }
  // How far up a wall has a second block on it: from inside so that nobody sees over it, and from above so that it stands clear of the clay.
  course(x, y) { return this.tall ? INNER : this.round ? (courseOf(x, y, this.cell) || (lowAt(x, y, this.cell) && !this.cell(x, y)?.stood) ? COURSE : 0) : courseOf(x, y, this.cell); }

  // Which way a wall goes on: into any other wall or door that has been seen beside it. Rock the hero has looked at says nothing, whatever is hidden in it.
  joins(x, y) { const on = (i, j) => { const s = this.cell(x + i, y + j)?.terrain; return !blank(s) && (terrainFor(s.sym).forms === 'walls' || /door$/.test(s.sym)); }; return joined({ E: on(1, 0), S: on(0, 1), W: on(-1, 0), N: on(0, -1) }); }

  // Which way a doorway goes that has lost its door, or some iron bars: NetHack does not say, but the walls beside it do, and other bars, once they have been seen. '' as long as they have not.
  across(x, y) { const on = (i, j) => { const s = this.cell(x + i, y + j)?.terrain; return !blank(s) && (terrainFor(s.sym).forms === 'walls' || s.sym === 'S_bars') ? 1 : 0; }, h = on(1, 0) + on(-1, 0), v = on(0, 1) + on(0, -1); return h === v ? '' : (h > v ? 'h' : 'v') + (this.tall ? 'i' : ''); }
  // How a door, some stairs or what stands in a room is made here (models/form/way.js, fixture.js).
  way(x, y, sym) { const side = (sym === 'S_ndoor' || terrainFor(sym).faces) && this.across(x, y); return `${builtOf(this.theme)}${side ? `/${side}` : ''}`; }

  // Words that are cut into the floor of a square: { on, text }, {} if nobody has read them, or null. The hero covers what they have just written themselves,
  // and NetHack does not say that it is there, so what has been read counts too.
  words({ x, y, terrain }) { const engraved = /engr/.test(terrain.sym); return engraved || takesWords(terrain.sym) ? this.written(x, y) || (engraved ? {} : null) : null; }
  bodyOf(sq, t) { return t?.kind === 'corpse' ? this.memory.body(sq, t.name) : null; }
  recut(sq) { const c = this.known.get(sq); if (c) this.draw(c); }
  // NetHack shows an engraving in place of the floor it is in, and so does not say that this is ice.
  icy(x, y, on) { if (on) return on === 'frost'; let n = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const s = i || j ? this.cell(x + i, y + j)?.terrain.sym : ''; n += s === 'S_ice' ? 1 : /room$|corr$/.test(s || '') ? -1 : 0; } return n > 0; }
  // The tile of a square, for a closer look at it (view/reading.js, view/pile.js), or null while it is being made. cut: the words in it. fixed: copies
  // of what is part of the place, like stairs or an altar, as it stands once it has come up out of the slab.
  tile(x, y) { const have = this.squares.get(y * COLS + x), one = have?.laid.find((l) => !l.up), t = one && this.tiles.get(one.key); return t ? { geometry: t.mesh.geometry, material: t.mesh.material, own: one.own, color: one.color, cut: have.cut, fixed: have.props.filter((o) => o.userData.fixed).map((o) => { const c = o.clone(); c.position.y = o.userData.rest; return c; }) } : null; }

  draw(cell, fly) {
    const { x, y, terrain, thing } = cell, sq = y * COLS + x, cut = this.words(cell), body = this.bodyOf(sq, thing) || this.bodyOf(sq, cell.under), sig = `${body ? `${body.id}!` : ''}${cut ? `${cut.on}:${cut.text}|` : ''}${fly ? `${fly.dx},${fly.dy}` : ''}|${terrain.sym}|${terrain.color}|${thing ? `${thing.kind}:${thing.name}:${thing.color}:${thing.pile}:${thing.part ?? ''}:${thing.tint}` : ''}|${terrain.tint}|${terrain.sym === 'S_ndoor' || terrainFor(terrain.sym).faces ? this.across(x, y) : ''}|${terrainFor(terrain.sym).raised ? `${this.low(x, y)}${this.course(x, y)}${JSON.stringify(this.joins(x, y))}` : ''}`;
    const same = this.squares.get(sq); if (same?.sig === sig) { if (cell.stood) same.stood = true; return; }
    this.clear(sq); this.stage.dirty = true;
    if (blank(terrain)) { if (!thing) return; this.perched.add(sq); }
    const have = { sig, stood: !!cell.stood, tiles: [], laid: [], props: [], lying: [], loose: [], cut }; this.squares.set(sq, have);      // stood: someone has been next to what lies here
    const def = terrainFor(terrain.sym);
    if (terrain.sym !== 'S_stone') {
      if (cut && /engr/.test(terrain.sym) && this.icy(x, y, cut.on)) this.lay(sq, x, y, { sym: 'S_ice', color: 7 }, terrainFor('S_ice'), have);
      else if (def.tile) { this.lay(sq, x, y, terrain, def, have); const up = def.forms === 'walls' && this.course(x, y); if (up) this.lay(sq, x, y, terrain, def, have, { up }); }
      else { this.lay(sq, x, y, { sym: 'S_room', color: 7 }, terrainFor('S_room'), have, { hole: def.hole }); this.stand(sq, sig, { kind: 'terrain', sym: terrain.sym, color: terrain.color, ...(def.way && { form: this.way(x, y, terrain.sym) }) }, x, y, have, { own: terrain.tint }); if (this.tall && /door$/.test(terrain.sym)) this.lay(sq, x, y, { sym: 'S_vwall', color: 7 }, terrainFor('S_vwall'), have, { up: 1.12, high: 0.5, join: { join: 's', turn: /^S_v/.test(terrain.sym) ? 1 : 0 } }); }
    }
    if (thing?.kind === 'effect' && cell.under) this.thing(sq, sig, cell.under, x, y, have);
    if (thing) this.thing(sq, sig, thing, x, y, have, fly);
  }

  // `up` is for a block that is not on the ground: the upper half of a wall, or what is over a door.
  lay(sq, x, y, terrain, def, have, { up = 0, high = this.tall && def.raised && def.forms !== 'walls' ? 2 : 1, join = def.forms === 'walls' ? this.joins(x, y) : null, hole = null } = {}) {
    const variant = hole ? 0 : Math.floor(hash(x, y, 1) * (join ? COPIES[join.join] : def.variants)), mark = !hole && def.forms === 'floors' && markFor(x, y, this.theme), form = def.forms && this.theme[def.forms] + (join ? `/${join.join}/${!up && this.course(x, y) ? 'foot' : 'head'}` : mark ? `/${mark}/${this.theme.accent.toString(16)}` : hole ? `/${hole}` : ''), key = `${[].concat(def.sym)[0]}:${variant}:${form}|${strip(x)}`, dim = terrain.sym === 'S_darkroom' || terrain.sym === 'S_corr' ? 0.62 : 1;
    const slot = up ? `${sq}+` : sq; have.tiles.push([key, slot]);
    if (/^lava/.test(def.liquid) && (x + 2 * y) % 5 === 0) this.stage.fires.set(`lava${sq}`, [{ x, y: 0.5, z: y, power: 0.9 }]);
    const put = (own, color) => { const one = { key, slot, up, own: own.clone(), color: color.clone(), form: terrain.tint == null && OUTSIDE[def.forms] ? def.forms : null }; have.laid.push(one); this.tiles.get(key).put(slot, this.lifted(one.own, this.rising(sq, this.raised(sq)) || this.growing(sq), up), this.tinted(one)); this.stage.dirty = true; };
    const place = () => {
      // Liquids lie exactly flat and square, or they would not join.
      if (def.liquid && !def.raised) { put(M.compose(P.set(x, def.sunk ? -0.32 : -0.25, y), Q.identity(), V.set(1, 1, 1)), terrain.tint != null ? C.set(terrain.tint).lerp(WHITE, 0.25).multiplyScalar(1.6) : C.setRGB(1, 1, 1)); return; }
      // A wall is one piece of clay: it stands straight, and has the same colour all along but for what the hands left uneven.
      if (hole) E.set(0, 0, 0); else if (join) E.set(0, join.turn * Math.PI / 2, 0); else E.set((hash(x, y, 2) - 0.5) * 0.045, Math.floor(hash(x, y, up ? 13 : 3) * 4) * Math.PI / 2 + (hash(x, y, 4) - 0.5) * 0.05, (hash(x, y, 5) - 0.5) * 0.045);
      P.set(x, (def.raised ? (this.low(x, y) ? -0.5 : -0.08) : def.sunk ? -0.32 : -0.25) + (join ? 0 : (hash(x, y, 6) - 0.5) * (def.raised ? 0.07 : 0.02)) + up, y);
      put(M.compose(P, Q.setFromEuler(E), V.set(1, high, 1)), C.setRGB(...(terrain.tint != null ? base(terrain.tint, def.forms === 'floors' ? 0xd6b48c : def.forms === 'walls' ? 0x8f82b0 : 0x84788c) : this.colours[def.forms || (def.sym[0] === 'S_corr' && 'halls')] || PLAIN)).multiplyScalar((join ? 0.98 : 0.92 + 0.12 * hash(x, y, 7)) * dim));
      if (have.cut && !up) { const m = inscribe(this.tiles.get(key).mesh.geometry, have.laid.at(-1).own, have.cut, { u: this.ground.u }); Object.assign(m.userData, { rest: 0, perch: 0 }); this.ground.set(m, this.rising(sq, false)?.y || 0); m.renderOrder = 1; this.scene.add(m); have.props.push(m); }
    };
    if (this.tiles.has(key)) { place(); return; }
    const spec = { kind: 'terrain', sym: [].concat(def.sym)[0], color: 7, variant, form };
    const made = (mesh) => { if (!this.tiles.has(key)) { const t = new Tiles(this.ground, mesh, undefined, def.liquid, def.forms === 'walls' ? 'wall' : def.forms === 'floors' || def.sym[0] === 'S_corr' ? 'floor' : 'plain'); this.tiles.set(key, t); if (/^lava/.test(def.liquid)) this.stage.heat.watch(t.mesh); else if (def.raised) this.stage.heat.watch(t.mesh, false); } if (this.squares.get(sq) === have) place(); };
    const m = shelf.get(spec, made); if (m) made(m);
  }

  stand(sq, sig, spec, x, y, have, { turn = 0, lift = 0, scale = 1, dx = 0, dz = 0, long = 1, wide = 1, own, to, loose = !!to, body = null } = {}) {
    const put = (model) => {
      if (this.squares.get(sq) !== have) return;
      const o = run(tint(model.clone(), own)); if (worn(o, body)) o.userData.dented = true; o.userData.fixed = spec.kind === 'terrain'; o.position.set(x + dx, lift + (spec.kind === 'terrain' ? 0 : this.bed(x, y)), y + dz); if (o.userData.boulder = spec.name === 'boulder') { const by = seat(o, this.lies.get(sq) || seat.yaw(this.yawOf(x, y))); dx += by.x; dz += by.z; o.position.add(by); o.userData.seated = by.y; } if (this.perched.has(sq)) o.position.y += o.userData.perch = this.clay(x, y); o.userData.rest = o.position.y; this.ground.set(o, o.userData.rest + (this.rising(sq, false)?.y || 0)); o.rotation.y += turn; o.scale.multiplyScalar(scale); o.scale.z *= long; o.scale.x *= wide; this.scene.add(o); have.props.push(o); this.stage.dirty = true; if (loose) { have.loose.push(o); o.visible = !this.hidden(sq); } if (to) { have.lying.push({ o, x: x + dx, z: y + dz, to }); this.shove(sq); }
      const def = spec.kind === 'terrain' && terrainFor(spec.sym); if (def?.move) { const parts = new Map(), due = this.due.get(sq), now = this.now || 0, at = due?.sym !== spec.sym || now - due.at > 4 ? null : due.late ? Math.max(due.at, now) : due.at; this.due.delete(sq); this.movers.set(sq, { def, sym: spec.sym, at, part: (name) => { if (!parts.has(name)) { const p = o.getObjectByName(name); if (p) p.rest = p.position.clone(); parts.set(name, p); } return parts.get(name); } }); def.move(this.movers.get(sq).part, this.now || 0, 0); }
    };
    const m = shelf.get(spec, put); if (m) put(m);
  }

  // Whether everything a cell shows is made already. If not, making it starts now.
  ready({ thing: t }) { return !t || !!shelf.get(t.kind === 'effect' ? effect(t).spec : t.kind === 'object' ? { kind: 'object', name: t.name, cls: t.cls, color: t.color } : { kind: 'mark', letter: '*', color: 7 }); }

  thing(sq, sig, t, x, y, have, fly) {
    const turn = this.rest(x, y).turn, own = t.tint, to = this.aside(x, y, t), pick = { turn, scale: 0.95, own, to };
    if (t.kind === 'effect') { const { spec, ...how } = effect(t), under = this.known.get(sq)?.terrain; if (under && terrainFor(under.sym).raised && !this.low(x, y)) how.lift = (how.lift || 0) + 0.45 + (this.tall ? 0 : this.course(x, y)); this.stand(sq, sig, spec, x, y, have, { ...how, own }); return; }
    if (t.kind === 'object' && fly && t.name !== 'boulder') { this.stand(sq, sig, { kind: 'object', name: t.name, cls: t.cls, color: t.color }, x, y, have, { lift: 0.45, turn: Math.atan2(fly.dx, fly.dy) - 0.8, scale: 0.95, own }); return; }
    if (t.kind === 'object') {
      this.stand(sq, sig, { kind: 'object', name: t.name, cls: t.cls, color: t.color }, x, y, have, t.name === 'boulder' ? { own, to } : pick);
      if (t.pile) this.stand(sq, sig, { kind: 'object', name: 'pile', cls: 'tool', color: 3 }, x, y, have, { turn: 1, scale: 0.6, dx: 0.27, dz: -0.24, loose: true });      // whoever stands here makes room on the other side of it
    } else if (t.kind === 'corpse' || t.kind === 'statue') this.stand(sq, sig, { kind: t.kind, name: t.name, letter: t.letter, color: t.color }, x, y, have, t.kind === 'corpse' ? { turn: this.bodyOf(sq, t)?.turn ?? turn, scale: LAIN[t.size] ?? 1, body: this.bodyOf(sq, t), own, to } : { own, to });
    else {
      const letter = t.kind === 'unseen' ? '?' : t.kind === 'warning' ? '!' : '*';
      this.stand(sq, sig, { kind: 'mark', letter, color: t.kind === 'warning' ? 1 : t.color }, x, y, have, { lift: 0.1, scale: 0.8 });
    }
  }
}
