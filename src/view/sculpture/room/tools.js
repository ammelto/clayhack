// What the furnisher of the treasure room works with (furnish.js, vows.js): clays by colour, lumps, things turned on a wheel, models stood on their feet. Each thing goes to the treasure that is
// being made (`now`), so that it can be lifted by itself; what belongs to none is part of the room. At the end everything of one clay is joined into one lump, or there would be thousands.
import * as T from 'three';
import * as kit from 'claymation/kit';
import { lump } from '../../../models/bodies/lump.js';
import { GOLD } from './types.js';

const P = new T.Vector3(), M = new T.Matrix4(), N = new T.Matrix3();
export class Bench {
  constructor(root, models) { Object.assign(this, { root, models, now: null, groups: new Map(), clays: new Map(), taken: [], casts: new Map(), own: new Set() }); this.gold = this.glaze(GOLD); this.gold.metalness = 0.25; }
  get g() { let g = this.groups.get(this.now); if (!g) { g = new T.Group(); g.name = this.now || 'room'; g.userData.key = this.now; this.groups.set(this.now, g); this.root.add(g); } return g; }
  clay(key, make) { let m = this.clays.get(key); if (!m) this.clays.set(key, (m = make())); return m; }
  plain(color, shine = 0.35) { const c = new T.Color(color).getHex(); return this.clay(`plain ${c} ${shine}`, () => kit.clay(c, { scale: 5, prints: 0.6, shine, boil: 0 })); }
  glaze(color, { vertexColors = false, side = T.FrontSide } = {}) { const c = new T.Color(color).getHex(); return this.clay(`glaze ${c} ${vertexColors} ${side}`, () => { const m = kit.clay(c, { scale: 5, prints: 0.15, detail: 0.3, shine: 1, boil: 0, vertexColors, side }); m.roughness = 0.26; m.clearcoat = 1; m.clearcoatRoughness = 0.09; return m; }); }
  // Clay that shines by itself: a flame, a crystal.
  lit(color, glow, much) { return this.clay(`lit ${color} ${glow} ${much}`, () => { const m = kit.clay(color, { scale: 5, prints: 0.6, shine: 0.35, boil: 0 }); m.emissive.set(glow); m.emissiveIntensity = much; return m; }); }
  add(geo, m, x = 0, y = 0, z = 0, into = this.g) { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; into.add(o); return o; }
  box(x0, x1, y0, y1, z0, z1, m, r = 0.03) { return this.add(lump(x0, x1, y0, y1, z0, z1, Math.min(r, (x1 - x0) / 3, (y1 - y0) / 3, (z1 - z0) / 3), { step: 0.06 }), m); }
  spin(line, m, x = 0, y = 0, z = 0, n = 48, into = this.g) { return this.add(new T.LatheGeometry(line.map(([a, b]) => new T.Vector2(Math.max(0, a), b)), n), m, x, y, z, into); }
  coil(pts, r, m, into = this.g, n = 40) { return this.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))), n, r, 8), m, 0, 0, 0, into); }
  // A model, as high as it is told and never much wider than that, with its feet on y.
  stand(name, x, y, z, high, turn = 0) {
    const o = this.models[name].clone(); o.rotation.set(0, 0, 0); o.position.set(0, 0, 0); o.scale.setScalar(1); o.updateMatrixWorld(true); const b = new T.Box3().setFromObject(o), k = Math.min(high / Math.max(0.01, b.max.y - b.min.y), (high * 1.35) / Math.max(0.01, b.max.x - b.min.x, b.max.z - b.min.z)), h = new T.Group();
    o.position.y = -b.min.y; h.add(o); h.scale.setScalar(k); h.position.set(x, y, z); h.rotation.y = turn; h.traverse((q) => { if (q.isMesh) q.castShadow = q.receiveShadow = true; }); this.g.add(h); return h;
  }
  // The same, cast all in one clay, as a statue is.
  cast(name, m, x, y, z, high, turn = 0) {
    let c = this.casts.get(name); if (!c) { const o = this.models[name].clone(); o.rotation.set(0, 0, 0); o.position.set(0, 0, 0); o.scale.setScalar(1); o.updateMatrixWorld(true); const list = []; o.traverse((q) => { if (q.isMesh && q.visible) list.push(q); }); const geo = joined(list, false); geo.computeBoundingBox(); const b = geo.boundingBox; geo.translate(0, -b.min.y, 0); this.own.add(geo); c = { geo, high: b.max.y - b.min.y, wide: Math.max(b.max.x - b.min.x, b.max.z - b.min.z) }; this.casts.set(name, c); }
    const o = this.add(c.geo, m, x, y, z); o.scale.setScalar(Math.min(high / Math.max(0.01, c.high), (high * 1.35) / Math.max(0.01, c.wide))); o.rotation.y = turn; return o;
  }
  // The same clay, glazed. tint: what colour the glaze has.
  shiny(o, tint = null) { o.traverse((q) => { if (!q.isMesh || !q.material?.color || q.userData.pupil) return; const was = q.material; q.material = this.clay(`shiny ${was.uuid} ${tint}`, () => { const m = was.clone(); m.onBeforeCompile = was.onBeforeCompile; m.customProgramCacheKey = was.customProgramCacheKey; m.roughness = 0.24; m.clearcoat = 1; m.clearcoatRoughness = 0.08; if (tint) m.color.multiply(new T.Color(tint)); return m; }); }); return o; }

  // Where nothing stands yet: the nearest place to the one that is wanted, or null. ok(x, z): whether it is a place at all.
  free(x, z, r) { return this.taken.every((t) => Math.hypot(t[0] - x, t[1] - z) > t[2] + r - 0.02); }
  take(x, z, r, what = this.now) { this.taken.push([x, z, r, what]); }
  near(x0, z0, r, ok, most = 260, step = 0.06) { for (let i = 0; i < most; i++) { const t = i * 2.4, d = step * Math.sqrt(i), x = x0 + Math.cos(t) * d, z = z0 + Math.sin(t) * d; if (this.free(x, z, r) && ok(x, z)) { this.take(x, z, r); return [x, z]; } } return null; }

  // Every group's meshes of one clay become one mesh. What is moved by itself later has `alone`.
  bake() {
    for (const g of this.groups.values()) {
      g.updateMatrixWorld(true); const by = new Map(), gone = []; g.traverse((o) => { if (!o.isMesh || o.isInstancedMesh || o.userData.alone || !o.visible) return; const key = `${o.material.uuid} ${o.castShadow}`; if (!by.has(key)) by.set(key, []); by.get(key).push(o); });
      for (const list of by.values()) { if (list.length < 2) continue; const m = new T.Mesh(joined(list, list[0].material.vertexColors, g), list[0].material); m.castShadow = list[0].castShadow; m.receiveShadow = true; this.own.add(m.geometry); gone.push(...list); g.add(m); } for (const o of gone) o.removeFromParent();
    }
  }
  done() { for (const g of this.own) g.dispose(); for (const m of this.clays.values()) m.dispose(); }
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
