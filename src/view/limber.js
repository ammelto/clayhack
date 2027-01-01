// Bends the clay of a body as it goes along (gaits.js): legs that run, wings that beat, a snake that winds, a hem that trails. Nothing but people has joints in its legs, and none are needed:
// this is clay, and every point of it is pushed to where it belongs in that pose. Like a grip (grip.js) it works on a copy, and afterwards the body has the very shape it had before, dents and all.
import * as THREE from 'three';
import { whole } from '../models/form/lighter.js';

export const MOST = 14;      // how many are bent at once. Any more go along in one piece
const { PI, abs, cos, max, min, sin } = Math, soft = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// What hangs from a joint is turned by that joint, unless the whole body winds.
const HELD = /^(weapon|shield|off)$/, JOINT = /^(arm-|leg-|foot-|head|ear$|tail$|tongue$)/;

// Where one point goes. o: [x, y, z, pitch, roll], the last two being how far the clay is turned there, for its light and shade. B: what sort of body it is (measure).
//   legs: [front right, front left, hind right, hind left]      how far each is swung forward, in radians, about the belly, or about `hip`, as a part of its height; lift: how far one that is swung forward is pulled up
//   row, beat, waves, lift       legs that stand out to the side: how far they go to and fro, where in that they are, how many follow each other, and how high they are lifted on the way forward
//   flap                         wings, up or down, in radians
//   hem                          how far what hangs down to the floor is blown forward, or trails behind
//   ahead, wind                  how far its top is ahead of its foot, and how far it winds to the side on the way up
//   long                         how long it is drawn out. There is no more clay for it, so it gets thinner
export function bent(c, B, x, y, z, o) {
  let pitch = 0, roll = 0, X = x, Y = y, Z = z; const h = (y - B.y0) / B.high;
  const belly = c.hip ? B.y0 + c.hip * B.high : B.belly;
  if (c.legs && y < belly) {
    const fore = soft(-0.05, 0.05, z - B.mid), right = soft(-0.03, 0.03, x), [fr, fl, hr, hl] = c.legs, a = (fr * right + fl * (1 - right)) * fore + (hr * right + hl * (1 - right)) * (1 - fore), w = soft(0, 0.5, (belly - y) / belly), t = a * w, d = belly - y;
    Z += d * sin(t); Y = belly - d * cos(t) + (c.lift || 0) * w * max(0, min(1, a * 2)); pitch = -t;
  }
  if (c.row) { const w = soft(0.3, 0.85, abs(x) / B.wide), q = c.beat + z * c.waves + (x > 0 ? 0 : PI); Z += c.row * w * sin(q); Y += c.lift * w * max(0, cos(q)) * min(1, c.row * 9); }
  if (c.flap) { const from = B.wide * 0.2, d = abs(x) - from, w = d > 0 ? soft(0, 0.16, d) * soft(0.3, 0.5, h) : 0; if (w) { const t = c.flap * w, s = x > 0 ? 1 : -1; X = s * (from + d * cos(t)); Y += d * sin(t); roll = s * t; } }
  if (c.hem) { const w = max(0, 1 - h / 0.62); Z += c.hem * w * w * (1.1 - 0.5 * min(1, abs(x) / B.wide)); pitch -= (c.hem * 2 * w) / (0.62 * B.high); }
  if (c.long) { const thin = 1 / Math.sqrt(c.long); Z = B.mid + (Z - B.mid) * c.long; X *= thin; Y = B.y0 + (Y - B.y0) * thin; }
  if (c.ahead) { const w = max(0, h); Z += c.ahead * w * (0.5 + 0.5 * w); pitch += (c.ahead * (0.5 + w)) / B.high; }
  if (c.wind) { if (c.row) X += c.wind * sin((z - B.mid) * 6); else { const w = max(0, min(1, h)); X += c.wind * sin(w * PI * 1.25) * (0.4 + w); roll -= (c.wind * PI * 1.25 * cos(w * PI * 1.25) * 0.7) / B.high; } }
  o[0] = X; o[1] = Y; o[2] = Z; o[3] = pitch; o[4] = roll; return o;
}
// What sort of body it is, from all its points in one list: where its foot is and how high it goes, how wide it is, where its middle is from front to back, and how far its belly is off the floor.
export function measure(points) {
  let y0 = Infinity, y1 = -Infinity, wide = 0.05, z0 = Infinity, z1 = -Infinity, belly = Infinity; for (const P of points) for (let i = 0; i < P.length; i += 3) { y0 = min(y0, P[i + 1]); y1 = max(y1, P[i + 1]); wide = max(wide, abs(P[i])); z0 = min(z0, P[i + 2]); z1 = max(z1, P[i + 2]); }
  const mid = (z0 + z1) / 2, near = max(0.05, (z1 - z0) * 0.14); for (const P of points) for (let i = 0; i < P.length; i += 3) if (abs(P[i]) < 0.03 && abs(P[i + 2] - mid) < near) belly = min(belly, P[i + 1]);
  return { y0, high: max(0.05, y1 - y0), wide, mid, belly: max(0.06, belly < Infinity ? belly + 0.04 : 0.15) };
}

let busy = 0; const out = [0, 0, 0, 0, 0], M = new THREE.Matrix4(), V = new THREE.Vector3();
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
  // Whether it is still the same clay: a blow gives a body another shape.
  fits(all) { return this.all === all && this.parts.every((p) => p.o.geometry === (this.on ? p.g : p.was)); }
  // Bends it. Returns false if too many are at it already.
  pose(clay) {
    if (!this.on) { if (busy >= MOST) return false; busy++; this.on = true; for (const p of this.parts) { if (!p.g) { const g = p.g = new THREE.BufferGeometry(); g.index = p.from.index; for (const [k, v] of Object.entries(p.from.attributes)) g.setAttribute(k, k === 'position' || (k === 'normal' && p.N) ? new THREE.BufferAttribute(new Float32Array(v.count * 3), 3).setUsage(THREE.DynamicDrawUsage) : v); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Infinity); } p.o.geometry = p.g; } }
    const B = this.body;
    for (const { P, N, g, back: e } of this.parts) {
      const to = g.attributes.position.array, tn = N && g.attributes.normal.array;
      for (let i = 0; i < P.length; i += 3) {
        bent(clay, B, P[i], P[i + 1], P[i + 2], out); const [x, y, z, a, c] = out; to[i] = e[0] * x + e[4] * y + e[8] * z + e[12]; to[i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; to[i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
        if (!tn) continue; let u = N[i], v = N[i + 1], w = N[i + 2]; if (a) { const s = sin(a), k = cos(a), q = v * k - w * s; w = v * s + w * k; v = q; } if (c) { const s = sin(c), k = cos(c), q = u * k - v * s; v = u * s + v * k; u = q; }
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
