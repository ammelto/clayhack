// Draws the clay map: the level the hero is on, in a corner of the window, or all of them as a tower. It only draws:
// ui/tower.js decides when, and hears the clicks. One canvas does both jobs and moves between them.
// The tower is dough put together by hand: each level is only what the hero has seen of it, hung loosely over the next, and
// rolled snakes run from the stairs of one to the stairs of the other. It turns as if on a stand, under a lamp that stays put.
import * as THREE from 'three';
import { clay, claySet, hop, setupRenderer } from 'claymation/kit';
import { ITEMS, KINDS, extent, find, roomAt } from '../game/atlas.js';
import { COLS, ROWS } from '../protocol.js';
import { DEEP, SQUARE, THICK, WIDE, dough, heightOf, place, relief, snake } from '../models/bodies/relief.js';
import * as shelf from '../models/shelf.js';
import { FPS } from './stage.js';
import { themeFor } from './themes.js';

// The lamp is low and in front, so that the shadow of each floor falls behind the one below it and not over its map.
const LIGHT = [0xffe6c6, 2.5, [-1.9, 3.4, 4.9], 0xe2dcff, 0xb09490, 1.35, 0xffd9a8, 0.6, 1.08];
const MAX_PIXELS = 3e6, FOV = 14, STOREY = 3, WING = WIDE + 0.9, TILT = 0.64, TURN = 0.5, CORNER_TILT = 1.02;      // TILT: how far the camera looks down. TURN: how far round the tower stands
// Which model stands for each kind of place, drawn larger than life so that it can be found.
const MARKS = { up: 'S_upstair', down: 'S_dnstair', 'branch up': 'S_brupstair', 'branch down': 'S_brdnstair', altar: 'S_altar', fountain: 'S_fountain', throne: 'S_throne', sink: 'S_sink', grave: 'S_grave', portal: 'S_magic_portal' };
const DOORS = { door: 0x3f9bf0, doorway: 0x6fd06a };      // a dot of dough where a hallway is stuck on: blue for a shut door, green for a way through
export const PIPS = { weapon: 0xc9cfd8, armor: 0x8fa7c4, ring: 0xf3cd4b, amulet: 0xf0a83c, tool: 0xb4733a, food: 0x8fcf72, potion: 0xe88fb0, scroll: 0xf6f0e4, spellbook: 0x8a5ab0, wand: 0x7fe0d8, coin: 0xf3cd4b, gem: 0x7fb8f0, rock: 0x9a95a3, boulder: 0x8a8590, corpse: 0xc8806a, statue: 0xb5aeb8 };
const wobble = (n, k) => { const v = Math.sin(n * 127.1 + k * 311.7) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; };      // -1 to 1, the same every time
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color(), UP = new THREE.Vector3(0, 1, 0);
const STYLE = { 'The Gnomish Mines': 'mines', Sokoban: 'sokoban', Gehennom: 'gehennom', "Vlad's Tower": 'gehennom', 'Fort Ludios': 'ludios' };
// A floor nobody has drawn yet still has the clay of its part of the dungeon.
const themeOf = (floor, level) => (level ? themeFor(level.style, level.name) : themeFor(STYLE[floor?.dungeon] || 'main', floor?.dungeon === 'The Quest' ? `Home ${floor.n}` : floor?.dungeon === 'The Elemental Planes' ? floor.title.replace('Plane of ', '') : `Dlvl:${floor?.n || 1}`));

// Many copies of a model, drawn in one go: `spots` are [x, y, z, scale, colour].
function copies(model, spots) {
  const g = new THREE.Group(); model.updateMatrixWorld(true);
  model.traverse((m) => {
    if (!m.isMesh) return; const many = new THREE.InstancedMesh(m.geometry, m.material, spots.length); many.castShadow = many.receiveShadow = true; many.frustumCulled = false;
    spots.forEach(([x, y, z, s, color], i) => { many.setMatrixAt(i, M.compose(P.set(x, y, z), Q.identity(), S.setScalar(s)).multiply(m.matrixWorld)); if (color !== undefined) many.setColorAt(i, C.set(color)); }); g.add(many);
  });
  return g;
}

// One floor: its slab, and what stands on it.
class Slab {
  constructor(view, lumpy = false) { this.view = view; this.lumpy = lumpy; this.g = new THREE.Group(); this.marks = new THREE.Group(); this.pips = new THREE.Group(); this.mesh = null; this.g.add(this.marks, this.pips); }
  // What the hero has seen of a level, or a lump of dough when they have seen nothing.
  show(level, theme, fine, room = null) {
    const lit = room ? Math.min(...room) * 1000 + room.size : 0; if (this.done && this.level === level && this.fine === fine && this.lit === lit && this.theme?.wall === theme.wall) return; this.scrape();
    const geo = level && relief(level.squares, theme, { fine, room });
    if (geo) { this.mesh = new THREE.Mesh(geo, this.view.clay); this.mesh.castShadow = this.mesh.receiveShadow = true; this.g.add(this.mesh); }
    else if (this.lumpy) { const add = (m) => { if (!this.done || this.mesh) return; this.mesh = copies(m, [[0, 0, 0, 1, dough(theme).wall]]); this.g.add(this.mesh); this.view.dirty = true; }, m = shelf.get({ kind: 'prop', name: 'lump' }, add); this.done = true; if (m) add(m); }
    if (this.level !== level || !this.done) this.furnish(level); Object.assign(this, { done: true, level, theme, fine, lit }); this.view.dirty = true;
  }
  scrape() { if (!this.mesh) return; this.g.remove(this.mesh); if (this.mesh.isMesh) this.mesh.geometry.dispose(); else this.mesh.traverse((m) => m.dispose?.()); this.mesh = null; }
  furnish(level) {
    const now = this.now = {}; this.empty(this.marks); this.empty(this.pips); if (!level) return; const at = new Map(), pips = [];
    const doors = []; level.squares.forEach((k, i) => { const kind = KINDS[k]; if (DOORS[kind]) { const [x, z, sag] = place(i % COLS, Math.floor(i / COLS)); doors.push([x, heightOf(kind) + sag - 0.01, z, 0.75, DOORS[kind]]); } if (!MARKS[kind]) return; const [x, z, sag] = place(i % COLS, Math.floor(i / COLS)); if (!at.has(kind)) at.set(kind, []); at.get(kind).push([x, heightOf(kind) + sag - 0.005, z, SQUARE * (/up|down|portal/.test(kind) ? 2.6 : 2.1)]); });
    level.items.forEach((k, i) => { if (!k) return; const [x, z, sag] = place(i % COLS, Math.floor(i / COLS)), kind = ITEMS[k], big = kind === 'boulder' ? 1.15 : 0.95; pips.push([x, heightOf(KINDS[level.squares[i]]) + sag + 0.005, z, big, PIPS[kind] ?? 0xb4733a]); });
    const put = (group, spec, spots) => { const add = (m) => { if (this.now !== now) return; group.add(copies(m, spots)); this.view.dirty = true; }, m = shelf.get(spec, add); if (m) add(m); };
    if (doors.length) put(this.marks, { kind: 'prop', name: 'pip' }, doors); for (const [kind, spots] of at) put(this.marks, { kind: 'terrain', sym: MARKS[kind], color: 7 }, spots); if (pips.length) put(this.pips, { kind: 'prop', name: 'pip' }, pips);
  }
  empty(group) { for (const c of [...group.children]) { c.traverse((m) => m.dispose?.()); group.remove(c); } }
  drop() { this.now = null; this.done = false; this.empty(this.marks); this.empty(this.pips); this.scrape(); this.g.removeFromParent(); }
}

export class TowerView {
  constructor() {
    this.canvas = document.createElement('canvas'); this.canvas.className = 'towerview'; this.canvas.setAttribute('aria-hidden', 'true');
    const r = this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true }); r.setClearColor(0, 0);
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(FOV, 1, 1, 400); const set = this.set = claySet(this.scene, { light: LIGHT, size: 8, shadowSize: 6 }); set.backdrop.visible = false; setupRenderer(r, set);
    set.key.shadow.camera.far = 60; set.key.shadow.camera.updateProjectionMatrix(); this.sun = set.key.position.clone().multiplyScalar(1.6); this.back = set.rim.position.clone();
    this.clay = clay(0xffffff, { vertexColors: true, scale: 3.2, prints: 1, detail: 1, shine: 0.35, boil: 0.003 }); this.dull = clay(0x9d93ab, { vertexColors: true, scale: 3.2, prints: 1, detail: 1, shine: 0.2, boil: 0.003 });      // for the floors nobody is looking at, close to
    this.here = new Slab(this); this.corner = new THREE.Group(); this.corner.add(this.here.g); this.tower = new THREE.Group(); this.frameworks = new THREE.Group(); this.tower.add(this.frameworks); this.scene.add(this.corner, this.tower);
    this.hero = new THREE.Group(); this.slabs = new Map(); this.open = false; this.on = false; this.time = 0; this.frame = -1; this.dirty = true;
    this.at = new THREE.Vector3(); this.goal = new THREE.Vector3(); this.span = this.spanGoal = 6; this.yaw = this.turn = TURN; this.tilt = TILT; this.w = this.h = 0; this.cx = this.cy = 0;
  }

  // How big the canvas is, and where in it the middle of the picture goes.
  fit(w, h, cx = w / 2, cy = h / 2) {
    if (w === this.w && h === this.h && cx === this.cx && cy === this.cy) return; Object.assign(this, { w, h, cx, cy, dirty: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, Math.sqrt(MAX_PIXELS / (w * h)))); this.renderer.setSize(w, h, false);
  }

  // ---- the corner ----
  // Who the hero is, and where. They stand on whichever floor is theirs.
  stand(who, x, y, kind) {
    if (!who) { this.hero.visible = false; return; } this.hero.visible = true; const [px, pz, sag] = place(x, y); this.spot = { x, y, px, pz, y0: heightOf(kind) + sag }; this.hero.position.set(px, this.spot.y0, pz); this.dirty = true;
    const spec = { kind: 'creature', name: who.name, letter: who.letter, color: who.color, ...(who.wears && { wears: who.wears }) }, key = shelf.keyOf(spec); if (key === this.who) return; this.who = key;
    const put = (m) => { if (this.who !== key) return; this.hero.clear(); const o = m.clone(); o.scale.setScalar(SQUARE * 3); this.hero.add(o); this.dirty = true; this.wake(); }, m = shelf.get(spec, put); if (m) put(m);
  }
  // The level the hero is on, as the atlas has it.
  level(level) { this.now = level; if (!this.open) this.showCorner(); }
  showCorner() {
    const l = this.now; this.corner.visible = true; this.tower.visible = false; if (!l) return; this.here.show(l, themeOf(null, l), false, this.spot && roomAt(l, this.spot.x, this.spot.y)); this.here.pips.visible = false; this.corner.add(this.hero);
    // Come close enough to fill the picture with what has been seen, a few squares at a time so that it does not creep.
    const b = extent(l) || { x0: 30, x1: 50, y0: 5, y1: 15 }, step = (v, up) => (up ? Math.ceil(v / 4) : Math.floor(v / 4)) * 4, x0 = step(b.x0 - 1), x1 = step(b.x1 + 1, true), y0 = step(b.y0 - 1), y1 = step(b.y1 + 1, true), px = ((x0 + x1 - COLS + 1) / 2) * SQUARE, pz = ((y0 + y1 - ROWS + 1) / 2) * SQUARE;
    this.goal.set(px, 0, pz); this.spanGoal = Math.max((x1 - x0 + 2) * SQUARE, ((y1 - y0 + 4) * SQUARE * Math.sin(CORNER_TILT) * this.w) / Math.max(1, this.h), 2.6); this.dirty = true; this.wake();
  }

  // ---- the tower ----
  // Where a floor is, in the tower's own measure, and how it sits there: a little crooked, as a child leaves it.
  spotOf(f) { return new THREE.Vector3(f.col * WING, -f.row * STOREY, 0); }
  poseOf(f) { const n = f.row * 7 + f.col * 131; return new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.03 * wobble(n, 1), 0.09 * wobble(n, 2), 0.035 * wobble(n, 3))).setPosition(this.spotOf(f).add(P.set(0.2 * wobble(n, 4), 0.12 * wobble(n, 5), 0.16 * wobble(n, 6)))); }
  // Where on a floor its stairs are, or its middle when they are not known. Snakes come up behind the stairs, so as not to hide them.
  stairOf(f, ...kinds) {
    const l = f.level === null ? null : this.atlas.get(f.level), all = l ? find(l, ...kinds) : [], s = all.find((a) => a.kind === kinds[0]) || all[0]; let x = 0, y = 0, z = 0;
    if (s) { [x, z, y] = place(s.x, s.y); z -= 0.15; } else if (l && extent(l)) { const cx = (extent(l).x0 + extent(l).x1) / 2, cy = (extent(l).y0 + extent(l).y1) / 2; let least = Infinity, spot = null; l.squares.forEach((k, i) => { const d = k ? Math.hypot((i % COLS) - cx, Math.floor(i / COLS) - cy) : Infinity; if (d < least) { least = d; spot = i; } }); [x, z, y] = place(spot % COLS, Math.floor(spot / COLS)); }
    return { at: new THREE.Vector3(x, y, z).applyMatrix4(this.poseOf(f)), known: !!s };
  }
  // The dough of a floor. One that has not been drawn is the colour of the others in its part of the dungeon.
  themeAt(f) { const own = f.level === null ? null : this.atlas.get(f.level); if (own || /Doom|Quest|Planes/.test(f.dungeon)) return themeOf(f, own); const kin = this.plan.floors.find((o) => o.dungeon === f.dungeon && o.level !== null && this.atlas.get(o.level)); return kin ? themeOf(kin, this.atlas.get(kin.level)) : themeOf(f, null); }
  build(tower, atlas, chosen, quick) {
    this.open = true; this.plan = tower; this.atlas = atlas; this.corner.visible = false; this.tower.visible = true; this.born = this.time - (quick || calm.matches ? 9 : 0); for (const s of this.slabs.values()) s.drop(); this.slabs.clear(); this.strip();
    this.poses = tower.floors.map((f) => this.poseOf(f)); const taken = new Map(tower.floors.map((f) => [`${f.col},${f.row}`, f])), beads = [], doughs = tower.floors.map((f) => dough(this.themeAt(f)));
    const roll = (a, b, o) => { const drop = a.y - b.y, m = new THREE.Mesh(snake([a, new THREE.Vector3(a.x + (b.x - a.x) * 0.12, a.y - drop * 0.3, a.z + (b.z - a.z) * 0.1), new THREE.Vector3(a.x + (b.x - a.x) * 0.88, a.y - drop * 0.68, a.z + (b.z - a.z) * 0.9), b], o), this.clay); m.castShadow = m.receiveShadow = true; m.userData.row = o.row; this.frameworks.add(m); };
    tower.floors.forEach((f, i) => {
      if (f.n === 1 && f.dungeon === 'The Dungeons of Doom') { const top = this.spotOf(f).add(P.set(0, STOREY * 0.8, 0)), up = this.stairOf(f, 'up'), plan = tower, add = (m) => { if (this.plan !== plan) return; this.frameworks.add(copies(m, [[top.x, top.y, top.z, 1]])); this.dirty = true; }, m = shelf.get({ kind: 'prop', name: 'meadow' }, add); if (m) add(m); roll(top.add(P.set(0, -0.08, -0.1)), up.at, { colors: [0x7fbf4d, doughs[i].wall], seed: 3, row: f.row }); }
      // The next one down. A thick snake where the hero knows the stairs at both ends, a thin one just to hold it up otherwise.
      const below = taken.get(`${f.col},${f.row + 1}`); if (!below || (below.dungeon !== f.dungeon && !/Gehennom/.test(below.dungeon))) return; const a = this.stairOf(f, 'down'), b = this.stairOf(below, 'up'), known = a.known && b.known;
      a.at.y -= THICK * 0.6; roll(a.at, b.at, { radius: known ? 0.12 : 0.075, colors: [doughs[i].wall, doughs[tower.floors.indexOf(below)].wall], seed: i + 1, row: f.row });
    });
    for (const j of tower.joins) {
      const f = tower.floors[j.from], g = tower.floors[j.to], a = this.stairOf(f, j.kind === 'portal' ? 'portal' : j.up ? 'branch up' : 'branch down', j.up ? 'up' : 'down').at, b = this.stairOf(g, j.kind === 'portal' ? 'portal' : j.up ? 'down' : 'up', 'up').at;
      if (j.kind === 'portal') { const n = Math.ceil(a.distanceTo(b) / 0.3); for (let i = 0; i <= n; i++) { const t = i / n; P.copy(a).lerp(b, t); beads.push([P.x, P.y + 0.12 + 0.9 * Math.sin(t * Math.PI), P.z, 1]); } continue; }
      const m = new THREE.Mesh(snake([a, a.clone().lerp(b, 0.3).add(P.set(0, 0.55, 0.5)), a.clone().lerp(b, 0.7).add(P.set(0, 0.45, 0.5)), b], { radius: 0.12, colors: [doughs[j.from].wall, doughs[j.to].wall], seed: j.to + 40 }), this.clay); m.castShadow = m.receiveShadow = true; m.userData.row = f.row; this.frameworks.add(m);
    }
    if (beads.length) { const plan = tower, add = (m) => { if (this.plan !== plan) return; this.frameworks.add(copies(m, beads)); this.dirty = true; }, m = shelf.get({ kind: 'prop', name: 'spark' }, add); if (m) add(m); }
    this.turn = TURN; this.tilt = TILT; this.yaw = quick || calm.matches ? TURN : TURN - 1.1; this.choose(chosen, true); if (!quick) { this.at.copy(this.goal); this.span = this.spanGoal * 0.72; } this.wake();
  }
  strip() { for (const c of [...this.frameworks.children]) { if (c.isMesh) c.geometry.dispose(); else c.traverse((m) => m.dispose?.()); this.frameworks.remove(c); } }
  choose(i, now) { this.chosen = i; this.aim(); if (now && calm.matches) this.at.copy(this.goal); this.dirty = true; this.wake(); }
  // The free part of the picture, in pixels, and the edges of the tower.
  get room() { return [2 * Math.min(this.cx, this.w - this.cx), 2 * Math.min(this.cy, this.h - this.cy)]; }
  // The directions across and up the picture.
  axes(yaw = this.yaw) { const s = Math.sin(this.tilt), c = Math.cos(this.tilt); return [new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)), new THREE.Vector3(-Math.sin(yaw) * s, c, -Math.cos(yaw) * s)]; }
  edges(yaw) {
    const [r, u] = this.axes(yaw), wide = (WIDE / 2) * Math.abs(r.x) + (DEEP / 2) * Math.abs(r.z) + 0.6, tall = (WIDE / 2) * Math.abs(u.x) + (DEEP / 2) * Math.abs(u.z) + 0.5, e = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
    for (const f of this.plan.floors) { const p = this.spotOf(f), x = p.dot(r), y = p.dot(u); e.x0 = Math.min(e.x0, x - wide); e.x1 = Math.max(e.x1, x + wide); e.y0 = Math.min(e.y0, y - tall); e.y1 = Math.max(e.y1, y + tall + (f.n === 1 && /Doom/.test(f.dungeon) ? STOREY * 0.7 : 0.3)); } return e;
  }
  // Look at the chosen floor, but not past the edges of the tower: when all of it fits, it stays in the middle.
  aim() {
    const [w, h] = this.room, e = this.edges(), [r, u] = this.axes(), p = this.spotOf(this.plan.floors[this.chosen]), tall = (this.spanGoal * h) / w, x = p.dot(r), y = p.dot(u), within = (v, a, b, size) => (b - a <= size ? (a + b) / 2 : Math.max(a + size / 2, Math.min(b - size / 2, v)));
    this.goal.copy(p).addScaledVector(r, within(x, e.x0, e.x1, this.spanGoal) - x).addScaledVector(u, within(y, e.y0, e.y1, tall) - y);
  }
  // Turn it, as if it stood on a stand, or look at it from higher or lower.
  spin(turn, tilt = 0) { this.turn += turn; this.tilt = Math.max(0.12, Math.min(1.35, this.tilt + tilt)); if (tilt) this.aim(); this.dirty = true; this.wake(); }
  // The span that shows the whole tower, or no more than so many storeys of it.
  whole(most = Infinity) { const [w, h] = this.room, e = this.edges(this.turn), rows = this.plan.floors.map((f) => f.row), lean = (Math.min(most, Math.max(...rows) - Math.min(...rows) + 1) * STOREY * Math.sin(this.tilt)) / 2;      // lean: how much nearer the top is than the middle
    return (2 * lean * Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * w) / this.h + Math.max(WIDE * 1.1, e.x1 - e.x0, (Math.min(most * STOREY * Math.cos(this.tilt), e.y1 - e.y0) * w) / h); }
  // How many of the tower's measures the picture is wide.
  zoom(span) { this.spanGoal = Math.max(5, Math.min(this.whole(), span)); this.aim(); this.dirty = true; this.wake(); }
  close() { this.open = false; this.plan = null; for (const s of this.slabs.values()) s.drop(); this.slabs.clear(); this.strip(); this.corner.add(this.hero); this.span = 0; this.showCorner(); }
  // The floors that can be seen are made as they are needed, plainer when there are many.
  stock() {
    const one = Math.max(this.span, this.spanGoal) / this.room[0], [r, u] = this.axes(), tall = one * Math.max(this.cy, this.h - this.cy) + STOREY, side = one * Math.max(this.cx, this.w - this.cx) + WIDE / 2, near = [];
    this.plan.floors.forEach((f, i) => { const p = this.spotOf(f).sub(this.at); if (Math.abs(p.dot(u)) < tall + WIDE * 0.2 && Math.abs(p.dot(r)) < side) near.push(i); });
    const fine = this.spanGoal < 15, seen = new Set(near); for (const [i, s] of this.slabs) if (!seen.has(i)) { s.g.visible = false; if (this.slabs.size > 40) { if (this.hero.parent === s.g) this.hero.removeFromParent(); s.drop(); this.slabs.delete(i); } }
    const began = performance.now(); let made = 0; for (const i of near.sort((a, b) => Math.abs(this.plan.floors[a].row - this.plan.floors[this.chosen].row) - Math.abs(this.plan.floors[b].row - this.plan.floors[this.chosen].row))) {
      const f = this.plan.floors[i], level = f.level !== null ? this.atlas.get(f.level) || null : null; let s = this.slabs.get(i); const isNew = !s || s.fine !== fine; if (isNew && made && performance.now() - began > 12) { this.dirty = true; continue; }
      if (!s) { s = new Slab(this, true); this.slabs.set(i, s); this.tower.add(s.g); } if (isNew) made++; s.show(level, this.themeAt(f), fine, f.here && this.spot ? roomAt(level, this.spot.x, this.spot.y) : null); if (s.mesh?.isMesh) s.mesh.material = i === this.chosen || !fine ? this.clay : this.dull; s.g.visible = true; if (f.here && this.hero.parent !== s.g) s.g.add(this.hero);
    }
  }
  // Where floor i is in the picture: a box in its pixels. null when it is out of sight.
  rect(i) {
    const f = this.plan.floors[i], level = f.level === null ? null : this.atlas.get(f.level), b = (level && extent(level)) || { x0: 29, x1: 50, y0: 6, y1: 14 }, out = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity }, v = new THREE.Vector3(); let hx = 0, hy = 0;
    for (const x of [b.x0 - 0.5, b.x1 + 0.5]) for (const y of [b.y0 - 0.5, b.y1 + 0.5]) { v.set((x - (COLS - 1) / 2) * SQUARE, 0, (y - (ROWS - 1) / 2) * SQUARE).applyMatrix4(this.poses[i]).project(this.camera); const sx = ((v.x + 1) / 2) * this.w, sy = ((1 - v.y) / 2) * this.h; if (sx < out.left) { out.left = sx; hx = sx; hy = sy; } out.right = Math.max(out.right, sx); out.top = Math.min(out.top, sy); out.bottom = Math.max(out.bottom, sy); }
    return out.bottom < 0 || out.top > this.h || out.right < 0 || out.left > this.w ? null : { ...out, x: hx, y: hy };
  }
  // How many pixels there are from one floor to the next.
  get storey() { return (STOREY * Math.cos(this.tilt) * this.room[0]) / this.span; }
  // Which floor is at a place in the picture.
  pick(x, y) {
    const ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2((x / this.w) * 2 - 1, 1 - (y / this.h) * 2), this.camera); let best = -1, least = Infinity;
    for (const [i, s] of this.slabs) if (s.g.visible && s.mesh) { const hit = ray.intersectObject(s.mesh, true)[0]; if (hit && hit.distance < least) { least = hit.distance; best = i; } } if (best >= 0) return best;
    this.plan.floors.forEach((f, i) => { const r = this.rect(i); if (!r || x < r.left || x > r.right || y < r.top || y > r.bottom) return; const d = Math.abs(y - (r.top + r.bottom) / 2); if (d < least) { least = d; best = i; } }); return best;
  }

  // ---- drawing ----
  // It runs only while something moves: always when the tower is open, for a moment when the corner changes.
  wake() { if (this.on) return; this.on = true; this.last = performance.now(); const loop = (now) => { if (!this.on) return; const dt = Math.min(1, (now - this.last) / 1000); this.time += dt; this.last = now; if (this.tick(dt)) requestAnimationFrame(loop); else this.on = false; }; requestAnimationFrame(loop); }
  look(tilt, yaw = 0) {
    // `span` is how much is seen across the free part of the picture, which is not always in the middle of it.
    const free = 2 * Math.min(this.cx, this.w - this.cx), dist = (this.span * this.h) / free / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2)); this.camera.aspect = this.w / this.h; const reach = this.open ? 30 + this.plan.floors.length * STOREY * 0.8 : 20; this.camera.near = Math.max(0.5, dist - reach); this.camera.far = dist + reach;
    this.camera.position.set(this.at.x + Math.sin(yaw) * Math.cos(tilt) * dist, this.at.y + Math.sin(tilt) * dist, this.at.z + Math.cos(yaw) * Math.cos(tilt) * dist); this.camera.lookAt(this.at); this.camera.setViewOffset(this.w, this.h, this.w / 2 - this.cx, this.h / 2 - this.cy, this.w, this.h); this.camera.updateMatrixWorld();
    const key = this.set.key, wide = Math.min(16, Math.max(4.4, this.span * 0.62)); key.target.position.copy(this.at); P.copy(this.sun).applyAxisAngle(UP, yaw); key.position.copy(this.at).add(P); this.set.rim.position.copy(this.back).applyAxisAngle(UP, yaw); if (Math.abs(key.shadow.camera.right - wide) > 0.4) { Object.assign(key.shadow.camera, { left: -wide, right: wide, top: wide, bottom: -wide }); key.shadow.camera.updateProjectionMatrix(); }
  }
  tick(dt) {
    if (!this.w) return false; const frame = Math.floor(this.time * FPS), pose = frame !== this.frame, still = calm.matches; this.frame = frame;
    if (this.span === 0) { this.at.copy(this.goal); this.span = this.spanGoal; }
    const k = still ? 1 : 1 - Math.exp(-dt * 8), turning = this.open && Math.abs(this.yaw - this.turn) > 0.002; if (turning) { this.yaw += (this.turn - this.yaw) * k; this.aim(); }
    const moving = turning || this.at.distanceTo(this.goal) > 0.004 || Math.abs(this.span - this.spanGoal) > 0.01; if (moving) { this.at.lerp(this.goal, k); this.span += (this.spanGoal - this.span) * k; }
    if (this.open) {
      if (!moving && !this.dirty && (!pose || still)) return true; this.dirty = false; this.stock(); const t = frame / FPS, far = this.span > 45, from = this.plan.floors[this.chosen].row, wait = (row) => t - this.born - Math.min(0.6, 0.07 * Math.abs(row - from));
      for (const [i, s] of this.slabs) {
        const age = wait(this.plan.floors[i].row), up = age < 0 ? 0.8 : age < 0.09 ? 0.35 : age < 0.18 ? -0.06 : 0; s.g.position.setFromMatrixPosition(this.poses[i]); s.g.quaternion.setFromRotationMatrix(this.poses[i]); s.g.position.y += up; s.g.scale.setScalar(age < 0 ? 0.001 : 1); s.pips.visible = s.fine; s.marks.visible = !far; if (s.mesh?.isMesh) s.mesh.castShadow = !far;
      }
      for (const c of this.frameworks.children) c.visible = c.userData.row === undefined || wait(c.userData.row) > 0.2;
      if (this.spot && !still) { const h = hop(t % 1.6, 0.6, 0.12); this.hero.position.y = this.spot.y0 + (t % 1.6 < 0.6 ? h.y : 0); }
      this.look(this.tilt, this.yaw); this.renderer.render(this.scene, this.camera); this.onDraw?.(); return true;
    }
    if (!moving && !this.dirty) return false; this.dirty = false; this.look(CORNER_TILT); this.renderer.render(this.scene, this.camera); return true;
  }
}
