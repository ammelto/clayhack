// Raises the building of a class out of pieces of clay (solid.js), as a figure is put together (models/form/figure.js): pieces that touch swell to meet each other, colours part in a clean line, and what
// is carved goes inwards. It is worked out from plain numbers, so a worker can do it (cutter.js), and the page can ask where a wall is without making any clay.
//
//   put(colour, form, o)   colour: a number, or a function of x, y, z that gives one.   o: { fine: how deep it is carved at a place, soil: how far up it takes the colour of the ground, rub: how
//                          far its seams are rubbed, ao, grows: whether it is ground that things grow on, wet: whether it is water, which is glazed }
import { Color, SRGBColorSpace } from 'three';
import { sculpt } from 'claymation/kit';
import { cl, noise3 } from '../../../models/form/solid.js';

const { abs, max, min } = Math, RUB = 0.1, NEAR = 0.1, sm = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const swell = (d, e, k) => { const v = k - abs(d - e); return v > 0 ? (v * v * 0.25) / k : 0; }, near = (b, x, y, z) => x > b[0] - NEAR && y > b[1] - NEAR && z > b[2] - NEAR && x < b[3] + NEAR && y < b[4] + NEAR && z < b[5] + NEAR, over = (a, b) => [0, 1, 2].every((i) => a[i] - NEAR < b[i + 3] && b[i] - NEAR < a[i + 3]);
export const CELL = [0.17, 0.085, 0.05];

// make(k): what puts the pieces down. k: what they are told (index.js).
export function pieces(make, k) { const all = []; make({ ...k, put(color, form, { fine = null, soil = 0.55, rub = RUB, ao = 0.8, grows = false, wet = false } = {}) { if (form) all.push({ color, f: form, box: form.box, fine, soil, rub, ao, grows, wet }); } }); return all; }
export const boxOf = (all) => all.reduce((b, { box }) => b.map((v, i) => (i < 3 ? min : max)(v, box[i])), [9, 9, 9, -9, -9, -9]);
// Where a line meets it that comes from the front (faceOf: z) or from above (topOf: y), or null.
const trace = (all, at, from, to) => { let q = from; while (q > to) { let d = 0.6; const [x, y, z] = at(q); for (const p of all) { const b = p.box; if (x > b[0] - 0.6 && x < b[3] + 0.6 && y > b[1] - 0.6 && y < b[4] + 0.6 && z > b[2] - 0.6 && z < b[5] + 0.6) d = min(d, p.f(x, y, z)); } if (d < 0.006) return q; q -= max(0.006, d * 0.7); } return null; };
export const faceOf = (all, x, y, from = 6, to = -6) => trace(all, (z) => [x, y, z], from, to), topOf = (all, x, z, from = 14, to = -0.2) => trace(all, (y) => [x, y, z], from, to);
export const gapOf = (all, x, y, z) => { let d = 0.6; for (const p of all) { const b = p.box; if (x > b[0] - 0.6 && x < b[3] + 0.6 && y > b[1] - 0.6 && y < b[4] + 0.6 && z > b[2] - 0.6 && z < b[5] + 0.6) d = min(d, p.f(x, y, z)); } return d; };

// Every piece as geometry, or only every one of `of` from the first on, so that several can share the work. soil(x, z): the colour of the ground there, [r, g, b] from 0 to 1 as they are written. take(geometry, piece). faced: the stones of its walls are drawn on them later (worked.js), so they are not carved.
export function raise(all, { cell = CELL[1], first = 0, of = 1, soil = null, low = 0, up = 0, faced = false } = {}, take) {
  const c = new Color(), e = new Color(), tones = new Map(), size = (b) => (b[3] - b[0]) * (b[4] - b[1]) * (b[5] - b[2]), order = all.map((_, i) => i).sort((i, j) => size(all[j].box) - size(all[i].box));
  const ground = (x, z) => { const i = Math.round(x * 2), j = Math.round(z * 2), key = i * 4096 + j; let v = tones.get(key); if (!v) tones.set(key, (v = new Color().setRGB(...soil(i / 2, j / 2), SRGBColorSpace))); return v; };
  order.forEach((i, n) => {
    if (n % of !== first) return; const me = all[i], { color, f: form, box, rub } = me, fine = faced && me.fine?.laid ? null : me.fine, rest = all.filter((q) => q !== me && q.rub && rub && over(box, q.box)).map((q) => ({ f: q.f, b: q.box, same: q.color === color, k: min(q.rub, rub) }));
    const f = (x, y, z) => {
      const d = form(x, y, z); if (d > 0.1 || d < -0.14) return d; let more = 0, dive = 0, edge = 0;
      for (let j = 0; j < rest.length; j++) { const { f: g, b, k, same } = rest[j]; if (!near(b, x, y, z)) continue; const e1 = g(x, y, z); more = max(more, swell(d, e1, k)); if (d > e1 && !same) dive = max(dive, 0.8 * min(d - e1, k) * sm(0.05, 0.012, e1)); if (!same) { const q = max(0, 1 - ((d - e1) / 0.09) ** 2); edge = max(edge, q * q); } }
      return d - more + dive + (fine ? fine(x, y, z) * (1 - edge) : 0);
    };
    const pad = rub * 0.4, b = box.map((v, j) => (j < 3 ? v - pad : v + pad)); if (low !== null) b[1] = max(b[1], low); const g = sculpt(f, b, { detail: 1 / cell, ao: me.ao, aoReach: 0.4, floor: null }), C = g.attributes.color, p = g.attributes.position, N = g.attributes.normal, h = 0.035; if (typeof color !== 'function') c.set(color); if (!p.count) return;
    for (let j = 0; j < p.count; j++) {
      const x = p.getX(j), y = p.getY(j), z = p.getZ(j), u = N.getX(j) * h, v = N.getY(j) * h, w = N.getZ(j) * h, s = (1 - 0.34 * cl((h - f(x + u, y + v, z + w)) / h) + 0.14 * cl((h + f(x - u, y - v, z - w)) / h)) * (1 + 0.07 * noise3(x * 1.7, y * 1.7, z * 1.7, 5)); if (typeof color === 'function') c.set(color(x, y, z)); e.copy(c);
      if (soil && me.soil) e.lerp(ground(x, z), 0.85 * sm(low + max(0.15, me.soil * (1 + 0.6 * noise3(x * 0.9, y * 0.9, z * 0.9, 2))), low + 0.1, y)); C.setXYZ(j, C.getX(j) * e.r * s, C.getY(j) * e.g * s, C.getZ(j) * e.b * s); p.setY(j, y + up);
    }
    take(g, me); g.dispose();
  });
}
