// Small things of clay made for the treasure room: clouds, flowers in pots, candles, suns. Each stands on the ground where it is put, and is about `size` high.
import * as T from 'three';
import { noise3 as n3 } from 'claymation/kit';
import { BOW } from './types.js';

const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), shaped = (geo, f) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, ...f(p.getX(i), p.getY(i), p.getZ(i))); geo.computeVertexNormals(); return geo; };
const PIECES = {
  cloud(b, put, s) { const m = b.glaze(0xfbf7f2); for (const [x, y, z, q] of [[0, 0.3, 0.02, 0.34], [-0.34, 0.2, 0, 0.24], [0.34, 0.2, 0, 0.25], [-0.16, 0.18, 0.18, 0.22], [0.2, 0.17, 0.18, 0.2], [0.56, 0.12, 0.02, 0.15], [-0.55, 0.12, 0.02, 0.15]]) put(shaped(new T.SphereGeometry(q * s, 24, 16), (u, v, w) => { const f = 1 + 0.05 * n3(u * 14, v * 14, w * 14, 3); return [u * f, v * f, w * f]; }), m, x * s, y * s, z * s); },
  rainbow(b, put, s, h) { [0, 1, 2, 3, 4, 5, 7].forEach((k, i) => put(new T.TorusGeometry(s * (0.5 - i * 0.045), s * 0.027, 10, 48, Math.PI), b.glaze(BOW[k]), 0, s * 0.07, 0)); for (const e of [-1, 1]) { const c = piece(b, 'cloud', s * 0.34); c.position.set(e * s * 0.37, -s * 0.02, 0.02); h.add(c); } },
  pearl(b, put, s, h, tint, metal) { put(new T.SphereGeometry(s * 0.42, 28, 20), b.glaze(0xf6efe8), 0, s * 0.46); put(new T.CylinderGeometry(s * 0.3, s * 0.42, s * 0.14, 24), metal, 0, s * 0.07); },
  scallop(b, put, s, h, tint) { const g = shaped(new T.SphereGeometry(s * 0.56, 90, 40, 0, Math.PI * 2, 0, Math.PI / 2), (x, y, z) => { const t = Math.atan2(z + s * 0.5, x), k = 1 + 0.07 * Math.cos(t * 22) * cl(Math.hypot(x, z + s * 0.5) / s); return [x * k, y * 0.35 * k, z * k]; }); g.rotateX(Math.PI / 2); g.rotateZ(Math.PI); g.translate(0, s * 0.55, 0); put(g, b.glaze(tint || 0xf6d8c8)); put(new T.SphereGeometry(s * 0.12, 20, 14), b.glaze(0xffffff), 0, s * 0.2, s * 0.17); },
  bloom(b, put, s, h, tint, metal, pot = b.plain(0xb8623a, 0.4)) {
    const green = b.plain(0x4f8a45, 0.5), m = b.glaze(tint); put(new T.CylinderGeometry(s * 0.2, s * 0.14, s * 0.26, 20), pot, 0, s * 0.13); put(new T.TorusGeometry(s * 0.2, s * 0.03, 8, 24), pot, 0, s * 0.26).rotation.x = Math.PI / 2; put(new T.CylinderGeometry(s * 0.045, s * 0.055, s * 0.4, 8), green, 0, s * 0.45);
    for (const e of [-1, 1]) { const l = put(new T.SphereGeometry(s * 0.11, 12, 8), green, e * s * 0.11, s * 0.42, 0.01); l.scale.set(1, 0.35, 0.6); l.rotation.z = e * 0.6; } for (let j = 0; j < 5; j++) { const t = (j / 5) * 2 * Math.PI + Math.PI / 2; put(new T.SphereGeometry(s * 0.125, 14, 10), m, Math.cos(t) * s * 0.15, s * 0.76 + Math.sin(t) * s * 0.15, s * 0.03).scale.z = 0.55; } put(new T.SphereGeometry(s * 0.085, 14, 10), b.glaze(tint === 0xf0b030 ? 0x8a4a24 : 0xf3c63a), 0, s * 0.76, s * 0.09).scale.z = 0.7;
  },
  candles(b, put, s) { for (const c of [[0, 0, 1.25], [-0.3, 0.12, 0.8], [0.3, 0.1, 0.95], [-0.12, 0.3, 0.55], [0.17, 0.32, 0.45]]) wax(b, put, s, ...c); },
  candle(b, put, s) { wax(b, put, s, 0, 0, 1); },
  star(b, put, s, h, tint, metal) { put(rays(s, 5, 0.22), metal); },
  sun(b, put, s, h, tint, metal) { put(rays(s, 14, 0.33), metal); put(new T.SphereGeometry(s * 0.24, 28, 18), metal, 0, s * 0.5, s * 0.08).scale.z = 0.5; },
};
function rays(s, many, inner) { const S = new T.Shape(); for (let j = 0; j < many * 2; j++) { const t = (j / many) * Math.PI + Math.PI / 2, q = s * (j % 2 ? inner : 0.5); S[j ? 'lineTo' : 'moveTo'](Math.cos(t) * q, Math.sin(t) * q); } const g = new T.ExtrudeGeometry(S, { depth: s * 0.08, bevelSize: s * 0.03, bevelThickness: s * 0.04, bevelSegments: 4 }); g.translate(0, s * 0.5, 0); return g; }
function wax(b, put, s, x, z, k) { const r = s * 0.13, t = s * 0.62 * k; put(shaped(new T.CylinderGeometry(r * 0.9, r * 1.1, t, 18, 6), (u, v, w) => { const f = 1 + 0.12 * n3(u * 30, v * 12, w * 30, x + k); return [u * f, v, w * f]; }), b.plain(0xf0e2c4, 0.6), x * s, t / 2, z * s); put(new T.SphereGeometry(r * 0.75, 14, 10), b.lit(0xffa030, 0xff7a18, 1.1), x * s, t + r * 1.1, z * s).scale.y = 1.8; }
// What has no pattern here is one of the ornaments of the sculpture (models/decor), made as high as it has to be: the bench has it as `d:` and its name.
export function piece(b, name, size, tint = null, metal = b.gold, more) {
  const h = new T.Group(), put = (geo, m, x = 0, y = 0, z = 0) => b.add(geo, m, x, y, z, h); if (PIECES[name]) { PIECES[name](b, put, size, h, tint, metal, more); return h; }
  const o = b.models[`d:${name}`].clone(); o.rotation.set(0, 0, 0); o.position.set(0, 0, 0); o.scale.setScalar(1); o.updateMatrixWorld(true); const box = new T.Box3().setFromObject(o), mid = box.getCenter(new T.Vector3()); o.position.set(-mid.x, -box.min.y, -mid.z); const w = new T.Group(); w.add(o); w.scale.setScalar(size / Math.max(box.max.y - box.min.y, (box.max.x - box.min.x) * 0.9)); h.add(w); o.traverse((q) => { if (q.isMesh) { q.castShadow = q.receiveShadow = true; if (tint) q.material = b.glaze(tint); } }); return h;
}
