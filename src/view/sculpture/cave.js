// The finished dungeon, as it stands: every floor the hero saw in one piece of fired clay (layout.js says where it goes; storey.js, open.js and rest.js cut it). It is first cut coarse,
// all of it, and then finer wherever the camera is near enough to tell. It only makes the clay, in `root`; whoever shows it has the camera (view.js).
import * as THREE from 'three';
import { clay } from 'claymation/kit';
import { KINDS } from '../../game/atlas.js';
import { meadow } from '../../game/meadow.js';
import * as shelf from '../../models/shelf.js';
import { COLS } from '../../protocol.js';
import { interior } from '../interior.js';
import { ontoHalf } from './halves.js';
import { sizeNamed } from '../../engine/glyphs.js';
import { bigOf } from '../size.js';
import { SQUARE } from '../tablet.js';
import { Cutters } from './cutters.js';
import { LAMP } from './dough.js';
import { bisque, dip, kiln } from './glaze.js';
import { BACK, FRONT, HALF, px, pz } from './layout.js';
import { keysOf, numbered } from './press.js';
import { restOf } from './rest.js';
import { painted } from './room/tools.js';
import { bend, floorAt } from './slabs.js';
import { jobOf } from './storey.js';
import { Towns } from './town.js';
import { COPY, Stamps, worked } from './worked.js';

const MANY = 256;      // how many stamps every graphics card can hold in one stack
const FAR = /stair$|altar|fountain|throne|sink|grave|portal|tree/, WALLS = 0.85;      // what can be seen from far off, and how much lower the walls are here (storey.js)
// What lay on a floor, by the squares of that floor: a half of a level (halves.js) has a map of its own.
const lying = ({ items, half }) => { if (!half || !items) return items; const out = new Uint8Array(items.length); items.forEach((k, i) => { if (!k) return; const [x, y] = ontoHalf(half, i % COLS, Math.floor(i / COLS)); if (x >= 0 && x < COLS && Math.abs(x - (COLS - 1) / 2) <= half.many / 2) out[y * COLS + x] = k; }); return out; };
const FINER = [0, 55, 210], MOST = [Infinity, 14, 3], KEEP = [Infinity, 24, 4], SEEN = 30;      // how many dots there have to be to a unit for each cut, how many pieces have it at once, and how many are kept. SEEN: from when what stands on a floor is drawn
const ROOTED = (job) => job.what === 'hill' || (job.what === 'body' && !job.share);      // what things grow on
const WARM = new THREE.Color(0xffc080), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), box = new THREE.Box3(), frustum = new THREE.Frustum(), caster = new THREE.Raycaster();

// Fired clay with its own colours, and the light of the lamps on every floor, which was worked out as it was cut.
export function fired(options = {}) {
  const m = bisque(clay(0xffffff, { vertexColors: true, scale: 4, prints: 0.8, detail: 0.8, shine: 0.25, boil: 0, ...options })), was = m.onBeforeCompile, key = m.customProgramCacheKey(), warm = { value: WARM.clone().multiplyScalar(LAMP) }; m.userData.warm = warm;
  m.onBeforeCompile = (s) => { was(s); s.uniforms.uWarm = warm; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float lamp; varying float vLamp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLamp = lamp;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uWarm; varying float vLamp;').replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\nreflectedLight.directDiffuse += vLamp * uWarm * BRDF_Lambert(material.diffuseColor) * (0.75 + 0.5 * clamp(dot(normal, normalize(vNormal)) , 0.0, 1.0) - 0.25);'); };
  m.customProgramCacheKey = () => `${key}-lamps`; return m;
}
// The same for what was a liquid: water, lava and spilled blood.
export const glazed = (options = {}) => dip(fired({ prints: 0.1, detail: 0.25, ...options }), 'liquid');
// What a worker cut, for the graphics card.
export function geometry({ position, normal, color, index, work }) {
  const g = new THREE.BufferGeometry(), tint = new THREE.InterleavedBuffer(color, 4); g.setAttribute('position', new THREE.BufferAttribute(position, 3)); g.setAttribute('normal', new THREE.BufferAttribute(normal, 4, true)); g.setAttribute('color', new THREE.InterleavedBufferAttribute(tint, 3, 0, true)); g.setAttribute('lamp', new THREE.InterleavedBufferAttribute(tint, 1, 3, true)); if (work) g.setAttribute('work', new THREE.BufferAttribute(work, 4)); g.setIndex(new THREE.BufferAttribute(index, 1)); return g;
}

export class Cave {
  // seed: the game's own number, which the grass on top is made from.
  constructor(layout, { seed = 0, changed = () => {} } = {}) {
    Object.assign(this, { layout, seed, changed, ready: () => true, root: new THREE.Group(), cutters: new Cutters(), stuff: new THREE.Group(), left: 0 }); this.root.add(this.stuff); this.clays = new Map(); this.pressed = { value: null }; this.skins = { slab: worked(fired({ scale: 7, prints: 0.6, detail: 0.6 }), this.pressed), clay: worked(fired(), this.pressed), glaze: glazed() }; this.towns = new Towns(this);
    const plain = ({ on, ...job }) => job, own = (s) => [s.wide + 0.2, (FRONT - BACK) / 2 + 0.3]; this.pieces = [...layout.storeys.map((s) => ({ storey: s, on: s.at, half: s.open ? [HALF + 0.4, (FRONT - BACK) / 2 + 0.4 + 9 * Math.abs(s.k)] : own(s), job: jobOf(layout, s), y0: s.y0, y1: s.y1 })), ...restOf(layout).map((job) => ({ on: job.on, job: { ...plain(job), on: job.what === 'lake' ? job.on : undefined }, half: job.half, tile: job.box, y0: job.y0, y1: job.y1 }))];
    for (const p of this.pieces) { const at = new THREE.Matrix4().makeRotationY(p.on.turn).setPosition(p.on.x, 0, p.on.z), mid = p.half?.[2] ?? (p.storey || /turret|clouds/.test(p.job.what) ? (BACK + FRONT) / 2 : 0); Object.assign(p, { at, cuts: [], shown: -1, used: 0, id: p.job.id, own: p.tile ? new THREE.Box3(new THREE.Vector3(p.tile[0], p.y0, p.tile[1]), new THREE.Vector3(p.tile[2], p.y1, p.tile[3])) : new THREE.Box3(new THREE.Vector3(-p.half[0], p.y0, mid - p.half[1]), new THREE.Vector3(p.half[0], p.y1, mid + p.half[1])) }); p.box = p.own.clone().applyMatrix4(at); }
    this.press(); this.furnish(); this.grow(); this.slay();
  }
  // The stamps of all its floors and walls (press.js), one stack for the whole sculpture. Those of the rows of each kind of wall come first, side by side, as whole castles are built of them.
  press() {
    const rows = (walls) => ['head', 'foot'].flatMap((part) => Array.from({ length: COPY }, (_, v) => `side/${walls}/${part}/${v}`)), levels = this.pieces.filter((p) => p.job.squares && !p.job.raw), built = ({ what, walls, theme }) => (what === 'body' ? walls : theme?.walls), wants = levels.map((p) => keysOf(p.job.squares, p.job.theme));
    const { list, of } = numbered([...new Set(this.pieces.map((p) => built(p.job)).filter(Boolean))].flatMap(rows), wants, MANY); levels.forEach((p, i) => { p.job.stamps = Object.fromEntries([...wants[i]].filter((k) => of.has(k)).map((k) => [k, of.get(k) + 1])); }); for (const p of this.pieces) { const n = of.get(rows(built(p.job))[0]); if (n !== undefined) p.job.face = n; }
    this.stamps = new Stamps(list.length); this.pressed.value = this.stamps.texture; this.keys = list; this.unpressed = 0;
  }
  // All of it, cut coarse. It is there when this is kept.
  start(first = 0) { this.left = this.pieces.length; return new Promise((ok) => { this.whole = ok; for (const p of this.pieces) this.want(p, 0, Math.abs((p.y0 + p.y1) / 2 - first)); if (!this.left) ok(); this.settle(); }); }
  // And as soon as that is done, what was built and what grows on it (town.js).
  settle() {
    for (let n = 0; n < this.keys.length; n += 10) { this.unpressed++; this.cutters.ask(`stamps/${n}`, { keys: this.keys.slice(n, n + 10) }, 'stamps', 400 + n, (_, list) => { if (this.gone) return; list?.forEach((b, i) => this.stamps.set(n + i, b)); if (!--this.unpressed || this.unpressed % 8 === 0) this.stamps.show(); this.changed(); }); }
    for (const p of this.pieces) if (p.job.world || ROOTED(p.job)) this.cutters.ask(`${p.id}/town`, p.job, 'town', 500 + (p.away ?? 0), (out, things) => { if (this.gone || !things) return; if (out.town) { p.town = this.mesh(p, 'clay', out.town); p.town.castShadow = false; } this.towns.add(p, things); this.shut(p); this.changed(); }); }
  want(p, q, rank) {
    if (p.cuts[q]) return; const name = `${p.id}/${q}`; if (this.cutters.asked(name)) { const it = this.cutters.line.get(name); if (it) it.rank = rank; return; }
    this.cutters.ask(name, p.job, q, rank, (out) => { if (this.gone) return; p.cuts[q] = Object.entries(out || {}).map(([skin, g]) => this.mesh(p, skin, g)); this.show(p); if (!q && --this.left <= 0) this.whole?.(); this.changed(); });
  }
  mesh(p, skin, g) { const m = new THREE.Mesh(geometry(g), this.skins[skin]); m.userData.skin = skin; m.castShadow = m.receiveShadow = true; m.visible = false; m.geometry.boundingSphere = p.own.getBoundingSphere(new THREE.Sphere()); m.matrixAutoUpdate = false; m.matrix.copy(p.at); this.root.add(m); return m; }
  // The finest cut there is of a piece, up to the one that is wanted. ready(mesh): whether it can be shown without a stop (warm.js), as long as something is going on.
  show(p) { let q = -1; for (let k = 0; k <= Math.max(0, p.goal ?? 0); k++) if (p.cuts[k] && (k === p.shown || p.cuts[k].every(this.ready))) q = k; if (q < 0 && p.cuts.some(Boolean)) q = p.cuts.findIndex(Boolean); if (q === p.shown) return; p.shown = q; this.shut(p); }
  // Which of its meshes are to be seen: those of one cut, and the lumps its town is from far off as long as the real pieces are not there.
  shut(p) { p.cuts.forEach((c, k) => c?.forEach((m) => { m.visible = k === p.shown; })); if (p.town) p.town.visible = !p.built; }
  // How fine each piece should be for this camera. high: how many dots the picture is high. It says whether anything changed.
  look(camera, high, now = performance.now()) {
    this.root.updateMatrixWorld(); camera.updateMatrixWorld(); frustum.setFromProjectionMatrix(M.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); const scale = this.root.matrixWorld.getMaxScaleOnAxis(), eye = P.setFromMatrixPosition(camera.matrixWorld).clone(), lens = (high * scale) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2)), near = [];
    for (const p of this.pieces) { box.copy(p.box).applyMatrix4(this.root.matrixWorld); p.away = Math.max(0.05, box.distanceToPoint(eye)); p.dots = frustum.intersectsBox(box) ? lens / p.away : 0; if (p.dots) near.push(p); }
    near.sort((a, b) => a.away - b.away); const count = [0, 0, 0]; let moved = false; for (const p of this.pieces) p.next = 0; for (const p of near) { let q = p.dots > FINER[2] ? 2 : p.dots > FINER[1] ? 1 : 0; while (q && count[q] >= MOST[q]) q--; count[q]++; p.next = q; p.used = now; }
    for (const p of this.pieces) { p.goal = p.next; if (p.goal) for (let q = 1; q <= p.goal; q++) this.want(p, q, q * 1000 + p.away); for (let q = p.goal + 1; q < 3; q++) this.cutters.forget(`${p.id}/${q}`); const was = p.shown; this.show(p); moved ||= was !== p.shown; }
    for (const q of [1, 2]) { const have = this.pieces.filter((p) => p.cuts[q] && p.shown !== q).sort((a, b) => a.used - b.used); for (let n = this.pieces.filter((p) => p.cuts[q]).length; n > KEEP[q] && have.length; n--) this.raze(have.shift(), q); }
    const built = this.towns.look(); return this.dress() || built || moved;
  }
  // The clay of a model as it comes out of the kiln (glaze.js).
  fire(m) { let c = this.clays.get(m); if (!c) this.clays.set(m, (c = kiln(m))); return c; }
  raze(p, q) { for (const m of p.cuts[q] || []) { m.geometry.dispose(); m.removeFromParent(); } p.cuts[q] = null; }
  // Whether what was built on it is there too.
  get built() { return this.pieces.every((p) => p.world || !(p.job.world || ROOTED(p.job))); }
  get fine() { return !this.unpressed && this.pieces.every((p) => p.shown >= (p.goal ?? 0)); }

  // ---- what stands on the floors ----
  furnish() { this.sets = new Map(); for (const p of this.pieces) if (p.storey && !p.storey.raw) for (const o of interior({ squares: p.storey.squares, items: lying(p.storey) }, p.storey.theme)) { const s = p.storey, u = px(o.x), v = pz(o.z), [X, Z, turn] = bend(s.k, u, v), own = o.spec.kind === 'terrain' && FAR.test(o.spec.sym); this.put(o.spec, p, [X, floorAt(s, u, v) - 0.004 + o.y * WALLS * SQUARE, Z, SQUARE * o.size, o.color, turn + o.turn + (own && s.half?.turned ? Math.PI : 0)], !own); } }
  // A model that stands on a floor: [x, y, z, as it is in that section, how big, colour, turn]. It is drawn only while that floor is near enough to see it, and what is small only while
  // that floor is cut fine, with its tiles. Only its first piece is dyed.
  put(spec, piece, spot, small = false) { const key = shelf.keyOf(spec); let set = this.sets.get(key); if (!set) { set = { spec, small, spots: [], meshes: null, count: -1 }; this.sets.set(key, set); const add = (model) => { if (this.gone) return; set.model = model; this.worn = null; this.changed(); }, m = shelf.get(spec, add); if (m) set.model = m; } set.spots.push({ piece, spot }); }
  dress() {
    const key = this.pieces.map((p) => (p.dots > SEEN ? 1 + (p.goal > 0) : 0)).join(''); if (key === this.worn) return false; this.worn = key; for (const f of this.slain) if (f.mesh) f.mesh.visible = f.piece.dots > SEEN;
    for (const set of this.sets.values()) {
      if (!set.model) continue; if (!set.meshes) { set.meshes = []; set.model.updateMatrixWorld(true); set.model.traverse((m) => { if (!m.isMesh || !m.visible || m.userData.take) return; const many = new THREE.InstancedMesh(m.geometry, this.fire(m.material), set.spots.length); many.castShadow = many.receiveShadow = true; many.frustumCulled = false; many.userData.was = m.matrixWorld.clone(); set.meshes.push(many); this.stuff.add(many); }); }
      let n = 0; for (const { piece, spot: [x, y, z, s, color, turn = 0] } of set.spots) { if (!(piece.dots > SEEN) || (set.small && !(piece.goal > 0))) continue; for (const [j, m] of set.meshes.entries()) { m.setMatrixAt(n, M.compose(P.set(x, y, z), Q.setFromAxisAngle(UP, turn), S.setScalar(s)).premultiply(piece.at).multiply(m.userData.was)); if (!j && color != null) m.setColorAt(n, new THREE.Color(color)); } n++; }
      for (const m of set.meshes) { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    } return true;
  }
  // The first of each kind that the hero slew, where it fell: a little figure in its own colours, with no more to it than a sculptor puts into something that small (models/form/figure.js).
  slay() {
    this.slain = []; for (const p of this.pieces) for (const { x, y, name, letter, color } of p.storey?.marks?.firsts || []) {
      const s = p.storey, [X, Z, turn] = bend(s.k, px(x), pz(y)), f = { piece: p, mesh: null }; this.slain.push(f); const add = (model) => {
        if (this.gone) return; const o = model.clone(), list = []; o.rotation.set(0, 0, 0); o.position.set(0, 0, 0); o.scale.setScalar(1); o.updateMatrixWorld(true); o.traverse((q) => { if (q.isMesh && q.visible) list.push(q); }); const g = painted(list);
        g.computeBoundingBox(); const b = g.boundingBox, k = SQUARE * bigOf(sizeNamed(name)), m = (f.mesh = new THREE.Mesh(g, this.skins.clay)); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.matrix.compose(P.set(X, floorAt(s, px(x), pz(y)) + 0.008 - b.min.y * k, Z), Q.setFromAxisAngle(UP, turn + 0.5 * Math.sin(x * 7 + y)), S.setScalar(k)).premultiply(p.at); m.visible = false; this.stuff.add(m); this.worn = null; this.changed();
      }, spec = { kind: 'figure', size: 'small', name, letter, color }, m = shelf.get(spec, add); if (m) add(m);
    }
  }
  // The way in from the surface, which looks as it did in the game (game/meadow.js).
  grow() {
    const { start } = this.layout; if (!start) return; const { door } = meadow(this.seed, { x0: -4, x1: 4, y1: 0, z0: -1, z1: 1 }), piece = this.pieces.reduce((a, p) => (p.job.what === 'hill' && start.x >= p.tile[0] && start.x <= p.tile[2] && start.z >= p.tile[1] && start.z <= p.tile[3] ? p : a)); this.put({ kind: 'prop', name: `way-${door.style}` }, piece, [start.x, start.y, start.z, 0.9, undefined, 0]);
  }
  // What a line of sight meets first: { storey, at, far }, or null. storey: the floor, if it is one. It is the clay itself that counts, as it was first cut: the box round a hill also holds the air over the floors that stand on it.
  at(ray) {
    let best = null, far = Infinity; caster.ray.copy(ray); const boxes = []; for (const p of this.pieces) { if (!p.cuts[0]) continue; const d = p.box.containsPoint(ray.origin) ? 0 : ray.intersectBox(p.box, P)?.distanceTo(ray.origin); if (d !== undefined) boxes.push([d, p]); }
    for (const [d, p] of boxes.sort((a, b) => a[0] - b[0])) { if (d > far) break; const hit = caster.intersectObjects(p.cuts[0], false)[0]; if (hit && hit.distance < far) { far = hit.distance; best = { storey: p.storey || null, at: hit.point, far }; } } return best;
  }
  done() { this.gone = true; this.cutters.stop(); this.towns.done(); for (const p of this.pieces) { for (const q of [0, 1, 2]) if (p.cuts[q]) this.raze(p, q); p.town?.geometry.dispose(); } for (const s of this.sets.values()) for (const m of s.meshes || []) m.dispose(); for (const f of this.slain) f.mesh?.geometry.dispose(); this.stamps.dispose(); for (const s of [...Object.values(this.skins), ...this.clays.values()]) s.dispose(); this.root.removeFromParent(); }
}
