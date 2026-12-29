// Draws the clay map: the level the hero is on, as one layer cut out of the block, in a corner of the window, or all of them in the whole block. It only draws:
// ui/tower.js decides when, and hears the clicks. One canvas does both jobs and moves between them.
// The block is a giant lump of clay cut open at the front (models/bodies/block.js). Each level is a hollow dug as far as the
// hero has seen, stairways are scored into the cut between them, and on top is a meadow with the way in (game/meadow.js).
// It turns as if on a stand, under a lamp that stays put.
import * as THREE from 'three';
import { clay, claySet, hop, setupRenderer } from 'claymation/kit';
import { ITEMS, KINDS, extent, find, roomAt } from '../game/atlas.js';
import { meadow } from '../game/meadow.js';
import { SKY } from '../game/tower.js';
import { COLS, ROWS } from '../protocol.js';
import { EARTH, FRONT, HIGH, SILL, STOREY, WING, blockOf, brim, carved, cellOf, cutOf, face, falls, hollowOf, hollowed, plug, segmentOf, side, spot, strata, turf, way } from '../models/bodies/block.js';
import { DEEP, SQUARE, WIDE, dough, heightOf, place, relief } from '../models/bodies/relief.js';
import * as shelf from '../models/shelf.js';
import { Journey } from './journey.js';
import { FPS } from './stage.js';
import { themeFor } from './themes.js';

// The lamp is low and in front, so that it shines into the hollows.
const LIGHT = [0xffe6c6, 2.5, [-1.9, 2.8, 5.2], 0xe2dcff, 0xb09490, 1.35, 0xffd9a8, 0.6, 1.08];
const MAX_PIXELS = 3e6, FOV = 14, TILT = 0.45, TURN = 0.42, MOST_TURN = 1.2, AIR = 2.3, CORNER = [0.8, -0.18];      // TILT: how far the camera looks down. TURN: how far round the block stands, and MOST_TURN the furthest it goes: its back is not made. AIR: from one Plane to the next. CORNER: the tilt and the turn of the piece in the corner
const AIRY = (f) => f.dungeon === SKY;
// Which model stands for each kind of place, drawn larger than life so that it can be found.
const MARKS = { up: 'S_upstair', down: 'S_dnstair', 'branch up': 'S_brupstair', 'branch down': 'S_brdnstair', altar: 'S_altar', fountain: 'S_fountain', throne: 'S_throne', sink: 'S_sink', grave: 'S_grave', portal: 'S_magic_portal' };
const DOORS = { door: 0x3f9bf0, doorway: 0x6fd06a };      // a dot of dough where a hallway is stuck on: blue for a shut door, green for a way through
export const PIPS = { weapon: 0xc9cfd8, armor: 0x8fa7c4, ring: 0xf3cd4b, amulet: 0xf0a83c, tool: 0xb4733a, food: 0x8fcf72, potion: 0xe88fb0, scroll: 0xf6f0e4, spellbook: 0x8a5ab0, wand: 0x7fe0d8, coin: 0xf3cd4b, gem: 0x7fb8f0, rock: 0x9a95a3, boulder: 0x8a8590, corpse: 0xc8806a, statue: 0xb5aeb8 };
const wobble = (n, k) => { const v = Math.sin(n * 127.1 + k * 311.7) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; };      // -1 to 1, the same every time
const BLANK = new Uint8Array(COLS * ROWS);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color(), UP = new THREE.Vector3(0, 1, 0);
const STYLE = { 'The Gnomish Mines': 'mines', Sokoban: 'sokoban', Gehennom: 'gehennom', "Vlad's Tower": 'gehennom', 'Fort Ludios': 'ludios' };
// A floor nobody has drawn yet still has the clay of its part of the dungeon.
const themeOf = (floor, level) => (level ? themeFor(level.style, level.name) : themeFor(STYLE[floor?.dungeon] || 'main', floor?.dungeon === 'The Quest' ? `Home ${floor.n}` : floor?.dungeon === 'The Elemental Planes' ? floor.title.replace('Plane of ', '') : `Dlvl:${floor?.n || 1}`));

// The clay of a layer of the block: the colour of the floor in it, with some earth.
const layerOf = (theme) => dough(theme).wall.lerp(EARTH, 0.38);

// Many copies of a model, drawn in one go: `spots` are [x, y, z, scale, colour, turn].
function copies(model, spots) {
  const g = new THREE.Group(); model.updateMatrixWorld(true);
  model.traverse((m) => {
    if (!m.isMesh) return; const many = new THREE.InstancedMesh(m.geometry, m.material, spots.length); many.castShadow = many.receiveShadow = true; many.frustumCulled = false;
    spots.forEach(([x, y, z, s, color, turn = 0], i) => { many.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromAxisAngle(UP, turn), S.setScalar(s)).multiply(m.matrixWorld)); if (color !== undefined) many.setColorAt(i, C.set(color)); }); g.add(many);
  });
  return g;
}

// One floor: its slab of dough, or its floor in the block, and what stands on it.
class Slab {
  constructor(view, { lumpy = false, hollow = null } = {}) { this.view = view; this.lumpy = lumpy; this.hollow = hollow; this.place = hollow ? spot : place; this.high = hollow ? cutOf : heightOf; this.g = new THREE.Group(); this.marks = new THREE.Group(); this.pips = new THREE.Group(); this.mesh = null; this.g.add(this.marks, this.pips); }
  // What the hero has seen of a level, or a lump of dough when they have seen nothing.
  show(level, theme, fine, room = null) {
    const lit = room ? Math.min(...room) * 1000 + room.size : 0; if (this.done && this.level === level && this.fine === fine && this.lit === lit && this.theme?.wall === theme.wall) return; this.scrape();
    const geo = this.hollow ? carved(level?.squares || BLANK, theme, this.hollow, { fine, room }) : level && relief(level.squares, theme, { fine, room });
    if (geo) { this.mesh = new THREE.Mesh(geo, this.view.clay); this.mesh.castShadow = this.mesh.receiveShadow = true; this.g.add(this.mesh); }
    else if (this.lumpy) { const add = (m) => { if (!this.done || this.mesh) return; this.mesh = copies(m, [[0, 0, 0, 1, dough(theme).wall]]); this.g.add(this.mesh); this.view.dirty = true; }, m = shelf.get({ kind: 'prop', name: 'lump' }, add); this.done = true; if (m) add(m); }
    if (this.level !== level || !this.done) this.furnish(level); Object.assign(this, { done: true, level, theme, fine, lit }); this.view.dirty = true;
  }
  scrape() { if (!this.mesh) return; this.g.remove(this.mesh); if (this.mesh.isMesh) this.mesh.geometry.dispose(); else this.mesh.traverse((m) => m.dispose?.()); this.mesh = null; }
  furnish(level) {
    const now = this.now = {}; this.empty(this.marks); this.empty(this.pips); if (!level) return; const at = new Map(), pips = [];
    const doors = []; level.squares.forEach((k, i) => { const kind = KINDS[k]; if (DOORS[kind]) { const [x, z, sag] = this.place(i % COLS, Math.floor(i / COLS)); doors.push([x, this.high(kind) + sag - 0.01, z, 0.75, DOORS[kind]]); } if (!MARKS[kind]) return; const [x, z, sag] = this.place(i % COLS, Math.floor(i / COLS)); if (!at.has(kind)) at.set(kind, []); at.get(kind).push([x, this.high(kind) + sag - 0.005, z, SQUARE * (/up|down|portal/.test(kind) ? 2.6 : 2.1)]); });
    level.items.forEach((k, i) => { if (!k) return; const [x, z, sag] = this.place(i % COLS, Math.floor(i / COLS)), kind = ITEMS[k], big = kind === 'boulder' ? 1.15 : 0.95; pips.push([x, this.high(KINDS[level.squares[i]]) + sag + 0.005, z, big, PIPS[kind] ?? 0xb4733a]); });
    const put = (group, spec, spots) => { const add = (m) => { if (this.now !== now) return; group.add(copies(m, spots)); this.view.dirty = true; }, m = shelf.get(spec, add); if (m) add(m); };
    if (doors.length) put(this.marks, { kind: 'prop', name: 'pip' }, doors); if (this.hollow && !this.hollow.open && at.has('up')) put(this.marks, { kind: 'prop', name: 'ladder' }, [...at.get('up'), ...(at.get('branch up') || [])].map(([x, , z]) => [x, 0, z - 0.13, 1]));
    for (const [kind, spots] of at) put(this.marks, { kind: 'terrain', sym: MARKS[kind], color: 7 }, spots); if (pips.length) put(this.pips, { kind: 'prop', name: 'pip' }, pips);
  }
  empty(group) { for (const c of [...group.children]) { c.traverse((m) => m.dispose?.()); group.remove(c); } }
  drop() { this.now = null; this.done = false; this.empty(this.marks); this.empty(this.pips); this.scrape(); this.nook?.geometry.dispose(); this.plug?.geometry.dispose(); this.g.removeFromParent(); }
}

export class TowerView {
  // Without a picture of its own it only makes the clay, in `tower`, for somebody else to show (hall.js).
  // room(floor): how wide the mouth of a level must be, at the least.
  constructor({ picture = true, room = () => 0 } = {}) {
    this.least = room; this.scene = new THREE.Scene(); if (picture) this.frameUp();
    this.clay = clay(0xffffff, { vertexColors: true, scale: 3.2, prints: 1, detail: 1, shine: 0.35, boil: 0.003 }); this.dull = clay(0xcfc6cc, { vertexColors: true, scale: 3.2, prints: 1, detail: 1, shine: 0.2, boil: 0.003 });      // for the floors nobody is looking at, close to
    this.here = new Slab(this, { hollow: { open: true } }); this.piece = new THREE.Group(); this.corner = new THREE.Group(); this.corner.add(this.here.g, this.piece); this.tower = new THREE.Group(); this.frameworks = new THREE.Group(); this.cut = new THREE.Group(); this.tower.add(this.frameworks, this.cut); this.scene.add(this.corner, this.tower);
    this.hero = new THREE.Group(); this.slabs = new Map(); this.faces = new Map(); this.ways = []; this.crumbs = clay(0xffffff, { scale: 3 }); this.journey = null; this.corked = null; this.uncork = Infinity; this.seat = null; this.water = clay(0x4f9fe0, { scale: 3, shine: 1 }); this.shade = new THREE.MeshBasicMaterial({ color: 0x4a2c10, transparent: true, opacity: 0.3 }); this.open = false; this.on = false; this.time = 0; this.frame = -1; this.dirty = true;
    this.at = new THREE.Vector3(); this.goal = new THREE.Vector3(); this.span = this.spanGoal = 6; this.yaw = this.turn = TURN; this.tilt = TILT; this.w = this.h = 0; this.cx = this.cy = 0;
  }
  frameUp() {
    this.canvas = document.createElement('canvas'); this.canvas.className = 'towerview'; this.canvas.setAttribute('aria-hidden', 'true');
    const r = this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true }); r.setClearColor(0, 0);
    this.camera = new THREE.PerspectiveCamera(FOV, 1, 1, 400); const set = this.set = claySet(this.scene, { light: LIGHT, size: 8, shadowSize: 6 }); set.backdrop.visible = false; setupRenderer(r, set);
    set.key.shadow.camera.far = 60; set.key.shadow.camera.updateProjectionMatrix(); this.sun = set.key.position.clone().multiplyScalar(1.6); this.back = set.rim.position.clone();
  }

  // How big the canvas is, and where in it the middle of the picture goes.
  fit(w, h, cx = w / 2, cy = h / 2) {
    if (w === this.w && h === this.h && cx === this.cx && cy === this.cy) return; Object.assign(this, { w, h, cx, cy, dirty: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, Math.sqrt(MAX_PIXELS / (w * h)))); this.renderer.setSize(w, h, false);
  }

  // ---- the corner ----
  // Who the hero is, and where. They stand on whichever floor is theirs.
  stand(who, x, y, kind) {
    if (!who) { this.hero.visible = false; return; } this.hero.visible = true; const [px, pz, sag] = place(x, y), [, , low] = spot(x, y); this.spot = { x, y, px, pz, y0: heightOf(kind) + sag, cut: cutOf(kind) + low }; this.hero.position.set(px, this.spot.cut, pz); this.dirty = true;
    const spec = { kind: 'creature', name: who.name, letter: who.letter, color: who.color, ...(who.wears && { wears: who.wears }) }, key = shelf.keyOf(spec); if (key === this.who) return; this.who = key;
    const put = (m) => { if (this.who !== key) return; this.hero.clear(); const o = m.clone(); o.scale.setScalar(SQUARE * 3); this.hero.add(o); this.dirty = true; this.wake(); }, m = shelf.get(spec, put); if (m) put(m);
  }
  // The level the hero is on, as the atlas has it.
  level(level) { this.now = level; if (!this.open) this.showCorner(); }
  showCorner() {
    const l = this.now; this.corner.visible = true; this.tower.visible = false; if (!l) return; const theme = themeOf(null, l), { b, hollow, tint } = segmentOf(l, layerOf(theme)), key = [theme.wall, ...Object.values(b), ...Object.values(hollow)].join();
    if (key !== this.cutAs) { this.cutAs = key; for (const m of [...this.piece.children]) { m.geometry.dispose(); m.removeFromParent(); } for (const g of [face(b, 0, 0, tint, { hollow }), brim(b, tint, hollow), side(b, -1, tint), side(b, 1, tint)]) this.add(g, this.clay, undefined, this.piece); }
    this.here.hollow = hollow; this.here.show(l, theme, false, this.spot && roomAt(l, this.spot.x, this.spot.y)); this.here.pips.visible = false; this.corner.add(this.hero); if (this.spot) this.hero.position.set(this.spot.px, this.spot.cut, this.spot.pz);
    // Fill the picture with it. The camera is there at once, as the piece is.
    const [tilt, yaw] = CORNER, [r, u] = this.axes(yaw, tilt), wide = Math.abs(r.x) * (b.x1 - b.x0) + Math.abs(r.z) * (b.z1 - b.z0), tall = Math.abs(u.x) * (b.x1 - b.x0) + u.y * (b.y1 - b.y0) + Math.abs(u.z) * (b.z1 - b.z0);
    this.goal.set((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2); this.spanGoal = 1.07 * Math.max(wide, (tall * this.w) / Math.max(1, this.h)); this.span = 0; this.dirty = true; this.wake();
  }

  // ---- the block ----
  // Where a floor is, in the block's own measure. The Elemental Planes are not in it: they hang in the air above, a little crooked.
  spotOf(f) { return AIRY(f) ? new THREE.Vector3(0, this.block.y1 + 2.2 - f.row * AIR, -0.9) : new THREE.Vector3(f.col * WING, -f.row * STOREY, 0); }
  poseOf(f) { const m = new THREE.Matrix4(); if (!AIRY(f)) return m.setPosition(this.spotOf(f)); const n = f.row * 7; return m.makeRotationFromEuler(new THREE.Euler(0.03 * wobble(n, 1), 0.09 * wobble(n, 2), 0.035 * wobble(n, 3))).setPosition(this.spotOf(f)); }
  mapOf(f) { return (f.level !== null && this.atlas.get(f.level)) || null; }
  // Where a stairway meets the cut: straight in front of the stairs, under the floor or over the hollow. When they have not been
  // found it is the middle, and where nothing is carved it is the thumb mark.
  gate(i, below, ...kinds) {
    const f = this.plan.floors[i], l = this.mapOf(f), h = this.hollows[i], at = this.spotOf(f), all = l ? find(l, ...kinds) : [], s = all.find((a) => a.kind === kinds[0]) || all[0]; if (!h) return { x: at.x, y: at.y + (below ? 0.22 : 0.7), known: false };
    const x = s ? spot(s.x, s.y)[0] : (h.l + h.r) / 2; return { x: at.x + Math.max(h.l + 0.2, Math.min(h.r - 0.2, x)), y: at.y + (below ? -SILL - 0.03 : HIGH + 0.06), known: !!s };
  }
  // The clay of a floor. One that has not been drawn is the colour of the others in its part of the dungeon.
  themeAt(f) { const own = this.mapOf(f); if (own || /Doom|Quest|Planes/.test(f.dungeon)) return themeOf(f, own); const kin = this.plan.floors.find((o) => o.dungeon === f.dungeon && this.mapOf(o)); return kin ? themeOf(kin, this.mapOf(kin)) : themeOf(f, null); }
  // Every layer of the block has the colour of the floor in it, with some earth. Where there is none it is as the main dungeon is there, or was last known to be.
  layers() {
    const own = new Map(), floors = this.plan.floors.filter((f) => !AIRY(f)), main = floors.filter((f) => f.col === 0).sort((a, b) => a.row - b.row);
    return (col, row) => { const key = `${col},${row}`; if (!own.has(key)) { const f = floors.find((o) => o.col === col && o.row === row) || main.filter((o) => o.row <= row).at(-1) || main[0]; own.set(key, f ? layerOf(this.themeAt(f)) : EARTH); } return own.get(key); };
  }
  add(geo, material = this.clay, row, into = this.frameworks) { const m = new THREE.Mesh(geo, material); m.castShadow = m.receiveShadow = true; if (row !== undefined) m.userData.row = row; into.add(m); return m; }
  // top: whether it goes up to the grass, or is a piece from further down, cut off flat.
  build(tower, atlas, chosen, quick, top = true) {
    this.open = true; this.plan = tower; this.atlas = atlas; this.corner.visible = false; this.tower.visible = true; this.born = this.time - (quick || calm.matches ? 9 : 0); this.raze();
    const under = tower.floors.filter((f) => !AIRY(f)), b = this.block = blockOf(under), tint = this.tint = strata(b, this.layers()); this.hollows = tower.floors.map((f) => (AIRY(f) ? null : hollowOf(this.mapOf(f), this.least(f)))); this.poses = tower.floors.map((f) => this.poseOf(f)); this.taken = new Map(under.map((f) => [`${f.col},${f.row}`, tower.floors.indexOf(f)]));
    for (const s of [-1, 1]) this.add(side(b, s, tint)); const land = this.land = meadow(atlas.seed, b, [b.col0, b.col1], WING); if (top) this.plant(land); else this.lid(b);
    // Down from the meadow, and from each floor to the next. A broad stairway where the hero knows the stairs at both ends, a scratch otherwise.
    // hi and lo: the floors it joins. above and below: their rows.
    const cut = (from, to, o, hi, lo) => { const below = tower.floors[lo].row, above = hi < 0 ? below : tower.floors[hi].row; this.ways.push({ mesh: this.add(way(b, from, to, { tint, ...o }), this.clay, above), hi, lo, above, below }); }, first = this.taken.get(`0,${b.row0}`); if (top && first !== undefined) cut({ x: land.door.x, y: b.y1 - 0.2 }, this.gate(first, false, 'up'), { lane: 0.42 }, -1, first);
    under.forEach((f) => {
      const i = tower.floors.indexOf(f), next = this.taken.get(`${f.col},${f.row + 1}`), below = tower.floors[next]; if (!below || (below.dungeon !== f.dungeon && !/Gehennom/.test(below.dungeon))) return; const from = this.gate(i, true, 'down'), to = this.gate(next, false, 'up');
      cut(from, to, from.known && to.known ? { lane: 0.15 } : { lane: 0.15, wide: 0.036, dark: 0.55 }, i, next);
    });
    for (const j of tower.joins) {
      const f = tower.floors[j.from], g = tower.floors[j.to]; if (j.kind === 'portal') { this.beads(j); continue; }
      const [hi, lo] = f.row <= g.row ? [j.from, j.to] : [j.to, j.from]; cut(this.gate(hi, true, hi === j.from ? 'branch down' : 'down'), this.gate(lo, false, lo === j.from ? 'branch up' : 'up'), { lane: 0.4 }, hi, lo);
    }
    this.turn = land.flow * TURN; this.tilt = TILT; this.yaw = quick || calm.matches ? this.turn : this.turn * 0.1; this.fresh = true; this.choose(chosen, true); if (!quick) { this.at.copy(this.goal); this.span = this.spanGoal * 0.72; } this.wake();
  }
  // Beads pressed into the clay, from a portal to where it leads.
  beads(j) {
    const plan = this.plan, a = this.gate(j.from, true, 'portal'), b = this.gate(j.to, true, 'portal', 'up'), low = Math.min(a.y, b.y) - 0.28, pts = [[a.x, a.y], [a.x, low], [b.x, low], [b.x, b.y]], out = [];
    for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / 0.22)); for (let k = i > 1 ? 1 : 0; k <= n; k++) out.push([x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n, FRONT + 0.03, 0.75]); }
    this.put({ kind: 'prop', name: 'spark' }, out, plan);
  }
  // loose: it stands on the grass, and jumps when the block is dropped.
  put(spec, spots, plan = this.plan, into = this.frameworks, loose = false) { const add = (m) => { if (this.plan !== plan) return; const g = copies(m, spots); g.userData.loose = loose; into.add(g); this.dirty = true; }, m = shelf.get(spec, add); if (m) add(m); }
  // The grass and all that stands on it, the water, and the shadow of it all: for the block, or for a piece of it.
  // fall: whether the stream goes over the side of this piece.
  plant(land, b = this.block, into = this.frameworks, { top = true, foot = true, fall = true } = {}) {
    if (fall) this.add(falls(b, land, foot), this.clay, undefined, into); if (top) this.grow(land, b, into); if (!foot) return;
    if (fall) { const pool = this.add(new THREE.SphereGeometry(1, 24, 10), this.water, undefined, into); pool.scale.set(0.5, 0.06, 0.62); pool.position.set((land.flow > 0 ? b.x1 : b.x0) + land.flow * 0.32, b.y0 + 0.02, land.streamAt(land.flow > 0 ? b.x1 : b.x0)); }
    // The shadow falls to one side, as in an old picture.
    const s = new THREE.Shape(), over = land.flow * 1.5; s.moveTo(b.x0 + 0.1, -b.z1 + 0.05); s.lineTo(b.x1 - 0.1, -b.z1 + 0.05); s.lineTo(b.x1 + Math.max(0, over), -b.z1 + 1.1); s.lineTo(b.x1 + Math.max(0, over), -b.z0 + 0.6); s.lineTo(b.x0 + Math.min(0, over), -b.z0 + 0.6); s.lineTo(b.x0 + Math.min(0, over), -b.z1 + 1.1); s.closePath();
    const g = this.add(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2), this.shade, undefined, into); g.castShadow = g.receiveShadow = false; g.position.y = b.y0 + 0.01;
  }
  lid(b) { const m = this.add(new THREE.BoxGeometry(b.x1 - b.x0 - 0.1, 0.3, b.z1 - b.z0 - 0.1, 1, 1, 1), clay(this.layers()(0, b.row0), { scale: 3.2 })); m.position.set((b.x0 + b.x1) / 2, b.y1 - 0.17, (b.z0 + b.z1) / 2); }
  grow(land, b, into) {
    const d = land.door, sets = new Map(), prop = (name) => ({ kind: 'prop', name }), put = (spec, t, color, rise = 0) => { const key = shelf.keyOf(spec); if (!sets.has(key)) sets.set(key, [spec, []]); sets.get(key)[1].push([t.x, b.y1 + t.y + rise, t.z, t.scale, color, t.turn]); };
    this.add(turf(b, land), this.clay, undefined, into);
    for (const t of land.things) {
      if (t.x < b.x0 || t.x >= b.x1) continue;      // it stands on another piece
      if (t.model === 'tree') { if (land.look.crown !== 'pine') put(prop('trunk'), t); else put(prop('trunk'), { ...t, scale: t.scale * 0.8 }); put(prop(land.look.crown), t, t.color); } else if (t.model === 'flower') { put(prop('stalk'), t); put(prop('flower'), t, t.color); }
      else put(t.model === 'stone' ? { kind: 'object', name: 'boulder', color: 7 } : t.model === 'toadstool' ? { kind: 'decor', name: 'toadstool' } : prop(t.model), t, t.color, t.model === 'stone' ? -0.03 : 0);
    }
    if (d.x > b.x0 && d.x < b.x1) put(prop(`way-${d.style}`), { ...d, y: land.height(d.x, d.z) - 0.02, scale: 1.05, turn: 0 }); for (const [spec, spots] of sets.values()) this.put(spec, spots, this.plan, into, true);
  }
  raze() { for (const s of this.slabs.values()) s.drop(); this.slabs.clear(); for (const m of this.faces.values()) { m.geometry.dispose(); m.removeFromParent(); } this.faces.clear(); this.ways = []; this.cut.visible = this.frameworks.visible = true; for (const c of [...this.frameworks.children]) { if (c.isMesh) c.geometry.dispose(); else c.traverse((m) => m.dispose?.()); this.frameworks.remove(c); } }
  choose(i, now) { this.chosen = i; this.aim(); if (now && calm.matches) this.at.copy(this.goal); this.dirty = true; this.wake(); }
  // The free part of the picture, in pixels, and the edges of the block.
  get room() { return [2 * Math.min(this.cx, this.w - this.cx), 2 * Math.min(this.cy, this.h - this.cy)]; }
  // The directions across and up the picture.
  axes(yaw = this.yaw, tilt = this.tilt) { const s = Math.sin(tilt), c = Math.cos(tilt); return [new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)), new THREE.Vector3(-Math.sin(yaw) * s, c, -Math.cos(yaw) * s)]; }
  edges(yaw) {
    const [r, u] = this.axes(yaw), b = this.block, e = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity }, box = (x0, x1, y0, y1, z0, z1) => { for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) { P.set(x, y, z); const h = P.dot(r), v = P.dot(u); e.x0 = Math.min(e.x0, h); e.x1 = Math.max(e.x1, h); e.y0 = Math.min(e.y0, v); e.y1 = Math.max(e.y1, v); } };
    box(b.x0 - 1.1, b.x1 + 0.5, b.y0 - 0.4, b.y1 + 0.9, b.z0, b.z1); for (const f of this.plan.floors) if (AIRY(f)) { const p = this.spotOf(f); box(p.x - WIDE / 2, p.x + WIDE / 2, p.y - 0.3, p.y + 0.4, p.z - DEEP / 2, p.z + DEEP / 2); } return e;
  }
  // Look at the chosen floor, but not past the edges of the block: when all of it fits, it stays in the middle.
  aim() {
    const [w, h] = this.room, e = this.edges(), [r, u] = this.axes(), p = this.spotOf(this.plan.floors[this.chosen]).add(new THREE.Vector3(this.lean(this.chosen), 0.4, 0)), tall = (this.spanGoal * h) / w, x = p.dot(r), y = p.dot(u), within = (v, a, b, size) => (b - a <= size ? (a + b) / 2 : Math.max(a + size / 2, Math.min(b - size / 2, v)));
    this.goal.copy(p).addScaledVector(r, within(x, e.x0, e.x1, this.spanGoal) - x).addScaledVector(u, within(y, e.y0, e.y1, tall) - y);
  }
  // How far to one side the middle of what has been dug of a floor is. It only matters from close by.
  lean(i) { const h = this.hollows[i]; return h ? ((h.l + h.r) / 2) * Math.max(0, Math.min(1, (13 - this.spanGoal) / 3)) : 0; }
  // Turn it, as if it stood on a stand, or look at it from higher or lower.
  spin(turn, tilt = 0) { this.turn = Math.max(-MOST_TURN, Math.min(MOST_TURN, this.turn + turn)); this.tilt = Math.max(0.08, Math.min(1.1, this.tilt + tilt)); if (tilt) this.aim(); this.dirty = true; this.wake(); }
  // The span that shows the whole block, or no more than so many storeys of it.
  whole(most = Infinity) { const [w, h] = this.room, e = this.edges(this.turn), rows = this.plan.floors.map((f) => f.row), lean = (Math.min(most, Math.max(...rows) - Math.min(...rows) + 1) * STOREY * Math.sin(this.tilt)) / 2;      // lean: how much nearer the top is than the middle
    return (2 * lean * Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * w) / this.h + Math.max(WIDE * 1.1, e.x1 - e.x0, (Math.min(most * STOREY * Math.cos(this.tilt), e.y1 - e.y0) * w) / h); }
  // How many of the block's measures the picture is wide.
  zoom(span) { this.spanGoal = Math.max(5, Math.min(this.whole(), span)); this.aim(); this.dirty = true; this.wake(); }
  close() { this.journey?.clear(); this.journey = null; this.open = false; this.plan = null; this.raze(); this.corner.add(this.hero); this.span = 0; this.showCorner(); }
  // The cut face of one level's clay.
  faceOf(b, col, row, tint = this.tint) { const i = this.taken.get(`${col},${row}`), hollow = this.hollows[i] || null; return face(b, col, row, tint, { hollow, thumb: i !== undefined && !hollow }); }
  // What can be seen of the cut, and the floors in it, are made as they are needed: plainer when there are many. All at once
  // when the map opens, then a few at a time.
  stock() {
    const one = Math.max(this.span, this.spanGoal) / this.room[0], [r, u] = this.axes(), tall = one * Math.max(this.cy, this.h - this.cy) + STOREY, wide = one * Math.max(this.cx, this.w - this.cx) + WIDE / 2, near = (p) => { const d = p.sub(this.at); return Math.abs(d.dot(u)) < tall + WIDE * 0.2 && Math.abs(d.dot(r)) < wide; };
    const fine = this.spanGoal < 15, began = performance.now(), b = this.block, away = (f) => Math.abs(f.row - this.plan.floors[this.chosen].row); let made = 0; const late = () => { if (!this.fresh && made && performance.now() - began > 12) { this.dirty = true; return true; } made++; return false; };
    for (let row = b.row0; row <= b.row1; row++) for (let col = b.col0; col <= b.col1; col++) {
      const key = `${col},${row}`; if (this.faces.has(key) || !near(P.set(col * WING, -row * STOREY, FRONT)) || late()) continue;
      this.faces.set(key, this.add(this.faceOf(b, col, row), this.clay, undefined, this.cut));
    }
    const seen = new Set(), show = this.plan.floors.map((f, i) => i).filter((i) => (AIRY(this.plan.floors[i]) || this.hollows[i]) && near(this.spotOf(this.plan.floors[i]))).sort((a, c) => away(this.plan.floors[a]) - away(this.plan.floors[c]));
    for (const i of show) {
      seen.add(i); const f = this.plan.floors[i], level = this.mapOf(f), hollow = this.hollows[i]; let s = this.slabs.get(i); if ((!s || s.fine !== fine) && late()) continue;
      if (!s) {
        s = new Slab(this, { lumpy: !hollow, hollow }); this.slabs.set(i, s); this.tower.add(s.g);
        if (hollow) for (const [name, make] of [['nook', hollowed], ['plug', plug]]) { if (name === 'plug' && i !== this.corked && this.time - this.born > 2) continue; const m = s[name] = new THREE.Mesh(make(b, f.col, f.row, this.tint, hollow), this.clay); m.castShadow = m.receiveShadow = true; s.g.add(m); }
      }
      s.show(level, this.themeAt(f), fine, f.here && this.spot ? roomAt(level, this.spot.x, this.spot.y) : null); if (s.mesh?.isMesh) s.mesh.material = i === this.chosen || !fine ? this.clay : this.dull; s.g.visible = true;
    }
    this.sit();
    for (const [i, s] of this.slabs) if (!seen.has(i)) { s.g.visible = false; if (this.slabs.size > 40) { if (this.hero.parent === s.g) this.hero.removeFromParent(); s.drop(); this.slabs.delete(i); } } this.fresh = false;
  }
  // Put the hero on their floor, if it can be seen: where they are, or for a moment where they were (journey.js).
  sit() {
    const i = this.seat?.i ?? this.plan.floors.findIndex((f) => f.here), s = this.slabs.get(i); if (!s || !this.spot) return; if (this.hero.parent !== s.g) s.g.add(this.hero);
    const [x, z, y] = this.seat?.kind ? spot(this.seat.x, this.seat.y) : [this.spot.px, this.spot.pz, 0]; this.lift = this.seat?.kind ? cutOf(this.seat.kind) + y : AIRY(this.plan.floors[i]) ? this.spot.y0 : this.spot.cut; this.hero.position.set(x, this.lift, z);
  }
  // Show the way from one level to another. `trip` is from game/stairs.js. Returns whether there is anything to see.
  travel(tower, atlas, trip, more) { const j = Journey.of(this, tower, trip); if (!j || calm.matches) return false; this.build(tower, atlas, j.to, true); this.journey = j; j.start(more); this.wake(); return true; }
  // Where floor i is in the picture: a box in its pixels, and in x, y the place for its number, at the edge of the clay beside it. null when it is out of sight.
  rect(i) {
    const f = this.plan.floors[i], p = this.spotOf(f), h = this.hollows[i] || { l: -0.6, r: 0.6 }, sky = AIRY(f), out = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity }, v = new THREE.Vector3(), at = (x, y, z) => { v.set(p.x + x, p.y + y, p.z + z).project(this.camera); return [((v.x + 1) / 2) * this.w, ((1 - v.y) / 2) * this.h]; };
    for (const x of sky ? [-1.6, 1.6] : [h.l, h.r]) for (const y of [0, sky ? 0.3 : HIGH]) { const [sx, sy] = at(x, y, sky ? 0 : FRONT); out.left = Math.min(out.left, sx); out.right = Math.max(out.right, sx); out.top = Math.min(out.top, sy); out.bottom = Math.max(out.bottom, sy); }
    const [x, y] = at(-WING / 2 + (f.col === this.block.col0 || sky ? -0.05 : 0.42), 0.45, sky ? 0 : FRONT); return out.bottom < 0 || out.top > this.h || out.right < 0 || out.left > this.w ? null : { ...out, x, y };
  }
  // How far down the picture the ground meets the sky: a little above the far foot of the block.
  get horizon() { const b = this.block, v = new THREE.Vector3((b.x0 + b.x1) / 2, b.y0, b.z0 - 7).project(this.camera); return ((1 - v.y) / 2) * this.h; }
  // How many pixels there are from one floor to the next.
  get storey() { return (STOREY * Math.cos(this.tilt) * this.room[0]) / this.span; }
  // Which floor's clay a line meets in the cut: -1 where there is no floor in it, null past the edge of the block.
  floorAt(ray) { const b = this.block, at = ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), -FRONT), P); return at && at.x > b.x0 && at.x < b.x1 && at.y > b.y0 && at.y < b.y1 ? this.taken.get(`${cellOf(b, at.x, at.y)}`) ?? -1 : null; }
  // Which floor is at a place in the picture: the clay of its level in the cut, or a Plane in the air.
  pick(x, y) {
    const ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2((x / this.w) * 2 - 1, 1 - (y / this.h) * 2), this.camera); const i = this.floorAt(ray.ray); if (i !== null) return i;
    return this.plan.floors.findIndex((f, i) => { const r = AIRY(f) && this.rect(i); return r && x > r.left && x < r.right && y > r.top - 20 && y < r.bottom + 20; });
  }

  // ---- drawing ----
  // It runs only while something moves: always when the tower is open, for a moment when the corner changes.
  wake() { if (this.on || !this.renderer) return; this.on = true; this.last = performance.now(); const loop = (now) => { if (!this.on) return; const dt = Math.min(1, (now - this.last) / 1000); this.time += dt; this.last = now; if (this.tick(dt)) requestAnimationFrame(loop); else this.on = false; }; requestAnimationFrame(loop); }
  look(tilt, yaw) {
    // `span` is how much is seen across the free part of the picture, which is not always in the middle of it.
    const free = 2 * Math.min(this.cx, this.w - this.cx), dist = (this.span * this.h) / free / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2)); this.camera.aspect = this.w / this.h; const reach = this.open ? 30 + (this.block.y1 - this.block.y0) + (this.block.x1 - this.block.x0) : 20; this.camera.near = Math.max(0.5, dist - reach); this.camera.far = dist + reach;
    this.camera.position.set(this.at.x + Math.sin(yaw) * Math.cos(tilt) * dist, this.at.y + Math.sin(tilt) * dist, this.at.z + Math.cos(yaw) * Math.cos(tilt) * dist); this.camera.lookAt(this.at); this.camera.setViewOffset(this.w, this.h, this.w / 2 - this.cx, this.h / 2 - this.cy, this.w, this.h); this.camera.updateMatrixWorld();
    const key = this.set.key, wide = Math.min(16, Math.max(4.4, this.span * 0.62)); key.target.position.copy(this.at); P.copy(this.sun); P.x *= -Math.max(-1, Math.min(1, yaw / 0.3)); P.applyAxisAngle(UP, yaw * 0.35);      // always in front of the block, on the side that can be seen
    key.position.copy(this.at).add(P); this.set.rim.position.copy(this.back).applyAxisAngle(UP, yaw); if (Math.abs(key.shadow.camera.right - wide) > 0.4) { Object.assign(key.shadow.camera, { left: -wide, right: wide, top: wide, bottom: -wide }); key.shadow.camera.updateProjectionMatrix(); }
  }
  // Every floor in its place, and the clay out of the hollows whose time has come. wait(row) is how long ago that was.
  pull(wait) {
    for (const [i, s] of this.slabs) {
      // The clay in the mouth of each hollow is pulled out, and there it is.
      const age = i === this.corked ? this.time - this.uncork : wait(this.plan.floors[i].row), full = age < 0, out = Math.floor(age * FPS); s.g.position.setFromMatrixPosition(this.poses[i]); s.g.quaternion.setFromRotationMatrix(this.poses[i]); if (AIRY(this.plan.floors[i])) s.g.scale.setScalar(full ? 0.001 : 1);
      if (s.plug) { s.plug.visible = out < 4; const k = full ? 0 : out + 1; s.plug.position.set(0, -0.12 * k * k * 0.5, 0.5 * k); s.plug.rotation.x = 0.12 * k; s.plug.scale.setScalar(1 - 0.17 * k); }
      s.pips.visible = s.fine; if (s.nook) s.nook.visible = !full;
    }
  }
  tick(dt) {
    if (!this.w) return false; const frame = Math.floor(this.time * FPS), pose = frame !== this.frame, still = calm.matches; this.frame = frame;
    if (this.span === 0) { this.at.copy(this.goal); this.span = this.spanGoal; }
    const k = still ? 1 : 1 - Math.exp(-dt * 8), turning = this.open && Math.abs(this.yaw - this.turn) > 0.002; if (turning) { this.yaw += (this.turn - this.yaw) * k; this.aim(); }
    const moving = turning || this.at.distanceTo(this.goal) > 0.004 || Math.abs(this.span - this.spanGoal) > 0.01; if (moving) { this.at.lerp(this.goal, k); this.span += (this.spanGoal - this.span) * k; }
    if (this.journey) { this.journey.tick(dt); if (pose) { this.sit(); this.pull(() => 9); } this.look(this.tilt, this.yaw); this.renderer.render(this.scene, this.camera); this.onDraw?.(); return true; }
    if (this.open) {
      if (!moving && !this.dirty && (!pose || still)) return true; this.dirty = false; this.stock(); const t = frame / FPS, far = this.span > 45, from = this.plan.floors[this.chosen].row, wait = (row) => t - this.born - Math.min(0.6, 0.07 * Math.abs(row - from));
      this.pull(wait); for (const s of this.slabs.values()) { s.marks.visible = !far; if (s.mesh?.isMesh) s.mesh.castShadow = !far; }
      for (const c of this.frameworks.children) c.visible = c.userData.row === undefined || wait(c.userData.row) > 0.3;
      if (this.spot && !still) { const h = hop(t % 1.6, 0.6, 0.12); this.hero.position.y = this.lift + (t % 1.6 < 0.6 ? h.y : 0); }
      this.look(this.tilt, this.yaw); this.renderer.render(this.scene, this.camera); this.onDraw?.(); return true;
    }
    if (!moving && !this.dirty) return false; this.dirty = false; this.look(...CORNER); this.renderer.render(this.scene, this.camera); return true;
  }
}
