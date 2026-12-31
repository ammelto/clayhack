// Dents in a body, one for each blow that landed on it. What is pushed in stays in, also when the body is lying there dead.
//
// A blow is { at, way, along, kind, r, deep }, all of it in the body's own space, before it is made bigger or put anywhere: `at` is any point on the line the
// blow came in by, and `way` is where it was going. Where the clay begins on that line is found here, so that one blow goes into the living and the
// dead model of a creature in the same place, and finds a place on any other body as well. `along` is the way the edge of a blade lay.
//   - The clay goes in the way it was struck, less and less towards the far side, so that nothing comes out at the back.
//   - What was pushed in comes up around it, as a rim.
//   - There are more points where the blow lands, or a narrow cut would fall between them. The rest of the body stays as it was.
//   - Eyes are hard beads. They go along with the clay they are set in.
import * as THREE from 'three';
import { handled } from '../form/finish.js';
import { whole } from '../form/lighter.js';
import { eyesOf } from './eyes.js';

const HELD = /^(weapon|shield|off)$/, WIDE = 1.75, FINEST = 0.2, PASSES = 3, bell = (x) => Math.exp(-x * x), mine = new WeakSet();
// How deep each kind of mark is at a point, -1 (the rim) to 1. u goes along the edge and v across it, both in radii.
const cut = (u, v, long, wide) => bell((Math.max(0, Math.abs(u) - long)) / 0.22) * (bell(v / wide) - 0.3 * bell((Math.abs(v) - wide * 2.3) / wide)), hole = (u, v, wide) => { const d = Math.hypot(u, v); return bell(d / wide) - 0.22 * bell((d - wide * 2) / (wide * 0.7)); };
const TEETH = [-0.7, -0.25, 0.25, 0.7].flatMap((u) => [[u, 0.62 - 0.45 * u * u], [u, -0.62 + 0.45 * u * u]]);
export const KINDS = {
  dent: (u, v) => hole(u, v, 0.72),
  cut: (u, v) => cut(u, v, 1.05, 0.24),
  stab: (u, v) => 1.15 * hole(u, v, 0.4),
  claws: (u, v) => Math.max(-0.2, Math.min(1, cut(u, v - 0.62, 0.7, 0.16) + cut(u, v, 0.85, 0.16) + cut(u, v + 0.62, 0.7, 0.16))),
  teeth: (u, v) => 0.25 * bell(Math.hypot(u, v) / 0.8) + 0.75 * TEETH.reduce((m, [a, b]) => Math.max(m, bell(Math.hypot(u - a, v - b) / 0.2)), 0),
};

// The clay of a body, but not what it holds: [{ o, to }], `to` taking a point of that piece into the body's own space.
export function clayOf(root) {
  const list = [], eyes = [], look = (o, up) => {
    if (o !== root && (HELD.test(o.name) || !o.visible)) return; let to = up; if (o !== root) { o.updateMatrix(); to = up.clone().multiply(o.matrix); } if (o.userData.pupil) { eyes.push({ o, up }); return; }
    if (Math.abs(to.determinant()) < 1e-7) return;      // a tongue that is kept in
    if (o.isMesh && !o.isInstancedMesh && o.geometry.attributes.position) list.push({ o, to }); for (const c of o.children) look(c, to);
  }; look(root, new THREE.Matrix4()); list.eyes = eyes; return list;
}
// Every point of it, as one flat list.
export function pointsOf(root) { const out = [], p = new THREE.Vector3(); for (const { o, to } of clayOf(root)) { const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i++) { p.fromBufferAttribute(a, i).applyMatrix4(to); out.push(p.x, p.y, p.z); } } return out; }
// What most of its clay is coloured.
export function colorOf(root) {
  const c = new THREE.Color(), sum = [0, 0, 0, 0]; for (const { o } of clayOf(root)) { const a = o.geometry.attributes, col = o.material.vertexColors && a.color, n = a.position.count, step = Math.max(1, Math.floor(n / 200)); if (!o.material.color) continue; for (let i = 0; i < n; i += step) { c.copy(o.material.color); if (col) { c.r *= col.getX(i); c.g *= col.getY(i); c.b *= col.getZ(i); } sum[0] += c.r * step; sum[1] += c.g * step; sum[2] += c.b * step; sum[3] += step; } }
  return sum[3] ? c.setRGB(sum[0] / sum[3], sum[1] / sum[3], sum[2] / sum[3]).getHex() : 0xb9b3aa;
}

// Where a line going `way` first meets a body, how thick the body is there, and null if there is no body. One that goes by it meets what is nearest.
export function meets(points, at, way) {
  let near = Infinity; const off = [], far = []; for (let i = 0; i < points.length; i += 3) { const x = points[i] - at[0], y = points[i + 1] - at[1], z = points[i + 2] - at[2], s = x * way[0] + y * way[1] + z * way[2], d = Math.hypot(x - s * way[0], y - s * way[1], z - s * way[2]); off.push(d); far.push(s); if (d < near) near = d; }
  if (near === Infinity) return null; const reach = near + 0.035; let first = Infinity, last = -Infinity, aside = 0; for (let i = 0; i < off.length; i++) if (off[i] <= reach) { if (far[i] < first) { first = far[i]; aside = i; } last = Math.max(last, far[i]); }
  const on = [0, 1, 2].map((k) => at[k] + way[k] * first); return { at: near < 0.05 ? on : [points[aside * 3], points[aside * 3 + 1], points[aside * 3 + 2]], thick: Math.max(0.05, last - first) };
}

// A shape as plain lists, with every edge near the blow that is longer than `size` cut in two. Which edges those are depends only on where they
// are, so two pieces that share an edge both cut it, and no gap opens between them. One with neither end close by is left as it is.
function finer({ P, N, C, I }, near, size) {
  for (let pass = 0; pass < PASSES; pass++) {
    const mids = new Map(), out = [], close = new Uint8Array(P.length / 3); for (let i = 0; i < close.length; i++) close[i] = near(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]) ? 1 : 0;
    const mid = (a, b) => {
      if (!close[a] && !close[b]) return -1;
      const key = a < b ? a * 1e6 + b : b * 1e6 + a; let m = mids.get(key); if (m !== undefined) return m; const [ax, ay, az, bx, by, bz] = [P[a * 3], P[a * 3 + 1], P[a * 3 + 2], P[b * 3], P[b * 3 + 1], P[b * 3 + 2]]; m = -1;
      if (Math.hypot(ax - bx, ay - by, az - bz) > size && near((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2)) { m = P.length / 3; for (const l of [P, N, C]) if (l) for (let k = 0; k < 3; k++) l.push((l[a * 3 + k] + l[b * 3 + k]) / 2); } mids.set(key, m); return m;
    };
    for (let i = 0; i < I.length; i += 3) {
      let a = I[i], b = I[i + 1], c = I[i + 2], x = mid(a, b), y = mid(b, c), z = mid(c, a); const n = (x >= 0) + (y >= 0) + (z >= 0); if (!n) { out.push(a, b, c); continue; } if (n === 3) { out.push(a, x, z, x, b, y, z, y, c, x, y, z); continue; }
      while (n === 1 ? x < 0 : z >= 0) [a, b, c, x, y, z] = [b, c, a, y, z, x];      // turned round until the edges that are cut come first
      if (n === 1) out.push(a, x, c, x, b, c); else out.push(x, b, y, a, x, y, a, y, c);
    }
    if (out.length === I.length) break; I = out;
  }
  return { P, N, C, I };
}

// Presses one blow into a body, for good. Its shapes are copied first, since every creature of its kind shares them: heal() lets go of the copies.
export function dent(root, { at, way, along, kind = 'dent', r = 0.12, deep = 0.06 }) {
  const parts = clayOf(root), hit = meets(pointsOf(root), at, way); if (!hit) return null; const mark = KINDS[kind], W = new THREE.Vector3(...way).normalize(), O = new THREE.Vector3(...hit.at), U = new THREE.Vector3(...(along || [0, 1, 0])); U.addScaledVector(W, -U.dot(W)); if (U.lengthSq() < 1e-4) U.set(W.y, W.z, W.x).addScaledVector(W, -(W.y * W.x + W.z * W.y + W.x * W.z)); U.normalize(); const V = new THREE.Vector3().crossVectors(W, U), p = new THREE.Vector3(), q = new THREE.Vector3();
  deep = Math.min(deep, hit.thick * 0.5); const through = Math.max(hit.thick * 0.95, deep * 2.2);
  // How far a point goes, along the way of the blow.
  const push = (v) => { q.subVectors(v, O); const u = q.dot(U) / r, w = q.dot(V) / r; if (Math.abs(u) > WIDE || Math.abs(w) > WIDE) return 0; const s = q.dot(W); return s > through ? 0 : deep * mark(u, w) * Math.min(1, 1 - Math.max(0, s) / through) * bell(Math.max(0, -s - r) / r); };
  for (const { o, to } of parts) {
    const from = whole(o.geometry), a = from.attributes, n = a.position.count; let close = false; for (let i = 0; i < n && !close; i++) close = p.fromBufferAttribute(a.position, i).applyMatrix4(to).distanceToSquared(O) < (r * WIDE * 1.5 + 0.05) ** 2; if (!close) continue;
    const scale = Math.cbrt(Math.abs(to.determinant())) || 1, list = (k) => { const v = a[k]; if (!v) return null; if (v.itemSize === 3 && !v.normalized && !v.isInterleavedBufferAttribute) return Array.from(v.array); const l = []; for (let i = 0; i < n; i++) l.push(v.getX(i), v.getY(i), v.getZ(i)); return l; }, near = (x, y, z) => { q.set(x, y, z).applyMatrix4(to).sub(O); const s = q.dot(W); return s < through * 0.7 && Math.abs(q.dot(U)) < r * WIDE && Math.abs(q.dot(V)) < r * WIDE; };
    const { P, N, C, I } = finer({ P: list('position'), N: list('normal'), C: list('color'), I: from.index ? Array.from(from.index.array) : Array.from({ length: n }, (_, i) => i) }, near, (r * FINEST) / scale), back = to.clone().invert(), moved = new Uint8Array(P.length / 3); let any = false;
    for (let i = 0; i < moved.length; i++) {
      p.fromArray(P, i * 3).applyMatrix4(to); const d = push(p); if (Math.abs(d) < 1e-4) continue; p.addScaledVector(W, d).applyMatrix4(back).toArray(P, i * 3); moved[i] = 1; any = true; if (C && d > 0) { const dim = 1 - 0.42 * Math.min(1, d / deep) ** 2; for (let k = 0; k < 3; k++) C[i * 3 + k] *= dim; }      // little light gets in there
    }
    if (!any) continue;
    // Which way it faces now, where it moved: as the triangles round it do.
    if (N) { const S = new Float32Array(P.length), A = new THREE.Vector3(), B = new THREE.Vector3(); for (let i = 0; i < I.length; i += 3) { const [x, y, z] = [I[i], I[i + 1], I[i + 2]]; if (!moved[x] && !moved[y] && !moved[z]) continue; p.fromArray(P, x * 3); A.fromArray(P, y * 3).sub(p); B.fromArray(P, z * 3).sub(p); A.cross(B); for (const j of [x, y, z]) { S[j * 3] += A.x; S[j * 3 + 1] += A.y; S[j * 3 + 2] += A.z; } } for (let i = 0; i < moved.length; i++) if (moved[i]) { p.fromArray(S, i * 3); if (p.lengthSq() > 1e-16) p.normalize().toArray(N, i * 3); } }
    const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); if (N) s.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); if (C) s.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); s.setIndex(I); if (a.handled) handled(s, parts.eyes.map((e) => e.o.position.toArray())); if (mine.has(from)) from.dispose(); mine.add(s); o.geometry = s;
  }
  for (const { o, up } of parts.eyes) { p.copy(o.position).applyMatrix4(up); const d = push(p); if (d > 0) o.position.copy(p.addScaledVector(W, d).applyMatrix4(up.clone().invert())); }
  return hit;
}
// The clay of a dented body as it is now, for its corpse to be made of. `whole` is the model as it was sculpted. Null if nothing was dented.
export function castOf(root, whole) { const now = clayOf(root); return now.some(({ o }) => mine.has(o.geometry)) ? { was: clayOf(whole).map(({ o }) => o.geometry.attributes.position.count), now: now.map(({ o }) => o.geometry), eyes: now.eyes.map(({ o }) => o.position.clone()) } : null; }
// Gives a body that clay. Returns false, and does nothing, if it is not the same body: the corpse of a zombie is sculpted anew.
export function recast(root, cast) {
  const parts = clayOf(root); if (!cast || parts.length !== cast.was.length || parts.eyes.length !== cast.eyes.length || parts.some(({ o }, i) => o.geometry.attributes.position.count !== cast.was[i])) return false;
  parts.forEach(({ o }, i) => { if (mine.has(cast.now[i])) o.geometry = cast.now[i]; }); parts.eyes.forEach(({ o }, i) => o.position.copy(cast.eyes[i])); return true;
}
// Lets go of the shapes that dent() made for a body. One that is still in use somewhere is sent to the graphics card again.
// Puts what a body went through on a model of its corpse, which is a copy nobody else uses. Whether there was anything to put.
export function worn(o, body) { const lying = body?.blows.length && o.getObjectByName('lying')?.children[0]; if (!lying) return false; if (!recast(lying, body.cast)) for (const b of body.blows) dent(lying, b); return true; }
export function heal(root) { root.traverse((o) => { if (o.geometry && mine.has(o.geometry)) o.geometry.dispose(); }); }
