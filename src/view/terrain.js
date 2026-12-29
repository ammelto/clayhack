// The dungeon floor, walls, furniture and the things lying about.
import * as THREE from 'three';
import { COLS, ROWS } from '../protocol.js';
import { decorNamed, terrainFor } from '../models/registry.js';
import { TRAP } from '../game/state.js';
import * as shelf from '../models/shelf.js';
import { tint } from './tint.js';
import { flow, flowing } from './liquid.js';
import { decorFor, hash, markFor, roofFor, themeFor } from './themes.js';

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
const base = (want, have) => { const a = new THREE.Color(want), b = new THREE.Color(have); return [a.r / b.r, a.g / b.g, a.b / b.b]; }, PLAIN = [1, 1, 1], WHITE = new THREE.Color(0xffffff);
const colours = (t) => ({ walls: base(t.wall, 0x8f82b0), floors: base(t.floor, 0xd6b48c), halls: base(new THREE.Color(t.wall).lerp(new THREE.Color(0x84788c), 0.45), 0x84788c) });
// How high the top of the furniture is: whoever or whatever is on that square is on top of it, not inside it.
const TOP = { S_altar: 0.5, S_throne: 0.41, S_sink: 0.44, S_fountain: 0.26, S_grave: 0.08, S_upstair: 0.42, S_brupstair: 0.42 };
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), V = new THREE.Vector3(), E = new THREE.Euler(), C = new THREE.Color();

// Copies of one tile share its clay, so shift the finger marks along for each: no two tiles look stamped out.
function ownMarks(material) {
  if (material.userData.marked) return; material.userData.marked = true;
  const compile = material.onBeforeCompile, key = material.customProgramCacheKey;
  material.onBeforeCompile = (s, r) => { compile(s, r); s.vertexShader = s.vertexShader.replace('vClayPos = position;', 'vClayPos = position;\n#ifdef USE_INSTANCING\nvClayPos += instanceMatrix[3].xyz * 1.7;\n#endif'); };
  material.customProgramCacheKey = () => key.call(material) + 'tiles';
}

// The map is drawn in strips this many squares wide, so that what is out of sight costs nothing.
const STRIP = 10, strip = (x) => Math.floor(x / STRIP);

// Every square of a strip that shows one kind of tile, drawn in one go.
class Tiles {
  constructor(scene, mesh, most = STRIP * ROWS, liquid = null) {
    if (liquid) flowing(mesh.material, liquid); else ownMarks(mesh.material); this.most = most;
    this.mesh = new THREE.InstancedMesh(mesh.geometry, mesh.material, most); this.mesh.count = 0;
    this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.slots = new Map(); this.squares = [];
    if (liquid && liquid !== 'cloud') this.mesh.castShadow = false; scene.add(this.mesh);
  }
  put(sq, matrix, color) {
    let i = this.slots.get(sq); if (i === undefined) { if (this.mesh.count >= this.most) return; i = this.mesh.count++; this.slots.set(sq, i); this.squares[i] = sq; }
    this.mesh.setMatrixAt(i, matrix); this.mesh.setColorAt(i, color); this.mesh.instanceMatrix.needsUpdate = this.mesh.instanceColor.needsUpdate = true;
  }
  take(sq) {
    const i = this.slots.get(sq); if (i === undefined) return;
    const last = --this.mesh.count, moved = this.squares[last];
    if (i !== last) { this.mesh.getMatrixAt(last, M); this.mesh.setMatrixAt(i, M); this.mesh.getColorAt(last, C); this.mesh.setColorAt(i, C); this.squares[i] = moved; this.slots.set(moved, i); }
    this.slots.delete(sq); this.mesh.instanceMatrix.needsUpdate = this.mesh.instanceColor.needsUpdate = true;
  }
}

// Every copy of one piece of decor. Its model may be several pieces of clay, each a different colour.
class Crowd {
  constructor(scene, model, def) {
    this.tint = !!def.tint; this.parts = []; model.updateMatrixWorld(true);
    model.traverse((m) => {
      if (!m.isMesh) return; const n = this.parts.length, t = new Tiles(scene, m, 700); this.parts.push([t, m.matrixWorld.clone()]); if (def.overhead) t.mesh.castShadow = false;      // the lamps of the set hang above it
      if (def.glow?.includes(n)) { m.material.emissive.set(m.material.color).lerp(new THREE.Color(0xff6a10), 0.7); m.material.emissiveIntensity = 0.55; t.mesh.castShadow = false; }
    });
  }
  put(key, matrix, color) { this.parts.forEach(([t, own], i) => t.put(key, W.multiplyMatrices(matrix, own), color !== null && this.tint && !i ? C.set(color) : C.setRGB(1, 1, 1))); }
  take(key) { for (const [t] of this.parts) t.take(key); }
}
// Where a thing goes while the hero stands on its square, from the middle: beside them, and a little nearer the camera. They turn to it, so
// from there their face and hands can still be seen. What is as tall as they are goes further, and does not hide them.
const ASIDE = { x: 0.26, z: 0.2 }, TALL = { x: 0.32, z: -0.04 }, tall = (t) => t.kind === 'statue' || t.name === 'boulder';
const W = new THREE.Matrix4(), BED = 2.1, COURSE = 0.74;

export class Terrain {
  constructor(stage) {
    this.stage = stage; this.scene = stage.scene; this.tiles = new Map(); this.squares = new Map(); this.known = new Map(); this.decor = new Map(); this.movers = new Map(); this.due = new Map(); this.aims = new Map(); this.crowds = new Map(); this.beds = new Map(); this.shoved = new Map(); this.held = new Map(); this.stood = new Set(); this.style = 'main'; this.name = '';
    this.at = (x, y) => { const c = this.known.get(y * COLS + x); return !c || c.terrain.unknown || x < 0 || x >= COLS ? null : { sym: c.terrain.sym, thing: c.thing }; };
    this.tall = false; this.dressUp(); stage.onPose.push((t) => { flow.time.value = (stage.calm ? 0.3 : 1) * t; flow.glow.value = 0.35 + 0.65 * stage.dark; this.layBed(); this.cull(); this.move(t); this.makeRoom(); this.turnFlats(); }); stage.onView.push((first) => { this.tall = first; this.dressUp(); });
  }

  // Go somewhere else: `style` is the kind of wall NetHack draws there, `name` what the status line calls the level.
  enter(style, name = this.name) { if (style === this.style && name === this.name) return; this.style = style; this.name = name; this.dressUp(); }
  dressUp() {
    const t = themeFor(this.style, this.name), key = JSON.stringify(t) + this.tall; if (key === this.wearing) return; this.wearing = key; this.theme = t; this.colours = colours(t); this.stage.setting(t); this.bedAt = null;
    for (const sq of [...this.squares.keys()]) this.clear(sq); this.strip(); for (const cell of this.known.values()) { this.draw(cell); this.dress(cell.x, cell.y); }
  }

  // Traps that have been found, and fountains, keep moving a little. What they do goes by the clock and the square alone.
  move(t) {
    this.now = t; for (const [sq, m] of this.movers) { const go = m.at === null ? 0 : (t - m.at) / 0.9; if (go >= 1) m.at = null; m.def.move(m.part, (this.stage.calm ? 0.4 : 1) * t + (sq % 17) * 0.7, go > 0 && go < 1 ? go : 0); }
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
  // Whether what lies on a square has someone next to it. Whoever dies there stays until they are flat.
  shared(sq) { return this.stood.has(sq) || (this.held.has(sq) && !this.hidden(sq)); }
  // While someone (`by`) dies on a square, what they leave there is kept out of sight: a corpse is not to be seen next to the body it was.
  // What was there before them, next to them all along, stays.
  hold(x, y, by) { const sq = y * COLS + x; this.held.set(sq, by); this.unveil(sq); }
  release(x, y, by) { const sq = y * COLS + x; if (this.held.get(sq) !== by) return; this.held.delete(sq); this.unveil(sq); }      // someone else may have died there since
  hidden(sq) { return this.held.has(sq) && !this.squares.get(sq)?.stood; }
  unveil(sq) { for (const o of this.squares.get(sq)?.loose || []) o.visible = !this.hidden(sq); this.stage.dirty = true; }
  // Whether something is made and waiting to be seen on this square.
  waits(x, y) { const sq = y * COLS + x; return this.hidden(sq) && !!this.squares.get(sq)?.loose.length; }
  // What lies under whoever stands here, and which way it was nudged, if it is something to look at.
  under(x, y) { const sq = y * COLS + x, c = this.known.get(sq), thing = this.shared(sq) && c && (c.thing?.kind === 'effect' ? c.under : c.thing); return thing && ['object', 'corpse', 'statue'].includes(thing.kind) ? { thing, to: tall(thing) ? TALL : ASIDE } : null; }

  reset() { this.known.clear(); this.shoved.clear(); this.held.clear(); this.stood.clear(); this.aims.clear(); this.frame(); for (const sq of [...this.squares.keys()]) this.clear(sq); this.due.clear(); this.strip(); }
  strip() { for (const sq of [...this.decor.keys()]) this.undress(sq); }
  undress(sq) { const d = this.decor.get(sq); if (!d) return; for (const [model, key] of d.put) this.crowds.get(model)?.take(key); this.decor.delete(sq); this.stage.fires.delete(sq); }
  // From inside, walls are two blocks high, what stood on them stands on the upper one, and the sides of hallways close in. Where there is a
  // roof it rests on the walls, so nothing stands there.
  raise(list, x, y) { return this.tall ? list.filter((d) => !this.theme.roof || d.y <= 0.5).map((d) => (d.y > 0.5 ? { ...d, y: d.y + COURSE } : /^kerb/.test(d.model) ? { ...d, model: `high-${d.model}` } : d)).concat(roofFor(x, y, this.at, this.theme)) : list; }
  // Letters and marks are flat: from inside, they turn to whoever is looking.
  turnFlats() { if (!this.tall) return; const { x, z } = this.stage.at; for (const sq of this.squares.values()) for (const o of sq.props) if (o.userData.facesCamera) o.rotation.y = Math.atan2(x - o.position.x, z - o.position.z); }
  // Whether something on a square is in the way of a look that passes over it at this height.
  stops(x, y, h) { const c = this.known.get(y * COLS + x); if (!c || c.terrain.unknown) return false; const s = c.terrain.sym; return terrainFor(s).raised || /cdoor$|tree|bars|cdbridge$/.test(s) ? h < 2 : (c.thing && h < (c.thing.name === 'boulder' || c.thing.kind === 'statue' ? 0.8 : 0.3)) || h < (TOP[s] || 0); }
  // Puts up the decor themes.js asks for on this square, if that has changed.
  dress(x, y) {
    const sq = y * COLS + x, list = this.raise(decorFor(x, y, this.at, this.theme), x, y), sig = list.length ? JSON.stringify(list) : ''; if ((this.decor.get(sq)?.sig || '') === sig) return;
    this.undress(sq); this.stage.dirty = true; if (!list.length) return; const have = { sig, put: [] }; this.decor.set(sq, have);
    const fires = list.filter((d) => d.light).map((d) => ({ x: d.x + Math.sin(d.turn) * 0.3, y: d.y + 0.75, z: d.z + Math.cos(d.turn) * 0.3, power: d.light })); if (fires.length) this.stage.fires.set(sq, fires);
    list.forEach((d, i) => {
      const key = `${sq}:${i}`, crowd = `${d.model}|${strip(x)}`, made = (model) => {
        if (!this.crowds.has(crowd)) this.crowds.set(crowd, new Crowd(this.scene, model, decorNamed(d.model))); if (this.decor.get(sq) !== have) return;
        have.put.push([crowd, key]); this.crowds.get(crowd).put(key, M.compose(P.set(d.x, d.y, d.z), Q.setFromEuler(E.set(0, d.turn, 0)), V.set(1, d.tall, 1)), d.color); this.stage.dirty = true;
      }, m = shelf.get({ kind: 'decor', name: d.model }, made); if (m) made(m);
    });
  }
  // What lies far below, where nothing has been dug. It is the same everywhere, so it says nothing about what is up here.
  layBed() {
    const { bed, bedColor, seed } = this.theme, show = this.known.size > 0; for (const [k, b] of this.beds) b.visible = show && k === bed; if (!show) { this.bedAt = null; return; }
    let b = this.beds.get(bed); if (!b) { const put = (m) => { if (this.beds.has(bed)) return; let one; m.traverse((o) => { if (o.isMesh) one = o; }); ownMarks(one.material); b = new THREE.InstancedMesh(one.geometry, one.material, 700); b.frustumCulled = false; b.receiveShadow = true; this.beds.set(bed, b); this.scene.add(b); this.bedAt = null; this.stage.dirty = true; }, m = shelf.get({ kind: 'decor', name: bed }, put); if (m) put(m); if (!b) return; }
    const cx = Math.round(this.stage.at.x / BED), cz = Math.round(this.stage.at.z / BED), far = Math.min(1.7, this.stage.back || 1), w = Math.ceil((this.stage.reach || 14) / BED) + 1, h = Math.ceil(5.5 * far), now = `${cx},${cz},${w},${this.wearing}`; if (now === this.bedAt) return; this.bedAt = now;
    let n = 0; const tone = new THREE.Color(bedColor);
    for (let i = -w; i <= w; i++) for (let j = -h - 2; j <= h - 1; j++) {
      if (n >= 700) break; const x = cx + i, z = cz + j, s = 0.85 + 0.4 * hash(x, z, seed + 1);
      b.setMatrixAt(n, M.compose(P.set((x + (hash(x, z, seed + 2) - 0.5) * 0.6) * BED, -1.7 + 0.45 * hash(x, z, seed + 3), (z + (hash(x, z, seed + 4) - 0.5) * 0.6) * BED), Q.setFromEuler(E.set(0, hash(x, z, seed + 5) * 6.28, 0)), V.set(s, s, s))); b.setColorAt(n++, C.copy(tone).multiplyScalar((bed === 'cubes' ? 0.5 : 0.72) * (0.8 + 0.4 * hash(x, z, seed + 6))));
    }
    b.count = n; b.instanceMatrix.needsUpdate = b.instanceColor.needsUpdate = true;
  }
  clear(sq) {
    const have = this.squares.get(sq); if (!have) return;
    for (const [t, slot] of have.tiles) this.tiles.get(t)?.take(slot);
    for (const o of have.props) this.scene.remove(o);
    const m = this.movers.get(sq); if (m && m.at !== null) this.due.set(sq, { at: m.at, sym: m.sym });      // drawn again half way through: carry on
    this.squares.delete(sq); this.movers.delete(sq); this.stage.fires.delete(`lava${sq}`);
  }

  // A pale frame round each square that will do, while the player aims. Drawn like the cursor, not like clay: it is not a thing.
  frame() {
    if (!this.frames) { if (!this.aims.size) return; this.frames = new THREE.InstancedMesh(new THREE.RingGeometry(0.56, 0.62, 4, 1, Math.PI / 4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x9fe3ff, transparent: true, opacity: 0.85, depthWrite: false }), COLS * ROWS); this.frames.frustumCulled = false; this.scene.add(this.frames); }
    let n = 0; for (const { x, y } of this.aims.values()) this.frames.setMatrixAt(n++, M.makeTranslation(x, 0.05, y)); this.frames.count = n; this.frames.visible = n > 0; this.frames.instanceMatrix.needsUpdate = true; this.stage.dirty = true;
  }

  // `fly` is { dx, dy } while an object is in the air.
  set(cell, fly = null) {
    const sq = cell.y * COLS + cell.x, was = this.known.get(sq)?.terrain; this.known.set(sq, { ...cell }); if (cell.stood) this.stood.add(sq); else this.stood.delete(sq); if (cell.aim ? !this.aims.has(sq) : this.aims.delete(sq)) { if (cell.aim) this.aims.set(sq, cell); this.frame(); } if (cell.terrain.style) this.enter(cell.terrain.style); this.draw(cell, fly); if (was && !was.unknown && was.sym !== cell.terrain.sym) this.spring(cell.x, cell.y, 0.1);
    const front = this.known.get((cell.y + 1) * COLS + cell.x); if (front) this.draw(front);      // it may need to duck, or stand up again
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (this.known.has((cell.y + j) * COLS + cell.x + i)) this.dress(cell.x + i, cell.y + j);
  }
  // Where a creature's feet go. Things that swim sit down in the water.
  height(x, y, swims) { const s = this.known.get(y * COLS + x)?.terrain.sym; return TOP[s] ?? (swims && /pool|water|lava$/.test(s) ? -0.18 : 0); }
  // A wall between the camera and a floor is cut low, so nobody hides behind it.
  low(x, y) { if (this.tall) return false; const n = this.known.get((y - 1) * COLS + x); return !!n && n.terrain.sym !== 'S_stone' && !terrainFor(n.terrain.sym).raised; }

  draw(cell, fly) {
    const { x, y, terrain, thing } = cell, sq = y * COLS + x, sig = `${fly ? `${fly.dx},${fly.dy}` : ''}|${terrain.sym}|${terrain.color}|${thing ? `${thing.kind}:${thing.name}:${thing.color}:${thing.pile}:${thing.part ?? ''}:${thing.tint}` : ''}|${terrain.tint}|${terrainFor(terrain.sym).raised ? this.low(x, y) : ''}`;
    const same = this.squares.get(sq); if (same?.sig === sig) { if (cell.stood) same.stood = true; return; }
    this.clear(sq); this.stage.dirty = true;
    if (terrain.unknown || terrain.sym === 'S_stone') { if (!thing) return; }
    const have = { sig, stood: !!cell.stood, tiles: [], props: [], lying: [], loose: [] }; this.squares.set(sq, have);      // stood: someone has been next to what lies here
    const def = terrainFor(terrain.sym);
    if (terrain.sym !== 'S_stone') {
      if (def.tile) { this.lay(sq, x, y, terrain, def, have); if (this.tall && def.forms === 'walls') this.lay(sq, x, y, terrain, def, have, { up: COURSE }); }
      else { this.lay(sq, x, y, { sym: 'S_room', color: 7 }, terrainFor('S_room'), have); this.stand(sq, sig, { kind: 'terrain', sym: terrain.sym, color: terrain.color }, x, y, have, { own: terrain.tint }); if (this.tall && /door$/.test(terrain.sym)) this.lay(sq, x, y, { sym: 'S_vwall', color: 7 }, terrainFor('S_vwall'), have, { up: 1.12, high: 0.5 }); }
    }
    if (/engr/.test(terrain.sym)) this.stand(sq, sig, { kind: 'effect', name: 'writing', color: 0 }, x, y, have, { turn: (hash(x, y, 9) - 0.5) * 0.6 });
    if (thing?.kind === 'effect' && cell.under) this.thing(sq, sig, cell.under, x, y, have);
    if (thing) this.thing(sq, sig, thing, x, y, have, fly);
  }

  // `up` is for a block that is not on the ground: the upper half of a wall, or what is over a door.
  lay(sq, x, y, terrain, def, have, { up = 0, high = this.tall && def.raised && def.forms !== 'walls' ? 2 : 1 } = {}) {
    const variant = Math.floor(hash(x, y, 1) * def.variants), mark = def.forms === 'floors' && markFor(x, y, this.theme), form = def.forms && this.theme[def.forms] + (mark ? `/${mark}/${this.theme.accent.toString(16)}` : ''), key = `${[].concat(def.sym)[0]}:${variant}:${form}|${strip(x)}`, dim = terrain.sym === 'S_darkroom' || terrain.sym === 'S_corr' ? 0.62 : 1;
    const slot = up ? `${sq}+` : sq; have.tiles.push([key, slot]);
    if (/^lava/.test(def.liquid) && (x + 2 * y) % 5 === 0) this.stage.fires.set(`lava${sq}`, [{ x, y: 0.5, z: y, power: 0.9 }]);
    const place = () => {
      // Liquids lie exactly flat and square, or they would not join.
      if (def.liquid && !def.raised) { this.tiles.get(key).put(slot, M.compose(P.set(x, def.sunk ? -0.32 : -0.25, y), Q.identity(), V.set(1, 1, 1)), terrain.tint != null ? C.set(terrain.tint).lerp(WHITE, 0.25).multiplyScalar(1.6) : C.setRGB(1, 1, 1)); this.stage.dirty = true; return; }
      E.set((hash(x, y, 2) - 0.5) * 0.045, Math.floor(hash(x, y, up ? 13 : 3) * 4) * Math.PI / 2 + (hash(x, y, 4) - 0.5) * 0.05, (hash(x, y, 5) - 0.5) * 0.045);
      P.set(x, (def.raised ? (this.low(x, y) ? -0.5 : -0.08) : def.sunk ? -0.32 : -0.25) + (hash(x, y, 6) - 0.5) * (def.raised ? 0.07 : 0.02) + up, y);
      this.tiles.get(key).put(slot, M.compose(P, Q.setFromEuler(E), V.set(1, high, 1)), C.setRGB(...(terrain.tint != null ? base(terrain.tint, def.forms === 'floors' ? 0xd6b48c : def.forms === 'walls' ? 0x8f82b0 : 0x84788c) : this.colours[def.forms || (def.sym[0] === 'S_corr' && 'halls')] || PLAIN)).multiplyScalar((0.88 + 0.2 * hash(x, y, 7)) * dim)); this.stage.dirty = true;
    };
    if (this.tiles.has(key)) { place(); return; }
    const spec = { kind: 'terrain', sym: [].concat(def.sym)[0], color: 7, variant, form };
    const made = (mesh) => { if (!this.tiles.has(key)) { const t = new Tiles(this.scene, mesh, undefined, def.liquid); this.tiles.set(key, t); if (/^lava/.test(def.liquid)) this.stage.heat.watch(t.mesh); else if (def.raised) this.stage.heat.watch(t.mesh, false); } if (this.squares.get(sq) === have) place(); };
    const m = shelf.get(spec, made); if (m) made(m);
  }

  stand(sq, sig, spec, x, y, have, { turn = 0, lift = 0, scale = 1, dx = 0, dz = 0, long = 1, wide = 1, own, to, loose = !!to } = {}) {
    const put = (model) => {
      if (this.squares.get(sq) !== have) return;
      const o = tint(model.clone(), own); o.position.set(x + dx, lift + (spec.kind === 'terrain' ? 0 : TOP[this.known.get(sq)?.terrain.sym] || 0), y + dz); o.rotation.y += turn; o.scale.multiplyScalar(scale); o.scale.z *= long; o.scale.x *= wide; this.scene.add(o); have.props.push(o); this.stage.dirty = true; if (loose) { have.loose.push(o); o.visible = !this.hidden(sq); } if (to) { have.lying.push({ o, x: x + dx, z: y + dz, to }); this.shove(sq); }
      const def = spec.kind === 'terrain' && terrainFor(spec.sym); if (def?.move) { const parts = new Map(), due = this.due.get(sq), now = this.now || 0, at = due?.sym !== spec.sym || now - due.at > 4 ? null : due.late ? Math.max(due.at, now) : due.at; this.due.delete(sq); this.movers.set(sq, { def, sym: spec.sym, at, part: (name) => { if (!parts.has(name)) { const p = o.getObjectByName(name); if (p) p.rest = p.position.clone(); parts.set(name, p); } return parts.get(name); } }); def.move(this.movers.get(sq).part, this.now || 0, 0); }
    };
    const m = shelf.get(spec, put); if (m) put(m);
  }

  // Whether everything a cell shows is made already. If not, making it starts now.
  ready({ thing: t }) { return !t || !!shelf.get(t.kind === 'effect' ? effect(t).spec : t.kind === 'object' ? { kind: 'object', name: t.name, cls: t.cls, color: t.color } : { kind: 'mark', letter: '*', color: 7 }); }

  thing(sq, sig, t, x, y, have, fly) {
    const turn = (hash(x, y, 8) - 0.5) * 1.2, own = t.tint, to = tall(t) ? TALL : ASIDE, pick = { turn, scale: 0.95, own, to };
    if (t.kind === 'effect') { const { spec, ...how } = effect(t), under = this.known.get(sq)?.terrain; if (under && terrainFor(under.sym).raised && !this.low(x, y)) how.lift = (how.lift || 0) + 0.45; this.stand(sq, sig, spec, x, y, have, { ...how, own }); return; }
    if (t.kind === 'object' && fly) { this.stand(sq, sig, { kind: 'object', name: t.name, cls: t.cls, color: t.color }, x, y, have, { lift: t.name === 'boulder' ? 0 : 0.45, turn: Math.atan2(fly.dx, fly.dy) - 0.8, scale: 0.95, own }); return; }
    if (t.kind === 'object') {
      this.stand(sq, sig, { kind: 'object', name: t.name, cls: t.cls, color: t.color }, x, y, have, t.name === 'boulder' ? { turn: turn * 4, own, to } : pick);
      if (t.pile) this.stand(sq, sig, { kind: 'object', name: 'pile', cls: 'tool', color: 3 }, x, y, have, { turn: 1, scale: 0.6, dx: 0.27, dz: -0.24, loose: true });      // whoever stands here makes room on the other side of it
    } else if (t.kind === 'corpse' || t.kind === 'statue') this.stand(sq, sig, { kind: t.kind, name: t.name, letter: t.letter, color: t.color }, x, y, have, { turn: t.kind === 'corpse' ? turn : 0, own, to });
    else {
      const letter = t.kind === 'unseen' ? '?' : t.kind === 'warning' ? '!' : '*';
      this.stand(sq, sig, { kind: 'mark', letter, color: t.kind === 'warning' ? 1 : t.color }, x, y, have, { lift: 0.1, scale: 0.8 });
    }
  }
}
