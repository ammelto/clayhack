// Puts forms together into a model: figure((P) => { P.add(colour, bounds, form, { fine }); ... }).
//
//   P.add(colour, bounds, form, o)   one piece of clay. colour can be a function of x, y, z
//     fine: () => marks              what is carved into it (marks.js). It is only there in play: fired, a figure is its form alone, with the same outline
//     detail: 64                     how many steps to a square it is sculpted in
//     melt: 0.036                    how far its seams are rubbed over; small things that are pressed on, like a tooth, take less. 0 for none
//   P.part(name, [x, y, z], () => …) what is added in there hangs from a joint at that place, so that the view can move it
//   P.eyes([x, y, z], [w, h, d], colour)   two beads, each pushed into its hollow
//
// Pieces that touch swell to meet each other in one smooth surface, as clay does when a seam is rubbed down, also when they hang from different joints.
import * as THREE from 'three';
import { clay, noise3, sculpt } from 'claymation/kit';
import { MELT } from './rules.js';
import { abs, cl, max, min, sm } from './shapes.js';

// The colours of a piece take as long as a part of its shape. The sculptor's worker keeps them (sculptor.js), and the page puts them back on, as the kit does with the shapes.
let book = null;
export function toned(work, run) { const was = book; book = work; work.tones = []; try { return run(); } finally { book = was; } }

const swell = (d, e, k) => { const v = k - abs(d - e); return v > 0 ? (v * v * 0.25) / k : 0; }, near = 0.03;
const over = (a, b) => [0, 1, 2].every((i) => a[i] - near < b[i + 3] && b[i] - near < a[i + 3]);
let round = null; const beads = (color) => { round ||= new THREE.SphereGeometry(1, 14, 10); return new THREE.Mesh(round, clay(color, { detail: 0, prints: 0, boil: 0, shine: 0.7 })); };

export function figure(make, { play = true, shine = 0.2 } = {}) {
  const g = new THREE.Group(), all = [], skin = clay(0xffffff, { vertexColors: true, detail: 0, prints: 0, tint: 0.25, shine, boil: 0.003 }), c = new THREE.Color(); let here = g;
  const P = {
    g, play,
    add(color, bounds, form, { fine = null, detail = 64, melt = MELT, ao = 0.7 } = {}) { all.push({ color, tight: bounds, form, fine, detail, melt, ao, into: here }); },
    part(name, [x, y, z], run) { const o = new THREE.Group(), in_ = new THREE.Group(), was = here; o.name = name; o.position.set(x, y, z); in_.position.set(-x, -y, -z); o.add(in_); was.add(o); here = in_; run(); here = was; return in_; },
    eyes([x, y, z], [w, h, d], color) { for (const s of [-1, 1]) { const e = beads(color); e.position.set(s * x, y, z); e.scale.set(w, h, d); e.userData.pupil = true; here.add(e); } },
  };
  make(P);
  for (const me of all) {
    const { color, tight, form, fine, detail, melt, ao, into } = me, bounds = melt ? tight.map((v, i) => (i < 3 ? (i === 1 && v <= 0 ? v : v - 0.014) : v + 0.014)) : tight;
    const rest = melt ? all.filter((q) => q !== me && q.melt && over(tight, q.tight)).map((q) => { const same = q.color === color && min(q.melt, melt) >= MELT, k = min(q.melt, melt); return { f: q.form, b: q.tight, same, k: same ? k * 1.4 : k, rub: k > 0.02 }; }) : [];
    let carved = null;      // worked out only when it is really sculpted here
    const f = (x, y, z) => {
      const d = form(x, y, z); if (d > 0.034 || d < -0.05) return d; let up = 0, dive = 0, edge = 0;
      for (let i = 0; i < rest.length; i++) {
        const { f, b, k, rub, same } = rest[i];
        if (x < b[0] - near || y < b[1] - near || z < b[2] - near || x > b[3] + near || y > b[4] + near || z > b[5] + near) continue; const e = f(x, y, z, max(0.005, d + max(k, 0.034))); up = max(up, swell(d, e, k));
        if (d > e) dive = max(dive, 0.8 * min(d - e, k) * sm(0.016, 0.004, e));      // past the seam it goes down into the other one, so that the border between two colours is a clean line
        if (rub && !same) { const q = max(0, 1 - ((d - e) / 0.034) ** 2); edge = max(edge, q * q); }
      }
      if (!play || !fine) return d - up + dive; carved ||= fine(); return d - up + dive + carved(x, y, z) * (1 - edge);
    };
    const geo = sculpt(f, bounds, { detail, ao, aoReach: 0.12, floor: 0 }), C = geo.attributes.color, had = book?.from?.[book.tones.length];
    if (had?.length === C.array.length) C.array.set(had);
    else {
      // The hollows are a little darker and the edges a little lighter, as on anything that was handled, and no two places took the colour quite the same.
      const p = geo.attributes.position, n = geo.attributes.normal, h = 0.011; if (typeof color !== 'function') c.set(color);
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), u = n.getX(i) * h, v = n.getY(i) * h, w = n.getZ(i) * h, s = (1 - 0.36 * cl((h - f(x + u, y + v, z + w)) / h) + 0.14 * cl((h + f(x - u, y - v, z - w)) / h)) * (1 + 0.09 * noise3(x * 7, y * 7, z * 7, 5)); if (typeof color === 'function') c.set(color(x, y, z)); C.setXYZ(i, C.getX(i) * c.r * s, C.getY(i) * c.g * s, C.getZ(i) * c.b * s); }
    }
    book?.tones.push(C.array.slice()); into.add(new THREE.Mesh(geo, skin));
  }
  return g;
}
