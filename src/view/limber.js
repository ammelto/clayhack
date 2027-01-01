// Bends the clay of a body as it goes along (gaits.js): legs that run, wings that beat, a snake that winds, a hem that trails. Nothing but people has joints in its legs, and none are needed:
// this is clay, and every point of it is pushed to where it belongs in that pose. Like a grip (grip.js) it works on a copy, and afterwards the body has the very shape it had before, dents and all.
import * as THREE from 'three';
import { whole } from '../models/form/lighter.js';

export const MOST = 14;      // how many are bent at once. Any more go along in one piece
const { PI, abs, cos, max, min, sin } = Math, soft = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// What hangs from a joint is turned by that joint, unless the whole body winds.
const HELD = /^(weapon|shield|off)$/, JOINT = /^(arm-|leg-|foot-|head|ear$|tail$|tongue$)/;

// Where one point goes. o: [x, y, z, pitch, roll], the last two being how far the clay is turned there, for its light and shade. B: what sort of body it is (measure).
// A leg is turned as a whole about where it begins, and never pushed along point by point: it would get thick and thin, and clay does not.
//   legs: [front right, front left, hind right, hind left]      how far each is swung forward, in radians, about the belly, or about `hip`, as a part of its height; lift: how far one that is swung forward is pulled up
//   row, beat, waves, lift       legs that stand out to the side: how far they go to and fro, where in that they are, how many follow each other, and how high they are lifted on the way forward (rowed, for the legs that legsOf found)
//   flap                         wings, up or down, in radians
//   hem                          how far what hangs down to the floor is blown forward, or trails behind
//   ahead, wind                  how far its top is ahead of its foot, and how far it winds to the side on the way up
//   long                         how long it is drawn out. There is no more clay for it, so it gets thinner
export function bent(c, B, x, y, z, o) {
  let pitch = 0, roll = 0, X = x, Y = y, Z = z; const h = (y - B.y0) / B.high;
  const belly = c.hip ? B.y0 + c.hip * B.high : B.belly;
  if (c.legs && y < belly) {
    const fore = soft(-B.gap, B.gap, z - B.split), right = soft(-0.03, 0.03, x), [fr, fl, hr, hl] = c.legs, a = (fr * right + fl * (1 - right)) * fore + (hr * right + hl * (1 - right)) * (1 - fore), w = soft(0, 0.5, (belly - y) / belly), t = a * w, d = belly - y;
    const own = z - (c.hip ? B.one : B.fore * fore + B.hind * (1 - fore)); Z = z - own + own * cos(t) + d * sin(t); Y = belly - d * cos(t) + own * sin(t) + (c.lift || 0) * w * max(0, min(1, a * 2)); pitch = -t;
  }
  if (c.flap) { const from = B.wide * 0.2, d = abs(x) - from, w = d > 0 ? soft(0, 0.16, d) * soft(0.3, 0.5, h) : 0; if (w) { const t = c.flap * w, s = x > 0 ? 1 : -1; X = s * (from + d * cos(t)); Y += d * sin(t); roll = s * t; } }
  if (c.hem) { const w = max(0, 1 - h / 0.62); Z += c.hem * w * w * (1.1 - 0.5 * min(1, abs(x) / B.wide)); pitch -= (c.hem * 2 * w) / (0.62 * B.high); }
  if (c.long) { const thin = 1 / Math.sqrt(c.long); Z = B.mid + (Z - B.mid) * c.long; X *= thin; Y = B.y0 + (Y - B.y0) * thin; }
  if (c.ahead) { const w = max(0, h); Z += c.ahead * w * (0.5 + 0.5 * w); pitch += (c.ahead * (0.5 + w)) / B.high; }
  if (c.wind) { if (c.row) X += c.wind * sin((z - B.mid) * 6); else { const w = max(0, min(1, h)); X += c.wind * sin(w * PI * 1.25) * (0.4 + w); roll -= (c.wind * PI * 1.25 * cos(w * PI * 1.25) * 0.7) / B.high; } }
  o[0] = X; o[1] = Y; o[2] = Z; o[3] = pitch; o[4] = roll; return o;
}
// What sort of body it is, from all its points in one list: where its foot is and how high it goes, how wide it is, where its middle is from front to back, and how far its belly is off the floor.
export function measure(points) {
  let y0 = Infinity, y1 = -Infinity, wide = 0.05, z0 = Infinity, z1 = -Infinity, belly = Infinity; const each = (f) => { for (const P of points) for (let i = 0; i < P.length; i += 3) f(P[i], P[i + 1], P[i + 2]); }; each((x, y, z) => { y0 = min(y0, y); y1 = max(y1, y); wide = max(wide, abs(x)); z0 = min(z0, z); z1 = max(z1, z); });
  const mid = (z0 + z1) / 2, high = max(0.05, y1 - y0), low = []; each((x, y, z) => { if (y < y0 + min(0.05, high * 0.1)) low.push(z); }); low.sort((a, b) => a - b); const mean = (l) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : mid);
  // Where the front legs are, and the hind ones, from front to back, and what is between them: the belly is there. `one`: where both are, for whoever has only two.
  let split = mid, fore = mid, hind = mid; for (let i = 0; i < 6; i++) { fore = mean(low.filter((z) => z > split)); hind = mean(low.filter((z) => z <= split)); split = (fore + hind) / 2; } const over = low.find((z) => z > split) ?? split, under = low.findLast((z) => z <= split) ?? split, free = over - under; if (free > 0.03) split = (over + under) / 2;
  const near = max(0.03, min(0.06, free / 2)); each((x, y, z) => { if (abs(x) < 0.03 && abs(z - split) < near) belly = min(belly, y); });
  return { y0, high, wide, mid, belly: max(0.06, belly < Infinity ? belly + 0.04 : 0.15), split, gap: max(0.02, min(0.05, free / 2)), fore, hind, one: mean(low) };
}

// The legs that stand out to the side, and which point is whose. points: as for measure, and indices: the triangles between them. Each leg is found by its foot, and everything that is nearer to that foot than to any other, along the clay, belongs to it.
// Gives { legs: [{ x, y, z: where it begins, dx, dz: which way it goes, long, side }], of: for each list which leg a point is of, or -1, much: how far it goes along with it }.
export function legsOf(points, indices, B) {
  const starts = []; let n = 0; for (const P of points) { starts.push(n); n += P.length / 3; } const at = new Float32Array(n * 3); points.forEach((P, k) => at.set(P, starts[k] * 3));
  // Points in the same place are one.
  const seen = new Map(), one = new Int32Array(n); for (let i = 0; i < n; i++) { const k = `${Math.round(at[i * 3] * 1e4)},${Math.round(at[i * 3 + 1] * 1e4)},${Math.round(at[i * 3 + 2] * 1e4)}`; if (!seen.has(k)) seen.set(k, i); one[i] = seen.get(k); }
  const near = Array.from({ length: n }, () => []); points.forEach((P, k) => { const I = indices[k], many = I ? I.length : P.length / 3, v = (i) => one[starts[k] + (I ? I[i] : i)]; for (let i = 0; i < many; i += 3) { const a = v(i), b = v(i + 1), c = v(i + 2); near[a].push(b, c); near[b].push(a, c); near[c].push(a, b); } });
  // Which piece of clay each point is in.
  const piece = new Int32Array(n).fill(-1); for (let i = 0; i < n; i++) if (one[i] === i && piece[i] < 0) { const l = [i]; piece[i] = i; for (const a of l) for (const b of near[a]) if (piece[b] < 0) { piece[b] = i; l.push(b); } }
  // The feet: what is on the floor in one small patch. A belly or a tail is a long one, or right in the middle.
  const low = []; for (let i = 0; i < n; i++) if (one[i] === i && at[i * 3 + 1] < B.y0 + 0.016) low.push(i); const taken = new Set(); let feet = [];
  for (const i of low) {
    if (taken.has(i)) continue; const patch = [i]; taken.add(i); for (const a of patch) for (const b of low) if (!taken.has(b) && Math.hypot(at[a * 3] - at[b * 3], at[a * 3 + 2] - at[b * 3 + 2]) < 0.026) { taken.add(b); patch.push(b); }
    const mean = (k) => patch.reduce((s, a) => s + at[a * 3 + k], 0) / patch.length, far = (k) => { let lo = Infinity, hi = -Infinity; for (const a of patch) { lo = min(lo, at[a * 3 + k]); hi = max(hi, at[a * 3 + k]); } return hi - lo; }; if (patch.length > 2 && far(0) < 0.2 && far(2) < 0.2) feet.push({ patch, x: mean(0), z: mean(2), piece: piece[i] });
  }
  for (const f of feet) f.merged = feet.some((o) => o.piece === f.piece && o.x * f.x < 0 && abs(o.x - f.x) > B.wide * 0.8); feet = feet.filter((f) => !f.merged || Math.hypot(f.x, f.z - B.mid) > B.wide * 0.6);
  // From all the feet at once, one point further every time.
  const of = new Int16Array(n).fill(-1), step = new Int32Array(n), line = []; feet.forEach((f, k) => { for (const a of f.patch) { of[a] = k; line.push(a); } }); for (let q = 0; q < line.length; q++) { const a = line[q]; for (const b of near[a]) if (of[b] < 0) { of[b] = of[a]; step[b] = step[a] + 1; line.push(b); } }
  const own = feet.map(() => []); for (const a of line) own[of[a]].push(a);
  const legs = feet.map((f, k) => {
    // It begins where it is furthest from its foot; or, if it is in one piece with the body, not far into that.
    const all = own[k], most = all.reduce((m, a) => max(m, step[a]), 0), end = all.filter((a) => step[a] > most * 0.88), mean = (j) => end.reduce((s, a) => s + at[a * 3 + j], 0) / end.length; const { merged } = f; let x = mean(0), y = mean(1), z = mean(2); if (merged) { x = f.x * 0.4; y = B.belly; z = abs(f.x) > B.wide * 0.3 ? f.z - 0.03 : B.mid + (f.z - B.mid) * 0.4; }
    const long = max(0.03, Math.hypot(f.x - x, f.z - z)); return { x, y, z, dx: (f.x - x) / long, dz: (f.z - z) / long, long, side: Math.sign(f.x - x) || 1, merged };
  });
  // What is wider than it is long is no leg, but a belly that touches the floor.
  legs.forEach((l, k) => { const far = (j) => { let lo = Infinity, hi = -Infinity; for (const a of own[k]) { lo = min(lo, at[a * 3 + j]); hi = max(hi, at[a * 3 + j]); } return hi - lo; }; l.none = l.long < 0.06 || (!l.merged && min(far(0), far(2)) > l.long); });
  const much = new Float32Array(n); for (let i = 0; i < n; i++) { const k = of[i] = of[one[i]]; if (k < 0 || legs[k].none) continue; const l = legs[k], out = ((at[i * 3] - l.x) * l.dx + (at[i * 3 + 2] - l.z) * l.dz) / l.long; much[i] = l.merged ? soft(0.1, 0.45, out) : soft(0, 0.3, out); }
  return { legs, of: points.map((P, k) => of.subarray(starts[k], starts[k] + P.length / 3)), much: points.map((P, k) => much.subarray(starts[k], starts[k] + P.length / 3)) };
}
// How far such a leg is turned in that pose: [round, up], about where it begins.
export const rowed = (c, l) => { const q = c.beat + (l.z + l.dz * l.long * 0.5) * c.waves + (l.side > 0 ? 0 : PI); return [Math.atan((c.row * sin(q)) / l.long) * l.side, Math.atan((c.lift * max(0, cos(q)) * min(1, c.row * 9)) / l.long)]; };
// Turns v, counted from where the leg begins, by so much of that.
export function turned(l, round, up, w, v) {
  const a = up * w, b = round * w, along = v[0] * l.dx + v[2] * l.dz, side = v[2] * l.dx - v[0] * l.dz, f = along * cos(a) - v[1] * sin(a), c = cos(b), s = sin(b), x = f * l.dx - side * l.dz, z = f * l.dz + side * l.dx;
  v[1] = along * sin(a) + v[1] * cos(a); v[0] = x * c - z * s; v[2] = x * s + z * c; return v;
}

let busy = 0; const KNOWN = new WeakMap(), leg = [0, 0, 0], out = [0, 0, 0, 0, 0], M = new THREE.Matrix4(), V = new THREE.Vector3();
export class Limber {
  // root: the body, with its joints at rest. all: also what hangs from them, for whoever winds from head to foot.
  constructor(root, all) {
    this.root = root; this.all = all; this.on = false; this.parts = []; this.eyes = []; const back = new THREE.Matrix4();
    const look = (o, up) => {
      if (o !== root && (HELD.test(o.name) || (!all && JOINT.test(o.name)))) return; let to = up; if (o !== root) { o.updateMatrix(); to = up.clone().multiply(o.matrix); } if (o.userData.pupil) { if (all) this.eyes.push({ o, was: o.position.clone(), at: o.position.clone().applyMatrix4(up), back: up.clone().invert() }); return; }
      if (abs(to.determinant()) < 1e-7) return;
      if (o.isMesh && !o.isInstancedMesh && o.geometry.attributes.position) {
        const from = whole(o.geometry), { position: p, normal: n } = from.attributes, many = p.count, P = new Float32Array(many * 3), N = n && new Float32Array(many * 3), turn = new THREE.Matrix3().getNormalMatrix(to); for (let i = 0; i < many; i++) { V.fromBufferAttribute(p, i).applyMatrix4(to).toArray(P, i * 3); if (N) V.fromBufferAttribute(n, i).applyMatrix3(turn).normalize().toArray(N, i * 3); }
        this.parts.push({ o, was: o.geometry, from, P, N, back: back.copy(to).invert().elements.slice(), g: null });
      }
      for (const k of o.children) look(k, to);
    }; look(root, new THREE.Matrix4()); this.body = measure(this.parts.map((p) => p.P)); this.count = this.parts.reduce((n, p) => n + p.P.length / 3, 0);
  }
  // Its legs, for whoever rows with them. They are looked for once for all who have that very shape.
  limbs() { if (this.row) return this.row; const key = this.parts[0]?.from, was = KNOWN.get(key); if (was && was.from.length === this.parts.length && was.from.every((g, i) => g === this.parts[i].from)) return (this.row = was.row); const row = this.row = legsOf(this.parts.map((p) => p.P), this.parts.map((p) => p.from.index?.array), this.body); if (key) KNOWN.set(key, { from: this.parts.map((p) => p.from), row }); return row; }
  // Whether it is still the same clay: a blow gives a body another shape.
  fits(all) { return this.all === all && this.parts.every((p) => p.o.geometry === (this.on ? p.g : p.was)); }
  // Bends it. Returns false if too many are at it already.
  pose(clay) {
    if (!this.on) { if (busy >= MOST) return false; busy++; this.on = true; for (const p of this.parts) { if (!p.g) { const g = p.g = new THREE.BufferGeometry(); g.index = p.from.index; for (const [k, v] of Object.entries(p.from.attributes)) g.setAttribute(k, k === 'position' || (k === 'normal' && p.N) ? new THREE.BufferAttribute(new Float32Array(v.count * 3), 3).setUsage(THREE.DynamicDrawUsage) : v); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Infinity); } p.o.geometry = p.g; } }
    const B = this.body, row = clay.row !== undefined ? this.limbs() : null, turns = row?.legs.map((l) => rowed(clay, l));
    for (const [j, { P, N, g, back: e }] of this.parts.entries()) {
      const to = g.attributes.position.array, tn = N && g.attributes.normal.array;
      for (let i = 0; i < P.length; i += 3) {
        let px = P[i], py = P[i + 1], pz = P[i + 2], its = null, by = null, go = 0; if (row) { const k = row.of[j][i / 3]; go = row.much[j][i / 3]; if (k >= 0 && go) { its = row.legs[k]; by = turns[k]; leg[0] = px - its.x; leg[1] = py - its.y; leg[2] = pz - its.z; turned(its, by[0], by[1], go, leg); px = leg[0] + its.x; py = leg[1] + its.y; pz = leg[2] + its.z; } }
        bent(clay, B, px, py, pz, out); const [x, y, z, a, c] = out; to[i] = e[0] * x + e[4] * y + e[8] * z + e[12]; to[i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; to[i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
        if (!tn) continue; let u = N[i], v = N[i + 1], w = N[i + 2]; if (its) { leg[0] = u; leg[1] = v; leg[2] = w; turned(its, by[0], by[1], go, leg); [u, v, w] = leg; } if (a) { const s = sin(a), k = cos(a), q = v * k - w * s; w = v * s + w * k; v = q; } if (c) { const s = sin(c), k = cos(c), q = u * k - v * s; v = u * s + v * k; u = q; }
        const nx = e[0] * u + e[4] * v + e[8] * w, ny = e[1] * u + e[5] * v + e[9] * w, nz = e[2] * u + e[6] * v + e[10] * w, l = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1); tn[i] = nx * l; tn[i + 1] = ny * l; tn[i + 2] = nz * l;
      }
      g.attributes.position.needsUpdate = true; if (tn) g.attributes.normal.needsUpdate = true;
    }
    for (const { o, at, back } of this.eyes) { bent(clay, B, at.x, at.y, at.z, out); o.position.set(out[0], out[1], out[2]).applyMatrix4(back); }
    return true;
  }
  // As it was made. What it is bent with is kept, for the next step.
  rest() { if (!this.on) return; this.on = false; busy--; for (const p of this.parts) if (p.o.geometry === p.g) p.o.geometry = p.was; for (const { o, was } of this.eyes) o.position.copy(was); }
  end() { this.rest(); for (const p of this.parts) if (p.g) { p.g.index = null; p.g.dispose(); p.g = null; } }
}
