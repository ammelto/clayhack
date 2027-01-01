// The way from the slab on the table to the rack behind it, and back. Two students sit at that table (students.js), of whom there is only ever their shadow: so the camera may never see where they would be. It does as one does on a film set,
// where what the camera has gone past is carried off. It looks up from the slab and goes on over the table towards the rack, no wider than before, until all of the table is below the picture. Only then does it see more and more, and from there on
// the table is not there: it is behind the camera, and so are they. The way back is the same.
//   A picture is { at: what is in the middle of it, yaw, tilt, one: how much of the world a pixel is there, shift: where in the window its middle is, lens }.
import * as THREE from 'three';

export const LONG = 1.15, PAST = 0.6;      // LONG: how long it takes, in seconds. PAST: from where on the table is not there, from 0 at the slab to 1 at the rack
const { sin, cos, tan, min, max } = Math, soft = (t) => { const k = max(0, min(1, t)); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k, MARGIN = 1.06;
export const farOff = (one, h, lens) => (one * h) / 2 / tan(THREE.MathUtils.degToRad(lens / 2));      // how far the camera is from what it looks at

// How high the middle of the picture has to be, on a wall at z, for something at height y and depth back, all of which is nearer than that wall, to be just below it. below: how many pixels there are from the middle of the picture down to the end of the window.
export function above({ tilt, one, lens }, { y, back, z }, h, below) {
  const far = farOff(one, h, lens), t = ((below * one) / far) * MARGIN, d = back - z, s = sin(tilt), c = cos(tilt); return y - (d * s - t * far + t * d * c) / (c - t * s);
}
// The picture on the way: way is 0 at the slab and 1 at the rack. wide: how much of the world a pixel is with just all of the slab in the picture. edge: the back edge of the table, { x, y: with all that lies there, back }, z: where the front of the rack is, tilt: how the rack is looked at.
export function crossing(slab, rack, way, { edge, z, tilt, wide, h, lens }) {
  if (way <= 0) return slab; if (way >= 1) return rack; const up = soft(way / PAST), out = soft((way - PAST) / (1 - PAST));
  const near = { at: new THREE.Vector3(edge.x, 0, z), yaw: 0, tilt, one: min(slab.one, wide), shift: slab.shift, lens }; near.at.y = above(near, { ...edge, z }, h, h - near.shift[1]);
  const [a, b, k] = out ? [near, rack, out] : [slab, near, up]; return { at: a.at.clone().lerp(b.at, k), yaw: mix(a.yaw, b.yaw, k), tilt: mix(a.tilt, b.tilt, k), one: a.one * (b.one / a.one) ** k, shift: a.shift.map((v, i) => mix(v, b.shift[i], k)), lens: mix(a.lens, b.lens, k) };
}

// Where the two of them would be, at the ends of the table, from the middle of the slab: [from, to] along it, up, and to the front. They are people, and it is a miniature (size.js).
export const SEATS = [-1, 1].map((s) => [[9.1 * s, 17.5 * s], [0, 5.5], [-2.5, 8]]);
// Whether none of that is in a picture. All of it is: { yaw, tilt, one, lens, shift: [across, down] }, off: how far what it looks at is from the middle of the slab [x, z, y], w: how wide the window is, h: how high, and covered: how much of that is covered at the bottom.
// Two shapes with no dents in them are apart if there is a line between them, along an edge of one or the other. What is nearer to the camera is larger, so it does have to be just as the camera sees it.
const EDGES = [0, 1, 2, 3, 4, 5, 6, 7].flatMap((a) => [1, 2, 4].filter((b) => !(a & b)).map((b) => [a, a | b])), AIR = 4;      // AIR: that many pixels past the end of the window
export function hidden({ yaw, tilt, one, lens, shift: [cx, cy] }, [ox, oz, oy = 0], w, h, covered = 0) {
  const s = sin(yaw), c = cos(yaw), st = sin(tilt), ct = cos(tilt), far = farOff(one, h, lens), low = cy - h + covered - AIR, view = [[-cx - AIR, cy + AIR], [w - cx + AIR, cy + AIR], [w - cx + AIR, low], [-cx - AIR, low]];
  const flat = (x, y, z) => { const near = far - (x * s * ct + y * st + z * c * ct), k = far / max(near, 0.05 * far) / one; return [(x * c - z * s) * k, (y * ct - (x * s + z * c) * st) * k]; };
  return SEATS.every(([X, Y, Z]) => {
    const box = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => flat(X[i & 1] - ox, Y[(i >> 1) & 1] - oy, Z[i >> 2] - oz)), apart = (a, b) => { let p0 = Infinity, p1 = -Infinity, q0 = Infinity, q1 = -Infinity; for (const [x, y] of box) { const v = x * a + y * b; p0 = min(p0, v); p1 = max(p1, v); } for (const [x, y] of view) { const v = x * a + y * b; q0 = min(q0, v); q1 = max(q1, v); } return p0 >= q1 || p1 <= q0; };
    return apart(1, 0) || apart(0, 1) || EDGES.some(([a, b]) => apart(box[a][1] - box[b][1], box[b][0] - box[a][0]));
  });
}
// The most there can be of something, from 0 to 1, as long as ok(k) holds: it does for less, and may not for more.
export function most(ok) { if (ok(1)) return 1; let lo = 0, hi = 1; for (let i = 0; i < 14; i++) { const k = (lo + hi) / 2; if (ok(k)) lo = k; else hi = k; } return lo; }
