// Draws the small slabs, which are the map: the one of the level the hero is on, and all the others. It only draws: ui/tower.js decides when, and hears the clicks.
// The tower is a rack on the floor of the sculptors' workshop (shop.js, rack.js) with every slab they have finished on it (tablet.js), and grass and the way in
// on top (game/meadow.js). The slab of the level that is being played is not on it: that lies on their table in front (table.js), where the work is done, and its
// place is empty.
import * as THREE from 'three';
import { clay, claySet, setupRenderer } from 'claymation/kit';
import { ITEMS, KINDS, roomAt } from '../game/atlas.js';
import { namesOf } from '../game/rooms.js';
import { hourOf } from '../game/clock.js';
import { meadow } from '../game/meadow.js';
import { turf } from '../models/bodies/lawn.js';
import { decorNamed, sceneryNamed } from '../models/registry.js';
import * as shelf from '../models/shelf.js';
import { turn, warm } from './warm.js';
import { COLS, ROWS } from '../protocol.js';
import { onTable } from './daylight.js';
import { Journey } from './journey.js';
import { dressed } from './claim.js';
import { SHAPES, all, garnish, pieces } from './garnish.js';
import { Flags } from './flags.js';
import { interior } from './interior.js';
import { FRONT, STOREY, WING, airy, frame, placeOf, rackOf } from './rack.js';
import { FPS } from './stage.js';
import { Shop, deskAt } from './shop.js';
import { REAL } from './size.js';
import { stepOf, table } from './table.js';
import { SIZE, SQUARE, figureOf, flat, standing, tablet, tones } from './tablet.js';
import { themeFor } from './themes.js';
import { LONG, PAST, crossing, farOff, hidden, most } from './cross.js';
import { Students } from './students.js';
import { ABOVE, OUT, SLAB, mapAt, part, soft } from './zoom.js';

// The lamp is low and in front, so that it shines in between the slabs.
const LIGHT = [0xffe6c6, 2.5, [-1.9, 2.8, 5.2], 0xe2dcff, 0xb09490, 1.35, 0xffd9a8, 0.6, 1.08];
export const NEAREST = 1.8;      // how little of a slab can fill the picture
const MAX_PIXELS = 3e6, LENS = 14, TILT = 0.5, TURN = 0.34, MOST_TURN = 1.2, GAME = 30, LOW = 0.3, HIGH = 1.5, ROUND = 2 * Math.PI, ROOMY = 560, NIGHT = 0x1d1726, CREAM = 0xe9dcc4;      // GAME: the lens of the game (rigs.js). TILT: how far the camera looks down. TURN: how far round the tower stands, and MOST_TURN the furthest it goes. LOW and HIGH: how far down it can look at the slab on the table
export const WORK = 4.9;      // how far in front of the tower the slab lies that is being worked on
// Which model stands for each kind of place, drawn larger than life so that it can be found.
const MARKS = { up: 'S_upstair', down: 'S_dnstair', 'branch up': 'S_brupstair', 'branch down': 'S_brdnstair', altar: 'S_altar', fountain: 'S_fountain', throne: 'S_throne', sink: 'S_sink', grave: 'S_grave', portal: 'S_magic_portal' };
const DOORS = { door: 0x3f9bf0, doorway: 0x6fd06a };      // a dot of dough where a hallway is stuck on: blue for a shut door, green for a way through
export const PIPS = { weapon: 0xc9cfd8, armor: 0x8fa7c4, ring: 0xf3cd4b, amulet: 0xf0a83c, tool: 0xb4733a, food: 0x8fcf72, potion: 0xe88fb0, scroll: 0xf6f0e4, spellbook: 0x8a5ab0, wand: 0x7fe0d8, coin: 0xf3cd4b, gem: 0x7fb8f0, rock: 0x9a95a3, boulder: 0x8a8590, corpse: 0xc8806a, statue: 0xb5aeb8 };
const CLEAR = 3.1;      // from where on the dial that begins, short of SLAB (zoom.js)
const BESIDE = 1.2;      // how much more than the slab there is in the picture of the map, where there is room for it: with the table and the tools round it one sees how small it is
const CLUTTER = 1.35;      // how high what stands at the back of the table is
const NAMED = 12.5;      // from how near the flags on a slab can be read, on the rack
const BLANK = new Uint8Array(COLS * ROWS);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color(), UP = new THREE.Vector3(0, 1, 0), PALE = new THREE.Color(0xffffff);
const STYLE = { 'The Gnomish Mines': 'mines', Sokoban: 'sokoban', Gehennom: 'gehennom', "Vlad's Tower": 'gehennom', 'Fort Ludios': 'ludios' };
// A floor nobody has drawn yet still has the clay of its part of the dungeon.
const themeOf = (floor, level) => (level ? themeFor(level.style, level.name) : themeFor(STYLE[floor?.dungeon] || 'main', floor?.dungeon === 'The Quest' ? `Home ${floor.n}` : floor?.dungeon === 'The Elemental Planes' ? floor.title.replace('Plane of ', '') : `Dlvl:${floor?.n || 1}`));
const litBy = (room) => (room ? Math.min(...room) * 1000 + room.size : 0), nameOf = (f) => `${f.dungeon}|${f.n}`;

// Many copies of a model, drawn in one go: `spots` are [x, y, z, scale, colour, turn]. What it hides, like the other takes of a fountain, stays hidden, and of a flame there is one take.
// first: whether only its first piece is dyed.
function copies(model, spots, first = false) {
  const g = new THREE.Group(); let n = 0; model.updateMatrixWorld(true);
  model.traverse((m) => {
    if (!m.isMesh || !m.visible || m.userData.take) return; const dyed = !first || !n++, many = new THREE.InstancedMesh(m.geometry, m.material, spots.length); many.castShadow = many.receiveShadow = true; many.frustumCulled = false;
    spots.forEach(([x, y, z, s, color, turn = 0], i) => { many.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromAxisAngle(UP, turn), S.setScalar(s)).multiply(m.matrixWorld)); if (dyed && color != null) many.setColorAt(i, C.set(color)); }); g.add(many);
  });
  return g;
}

// A lump of clay, one square wide and high, that stands on y = 0.
const LUMPS = new Map(), lump = (shape) => { if (!LUMPS.has(shape)) LUMPS.set(shape, shape === 'ball' ? new THREE.SphereGeometry(1, 12, 6, 0, ROUND, 0, Math.PI / 2) : (shape === 'cone' ? new THREE.CylinderGeometry(0.08, 1, 1, 10, 2) : new THREE.CylinderGeometry(0.9, 1, 1, 10)).translate(0, 0.5, 0)); return LUMPS.get(shape); };
// The real pieces of a world (garnish.js), so small: those that are the same are drawn in one go.
function standIn(model, spots, top, tint) {
  const g = new THREE.Group(), own = new THREE.Matrix4(), at = new THREE.Matrix4(); let first = true; model.updateMatrixWorld(true);
  model.traverse((m) => {
    if (!m.isMesh) return; const many = new THREE.InstancedMesh(m.geometry, m.material, spots.length), dye = first && tint; first = false; many.castShadow = many.receiveShadow = true; many.frustumCulled = false;
    spots.forEach(([, x, z, turn, [px, py, pz, pt, big], h], i) => { const [fx, fz] = flat(x, z); at.compose(P.set(fx, top, fz), Q.setFromAxisAngle(UP, turn), S.setScalar(SQUARE)); own.compose(P.set(px, py, pz), Q.setFromAxisAngle(UP, pt), S.setScalar(big)); many.setMatrixAt(i, at.multiply(own).multiply(m.matrixWorld)); many.setColorAt(i, dye ? C.copy(tint).multiplyScalar(1.02 + 0.12 * h) : C.setRGB(1, 1, 1)); }); g.add(many);
  });
  return g;
}

// One slab, and what stands on it.
class Slab {
  constructor(view) { this.view = view; this.g = new THREE.Group(); this.marks = new THREE.Group(); this.pips = new THREE.Group(); this.world = new THREE.Group(); this.mesh = null; this.g.add(this.marks, this.pips, this.world); }
  // What the hero has seen of a level, or clay that nobody has touched when they have seen nothing. n: how fine. From close by (n is 3 or more) its floors are laid and its rooms furnished.
  show(level, theme, n, room = null) {
    if (this.is(level, theme, n, room)) return; this.mesh?.geometry.dispose(); this.mesh?.removeFromParent(); this.flat = null;
    const rich = this.rich(n); this.mesh = new THREE.Mesh(tablet(level?.squares || BLANK, theme, { room, n, tiles: rich ? (n > 3 ? 13 : 6) : 0 }), this.view.clay); this.mesh.castShadow = this.mesh.receiveShadow = true; this.g.add(this.mesh);
    if (this.level !== level || !this.now || this.full !== rich) this.furnish(level, rich ? theme : null); Object.assign(this, { full: rich, level, theme, n, lit: litBy(room) }); this.view.dirty = true;
  }
  rich(n) { return n >= 3; }
  is(level, theme, n, room = null) { return !!this.mesh && this.level === level && this.n === n && this.lit === litBy(room) && this.theme.wall === theme.wall; }
  // Clay that is held by its ends hangs through in the middle, with all that stands on it. 0: flat. size: how big what stands on it is drawn.
  bend(much, size = 1) {
    if (!this.mesh || (!much && size === 1 && !this.flat)) return; const down = (x) => much * Math.max(0, 1 - (x / SIZE.x1) ** 2), p = this.mesh.geometry.attributes.position; this.flat ||= p.array.slice(); for (let i = 0; i < p.count; i++) p.array[i * 3 + 1] = this.flat[i * 3 + 1] - down(this.flat[i * 3]); p.needsUpdate = true;
    for (const g of [this.marks, this.pips, this.world]) g.traverse((m) => { if (!m.isInstancedMesh) return; const a = m.instanceMatrix.array, was = m.userData.flat ||= a.slice(); for (let i = 0; i < m.count; i++) { for (let k = 0; k < 12; k++) a[i * 16 + k] = was[i * 16 + k] * size; a[i * 16 + 13] = was[i * 16 + 13] - down(was[i * 16 + 12]); } m.instanceMatrix.needsUpdate = true; });
  }
  // What is in its rooms: all of it (interior.js) if the theme is given, or a dot of dough for each door and thing, which is what can still be told apart from far off.
  furnish(level, theme = null) {
    const now = this.now = {}; this.empty(this.marks); this.empty(this.pips); if (!level) return; const at = new Map(), pips = [];
    const put = (group, spec, spots, first) => { const add = (m) => { if (this.now !== now) return; group.add(copies(m, spots, first)); this.view.dirty = true; this.view.wake(); }, m = shelf.get(spec, add); if (m) add(m); };
    if (theme) {
      const sets = new Map(); for (const { spec, x, y, z, turn, size, color } of interior(level, theme)) { const key = shelf.keyOf(spec), [X, Z] = flat(x, z); if (!sets.has(key)) sets.set(key, { spec, spots: [] }); sets.get(key).spots.push([X, y * SQUARE - 0.003, Z, size * SQUARE, color, turn]); }
      for (const { spec, spots } of sets.values()) put(spec.kind === 'object' ? this.pips : this.marks, spec, spots, true); return;
    }
    const doors = []; level.squares.forEach((k, i) => { const kind = KINDS[k]; if (!DOORS[kind] && !MARKS[kind]) return; const [x, z] = flat(i % COLS, Math.floor(i / COLS)), y = standing(kind); if (DOORS[kind]) { doors.push([x, y - 0.01, z, 0.75, DOORS[kind]]); return; } if (!at.has(kind)) at.set(kind, []); at.get(kind).push([x, y - 0.005, z, SQUARE * (/up|down|portal/.test(kind) ? 2.6 : 2.1)]); });
    level.items.forEach((k, i) => { if (!k) return; const [x, z] = flat(i % COLS, Math.floor(i / COLS)), kind = ITEMS[k]; pips.push([x, standing(KINDS[level.squares[i]]) + 0.005, z, kind === 'boulder' ? 1.15 : 0.95, PIPS[kind] ?? 0xb4733a]); });
    if (doors.length) put(this.marks, { kind: 'prop', name: 'pip' }, doors); for (const [kind, spots] of at) put(this.marks, { kind: 'terrain', sym: MARKS[kind], color: 7 }, spots); if (pips.length) put(this.pips, { kind: 'prop', name: 'pip' }, pips);
  }
  // The world that has been built on it (garnish.js), as lumps of clay, or as what they stand for when it is looked at from close by. The clay of each is that of the slab, or near it.
  settle(level, theme, real) {
    const claim = this.view.claim(), had = level ? this.view.grown(level) : null, key = had && (had.plots.length || had.steps.length) ? `${level.level} ${had.mark} ${real} ${theme.wall} ${claim?.deeds || 0}` : ''; if (key === this.key) return; const list = had?.now ? had : dressed(had, theme, this.view.seed(), claim); this.key = key; this.empty(this.world); this.view.dirty = true; if (!key) return;
    const { base, pale } = tones(theme), top = SIZE.y1 - 0.004;
    if (!real) { const sets = new Map(SHAPES.map((s) => [s, []])); for (const [shape, x, z, r, h, up, color, dim] of garnish(list, claim?.who)) sets.get(shape).push([...flat(x, z), r * SQUARE, h * SQUARE, up * SQUARE, (color === null ? C.copy(pale) : C.set(color)).lerp(base, dim).clone()]);
      for (const [shape, spots] of sets) if (spots.length) { const m = new THREE.InstancedMesh(lump(shape), this.view.lumps, spots.length); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; spots.forEach(([x, z, , r, h, up, color], i) => { m.setMatrixAt(i, M.compose(P.set(x, top + up, z), Q.identity(), S.set(r, h, r))); m.setColorAt(i, color); }); this.world.add(m); } return; }
    const sets = new Map(); for (const p of pieces(list, theme, this.view.seed())) { if (!sets.has(p[0])) sets.set(p[0], []); sets.get(p[0]).push(p); }
    for (const [name, spots] of sets) { const own = sceneryNamed(name), add = (model) => { if (this.key !== key) return; this.world.add(standIn(model, spots, top, (own || decorNamed(name))?.tint && own ? pale : null)); this.view.dirty = true; this.view.wake(); }, m = shelf.get({ kind: own ? 'scenery' : 'decor', name }, add); if (m) add(m); }
  }
  empty(group) { for (const c of [...group.children]) { c.traverse((m) => m.dispose?.()); group.remove(c); } }
  drop() { this.now = this.key = null; this.empty(this.world); this.empty(this.marks); this.empty(this.pips); this.mesh?.geometry.dispose(); this.mesh = this.level = null; this.g.removeFromParent(); }
}

// The place of a slab that somebody else shows (passage.js): the level itself is there. much: how far it hangs through.
class Place {
  constructor() { this.g = new THREE.Group(); this.marks = new THREE.Group(); this.pips = new THREE.Group(); this.mesh = true; this.much = 0; }
  show() {} is() { return true; } bend(much) { this.much = much; } drop() { this.g.removeFromParent(); }
}

export class TowerView {
  // Without a picture of its own it only makes the clay, in `tower`, for somebody else to show, with the workshop around it or not (passage.js).
  // real(f): whether they show the level of floor f themselves. changed() is called when something more has been put in.
  constructor({ picture = true, shop = picture, changed = () => { this.dirty = true; this.wake(); } } = {}) {
    this.changed = changed; this.real = () => false;

    this.scene = new THREE.Scene(); if (picture) this.frameUp();
    const rough = picture ? 1 : 0.4;      // the lamps on the stage are low, and make more of every mark in the clay
    this.clay = clay(0xffffff, { vertexColors: true, scale: 7, prints: rough, detail: rough, shine: 0.4, boil: 0 }); this.cream = clay(CREAM, { scale: 3, prints: 0.8, shine: 0.3, boil: 0 }); this.lumps = clay(0xffffff, { scale: 9, prints: rough * 0.6, detail: rough * 0.6, shine: 0.3, boil: 0 });
    this.grown = (level) => all(this.atlas?.built?.get(level.level)); this.seed = () => this.atlas?.seed ?? 0; this.claim = () => this.atlas?.claim ?? null;      // what has been built on a level: of the one that is being played, main.js knows it better
    this.tower = new THREE.Group(); this.holder = new THREE.Group(); this.tower.add(this.holder); this.scene.add(this.tower);
    this.hero = new THREE.Group(); this.slabs = new Map(); this.journey = null; this.open = false; this.on = false; this.time = 0; this.frame = -1; this.dirty = true;      // slabs: kept from one time to the next, as most of them are as they were
    this.at = new THREE.Vector3(); this.goal = new THREE.Vector3(); this.span = this.spanGoal = 6; this.yaw = this.turn = TURN; this.tilt = this.lean = TILT; this.w = this.h = 0; this.cx = this.cy = 0;
    this.over = false; this.eye = new THREE.Vector3(); this.eased = new THREE.Vector3(); this.game = null; this.home = this.homing = 1; this.leaving = false; this.later = []; this.flags = new Flags(this.changed); this.shift = null;      // over: looking down on the slab on the table, at eye. lean: what the tilt is on its way to, as turn is for the yaw. shift: where the middle of the picture is on its way to cx, cy
    this.students = picture ? new Students(this) : null;      // the two who work on the slab, while the map of this level is open
    this.map = picture; this.covered = 0; this.way = 0; this.ends = [null, null]; this.kept = this.laid = null; this.table = null; if (shop) { this.shop = new Shop(this.changed); (picture ? this.scene : this.tower).add(this.shop.g); if (picture) this.scene.add(this.shop.fire); }
  }
  frameUp() {
    this.canvas = document.createElement('canvas'); this.canvas.className = 'towerview'; this.canvas.setAttribute('aria-hidden', 'true');
    const r = this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true }); r.setClearColor(0, 0);
    this.camera = new THREE.PerspectiveCamera(LENS, 1, 1, 400); const set = this.set = claySet(this.scene, { light: LIGHT, size: 8, shadowSize: 6 }); set.backdrop.visible = false; setupRenderer(r, set);
    set.key.shadow.camera.far = 60; set.key.shadow.camera.updateProjectionMatrix(); this.sun = set.key.position.clone().multiplyScalar(1.6); this.back = set.rim.position.clone(); this.night = new THREE.Color(NIGHT); this.fog = new THREE.Fog(NIGHT, 1, 2);
  }

  // The light of some hour of the day.
  light(hour) { if (!this.set || hour === this.hour) return; this.hour = hour; const { key, fill, rim } = this.set, l = onTable(hour); key.color.set(l.sun); fill.color.set(l.sky).lerp(PALE, 0.55); fill.groundColor.set(l.ground).lerp(PALE, 0.3); rim.color.set(l.edge); this.dirty = true; this.wake(); }

  // The canvas is always as big as the window, for it takes a moment to give it another size, and that moment is in the middle of the way to the map.
  sized() { const w = innerWidth, h = innerHeight, r = this.renderer; if (this.full?.[0] === w && this.full[1] === h) return; this.full = [w, h]; r.setPixelRatio(Math.min(devicePixelRatio, Math.sqrt(MAX_PIXELS / (w * h)))); r.setSize(w, h, false); }
  // How big the picture is, and where in it the middle of the picture goes.
  fit(w, h, cx = w / 2, cy = h / 2) {
    if (w === this.w && h === this.h && cx === this.cx && cy === this.cy) return; const was = this.w === w && this.h === h && this.open && this.span ? this.room[0] : 0, from = this.shift || [this.cx, this.cy]; Object.assign(this, { w, h, cx, cy, dirty: true });
    this.shift = was ? from : null; if (was) { this.span *= this.room[0] / was; this.wake(); return; }      // the same window: nothing jumps, and the picture moves over
    this.sized(); this.renderer.setViewport(0, 0, w, h);
  }

  // ---- the hero ----
  // Who the hero is, and where. They stand on whichever slab is theirs.
  stand(who, x, y, kind) {
    if (!who) { this.hero.visible = false; return; } this.hero.visible = true; this.spot = { x, y, at: this.spotOn(x, y, kind) }; this.hero.position.copy(this.spot.at); this.dirty = true;
    const spec = { kind: 'creature', name: who.name, letter: who.letter, color: who.color, level: who.level, kin: who.kin, ...(who.wears && { wears: who.wears }) }, key = shelf.keyOf(spec); if (key === this.who) return; this.who = key;
    const put = (m) => { if (this.who !== key) return; this.hero.clear(); const o = m.clone(), b = new THREE.Box3().setFromObject(o).getSize(P); this.little = figureOf(b.x, b.y, b.z);      // as big as every figure is in the finished sculpture
      o.scale.setScalar(this.little); this.hero.add(o); this.dirty = true; this.wake(); }, m = shelf.get(spec, put); if (m) put(m);
  }
  // Where on a slab somebody at a square of it stands.
  spotOn(x, y, kind) { const [px, pz] = flat(x, y); return new THREE.Vector3(px, standing(kind), pz); }
  // The level the hero is on, as the atlas has it. null: a new game, and none of the slabs are its own.
  level(level) { this.now = level; if (!level) this.clear(); }

  // ---- the tower ----
  // Whether floor i is on the table, and its place on the tower empty.
  isOut(i) { return this.out && !!this.plan.floors[i].here; }
  // Where the slab of a floor is.
  spotOf(f) { return this.out && f.here ? this.work.clone() : placeOf(f); }
  // ---- the way to the rack (cross.js) ----
  // way: how far the map has gone from the slab on the table, 0, to the rack, 1. past: whether the table is behind the camera, with all that is on it. Only the map has it: on the stairs it is there.
  get past() { return this.map && this.way >= PAST; }
  // The picture there would be without that way: the slab's or the rack's, whichever is looked at. Over the slab it never shows where somebody would have to sit, not even if the hero is right beside that: it goes out of the way while it still comes up over the game.
  get live() {
    const { at, ...p } = this.between(), own = { ...p, at: at.clone(), one: this.span / this.room[0] }; if (!this.map || !this.over) return own; const k = this.game ? 1 - this.home * (1 - soft(part(this.game.dial.z, CLEAR, SLAB))) : 1; if (!k) return own;
    own.one *= 1 + (Math.min(1, this.spanAt(own.yaw, own.tilt) / this.room[0] / own.one) - 1) * k; own.at.lerp(this.spare(own), k); return own;
  }
  // Whether a picture of the slab leaves out where they would be, if it looks at somewhere so far from the middle of it.
  spares(p, off) { return hidden(p, off, this.w, this.h, this.covered); }
  // The place nearest to the one a picture looks at, on the way to the middle of the slab, where that is so.
  spare(p) { const o = this.work, dx = p.at.x - o.x, dz = p.at.z - o.z, k = most((k) => this.spares(p, [dx * k, dz * k])); return p.at.clone().set(o.x + dx * k, p.at.y, o.z + dz * k); }
  // The picture there is. ends: the picture at the slab and the one at the rack, where they were left.
  seen() {
    const own = this.live; if (!this.map || this.way === +!this.over) return own; const [slab, rack] = this.over ? [own, this.ends[1] || own] : [this.ends[0] || own, own], [, , back] = deskAt(this.work);
    const p = crossing(slab, rack, this.way, { edge: { x: this.work.x, y: this.rack.desk + CLUTTER, back }, z: FRONT, tilt: TILT, wide: this.wholeAt(0, ABOVE), h: this.h, lens: LENS });
    if (!this.past) { const { x, y, z } = this.work, off = [p.at.x - x, p.at.z - z, p.at.y - y]; p.one *= most((k) => this.spares({ ...p, one: p.one * k }, off)); } return p;
  }
  // How far there is something of the slab's surroundings to be seen to the left and the right of its middle: with all of the slab in the picture, and now.
  sides() {
    const { at, yaw, tilt, one, shift: [cx] } = this.seen(), [mid] = this.middle, whole = this.wholeAt(yaw, this.way ? ABOVE : tilt), off = (at.x - this.work.x) * Math.cos(yaw) - (at.z - this.work.z) * Math.sin(yaw); return [[mid * whole, (this.w - mid) * whole], this.way ? [0, 0] : [cx * one - off, (this.w - cx) * one + off]];
  }
  // Before the room for the picture changes on the way there: from this one it goes on, so that nothing jumps.
  keep() { this.kept = this.live; if (this.over) this.laid = [this.cx, this.cy]; }
  // Where in the window the middle of the picture of the slab is, or was, for at the rack the card is somewhere else. And how much of the world a pixel is with all of the slab in it.
  get middle() { return (!this.over && this.laid) || [this.cx, this.cy]; }
  wholeAt(turn, lean) { const m = this.middle; return this.spanAt(turn, lean, m) / this.roomAt(m)[0]; }
  // Go there. now: be there at once.
  cross(on, now) {
    const was = this.kept || this.live, back = +on; this.kept = null; this.ends[+!this.over] = was; this.over = on; this.shift = null; const again = this.way > 0 && this.way < 1 && this.ends[+!on];
    if (on) { this.lean = ABOVE; this.turn = 0; this.eye.copy(this.work).add(this.spot?.at || P.set(0, 0, 0)); this.home = this.homing = 1; if (this.game) { this.game.dial.set(this.most); this.follow(); } this.spanGoal = this.slabSpan; } else { this.lean = TILT; this.turn = this.land.flow * TURN; this.spanGoal = this.whole(); }
    this.aim(); if (!again) { this.yaw = this.turn; this.tilt = this.lean; this.at.copy(this.goal); this.span = this.spanGoal; } else { Object.assign(this, { yaw: again.yaw, tilt: again.tilt }); this.at.copy(again.at); if (!on || !this.game) this.span = again.one * this.room[0]; } if (now) this.way = 1 - back; this.dirty = true; this.wake();
  }
  mapOf(f) { return (f.level !== null && this.atlas.get(f.level)) || null; }
  // The clay of a floor. One that has not been drawn is the colour of the others in its part of the dungeon.
  themeAt(f) { const own = this.mapOf(f); if (own || /Doom|Quest|Planes/.test(f.dungeon)) return themeOf(f, own); const kin = this.plan.floors.find((o) => o.dungeon === f.dungeon && this.mapOf(o)); return kin ? themeOf(kin, this.mapOf(kin)) : themeOf(f, null); }
  // top: whether the grass is on it, or it is a piece from further down. out: whether the slab of the level that is being played is on the table. more: see rack.js. game: who has the camera until it is here (share), so that what cannot be seen from above is left for when it has come to rest.
  build(plan, atlas, chosen, { quick = false, top = true, out = true, more = 0, game = null } = {}) {
    this.open = true; this.later = []; Object.assign(this, { plan, atlas, out }); this.raze();
    const b = this.rack = rackOf(plan.floors, { top, more, legs: out }); this.work = new THREE.Vector3(0, b.desk - SIZE.y0, WORK); this.holder.add(frame(b, this.cream)); this.land = meadow(atlas.seed, SIZE); if (b.lawn !== null) this.when(game, () => this.grow(b.lawn));
    for (const j of plan.joins) this.beads(j); if (this.shop) this.setTable(game);
    this.over = false; this.way = 0; this.ends = [null, null]; this.shift = null; this.turn = this.land.flow * TURN; this.tilt = this.lean = TILT; this.yaw = quick || calm.matches ? this.turn : this.turn * 0.1; this.fresh = true; this.choose(chosen); this.at.copy(this.goal); this.span = quick ? 0 : this.spanGoal * 0.72; this.wake();
  }
  // The workshop is a lot to make and to draw for the first time, and that is not to be waited for on the way to the map: it is done once beforehand, out of sight, and a little at a time. Whoever opens the map meanwhile just goes on from there.
  async prepare(atlas) {
    const l = this.now; if (this.readied || this.open || !this.renderer || !this.w || !l || !this.spot) return; this.readied = true;
    const floor = { level: l.level, index: null, n: 1, title: 'Level 1', note: '', lines: [], here: true, blank: false, old: false, dungeon: 'The Dungeons of Doom', col: 0, row: 1 }, plan = { floors: [floor], joins: [] }, over = () => this.plan !== plan, rest = async () => { this.open = false; await turn(); return over(); };
    this.build(plan, atlas, 0, { quick: true }); this.study(true, true); this.span = this.spanGoal; this.at.copy(this.goal); if (await rest()) return; this.stock(); this.look(); if (await rest()) return;
    await warm(this.renderer, this.scene, { into: null, over, shadows: true }); if (!over()) this.close();
  }
  // The table is the one in the game, seen from further off: whatever lies on it is just as far from the slab that is being worked on. The workshop is around it.
  setTable(game = null) {
    this.table ||= table(this.changed); (this.renderer ? this.scene : this.tower).add(this.table); this.table.visible = true; this.table.scale.setScalar(SQUARE); const [x, z] = flat(0, 0); this.table.position.set(this.work.x + x, this.work.y, this.work.z + z); if (this.renderer) this.table.userData.lay(stepOf(this.now));      // how far the work has come: it is only ever looked at when the map is opened
    const hour = hourOf(this.atlas); this.light(hour); this.shop.along(this.work); this.when(game && this.shop.key, () => this.shop.fit(this.rack, this.work, hour)); this.shop.g.visible = true; this.shop.burn(0); if (this.renderer) { this.scene.background = this.night; this.scene.fog = this.fog; }
  }
  // Do it now, or once nothing moves.
  when(wait, f) { if (wait) this.later.push(f); else f(); }
  get busy() { return !!this.game && this.over && this.game.dial.moving; }
  // What joins a part of the dungeon to another is a string of beads, hung on the posts from the one level to the other.
  beads(j) {
    const plan = this.plan, [a, b] = [j.from, j.to].map((i) => plan.floors[i]), [pa, pb] = [placeOf(a), placeOf(b)], s = Math.sign(pb.x - pa.x) || 1, x0 = pa.x + (s * WING) / 2, x1 = pb.x - (s * WING) / 2, y0 = pa.y - 0.17, y1 = pb.y - 0.17, far = Math.hypot(x1 - x0, y1 - y0), n = Math.max(3, Math.round(far / 0.2)), sag = Math.min(0.5, Math.abs(x1 - x0) * 0.08), out = [];
    for (let k = 0; k <= n; k++) { const t = k / n; out.push([x0 + (x1 - x0) * t + 0.03 * Math.sin(k * 2.4), y0 + (y1 - y0) * t - sag * 4 * t * (1 - t), FRONT - 0.36, k % n ? 0.75 : 1.15]); } this.put({ kind: 'prop', name: 'spark' }, out, this.holder);
  }
  put(spec, spots, into) { const plan = this.plan, add = (m) => { if (this.plan !== plan) return; into.add(copies(m, spots)); this.dirty = true; }, m = shelf.get(spec, add); if (m) add(m); }
  // The slab with the grass on it, and all that stands there. The clay is low, so that there is room for the water.
  grow(row) {
    const g = new THREE.Group(), land = this.land, d = land.door, sets = new Map(), prop = (name) => ({ kind: 'prop', name }), put = (spec, t, color, rise = 0) => { const key = shelf.keyOf(spec); if (!sets.has(key)) sets.set(key, [spec, []]); sets.get(key)[1].push([t.x, SIZE.y1 + t.y + rise, t.z, t.scale, color, t.turn]); }; g.position.y = -row * STOREY; this.holder.add(g);
    for (const geo of [tablet(BLANK, themeFor('main', 'Dlvl:1'), { n: 1 }).translate(0, -SIZE.y0, 0).scale(1, 0.3, 1).translate(0, SIZE.y0, 0), turf(SIZE, land)]) { const m = new THREE.Mesh(geo, this.clay); m.castShadow = m.receiveShadow = true; g.add(m); }
    for (const t of land.things) {
      if (t.model === 'tree') { if (land.look.crown !== 'pine') put(prop('trunk'), t); else put(prop('trunk'), { ...t, scale: t.scale * 0.8 }); put(prop(land.look.crown), t, t.color); } else if (t.model === 'flower') { put(prop('stalk'), t); put(prop('flower'), t, t.color); }
      else put(t.model === 'stone' ? { kind: 'object', name: 'boulder', color: 7 } : t.model === 'toadstool' ? { kind: 'decor', name: 'toadstool' } : prop(t.model), t, t.color, t.model === 'stone' ? -0.03 : 0);
    }
    put(prop(`way-${d.style}`), { ...d, y: land.height(d.x, d.z) - 0.02, scale: 1.05, turn: 0 }); for (const [spec, spots] of sets.values()) this.put(spec, spots, g);
  }
  // Take it all down. The slabs themselves are kept: next time most of them will be as they are now.
  raze() { for (const s of this.slabs.values()) s.g.removeFromParent(); for (const c of [...this.holder.children]) { c.traverse((m) => { if (m.isInstancedMesh) m.dispose(); else if (m.isMesh) m.geometry.dispose(); }); c.removeFromParent(); } }
  clear() { this.hero.removeFromParent(); for (const s of this.slabs.values()) s.drop(); this.slabs.clear(); }
  slab(i) { const f = this.plan.floors[i], key = nameOf(f), real = !!this.real(f); let s = this.slabs.get(key); if (s && s instanceof Place !== real) { s.drop(); s = null; } if (!s) this.slabs.set(key, s = real ? new Place() : new Slab(this)); return s; }
  choose(i) { this.chosen = i; this.aim(); this.dirty = true; this.wake(); }
  // The free part of the picture, in pixels.
  get room() { return this.roomAt([this.cx, this.cy]); }
  roomAt([x, y]) { return [2 * Math.min(x, this.w - x), 2 * Math.min(y, this.h - y)]; }
  // The directions across and up the picture.
  axes(yaw = this.yaw, tilt = this.tilt) { const s = Math.sin(tilt), c = Math.cos(tilt); return [new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)), new THREE.Vector3(-Math.sin(yaw) * s, c, -Math.cos(yaw) * s)]; }
  // How much of the picture some boxes [x0, x1, y0, y1, z0, z1] take up.
  bounds(boxes, yaw, tilt) { const [r, u] = this.axes(yaw, tilt), e = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity }; for (const [x0, x1, y0, y1, z0, z1] of boxes) for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) { P.set(x, y, z); const h = P.dot(r), v = P.dot(u); e.x0 = Math.min(e.x0, h); e.x1 = Math.max(e.x1, h); e.y0 = Math.min(e.y0, v); e.y1 = Math.max(e.y1, v); } return e; }
  // The edges of the tower. On the map that is from its lowest slab up, for the camera has gone past the table. Else they are those of the table too, with the slab on it, and of the kiln, if that does not make the rest too small to see.
  edges(yaw, tilt) { const b = this.rack; if (this.map) return this.bounds([[b.x0 - 0.7, b.x1 + 0.2, b.desk + 0.6, b.y1 + 0.5, b.z0, b.z1]], yaw, tilt); const boxes = [[b.x0 - 0.7, b.x1 + 0.2, b.y0, b.y1 + 0.5, b.z0, b.z1]]; if (this.plan.floors.some((_, i) => this.isOut(i))) { const [x0, x1, z0, z1] = deskAt(this.work); boxes.push([x0, x1, b.y0, b.desk + 0.3, z0, z1]); if (this.shop?.room && this.room[0] > ROOMY) boxes.push(this.shop.room.kiln.map((v) => v * REAL)); } return this.bounds(boxes, yaw, tilt); }
  // Look at the chosen floor, but not past the edges of the tower: when all of it fits, it stays in the middle.
  aim() {
    if (this.over) { this.aimOver(); return; } const [w, h] = this.room, e = this.edges(), [r, u] = this.axes(), f = this.plan.floors[this.chosen], p = this.map ? placeOf(f) : this.spotOf(f), tall = (this.spanGoal * h) / w, x = p.dot(r), y = p.dot(u), within = (v, a, b, size, low) => (b - a <= size ? (low ? a + size / 2 : (a + b) / 2) : Math.max(a + size / 2, Math.min(b - size / 2, v)));      // low: with nothing below it, but room above
    this.goal.copy(p).addScaledVector(r, within(x, e.x0, e.x1, this.spanGoal) - x).addScaledVector(u, within(y, e.y0, e.y1, tall, this.map) - y);
  }
  // Look down on the slab that is being played, with nothing else in the way, or (false) at the tower again. now: be there at once.
  study(on, now = false) {
    if (this.map && (on !== this.over || now)) { this.cross(on, now); return; }
    if (on !== this.over) this.bake(); if (this.game && !on && this.over) this.span = this.game.dial.z * this.unit; this.over = on; if (this.game && on) { this.home = this.homing = 1; const { dial } = this.game; dial.set(this.span / this.unit); } this.lean = on ? ABOVE : TILT; this.turn = on ? 0 : this.land.flow * TURN; this.yaw -= ROUND * Math.round((this.yaw - this.turn) / ROUND); if (on) { this.eye.copy(this.work).add(this.spot?.at || P.set(0, 0, 0)); this.spanGoal = this.slabSpan; if (this.game) this.game.dial.to(this.most); } if (now) { this.yaw = this.turn; this.tilt = this.lean; } this.aim(); this.dirty = true; this.wake();
  }
  // ---- one dial with the game ----
  // game: the stage, with the dial (zoom.js), while they share it. As long as one looks down on the slab the dial says how much of it is in the picture, and up to SLAB the camera is the game's own.
  // From there it is let go little by little, and is this map's own when all of the slab is in the picture.
  share(game) { this.game = game; this.home = this.homing = 1; this.wake(); }
  // What a unit of the dial is here, and what it is with all of the slab in the picture.
  get unit() { return (this.game.wideAt1 * SQUARE * this.room[0]) / this.w; } get most() { return Math.max(SLAB * (this.map ? 1.05 : 1.3), this.slabSpan / this.unit); }
  // The hero on the slab, as the game's camera sees them.
  hold() { const { at } = this.game, [x, z] = flat(at.x, at.z); return P.set(this.work.x + x, this.work.y + 0.2 * SQUARE, this.work.z + z); }
  // Where the camera is, between the two of them.
  between() {
    const own = { at: this.at, yaw: this.yaw, tilt: this.tilt, shift: this.shift || [this.cx, this.cy], lens: LENS }; if (!this.game || !this.over) return own;
    const { z } = this.game.dial, free = soft(part(z, SLAB, this.most * 0.95)), k = this.home * (1 - free), [mx, my] = this.game.middle, [x, y] = own.shift, turn = this.yaw - ROUND * Math.round(this.yaw / ROUND), round = this.game.angle - turn, by = round - ROUND * Math.round(round / ROUND);
    return { at: this.eased.copy(this.at).lerp(this.hold(), k), yaw: turn + by * k, tilt: own.tilt + (this.game.slope - own.tilt) * k, shift: [x + (mx - x) * k, y + (my - y) * k], lens: LENS + (GAME - LENS) * (1 - soft(part(z, SLAB, Math.min(7, this.most * 0.95)))) };
  }
  // How much of it is to be seen, over the game.
  get there() { return !this.game || !this.over || this.way > 0 ? 1 : Math.max(mapAt(this.game.dial.z), 1 - this.home); }
  // The dial goes on by itself to where it can rest.
  rest() { const { dial } = this.game; if (!dial.still(performance.now()) || this.homing < 1 || dial.goal >= SLAB || dial.goal <= OUT) return; dial.to(this.leaving || dial.end(OUT, SLAB) === OUT ? OUT : dial.way < 0 ? SLAB : this.most); }
  // Somebody turns the dial. It goes as far as the whole slab, and as near as the game, if it is the hero one comes closer to.
  turned(f, now) { this.game.dial.by(f, now, this.homing ? OUT : NEAREST / this.unit, this.most, !this.homing); this.follow(); this.aim(); this.dirty = true; }
  // From here on the camera is only this map's own: somebody looks at another part of it.
  free() { if (!this.homing) return; this.bake(); this.eye.copy(this.at); this.turn = this.yaw; this.lean = this.tilt; this.home = this.homing = 0; this.aim(); }
  // How much of the slab is in the picture, by the dial.
  follow() { const { dial } = this.game; this.span = dial.z * this.unit; this.spanGoal = dial.goal * this.unit; }
  // From one of the two to the other nothing jumps: what the camera was, it is still.
  bake() { if (this.way && this.map) return; const { at, yaw, tilt, shift } = this.between(); this.at.copy(at); Object.assign(this, { yaw, tilt, shift: [...shift] }); }
  // Where in the window the hero is, if they are on the slab on the table.
  heroAt() { if (!this.spot || !this.out || this.past) return null; P.copy(this.work).add(this.spot.at).project(this.camera); return [((P.x + 1) / 2) * this.w, ((1 - P.y) / 2) * this.h]; }
  // The span that shows all of that slab, from wherever it is looked at.
  get slabSpan() { return this.spanAt(this.turn, this.lean); }
  // Or as much of it as there can be in the picture without the ends of the table, on the map.
  spanAt(turn, lean, middle = [this.cx, this.cy]) { const [w, h] = this.roomAt(middle), s = SIZE, e = this.bounds([[s.x0, s.x1, s.y0, s.y1, s.z0, s.z1]], turn, lean), all = (this.map && w > h ? BESIDE : 1.06) * Math.max(s.x1 - s.x0, e.x1 - e.x0, (1.12 * (e.y1 - e.y0) * w) / h); return this.map ? all * most((k) => this.spares({ yaw: turn, tilt: lean, one: (all * k) / w, lens: LENS, shift: middle }, [0, 0])) : all; }      // the near end of it is larger than it is from far off
  // The eye goes about over the slab, but the more of it is in the picture the nearer it stays to the middle, and at an edge it stops while there is still mostly clay to be seen, and little of the bare table: fingers that come down
  // beside the slab would lead there. This has nothing to do with where
  // the camera is, so that what is being looked at stays where it is while the camera goes round it.
  aimOver() {
    const p = this.work, s = SIZE, free = Math.max(0, Math.min(1, 3 * (1 - this.spanGoal / (1.06 * (s.x1 - s.x0))))), [w, h] = this.room, rim = 0.32 * this.spanGoal * Math.min(1, h / w), within = (v, a, b) => { const mid = (a + b) / 2, half = (b - a) / 2, r = Math.max(0, Math.min(half * free, half - rim)); return Math.max(mid - r, Math.min(mid + r, v)); };
    this.goal.set(within(this.eye.x, p.x + s.x0, p.x + s.x1), p.y, within(this.eye.z, p.z + s.z0, p.z + s.z1));
    if (this.map) this.goal.copy(this.spare({ at: this.goal, yaw: this.turn, tilt: this.lean, one: this.spanGoal / w, lens: LENS, shift: [this.cx, this.cy] }));      // nor where somebody would have to sit
  }
  // Move over the slab by so many pixels, across and down the picture.
  pan(dx, dy) { const one = this.spanGoal / this.room[0], c = Math.cos(this.turn), s = Math.sin(this.turn), x = dx * one, z = (dy * one) / Math.sin(this.lean); this.eye.copy(this.goal); this.eye.x += x * c + z * s; this.eye.z += z * c - x * s; this.aim(); this.dirty = true; this.wake(); }
  // Go round the slab, all the way if you like, and higher or lower. When all of it is in the picture, it stays so.
  orbit(turn, tilt = 0) {
    const all = this.spanGoal > this.slabSpan * 0.99; this.turn += turn; this.lean = Math.max(LOW, Math.min(HIGH, this.lean + tilt)); this.zoom(all ? Infinity : this.spanGoal);
  }
  // Seen from the side or from behind, the tower would be in the way.
  get aside() { return this.over && Math.cos(this.seen().yaw) < 0.3; }
  // Turn it, as if the table stood on a wheel, or look at it from higher or lower.
  spin(turn, tilt = 0) { if (this.over) { this.orbit(turn, tilt); return; } this.turn = Math.max(-MOST_TURN, Math.min(MOST_TURN, this.turn + turn)); if (tilt) { this.tilt = this.lean = Math.max(0.15, Math.min(1.1, this.tilt + tilt)); this.aim(); } this.dirty = true; this.wake(); }
  // The span that shows the whole tower, or no more than so many storeys of it.
  whole(most = Infinity) { const [w, h] = this.room, e = this.edges(this.turn, this.lean); return 1.04 * Math.max(WING * 1.1, e.x1 - e.x0, (Math.min((most + 3) * STOREY * Math.cos(this.lean), e.y1 - e.y0) * w) / h); }
  // How wide the picture is.
  zoom(span) {
    if (this.game && this.over) { const u = this.unit; this.game.dial.to(Math.max(this.homing ? OUT : NEAREST / u, Math.min(this.most, span / u))); this.follow(); this.aim(); this.dirty = true; this.wake(); return; }
    this.spanGoal = this.over ? Math.max(NEAREST, Math.min(this.slabSpan, span)) : Math.max(5, Math.min(this.whole(), span)); this.aim(); if (this.map && !this.over && !this.way) { this.span = this.spanGoal; this.at.copy(this.goal); } this.dirty = true; this.wake(); }
  close() { this.students?.reset(); this.game = null; this.leaving = false; this.journey?.clear(); this.journey = null; this.open = this.over = false; this.way = 0; this.ends = [null, null]; this.shift = null; this.raze(); this.plan = null; this.span = 0; }
  // The slabs are made as they are needed, nearest first, and a few at a time. fine(i): how fine floor i is to be. Returns whether any are still to come.
  stock(fine = (i) => (this.over && this.isOut(i) ? 5 : this.spanGoal < 13 ? 3 : 2)) {
    const one = Math.max(this.span, this.spanGoal) / this.room[0], [r, u] = this.axes(), tall = one * Math.max(this.cy, this.h - this.cy) + STOREY + 1, wide = one * Math.max(this.cx, this.w - this.cx) + WING / 2, crosses = this.map && this.way > 0 && this.way < 1, near = (p) => { if (crosses) return true; const d = p.sub(this.at); return Math.abs(d.dot(u)) < tall && Math.abs(d.dot(r)) < wide; };
    const { floors } = this.plan, from = floors[this.chosen], away = (i) => Math.abs(floors[i].row - from.row) + 0.5 * Math.abs(floors[i].col - from.col), began = performance.now(), most = this.fresh ? 90 : 12; let late = false;
    for (const i of floors.map((_, i) => i).sort((a, b) => away(a) - away(b))) {
      const f = floors[i], s = this.slab(i); if ((this.past && this.isOut(i)) || !near(this.spotOf(f))) { s.g.visible = false; continue; }
      const level = this.mapOf(f), want = [level, this.themeAt(f), fine(i), f.here && this.spot && !this.journey ? roomAt(level, this.spot.x, this.spot.y) : null]; if (this.busy && want[2] > 3 && !s.is(...want)) { want[2] = 3; late = true; }      // it is made finer when it can be looked at
      if (!s.is(...want)) { if (performance.now() - began > most || (this.busy && !this.isOut(i))) late = true; else s.show(...want); }
      if (s.mesh && s.level) s.settle(s.level, s.theme, fine(i) >= 5);
      s.g.visible = !!s.mesh; s.g.position.copy(this.spotOf(f)); if (s.g.parent !== this.tower) this.tower.add(s.g); s.pips.visible = s.marks.visible = this.span < 45; if (s.world) s.world.visible = this.span < 90;
    }
    this.fresh = false; if (!this.journey) { this.sit(); this.name(); } if (late) this.dirty = true; return late;
  }
  // Put the hero on their slab.
  sit() { const i = this.plan.floors.findIndex((f) => f.here); if (i < 0 || !this.spot) return; const s = this.slab(i); if (this.hero.parent !== s.g) s.g.add(this.hero); this.hero.position.copy(this.spot.at); }
  // The flags with the names of the rooms are on the slab that is looked at, if it is near enough for them to be read.
  // What is near is larger than from far off, so the picture is taken to end a little sooner than it does.
  name() {
    const i = this.chosen, f = this.plan.floors[i], level = this.mapOf(f), s = this.slab(i), near = this.over ? this.isOut(i) : this.span < NAMED && !(this.map && this.isOut(i)), { g } = this.flags; g.visible = !!level && !!s.mesh && near; if (!g.visible) return; if (g.parent !== s.g) s.g.add(g);
    this.flags.show(namesOf(level, this.atlas.rooms?.get(level.level) || [], { roomAt, kinds: KINDS, floor: f, ways: this.plan.joins.filter((j) => j.from === i || j.to === i).map((j) => ({ kind: j.kind, home: j.to === i, name: this.plan.floors[j.to === i ? j.from : j.to].dungeon })) }), (x, y) => standing(KINDS[level.squares[y * COLS + x]]));
    const { yaw, tilt, at, one } = this.seen(), unit = 1 / one, right = this.axes(yaw, tilt)[0], mid = P.copy(at).sub(this.spotOf(f)).dot(right); this.flags.lay({ unit, yaw, tilt, ends: [mid - (this.cx / unit) * 0.95, mid + ((this.w - this.cx) / unit) * 0.95], hero: f.here && this.spot && this.hero.visible ? this.spot.at : null });
  }
  // Where the flags are that the hero can be sent to, in pixels: those on the slab they are on themselves.
  get posts() { const f = this.plan?.floors[this.chosen]; return f?.here && this.spot && this.flags.g.visible && this.flags.g.parent ? this.flags.spots(this.camera, this.w, this.h).filter((p) => p.x !== this.spot.x || p.y !== this.spot.y) : []; }
  light(post) { if (this.flags.light(post)) { this.dirty = true; this.wake(); } }
  // Show the way from one level to another. `trip` is from game/stairs.js, and `more` is for journey.js. Returns whether there is anything to see.
  travel(plan, atlas, trip, more) { const j = calm.matches ? null : Journey.of(this, plan, atlas, trip); if (!j) return false; this.journey = j; j.start(more); this.wake(); return true; }
  // Where floor i is in the picture: a box in its pixels, and in x, y the place for its number, at the left end of the slab. null when it is out of sight.
  // rack: its place on the tower, whether it is there or not.
  rect(i, rack = false) {
    const f = this.plan.floors[i], p = rack || this.past ? placeOf(f) : this.spotOf(f), out = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity }, v = new THREE.Vector3(), at = (x, y, z) => { v.set(p.x + x, p.y + y, p.z + z).project(this.camera); return [((v.x + 1) / 2) * this.w, ((1 - v.y) / 2) * this.h]; };
    for (const x of [SIZE.x0, SIZE.x1]) for (const [y, z] of [[SIZE.y0, FRONT], [SIZE.y1, SIZE.z0]]) { const [sx, sy] = at(x, y, z); out.left = Math.min(out.left, sx); out.right = Math.max(out.right, sx); out.top = Math.min(out.top, sy); out.bottom = Math.max(out.bottom, sy); }
    const [x, y] = at(SIZE.x0 + (f.col === this.rack.col0 || (!rack && !this.past && this.isOut(i)) ? 0 : 0.75), 0, FRONT); return out.bottom < 0 || out.top > this.h || out.right < 0 || out.left > this.w ? null : { ...out, x, y };
  }
  // How many pixels there are from one floor to the next.
  get storey() { return (STOREY * Math.cos(this.tilt) * this.room[0]) / this.span; }
  // Which floor a line meets, on the table or on the tower: -1 where there is none on it, null past its edges.
  floorAt(ray) {
    const { floors } = this.plan, out = floors.findIndex((_, i) => this.isOut(i)), b = this.rack; if (out >= 0 && !this.past) { const w = this.work, at = ray.intersectBox(new THREE.Box3(new THREE.Vector3(w.x + SIZE.x0, w.y + SIZE.y0, w.z + SIZE.z0), new THREE.Vector3(w.x + SIZE.x1, w.y + SIZE.y1, w.z + SIZE.z1)), P); if (at) return out; }
    if (this.aside) return null; const at = ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), -FRONT), P); if (!at || at.x < b.x0 || at.x > b.x1 || at.y < b.y0 || at.y > b.y1 + STOREY / 2) return null;
    return floors.findIndex((f) => { const p = placeOf(f); return Math.abs(at.x - p.x) < WING / 2 && at.y > p.y + SIZE.y0 && at.y < p.y + SIZE.y0 + STOREY; });
  }
  // Which floor is at a place in the picture.
  pick(x, y) { const ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2((x / this.w) * 2 - 1, 1 - (y / this.h) * 2), this.camera); return this.floorAt(ray.ray) ?? -1; }

  // ---- drawing ----
  // It runs only while it is open.
  wake() { if (this.on || !this.renderer || this.game) return;      // while the dial is shared the game says when (Stage.lead), so that both show the same moment
    this.on = true; this.last = performance.now(); const loop = (now) => { if (!this.on) return; if (this.game) { this.on = false; return; } const dt = Math.min(1, (now - this.last) / 1000); this.time += dt; this.last = now; if (this.tick(dt)) requestAnimationFrame(loop); else this.on = false; }; requestAnimationFrame(loop); }
  look() {
    const own = this.at, { at, tilt, yaw, lens, one, shift: [cx, cy] } = this.seen(), dist = farOff(one, this.h, lens), w = this.map ? this.way : +!this.over, { aside } = this; this.at = at;      // one: how much of the world a pixel is, in the free part of the picture, which is not always in the middle of it
    if (this.map) { if (this.table) this.table.visible = !this.past; } this.camera.fov = lens; this.camera.aspect = this.w / this.h; const b = this.rack, reach = 30 + (b.y1 - b.y0) + (b.x1 - b.x0); this.camera.near = Math.max(0.2, dist - reach); this.camera.far = dist + 300;
    this.camera.position.set(this.at.x + Math.sin(yaw) * Math.cos(tilt) * dist, this.at.y + Math.sin(tilt) * dist, this.at.z + Math.cos(yaw) * Math.cos(tilt) * dist); this.camera.lookAt(this.at); this.camera.setViewOffset(this.w, this.h, this.w / 2 - cx, this.h / 2 - cy, this.w, this.h); this.camera.updateMatrixWorld(); this.fog.near = dist + 8; this.fog.far = dist + 60; this.shop?.face(this.camera.position, this.over || (this.map && !this.past)); if (this.map && this.shop?.seat) this.shop.seat.visible = false;
    const key = this.set.key, wide = Math.min(16, Math.max(4.4, one * this.room[0] * 0.62)); key.target.position.copy(this.at); P.copy(this.sun); P.x *= -w * Math.max(-1, Math.min(1, yaw / 0.3)); P.applyAxisAngle(UP, (yaw + 0.2 * Math.sin(2 * yaw) - 0.3 * Math.sin(yaw) ** 3) * (1 - w) + yaw * 0.35 * w);      // always in front of the tower, on the side that can be seen. Over the slab it goes round with the camera, as if the slab were on a wheel, and never throws the shadow of the tower on it
    this.holder.visible = !aside; if (aside) for (const s of this.slabs.values()) if (s.g.position.z < FRONT) s.g.visible = false;
    key.position.copy(this.at).add(P); this.set.rim.position.copy(this.back).applyAxisAngle(UP, yaw); this.at = own; this.students?.place(); if (Math.abs(key.shadow.camera.right - wide) > 0.4) { Object.assign(key.shadow.camera, { left: -wide, right: wide, top: wide, bottom: -wide }); key.shadow.camera.updateProjectionMatrix(); }
  }
  tick(dt) {
    if (!this.w || !this.open) return false; const frame = Math.floor(this.time * FPS), pose = frame !== this.frame, still = calm.matches; this.frame = frame; const draw = () => { const lamp = this.clay.userData.clay.uClayLamp.value, was = lamp.clone(), much = this.students.soft, { right, far } = this.set.key.shadow.camera; if (much) lamp.lerp(was.clone().set((much * far) / (2 * right), (much * 14) / (2 * right)), 1 - this.way); this.renderer.render(this.scene, this.camera); lamp.copy(was); this.onDraw?.(); };
    if (this.span === 0) { this.at.copy(this.goal); this.span = this.spanGoal; }
    // From the rack one comes to the slab first, and only then the dial goes on into the game.
    const shared = this.over && this.game; if (shared) { dt = Math.min(dt, 0.05); const { dial } = shared, was = this.home, held = this.way > 0.35 && !still; if (!held) this.rest(); if (still) dial.set(dial.goal); if (!held && dial.step(dt)) this.dirty = true; this.home = still ? this.homing : was + Math.max(-dt * 3, Math.min(dt * 3, this.homing - was)); if (this.home !== was || this.leaving) this.dirty = true; this.follow(); }
    if (this.map && this.way !== +!this.over) { const to = +!this.over, by = (Math.min(dt, 0.05) / LONG) * (this.leaving ? 1.8 : 1); this.way = still ? to : to ? Math.min(1, this.way + by) : Math.max(0, this.way - by); this.dirty = true; }
    if (this.later.length && !this.busy) { this.later.shift()(); this.dirty = true; }
    const k = still ? 1 : 1 - Math.exp(-dt * 8), turning = Math.abs(this.yaw - this.turn) + Math.abs(this.tilt - this.lean) > 0.002; if (turning) { this.yaw += (this.turn - this.yaw) * k; this.tilt += (this.lean - this.tilt) * k; this.aim(); }
    const shifting = !!this.shift; if (shifting) { const s = this.shift; s[0] += (this.cx - s[0]) * k; s[1] += (this.cy - s[1]) * k; if (Math.hypot(this.cx - s[0], this.cy - s[1]) < 0.5) this.shift = null; }
    const moving = turning || shifting || this.at.distanceTo(this.goal) > 0.004 || Math.abs(this.span - this.spanGoal) > 0.01; if (moving) { this.at.lerp(this.goal, k); this.span += (this.spanGoal - this.span) * k; }
    if (this.students?.tick(dt, still)) this.dirty = true;
    if (!moving && !this.dirty) return true; this.dirty = false; this.stock(); this.look(); draw(); return true;
  }
}
