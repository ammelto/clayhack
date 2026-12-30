// Small things of clay made for the treasure: clouds, and flowers in pots. Each stands on the ground where it is put, and is about `size` high.
import * as T from 'three';
import { noise3 as n3 } from 'claymation/kit';

const shaped = (geo, f) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, ...f(p.getX(i), p.getY(i), p.getZ(i))); geo.computeVertexNormals(); return geo; };
const PIECES = {
  cloud(b, put, s) { const m = b.plain(0xfbf7f2); for (const [x, y, z, q] of [[0, 0.3, 0.02, 0.34], [-0.34, 0.2, 0, 0.24], [0.34, 0.2, 0, 0.25], [-0.16, 0.18, 0.18, 0.22], [0.2, 0.17, 0.18, 0.2], [0.56, 0.12, 0.02, 0.15], [-0.55, 0.12, 0.02, 0.15]]) put(shaped(new T.SphereGeometry(q * s, 24, 16), (u, v, w) => { const f = 1 + 0.05 * n3(u * 14, v * 14, w * 14, 3); return [u * f, v * f, w * f]; }), m, x * s, y * s, z * s); },
  bloom(b, put, s, h, tint, metal, pot = b.plain(0xb8623a, 0.4)) {
    const green = b.plain(0x4f8a45, 0.5), m = b.plain(tint); put(new T.CylinderGeometry(s * 0.2, s * 0.14, s * 0.26, 20), pot, 0, s * 0.13); put(new T.TorusGeometry(s * 0.2, s * 0.03, 8, 24), pot, 0, s * 0.26).rotation.x = Math.PI / 2; put(new T.CylinderGeometry(s * 0.045, s * 0.055, s * 0.4, 8), green, 0, s * 0.45);
    for (const e of [-1, 1]) { const l = put(new T.SphereGeometry(s * 0.11, 12, 8), green, e * s * 0.11, s * 0.42, 0.01); l.scale.set(1, 0.35, 0.6); l.rotation.z = e * 0.6; } for (let j = 0; j < 5; j++) { const t = (j / 5) * 2 * Math.PI + Math.PI / 2; put(new T.SphereGeometry(s * 0.125, 14, 10), m, Math.cos(t) * s * 0.15, s * 0.76 + Math.sin(t) * s * 0.15, s * 0.03).scale.z = 0.55; } put(new T.SphereGeometry(s * 0.085, 14, 10), b.plain(tint === 0xf0b030 ? 0x8a4a24 : 0xf3c63a), 0, s * 0.76, s * 0.09).scale.z = 0.7;
  },
};
export function piece(b, name, size, tint = null, metal = b.gold, more) { const h = new T.Group(), put = (geo, m, x = 0, y = 0, z = 0) => b.add(geo, m, x, y, z, h); PIECES[name](b, put, size, h, tint, metal, more); return h; }
