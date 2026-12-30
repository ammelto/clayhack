// The finished dungeon, as it stands: every floor the hero saw in one piece of fired clay (layout.js says where it goes; storey.js, open.js and rest.js cut it). It is first cut coarse,
// all of it, and then finer wherever the camera is near enough to tell. It only makes the clay, in `root`; whoever shows it has the camera (view.js).
import * as THREE from 'three';
import { clay } from 'claymation/kit';
import { KINDS } from '../../game/atlas.js';
import { meadow } from '../../game/meadow.js';
import { turf } from '../../models/bodies/lawn.js';
import * as shelf from '../../models/shelf.js';
import { COLS } from '../../protocol.js';
import { SQUARE } from '../tablet.js';
import { Cutters } from './cutters.js';
import { LAMP } from './dough.js';
import { BACK, FRONT, HALF, REACH, px, pz } from './layout.js';
import { TURRET, restOf } from './rest.js';
import { joined } from './room/tools.js';
import { bend, floorAt } from './slabs.js';
import { jobOf } from './storey.js';
import { Towns } from './town.js';

const MARKS = { up: 'S_upstair', down: 'S_dnstair', 'branch up': 'S_brupstair', 'branch down': 'S_brdnstair', altar: 'S_altar', fountain: 'S_fountain', throne: 'S_throne', sink: 'S_sink', grave: 'S_grave', portal: 'S_magic_portal', tree: 'S_tree' };
const FINER = [0, 55, 210], MOST = [Infinity, 14, 3], KEEP = [Infinity, 24, 4], SEEN = 30;      // how many dots there have to be to a unit for each cut, how many pieces have it at once, and how many are kept. SEEN: from when what stands on a floor is drawn
const WARM = new THREE.Color(0xffc080), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), box = new THREE.Box3(), frustum = new THREE.Frustum();

// Fired clay with its own colours, and the light of the lamps on every floor, which was worked out as it was cut.
export function fired(options = {}) {
  const m = clay(0xffffff, { vertexColors: true, scale: 4, prints: 0.8, detail: 0.8, shine: 0.25, boil: 0, ...options }), was = m.onBeforeCompile, key = m.customProgramCacheKey(), warm = { value: WARM.clone().multiplyScalar(LAMP) }; m.userData.warm = warm;
  m.onBeforeCompile = (s) => { was(s); s.uniforms.uWarm = warm; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float lamp; varying float vLamp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLamp = lamp;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uWarm; varying float vLamp;').replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\nreflectedLight.directDiffuse += vLamp * uWarm * BRDF_Lambert(material.diffuseColor) * (0.75 + 0.5 * clamp(dot(normal, normalize(vNormal)) , 0.0, 1.0) - 0.25);'); };
  m.customProgramCacheKey = () => `${key}-lamps`; return m;
}
// Clay that has been dipped in glaze: it shines like glass.
export function glazed(options = {}) { const m = fired({ prints: 0.1, detail: 0.25, shine: 1, ...options }); m.roughness = 0.2; m.clearcoat = 1; m.clearcoatRoughness = 0.07; return m; }
// What a worker cut, for the graphics card.
export function geometry({ position, normal, color, index }) {
  const g = new THREE.BufferGeometry(), tint = new THREE.InterleavedBuffer(color, 4); g.setAttribute('position', new THREE.BufferAttribute(position, 3)); g.setAttribute('normal', new THREE.BufferAttribute(normal, 4, true)); g.setAttribute('color', new THREE.InterleavedBufferAttribute(tint, 3, 0, true)); g.setAttribute('lamp', new THREE.InterleavedBufferAttribute(tint, 1, 3, true)); g.setIndex(new THREE.BufferAttribute(index, 1)); return g;
}

export class Cave {
  // seed: the game's own number, which the grass on top is made from.
  constructor(layout, { seed = 0, changed = () => {} } = {}) {
    Object.assign(this, { layout, seed, changed, root: new THREE.Group(), cutters: new Cutters(), stuff: new THREE.Group(), left: 0, grown: 1 }); this.root.add(this.stuff); this.skins = { slab: fired({ scale: 7, prints: 0.6, detail: 0.6, shine: 0.35 }), clay: fired(), glaze: glazed() }; this.towns = new Towns(this);
    const plain = ({ on, ...job }) => job, pile = (s) => [s.body + REACH + 0.5, (FRONT - BACK) / 2 + 0.8]; this.pieces = [...layout.storeys.map((s) => ({ storey: s, on: s.at, half: s.open ? [HALF + 0.4, (FRONT - BACK) / 2 + 0.4 + 9 * Math.abs(s.k)] : pile(s), job: jobOf(layout, s), y0: s.y0, y1: s.y1 })), ...restOf(layout).map((job) => ({ on: job.on, job: { ...plain(job), on: job.what === 'lake' ? job.on : undefined }, half: job.half, tile: job.box, y0: job.y0, y1: job.y1 + (job.what === 'turret' ? TURRET.spire + 0.3 : job.what === 'crag' ? 0.8 : 0) }))];
    for (const p of this.pieces) { const at = new THREE.Matrix4().makeRotationY(p.on.turn).setPosition(p.on.x, 0, p.on.z), mid = p.half?.[2] ?? (p.storey || /deck|crag|turret|clouds/.test(p.job.what) ? (BACK + FRONT) / 2 : 0); Object.assign(p, { at, cuts: [], shown: -1, used: 0, id: p.job.id, own: p.tile ? new THREE.Box3(new THREE.Vector3(p.tile[0], p.y0, p.tile[1]), new THREE.Vector3(p.tile[2], p.y1, p.tile[3])) : new THREE.Box3(new THREE.Vector3(-p.half[0], p.y0, mid - p.half[1]), new THREE.Vector3(p.half[0], p.y1, mid + p.half[1])) }); p.box = p.own.clone().applyMatrix4(at); }
    this.furnish(); this.grow(); this.slay();
  }
  // All of it, cut coarse. It is there when this is kept.
  start(first = 0) { this.left = this.pieces.length; return new Promise((ok) => { this.whole = ok; for (const p of this.pieces) this.want(p, 0, Math.abs((p.y0 + p.y1) / 2 - first)); if (!this.left) ok(); this.settle(); }); }
  // And as soon as that is done, what was built and what grows on it (town.js).
  settle() { for (const p of this.pieces) if (p.job.world || /^(hill|crag)$/.test(p.job.what)) this.cutters.ask(`${p.id}/town`, p.job, 'town', 500 + (p.away ?? 0), (out, things) => { if (this.gone || !things) return; if (out.town) { p.town = this.mesh(p, 'clay', out.town); p.town.castShadow = false; } this.towns.add(p, things); this.shut(p); this.changed(); }); }
  want(p, q, rank) {
    if (p.cuts[q]) return; const name = `${p.id}/${q}`; if (this.cutters.asked(name)) { const it = this.cutters.line.get(name); if (it) it.rank = rank; return; }
    this.cutters.ask(name, p.job, q, rank, (out) => { if (this.gone) return; p.cuts[q] = Object.entries(out || {}).map(([skin, g]) => this.mesh(p, skin, g)); this.show(p); if (!q && --this.left <= 0) this.whole?.(); this.changed(); });
  }
  mesh(p, skin, g) { const m = new THREE.Mesh(geometry(g), this.skins[skin]); m.userData.skin = skin; m.castShadow = m.receiveShadow = true; m.visible = false; m.geometry.boundingSphere = p.own.getBoundingSphere(new THREE.Sphere()); m.matrixAutoUpdate = false; m.matrix.copy(p.at); this.root.add(m); return m; }
  // The finest cut there is of a piece, up to the one that is wanted.
  show(p) { let q = -1; for (let k = 0; k <= Math.max(0, p.goal ?? 0); k++) if (p.cuts[k]) q = k; if (q < 0 && p.cuts.some(Boolean)) q = p.cuts.findIndex(Boolean); if (q === p.shown) return; p.shown = q; this.shut(p); }
  // Which of its meshes are to be seen: those of one cut, and the lumps its town is from far off as long as the real pieces are not there.
  shut(p) { p.cuts.forEach((c, k) => c?.forEach((m) => { m.visible = k === p.shown; })); this.raise(p); }
  // A town comes up out of the ground, or goes down in it.
  raise(p, how = p.how) { p.how = how; const { grown } = this, m = p.town; if (!m) return; m.visible = !p.built && grown > 0 && !(how && how[1] < 1); if (!m.visible) return; m.matrix.copy(p.at); if (grown < 1) m.matrix.multiply(M.makeScale(1, grown, 1).setPosition(0, p.y0 * (1 - grown), 0)); m.matrixWorldNeedsUpdate = true; }
  // How fine each piece should be for this camera. high: how many dots the picture is high. It says whether anything changed.
  look(camera, high, now = performance.now()) {
    this.root.updateMatrixWorld(); camera.updateMatrixWorld(); frustum.setFromProjectionMatrix(M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); const scale = this.root.matrixWorld.getMaxScaleOnAxis(), eye = P.setFromMatrixPosition(camera.matrixWorld).clone(), lens = (high * scale) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2)), near = [];
    for (const p of this.pieces) { box.copy(p.box).applyMatrix4(this.root.matrixWorld); p.away = Math.max(0.05, box.distanceToPoint(eye)); p.dots = frustum.intersectsBox(box) ? lens / p.away : 0; if (p.dots) near.push(p); }
    near.sort((a, b) => a.away - b.away); const count = [0, 0, 0]; let moved = false; for (const p of this.pieces) p.next = 0; for (const p of near) { let q = p.dots > FINER[2] ? 2 : p.dots > FINER[1] ? 1 : 0; while (q && count[q] >= MOST[q]) q--; count[q]++; p.next = q; p.used = now; }
    for (const p of this.pieces) { p.goal = p.next; if (p.goal) for (let q = 1; q <= p.goal; q++) this.want(p, q, q * 1000 + p.away); for (let q = p.goal + 1; q < 3; q++) this.cutters.forget(`${p.id}/${q}`); const was = p.shown; this.show(p); moved ||= was !== p.shown; }
    for (const q of [1, 2]) { const have = this.pieces.filter((p) => p.cuts[q] && p.shown !== q).sort((a, b) => a.used - b.used); for (let n = this.pieces.filter((p) => p.cuts[q]).length; n > KEEP[q] && have.length; n--) this.raze(have.shift(), q); }
    const built = this.towns.look(); return this.dress() || built || moved;
  }
  // While it is being put together (ending.js). f(piece, skin) says how far a part of a piece has come: [how high over its place it is held, how much of it has been pulled up from its foot], or null once
  // it is there. grown: how big what grows on it is by now, 0 to 1. Without f all of it is there.
  form(f = null, grown = 1) {
    if (grown !== this.grown) { this.grown = grown; this.worn = null; }
    for (const p of this.pieces) { p.cuts.forEach((c, q) => c?.forEach((m) => { const how = f?.(p, m.userData.skin); m.matrix.copy(p.at); m.visible = q === p.shown && !(how && how[1] <= 0); if (how) m.matrix.multiply(M.makeScale(1, Math.max(0.001, how[1]), 1).setPosition(0, p.y0 * (1 - how[1]) + how[0], 0)); m.matrixWorldNeedsUpdate = true; })); this.raise(p, f?.(p, 'clay') || null); }
    if (this.lawn) this.lawn.visible = grown > 0;
  }
  raze(p, q) { for (const m of p.cuts[q] || []) { m.geometry.dispose(); m.removeFromParent(); } p.cuts[q] = null; }
  get fine() { return this.pieces.every((p) => p.shown >= (p.goal ?? 0)); }

  // ---- what stands on the floors ----
  furnish() { this.sets = new Map(); for (const p of this.pieces) if (p.storey && !p.storey.raw) p.storey.squares.forEach((k, i) => { const kind = KINDS[k]; if (!MARKS[kind]) return; const x = i % COLS, y = (i - x) / COLS; const s = p.storey, [X, Z, turn] = bend(s.k, px(x), pz(y)); this.put({ kind: 'terrain', sym: MARKS[kind], color: 7 }, p, [X, floorAt(s, px(x), pz(y)) - 0.005, Z, SQUARE * (/up|down|portal/.test(kind) ? 1.9 : 2), undefined, turn + (s.half?.turned ? Math.PI : 0)]); }); }
  // A model that stands on a floor: [x, y, z, as it is in that section, how big, colour, turn]. It is drawn only while that floor is near enough to see it.
  put(spec, piece, spot) { const key = shelf.keyOf(spec); let set = this.sets.get(key); if (!set) { set = { spec, spots: [], meshes: null, count: -1 }; this.sets.set(key, set); const add = (model) => { if (this.gone) return; set.model = model; this.worn = null; this.changed(); }, m = shelf.get(spec, add); if (m) set.model = m; } set.spots.push({ piece, spot }); }
  dress() {
    const key = this.pieces.map((p) => (p.dots > SEEN ? 1 : 0)).join(''); if (key === this.worn) return false; this.worn = key; for (const f of this.slain) if (f.mesh) f.mesh.visible = f.piece.dots > SEEN && this.grown > 0;
    for (const set of this.sets.values()) {
      if (!set.model) continue; if (!set.meshes) { set.meshes = []; set.model.updateMatrixWorld(true); set.model.traverse((m) => { if (!m.isMesh || !m.visible) return; const many = new THREE.InstancedMesh(m.geometry, m.material, set.spots.length); many.castShadow = many.receiveShadow = true; many.frustumCulled = false; many.userData.was = m.matrixWorld.clone(); set.meshes.push(many); this.stuff.add(many); }); }
      let n = 0; for (const { piece, spot: [x, y, z, s, color, turn = 0] } of set.spots) { if (!(piece.dots > SEEN)) continue; for (const m of set.meshes) { m.setMatrixAt(n, M.compose(P.set(x, y, z), Q.setFromAxisAngle(UP, turn), S.setScalar(s * Math.max(0.001, this.grown))).premultiply(piece.at).multiply(m.userData.was)); if (color !== undefined) m.setColorAt(n, new THREE.Color(color)); } n++; }
      for (const m of set.meshes) { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    } return true;
  }
  // The first of each kind that the hero slew, where it fell: a little figure, glazed in its own colours.
  slay() {
    this.slain = []; for (const p of this.pieces) for (const { x, y, name, letter, color } of p.storey?.marks?.firsts || []) {
      const s = p.storey, [X, Z, turn] = bend(s.k, px(x), pz(y)), f = { piece: p, mesh: null }; this.slain.push(f); const add = (model) => {
        if (this.gone) return; const o = model.clone(), list = []; o.rotation.set(0, 0, 0); o.position.set(0, 0, 0); o.scale.setScalar(1); o.updateMatrixWorld(true); o.traverse((q) => { if (q.isMesh && q.visible) list.push(q); }); const g = joined(list, true), col = g.attributes.color; let v = 0; for (const { material: { color: c }, geometry: { attributes: { position: n } } } of list) for (let i = 0; i < n.count; i++, v++) col.setXYZ(v, col.getX(v) * c.r, col.getY(v) * c.g, col.getZ(v) * c.b);
        g.computeBoundingBox(); const b = g.boundingBox, k = Math.min(0.2 / (b.max.y - b.min.y), 0.17 / Math.max(b.max.x - b.min.x, b.max.z - b.min.z)), m = (f.mesh = new THREE.Mesh(g, this.skins.glaze)); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.matrix.compose(P.set(X, floorAt(s, px(x), pz(y)) + 0.008 - b.min.y * k, Z), Q.setFromAxisAngle(UP, turn + 0.5 * Math.sin(x * 7 + y)), S.setScalar(k)).premultiply(p.at); m.visible = false; this.stuff.add(m); this.worn = null; this.changed();
      }, spec = { kind: 'creature', name, letter, color }, m = shelf.get(spec, add); if (m) add(m);
    }
  }
  // The land the way in is on, which is the same for the same game as it was in the tower (game/meadow.js).
  grow() {
    const on = this.layout.parts.find((p) => p.lawn), { start } = this.layout; if (!on) { if (start) { const door = meadow(this.seed, { x0: -4, x1: 4, y1: 0, z0: -1, z1: 1 }).door, piece = this.pieces.reduce((a, p) => (p.job.what === 'hill' && start.x >= p.tile[0] && start.x <= p.tile[2] && start.z >= p.tile[1] && start.z <= p.tile[3] ? p : a)); this.put({ kind: 'prop', name: `way-${door.style}` }, piece, [start.x, start.y, start.z, 0.9, undefined, 0]); } return; }
    const wide = on.storeys[0].body + REACH - 0.02, b = { x0: -wide, x1: wide, y1: on.y1 - 0.02, z0: BACK - 0.13, z1: FRONT + 0.13 }, land = this.land = meadow(this.seed, b), skin = this.grass = clay(0xffffff, { vertexColors: true, scale: 3, prints: 0.8, boil: 0 }), m = new THREE.Mesh(turf(b, land), skin), piece = this.pieces.find((p) => p.storey?.part === on); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.matrix.copy(piece.at); this.lawn = m; this.root.add(m);
    const prop = (name) => ({ kind: 'prop', name }), put = (spec, t, color, rise = 0) => this.put(spec, piece, [t.x, b.y1 + t.y + rise, t.z, t.scale, color, t.turn]);
    for (const t of land.things) { if (t.model === 'tree') { put(prop('trunk'), land.look.crown === 'pine' ? { ...t, scale: t.scale * 0.8 } : t); put(prop(land.look.crown), t, t.color); } else if (t.model === 'flower') { put(prop('stalk'), t); put(prop('flower'), t, t.color); } else if (t.model === 'stone') put({ kind: 'object', name: 'boulder', cls: 'rock', color: 7 }, t); else if (t.model === 'toadstool') put({ kind: 'decor', name: 'toadstool' }, t); else put(prop(t.model), t, t.color); }
    put(prop(`way-${land.door.style}`), { ...land.door, y: 0, scale: 0.9, turn: 0 });
  }
  // The floor a line of sight meets first, or null.
  floorAt(ray) { let best = null, far = Infinity; const mine = new THREE.Ray(); for (const p of this.pieces) { mine.copy(ray).applyMatrix4(M.copy(p.at).invert()); const at = mine.intersectBox(p.own, P), d = at && at.distanceTo(mine.origin); if (at && d < far) { far = d; best = p; } } return best?.storey && !best.storey.raw ? best.storey : null; }
  done() { this.gone = true; this.cutters.stop(); this.towns.done(); for (const p of this.pieces) { for (const q of [0, 1, 2]) if (p.cuts[q]) this.raze(p, q); p.town?.geometry.dispose(); } for (const s of this.sets.values()) for (const m of s.meshes || []) m.dispose(); for (const f of this.slain) f.mesh?.geometry.dispose(); this.lawn?.geometry.dispose(); this.grass?.dispose(); for (const s of Object.values(this.skins)) s.dispose(); this.root.removeFromParent(); }
}
