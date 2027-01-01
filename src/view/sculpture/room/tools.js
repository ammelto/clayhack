// What the furnisher of the treasure room works with (furnish.js, vows.js): clays by colour, fired and matt, and glaze for what may have it (../glaze.js), lumps, things turned on a wheel, models stood on their feet. Each thing goes to the treasure that is
// being made (`now`), so that it can be lifted by itself; what belongs to none is part of the room. At the end everything of one clay is joined into one lump, or there would be thousands.
import * as T from 'three';
import * as kit from 'claymation/kit';
import { lump } from '../../../models/bodies/lump.js';
import { bisque, dip, kiln } from '../glaze.js';
import { GOLD } from './types.js';

const P = new T.Vector3(), M = new T.Matrix4(), N = new T.Matrix3();
export class Bench {
  constructor(root, models) { Object.assign(this, { root, models, now: null, groups: new Map(), clays: new Map(), taken: [], casts: new Map(), own: new Set() }); this.gold = this.plain(GOLD); }
  get g() { let g = this.groups.get(this.now); if (!g) { g = new T.Group(); g.name = this.now || 'room'; g.userData.key = this.now; this.groups.set(this.now, g); this.root.add(g); } return g; }
  clay(key, make) { let m = this.clays.get(key); if (!m) this.clays.set(key, (m = make())); return m; }
  plain(color, { vertexColors = false } = {}) { const c = new T.Color(color).getHex(); return this.clay(`plain ${c} ${vertexColors}`, () => bisque(kit.clay(c, { scale: 5, prints: 0.6, shine: 0.25, boil: 0, vertexColors }))); }
  // why: what it was, a 'liquid' or the 'survivor'.
  glaze(color, why, { vertexColors = false, side = T.FrontSide } = {}) { const c = new T.Color(color).getHex(); return this.clay(`glaze ${c} ${why} ${vertexColors} ${side}`, () => dip(kit.clay(c, { scale: 5, prints: 0.15, detail: 0.3, shine: 0.25, boil: 0, vertexColors, side }), why)); }
  add(geo, m, x = 0, y = 0, z = 0, into = this.g) { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; into.add(o); return o; }
  block(w, h, d, r = 0.02) { return lump(-w / 2, w / 2, -h / 2, h / 2, -d / 2, d / 2, r, { step: 0.06 }); }
  box(x0, x1, y0, y1, z0, z1, m, r = 0.03) { return this.add(lump(x0, x1, y0, y1, z0, z1, Math.min(r, (x1 - x0) / 3, (y1 - y0) / 3, (z1 - z0) / 3), { step: 0.06 }), m); }
  spin(line, m, x = 0, y = 0, z = 0, n = 48, into = this.g) { return this.add(new T.LatheGeometry(line.map(([a, b]) => new T.Vector2(Math.max(0, a), b)), n), m, x, y, z, into); }
  coil(pts, r, m, into = this.g, n = 40) { return this.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))), n, r, 8), m, 0, 0, 0, into); }
  // What comes from the game as it does, in the clay it has once it has been fired.
  fire(o) { o.traverse((q) => { if (!q.isMesh) return; q.castShadow = q.receiveShadow = true; const was = q.material; q.material = this.clay(was, () => kiln(was)); }); }
  // A model, as high as it is told and never much wider than that, with its feet on y.
  stand(name, x, y, z, high, turn = 0) {
    const o = this.models[name].clone(); o.rotation.set(0, 0, 0); o.position.set(0, 0, 0); o.scale.setScalar(1); o.updateMatrixWorld(true); const b = new T.Box3().setFromObject(o), k = Math.min(high / Math.max(0.01, b.max.y - b.min.y), (high * 1.35) / Math.max(0.01, b.max.x - b.min.x, b.max.z - b.min.z)), h = new T.Group();
    o.position.y = -b.min.y; h.add(o); h.scale.setScalar(k); h.position.set(x, y, z); h.rotation.y = turn; this.fire(h); this.g.add(h); return h;
  }
  // The same, cast all in one clay. Or, with a wash, in its own colours: a statue, with that clay showing through them.
  cast(name, m, x, y, z, high, turn = 0) { return this.set(name, m, null, x, y, z, high, turn); }
  // Statues are not made to be just so high, as they have to be as big next to each other as the creatures were: big is how big the model itself is.
  statue(name, wash, x, y, z, big, turn = 0) { const o = this.set(name, this.plain(0xffffff, { vertexColors: true }), wash, x, y, z, 1, turn); o.scale.setScalar(big); return o; }
  // How big a model may be at the most where there is room for something so high.
  room(name, high) { const [x, y, z] = this.sizeOf(name); return Math.min(high / Math.max(0.01, y), (high * 1.35) / Math.max(0.01, x, z)); }
  sizeOf(name) { this.sizes ||= new Map(); if (!this.sizes.has(name)) { const o = this.models[name].clone(); o.rotation.set(0, 0, 0); o.position.set(0, 0, 0); o.scale.setScalar(1); o.updateMatrixWorld(true); this.sizes.set(name, new T.Box3().setFromObject(o).getSize(new T.Vector3()).toArray()); } return this.sizes.get(name); }
  set(name, m, wash, x, y, z, high, turn) {
    let c = this.casts.get(name); if (!c) { const o = this.models[name].clone(); o.rotation.set(0, 0, 0); o.position.set(0, 0, 0); o.scale.setScalar(1); o.updateMatrixWorld(true); const list = []; o.traverse((q) => { if (q.isMesh && q.visible) list.push(q); }); const geo = wash === null ? joined(list, false) : painted(list, wash); geo.computeBoundingBox(); const b = geo.boundingBox; geo.translate(0, -b.min.y, 0); this.own.add(geo); c = { geo, high: b.max.y - b.min.y, wide: Math.max(b.max.x - b.min.x, b.max.z - b.min.z) }; this.casts.set(name, c); }
    const o = this.add(c.geo, m, x, y, z); o.scale.setScalar(Math.min(high / Math.max(0.01, c.high), (high * 1.35) / Math.max(0.01, c.wide))); o.rotation.y = turn; return o;
  }

  // Where nothing stands yet: the nearest place to the one that is wanted, or null. ok(x, z): whether it is a place at all.
  free(x, z, r) { return this.taken.every((t) => Math.hypot(t[0] - x, t[1] - z) > t[2] + r - 0.02); }
  take(x, z, r, what = this.now) { this.taken.push([x, z, r, what]); }
  near(x0, z0, r, ok, most = 260, step = 0.06) { for (let i = 0; i < most; i++) { const t = i * 2.4, d = step * Math.sqrt(i), x = x0 + Math.cos(t) * d, z = z0 + Math.sin(t) * d; if (this.free(x, z, r) && ok(x, z)) { this.take(x, z, r); return [x, z]; } } return null; }

  // Every group's meshes of one clay become one mesh. What is moved by itself later has `alone`.
  bake() { for (const _ of this.baking()); }
  *baking() {
    for (const g of this.groups.values()) { yield;
      g.updateMatrixWorld(true); const by = new Map(), gone = []; g.traverse((o) => { if (!o.isMesh || o.isInstancedMesh || o.userData.alone || !o.visible) return; const key = `${o.material.uuid} ${o.castShadow}`; if (!by.has(key)) by.set(key, []); by.get(key).push(o); });
      for (const list of by.values()) { if (list.length < 2) continue; const m = new T.Mesh(joined(list, list[0].material.vertexColors, g), list[0].material); m.castShadow = list[0].castShadow; m.receiveShadow = true; this.own.add(m.geometry); gone.push(...list); g.add(m); } for (const o of gone) o.removeFromParent();
    }
  }
  done() { for (const g of this.own) g.dispose(); for (const m of this.clays.values()) m.dispose(); }
}
// Several meshes in one lump, each in its own colour. wash: a clay that shows through it.
const WASH = 0.3;
export function painted(list, wash = null) {
  const g = joined(list, true), col = g.attributes.color, c = new T.Color(), w = new T.Color(wash ?? 0); let v = 0;
  for (const { material: { color: own }, geometry: { attributes: { position: p } } } of list) for (let i = 0; i < p.count; i++, v++) { c.setRGB(col.getX(v) * own.r, col.getY(v) * own.g, col.getZ(v) * own.b); if (wash !== null) c.lerp(w, WASH); col.setXYZ(v, c.r, c.g, c.b); } return g;
}
// Several meshes in one lump, as they lie in `inside`, or in the world.
export function joined(list, colors, inside = null) {
  let n = 0, k = 0; for (const { geometry: g } of list) { n += g.attributes.position.count; k += g.index ? g.index.count : g.attributes.position.count; } const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = colors && new Float32Array(n * 3).fill(1), idx = new Uint32Array(k), back = inside && new T.Matrix4().copy(inside.matrixWorld).invert(); let v = 0, at = 0;
  for (const o of list) {
    const { position: p, normal: q, color: c } = o.geometry.attributes, ix = o.geometry.index, turned = M.copy(o.matrixWorld).determinant() < 0; if (back) M.premultiply(back); N.getNormalMatrix(M);
    for (let i = 0; i < p.count; i++) { P.fromBufferAttribute(p, i).applyMatrix4(M).toArray(pos, (v + i) * 3); if (q) P.fromBufferAttribute(q, i).applyMatrix3(N).normalize().toArray(nor, (v + i) * 3); if (colors && c) { col[(v + i) * 3] = c.getX(i); col[(v + i) * 3 + 1] = c.getY(i); col[(v + i) * 3 + 2] = c.getZ(i); } }
    const m = ix ? ix.count : p.count; for (let i = 0; i < m; i += 3) for (let j = 0; j < 3; j++) { const e = i + (turned ? 2 - j : j); idx[at++] = (ix ? ix.getX(e) : e) + v; } v += p.count;
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); if (colors) g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setIndex(new T.BufferAttribute(idx, 1)); return g;
}
