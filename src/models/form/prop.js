// What the props are made with (models/props): the things of the clay class, the workshop, and whatever the player opens or holds up to the light. They are the same bits of clay as
// everything else (bits.js), but each file has a size of its own: `sized(4)` is for things of which 4 units are one square, and everything said to it is in those units. The seams and
// the smallest mark stay as big as they are on a figure, so that a stool is as finely made as a gnome, and no finer.
//
//   const one = sized(4);
//   one('shop-stool', (F) => { F.put(RED, [F.disc(0, 2, 0, 0.9, 0.2)]); })          it stands on y = 0, or, with { hung: true }, there is nothing under it
//   one('shop-logs', …, { look })                                                     look: how the clay itself looks (figure.js)
//
// A mark does something, as on a figure: F.thumbs sinks one bit into another, F.drawn is fingers along the form, F.coiled is how it was built up.
import * as THREE from 'three';
import * as bits from './bits.js';
import { figure } from './figure.js';
import { coiled, drawn, laid, luck, round as about, square, worn } from './house.js';

const { PI, hypot, max, min, sign, sqrt } = Math, less = (v, S) => v.map((n) => n / S);
export { luck };
// How a glazed pot is coloured that stands at y: dipped, all but its foot, which stays bare. bands: [from, to, colour].
export const glazed = (colour, { x = 0, y = 0, z = 0, bands = [], foot = 0.14, clay = 0xb87850 } = {}) => (px, py, pz) => { const h = py - y; if (h < foot + 0.03 * Math.sin(Math.atan2(px - x, pz - z) * 5)) return clay; for (const [a, b, c] of bands) if (h > a && h < b) return c; return colour; };
export function sized(S) {
  const pt = (p) => less(p, S), F0 = {
    ball: (x, y, z, a, b = a, c = a) => bits.ball(...less([x, y, z, a, b, c], S)),
    rod: (a, b, r, q = r) => bits.rod(pt(a), pt(b), r / S, q / S),
    // Rolled under the palm and bent. r0, r1: how thick it is at either end; string has that in every place, [x, y, z, r].
    coil: (pts, r0, r1 = r0) => bits.string(pts.map((p, i) => [...pt(p), (r0 + ((r1 - r0) * i) / (pts.length - 1)) / S]), pts.length * 4),
    string: (pts, steps = pts.length * 4) => bits.string(pts.map(pt), steps),
    box: (x, y, z, w, h, d, r = 0.06) => bits.slab(...less([x, y, z, w, h, d, r], S)),
    disc: (x, y, z, r, h, soft = 0.05) => bits.disc(...less([x, y, z, r, h, min(soft, h * 1.6)], S)),
    ring: (x, y, z, R, r) => bits.hoop(...less([x, y, z, R, r], S)),
    // A ring or a disc that faces us.
    hoop: (x, y, z, R, r) => bits.at(bits.hoop(0, 0, 0, R / S, r / S), pt([x, y, z]), { x: PI / 2 }), coin: (x, y, z, R, h, soft = 0.05) => bits.at(bits.disc(0, 0, 0, ...less([R, h, min(soft, h * 1.6)], S)), pt([x, y, z]), { x: PI / 2 }),
    cone: (x, y, z, r1, r2, h, soft = 0.05) => bits.lathe([[y / S, r1 / S], [(y + h) / S, r2 / S]], { x: x / S, z: z / S, k: max(0.004, soft / S), safe: 0.85 }),
    // Turned on a wheel, through [height, radius] points.
    lathe: (pts, { x = 0, z = 0, k = 0.05, ...o } = {}) => bits.lathe(pts.map(pt), { x: x / S, z: z / S, k: k / S, ...o }),
    point: (a, b, r, o) => bits.point(pt(a), pt(b), r / S, o),
    // Cut out of a rolled sheet with a knife: standing up and facing us at z, or lying flat at height y. t: half as thick; rim: how thin its edge is pressed.
    sheet: (pts, { z = 0, t = 0.08, rim = t, bevel = 0.12, soft = 0.03 } = {}) => { const s = bits.sheet(pts.map(pt), { y: z / S, t: t / S, rim: rim / S, bevel: bevel / S, soft: soft / S }), [a, b, c, d, e, f] = s.b; return bits.bit((x, y, q) => s.f(x, q, y), a, c, b, d, f, e); },
    flat: (pts, { y = 0, t = 0.08, rim = t, bevel = 0.12, soft = 0.03 } = {}) => bits.sheet(pts.map(pt), { y: y / S, t: t / S, rim: rim / S, bevel: bevel / S, soft: soft / S }),
    cut: (a, b, k = 0.04) => bits.less(k / S, a, b), keep: (a, b, k = 0.02) => bits.only(k / S, a, b), melt: (k, ...list) => bits.as1(k / S, ...list),
    at: (s, to, turn) => bits.at(s, pt(to), turn),
    // Two balls of very different sizes and what lies between them, as smooth as an egg.
    egg: (a, b, r, q) => { const [A, B] = [pt(a), pt(b)], R = r / S, Q = q / S, v = B.map((n, i) => n - A[i]), l = v[0] ** 2 + v[1] ** 2 + v[2] ** 2, rr = R - Q, w = l - rr * rr; return bits.bit((x, y, z) => { const p = [x - A[0], y - A[1], z - A[2]], h = p[0] * v[0] + p[1] * v[1] + p[2] * v[2], e = h - l; let X = 0; for (let i = 0; i < 3; i++) X += (p[i] * l - v[i] * h) ** 2; const Y = h * h * l, Z = e * e * l, k = sign(rr) * rr * rr * X; return sign(e) * w * Z > k ? sqrt(X + Z) / l - Q : sign(h) * w * Y < k ? sqrt(X + Y) / l - R : (sqrt((X * w) / l) + h * rr) / l - R; }, ...[0, 1, 2].map((i) => min(A[i] - R, B[i] - Q)), ...[0, 1, 2].map((i) => max(A[i] + R, B[i] + Q))); },
    // A pot thrown on the wheel. side: [height, how far out], from its foot to its rim. It is hollow, and as thick as `wall` everywhere. rings: how far apart the lines are that the fingers left.
    pot: (side, { x = 0, y = 0, z = 0, wall = 0.16, rings = 0, deep = 0.022 } = {}) => {
      const top = side.at(-1)[0], wide = max(...side.map(([, r]) => r)), out = (h) => { let i = 1; while (i < side.length - 1 && side[i][0] < h) i++; const [a, p] = side[i - 1], [b, q] = side[i], t = max(0, min(1, (h - a) / (b - a))), s = t * t * (3 - 2 * t); return p + (q - p) * s; };
      return F0.form((px, py, pz) => { const h = py - y, r = hypot(px - x, pz - z), t = rings ? 2 * ((((h / rings) % 1) + 1) % 1) - 1 : 0, o = out(h) - (rings ? deep * t * t : 0), e = wall * 0.45, up = h - top + e, side_ = max((r - o) * 0.75, (o - wall - r) * 0.75) + e, rim = hypot(max(up, 0), max(side_, 0)) + min(max(up, side_), 0) - e, base = max((r - o) * 0.75, h - wall); return max(min(max(rim, -h), max(base, -h)), -h); }, x - wide, y, z - wide, x + wide, y + top, z + wide);
    },
    // Any other form, as it is in the prop's own units, and the box it lies in.
    form: (f, ...b) => bits.bit((x, y, z) => f(x * S, y * S, z * S) / S, ...less(b, S)),
    both: (f) => bits.pair(f), many: bits.many, round: bits.round,

    // ---- marks ----
    worn: (a, f, most = 0) => worn(a, (x, y, z) => f(x * S, y * S, z * S) / S, most / S),
    // Pressed in with a thumb: [x, y, z, how wide, how deep].
    thumbs: (a, list) => worn(a, (x, y, z) => { let d = 0; for (const [p, q, s, r, deep = r * 0.3] of list) { const u = (x * S - p) / r, v = (y * S - q) / r, w = (z * S - s) / r, l = u * u + v * v + w * w; if (l < 1) d = max(d, (deep * (1 - l) * (1 - l)) / S); } return d; }),
    // A groove wherever `along` is a whole number of steps.
    scored: (a, along, step, deep = 0.04, w = 0.14, where = () => 1) => worn(a, (x, y, z) => { const X = x * S, Y = y * S, Z = z * S, v = along(X, Y, Z) / step, q = max(0, 1 - ((v - Math.round(v)) / w) ** 2); return q ? (deep * q * q * where(X, Y, Z)) / S : 0; }),
    drawn: (a, n, deep = 0.05, { x = 0, z = 0, twist = 0, over } = {}) => drawn(a, n, deep / S, { x: x / S, z: z / S, twist: twist * S, ...(over && { over: (y) => over(y * S) }) }), coiled: (a, h = 0.3, deep = 0.1, turn = 0) => coiled(a, h / S, deep / S, turn),
    // Laid in rows, round something R from its middle, or along the four sides of something.
    wall: (a, R, n, { h, edge, deep, from = 0 }) => laid(a, about(R / S), { h: h / S, w: (2 * PI * R) / n / S, edge: edge / S, deep: deep / S, from: from / S }), rows: (a, W, D, { h, w, edge, deep, from = 0 }) => laid(a, square(W / S, D / S), { h: h / S, w: w / S, edge: edge / S, deep: deep / S, from: from / S }),
  };
  return (name, make, { hung = false, look } = {}) => ({ name, make(K, spec = {}) {
    const g = figure((P) => make({ ...F0, S, P,
      // One piece of clay, in one colour or painted: paint(x, y, z) => colour. k: how far the seams between its bits are rubbed; d: how finely it is sculpted, in steps to a unit.
      put: (color, list, { k = 0.03, d, melt = 0.012, paint, ...o } = {}) => bits.put(P, color, list, { k: max(0.001, k / S), melt, detail: d ? d * S : 46, sunk: hung, ...(paint && { paint: (x, y, z) => paint(x * S, y * S, z * S) }), ...o }),
      // The same little thing many times over, made once: places are [x, y, z, how far it is turned as we look at it, how big].
      copies(color, list, places, { k = 0.03, ...o } = {}) { const one = figure((p) => bits.put(p, color, list, { k: k / S, melt: 0, detail: 60, sunk: true, ...o }), { look: { boil: 0, ...look } }); for (const [x, y, z, turn = 0, big = 1] of places) { const c = one.clone(); c.position.set(x / S, y / S, z / S); c.rotation.z = turn; c.scale.setScalar(big); P.hang(c); } },
      part: (called, at, run) => P.part(called, pt(at), run),
    }, spec), { look: { boil: 0, ...look } }), out = new THREE.Group(); g.scale.setScalar(S); out.add(g); return out;
  } });
}
