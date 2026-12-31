// Puts forms together into a model: figure((P) => { P.add(colour, bounds, form, { fine }); ... }).
//
//   P.add(colour, bounds, form, o)   one piece of clay
//     paint: (x, y, z) => colour     where it is not all of one colour
//     fine: () => marks              what is carved into it (marks.js). It is only there in play: fired, a figure is its form alone, with the same outline (inKiln)
//     shine: 0.2                     for metal and the like, more
//     detail: 64                     how many steps to a square it is sculpted in
//     melt: 0.036                    how far its seams are rubbed over; small things that are pressed on, like a tooth, take less. 0 for none
//     own: true                  it has a material to itself, in its own colour, so that it can be made to shine
//     glow: [colour, 0.5]        it is lit from inside, so much, as a fire is or a window with the evening behind it
//     sunk: true                 it goes down into a hole in the floor. Anything else is shaded as if all below y = 0 were solid
//     take: 0                    it is one version of something that is swapped for the next one, as a flame is
//   P.part(name, [x, y, z], () => …) what is added in there hangs from a joint at that place, so that the view can move it
//   P.hang(o)                         an empty joint, for the view to put things in
//   P.apart(o, () => …)               what is added in there is made by itself, in the room of the joint o, like a thing in a hand: it touches nothing else
//   look: { prints: 0.3 }           how the clay itself looks, if it is not to be as smooth as that of a figure
//   big: 2.2                        how much bigger than a figure it is made than it is seen, for the marks of the sculptor's hand (finish.js). 0 for none, as on anything with a look of its own
//   P.eyes([x, y, z], [w, h, d], colour)   two beads, each pushed into its hollow. P.eye is one
//   P.in({ at, by }, () => …)        what is added in there is moved to `at` and made `by` times as big (a number, or one for each axis). P.enter(…) begins it, and what it returns ends it.
//                                     Seams and steps stay in squares, so a giant is not rougher than a gnome, nor are its joins wider
//
// Pieces that touch swell to meet each other in one smooth surface, as clay does when a seam is rubbed down, also when they hang from different joints.
import * as THREE from 'three';
import { clay, noise3, sculpt } from 'claymation/kit';
import { finished, handled } from './finish.js';
import { MELT } from './rules.js';
import { abs, cl, max, min, sm } from './shapes.js';

// The colours of a piece take as long as a part of its shape. The sculptor's worker keeps them (sculptor.js), and the page puts them back on, as the kit does with the shapes.
let book = null;
// What a figure is before anybody sculpts it: every piece with its form, for tests that look for one thing coming out through another.
let plain = false;
export function unsculpted(run) { plain = true; try { return run(); } finally { plain = false; } }
// What the sculptor really made of a creature, for the finished diorama: the same outline with nothing carved into it, sculpted no finer than anybody can see at that size.
// size: 'statue', for one of the slain in the trophy building, has a hint of a face: its eyes are there, but of the clay they are pressed into.
//       'small', for the first of its kind on the floor where it fell, has none, unless that is what one knows it by (face).
const KILN = { statue: { fine: 1, eyes: 'blank' }, small: { fine: 0.8, eyes: null } }; let kiln = null;
export function inKiln(size, face, run) { const was = kiln; kiln = { ...KILN[size], ...(face && { eyes: 'full' }) }; try { return run(); } finally { kiln = was; } }
// made: the worker has already swept them. less: for each piece, the triangles that are enough from further off (thin.js), which then go along with its geometry.
export function toned(work, run) { const was = book; book = work; work.tones = []; try { return run(); } finally { book = was; } }

const swell = (d, e, k) => { const v = k - abs(d - e); return v > 0 ? (v * v * 0.25) / k : 0; }, near = 0.03;
const over = (a, b) => [0, 1, 2].every((i) => a[i] - near < b[i + 3] && b[i] - near < a[i + 3]);
const within = (b, x, y, z) => x > b[0] - near && y > b[1] - near && z > b[2] - near && x < b[3] + near && y < b[4] + near && z < b[5] + near;
let round = null; const beads = (color) => { round ||= new THREE.SphereGeometry(1, 14, 10); return new THREE.Mesh(round, clay(color, { detail: 0, prints: 0, boil: 0, shine: 0.7 })); };

// The very tip of a horn can be thinner than a step of the sculpting, and then a crumb of it is left hanging in the air. Lumps of fewer points than this are swept away.
const CRUMB = 30;
function swept(geo) {
  const ix = geo.index; if (!ix || book?.made) return geo; const n = geo.attributes.position.count, up = new Uint32Array(n), many = new Uint32Array(n), a = ix.array; for (let i = 0; i < n; i++) up[i] = i;
  const root = (i) => { while (up[i] !== i) { up[i] = up[up[i]]; i = up[i]; } return i; };
  for (let i = 0; i < ix.count; i += 3) { const p = root(a[i]); up[root(a[i + 1])] = p; up[root(a[i + 2])] = p; } let small = false; for (let i = 0; i < n; i++) many[root(i)]++;
  for (let i = 0; i < ix.count && !small; i += 3) small = many[root(a[i])] < CRUMB; if (!small) return geo;
  const keep = []; for (let i = 0; i < ix.count; i += 3) if (many[root(a[i])] >= CRUMB) keep.push(a[i], a[i + 1], a[i + 2]); if (keep.length) geo.setIndex(keep); return geo;
}

export function figure(make, { play = true, shine = 0.2, look = null, big = look ? 0 : 1 } = {}) {
  if (kiln) play = false;
  const by = (m) => (big ? finished(m, big) : m), g = new THREE.Group(), all = [], blank = [], seen = [], skins = new Map(), skin = (s) => { if (!skins.has(s)) skins.set(s, by(clay(0xffffff, { vertexColors: true, detail: 0, prints: 0, tint: 0.25, shine: s, boil: 0.003, ...look }))); return skins.get(s); }, c = new THREE.Color(); let here = g, room = null, space = null;
  const out = (p) => (space ? p.map((v, i) => space.at[i] + space.by[i] * v) : p), fit = (f, in_ = space) => { if (!in_ || !f) return f; const { at: [X, Y, Z], by: [p, q, r] } = in_, m = min(p, q, r); return (x, y, z, most) => { const d = f((x - X) / p, (y - Y) / q, (z - Z) / r, most === undefined ? most : most / m); return typeof d === 'number' ? d * m : d; }; }, tint = (f) => { if (!space || !f) return f; const { at: [X, Y, Z], by: [p, q, r], tints } = space; if (!tints.has(f)) tints.set(f, (x, y, z) => f((x - X) / p, (y - Y) / q, (z - Z) / r)); return tints.get(f); };
  const P = {
    g, play,
    add(color, bounds, form, { fine = null, paint = null, shine: gloss = shine, detail = 64, melt = MELT, ao = 0.7, own = false, take, sunk = false, glow } = {}) { const big = space ? max(1, Math.cbrt(space.by[0] * space.by[1] * space.by[2])) : 1; all.push({ as: P.as, own: own || !!glow || take !== undefined, take, glow, color, paint: tint(paint), raw: paint, gloss, tight: space ? [...out(bounds.slice(0, 3)), ...out(bounds.slice(3))] : bounds, form: fit(form), fine: space && fine ? ((in_) => () => fit(fine(), in_))(space) : fine, detail: (detail / big) * (kiln?.fine ?? 1), melt, ao, sunk, into: here, room }); },
    hang(o) { if (space) o.position.set(...out(o.position.toArray())); here.add(o); return o; },
    enter({ at = [0, 0, 0], by = 1 }) { const was = space, b = typeof by === 'number' ? [by, by, by] : by; space = { at: out(at), by: was ? b.map((v, i) => v * was.by[i]) : b, tints: new Map() }; return () => { space = was; }; },
    in(o, run) { const leave = P.enter(o); run(); leave(); },
    apart(o, run) { const was = [here, room, space]; here = room = o; space = null; run(); [here, room, space] = was; },
    part(name, at, run) { const [x, y, z] = out(at), o = new THREE.Group(), in_ = new THREE.Group(), was = here; o.name = name; o.position.set(x, y, z); in_.position.set(-x, -y, -z); o.add(in_); was.add(o); here = in_; run(); here = was; return in_; },
    eye(at, size, color) { if (kiln && !kiln.eyes) return; const e = beads(color); if (kiln?.eyes === 'blank') blank.push([e, out(at), room]); e.position.set(...out(at)); e.scale.set(...(space ? size.map((v, i) => v * space.by[i]) : size)); e.userData.pupil = true; here.add(e); seen.push(out(at)); },
    eyes([x, y, z], size, color) { for (const s of [-1, 1]) P.eye([s * x, y, z], size, color); },
  };
  make(P);
  // An eye that nobody painted is of the clay it was pressed into, a little darker for the hollow round it.
  for (const [e, [x, y, z], room] of blank) { let best = null, near = Infinity; for (const q of all) { if (q.room !== room || !within(q.tight, x, y, z)) continue; const d = q.form(x, y, z); if (d < near) { near = d; best = q; } } if (best) e.material.color.set(best.paint ? best.paint(x, y, z) : best.color).multiplyScalar(0.8); }
  for (const me of all) {
    const { color, paint, gloss, tight, form, fine, detail, melt, ao, sunk, into } = me, bounds = melt ? tight.map((v, i) => (i < 3 ? (i === 1 && v <= 0 ? v : v - 0.014) : v + 0.014)) : tight;
    const rest = melt ? all.filter((q) => q !== me && q.room === me.room && q.melt && over(tight, q.tight)).map((q) => { const same = q.color === color && q.raw === me.raw && min(q.melt, melt) >= MELT, k = min(q.melt, melt); return { f: q.form, b: q.tight, same, k: same ? k * 1.4 : k, rub: k > 0.02 }; }) : [];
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
    if (plain) { const o = new THREE.Object3D(); o.clay = { f, bounds, color, as: me.as }; into.add(o); continue; }
    const geo = swept(sculpt(f, bounds, { detail, ao, aoReach: 0.12, floor: sunk ? null : 0 })), C = geo.attributes.color, at = book?.tones.length, had = book?.from?.[at]; if (book?.less?.[at]) geo.userData.less = book.less[at]; if (book?.kept) book.kept.push(geo.index.array);
    if (had?.length === C.array.length) C.array.set(had);
    else {
      // The hollows are a little darker and the edges a little lighter, as on anything that was handled, and no two places took the colour quite the same.
      const p = geo.attributes.position, n = geo.attributes.normal, h = 0.011; c.set(me.own ? 0xffffff : color);
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), u = n.getX(i) * h, v = n.getY(i) * h, w = n.getZ(i) * h, s = (1 - 0.36 * cl((h - f(x + u, y + v, z + w)) / h) + 0.14 * cl((h + f(x - u, y - v, z - w)) / h)) * (1 + 0.09 * noise3(x * 7, y * 7, z * 7, 5)); if (paint) c.set(paint(x, y, z)); C.setXYZ(i, C.getX(i) * c.r * s, C.getY(i) * c.g * s, C.getZ(i) * c.b * s); }
    }
    if (big) handled(geo, seen, big); book?.tones.push(C.array.slice()); const mesh = new THREE.Mesh(geo, me.own ? by(clay(color, { vertexColors: true, detail: 0, prints: 0, tint: 0.25, shine: gloss, boil: 0, ...look })) : skin(gloss)); if (me.take !== undefined) mesh.userData.take = me.take; if (me.glow) { mesh.material.emissive.set(me.glow[0]); mesh.material.emissiveIntensity = me.glow[1]; mesh.name = 'ember'; } into.add(mesh);
  }
  return g;
}
