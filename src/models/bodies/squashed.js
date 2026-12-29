// What is left of somebody when a fist comes down on their head: squashed from head to toe, the way real clay goes.
//   - Whatever is thinnest gives way first, since the same push falls on less clay: the legs go before the head does.
//   - No clay is lost. What goes down comes out at the sides.
//   - The top and the bottom stick to the hand and to the floor, so it is the middle that bulges, like a barrel.
//   - The bulge is stretched until it splits, in short upright cracks, and what was crushed most lies in folds.
//   - The knuckles leave their dents on top.
import * as THREE from 'three';

// Where it splits: how far round, how high up, and how deep.
const ROWS = 32, LEFT = 0.42, DENTS = [-0.27, -0.09, 0.09, 0.27], CRACKS = [[0.42, 0.3, 1], [1.02, 0.22, 0.6], [1.5, 0.36, 0.9], [2.2, 0.26, 1], [2.9, 0.34, 0.7], [3.7, 0.24, 1], [4.3, 0.36, 0.8], [5, 0.28, 0.55], [5.62, 0.36, 0.95]], bell = (x) => Math.exp(-x * x), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const soften = (list, times) => { for (let n = 0; n < times; n++) list = list.map((v, i) => (list[Math.max(0, i - 1)] + 2 * v + list[Math.min(list.length - 1, i + 1)]) / 4); return list; };
const at = (list, u) => { const f = clamp(u, 0, 1) * (list.length - 1), i = Math.min(list.length - 2, Math.floor(f)); return list[i] + (list[i + 1] - list[i]) * (f - i); };

// How a body gives way. points: [x, y, z] all over it, standing on y = 0. Returns { high, warp(p, out) }: how high it is afterwards, and
// where a point of it ends up, with how dark it is there.
export function crush(points, left = LEFT) {
  let tall = 0.01, reach = 0.01; for (const [x, y, z] of points) { tall = Math.max(tall, y); reach = Math.max(reach, Math.hypot(x, z)); }
  // How much clay there is at each height, to take the weight.
  const rows = Array.from({ length: ROWS }, () => []); for (const [x, y, z] of points) rows[clamp(Math.floor((y / tall) * ROWS), 0, ROWS - 1)].push([Math.abs(x), Math.abs(z)]);
  const most = (list, i) => { const s = list.map((p) => p[i]).sort((a, b) => a - b); return s.length ? s[Math.floor((s.length - 1) * 0.85)] : 0; }; let stout = soften(rows.map((l) => Math.max(0.02, Math.sqrt(most(l, 0) * most(l, 1)))), 3);
  // How much of its height each row keeps, so that all of them together keep `left`.
  let lo = 0, hi = 60; const kept = (k) => stout.map((v, i) => clamp(k * v ** 1.2, i > ROWS * 0.7 ? 0.3 : 0.18, 0.86)), mean = (l) => l.reduce((a, b) => a + b, 0) / l.length; for (let i = 0; i < 40; i++) { const k = (lo + hi) / 2; if (mean(kept(k)) > left) hi = k; else lo = k; }
  const keep = soften(kept(lo), 2), rise = [0]; for (const k of keep) rise.push(rise.at(-1) + (k * tall) / ROWS); const high = rise.at(-1), wide = reach / Math.sqrt(left), girth = points.map(([x, , z]) => Math.hypot(x, z)).sort((a, b) => a - b)[Math.floor(points.length * 0.85)] || reach, end = Math.max(wide * 0.62, girth * 1.5);
  const warp = ([x, y, z], out = []) => {
    const u = clamp(y / tall, 0, 1), k = at(keep, u), Y = at(rise, u) + Math.min(0, y), v = clamp(Y / high, 0, 1), turn = Math.atan2(x, z), r = Math.hypot(x, z), rim = clamp((r / tall - 0.05) * 9, 0, 1);
    let g = Math.min(2.1, 1 / Math.sqrt(k)) * (0.84 + 0.3 * 4 * v * (1 - v)) + 0.25 * bell(v / 0.15);                                      // out at the sides, most in the middle, and a skirt on the floor
    g *= 1 + 0.1 * (1 - k) * Math.sin(v * 24 + 1.3 * Math.sin(turn * 2 + 0.6)) + 0.035 * Math.sin(turn * 3 + 1) + 0.02 * Math.sin(turn * 7 + v * 4);      // folds, and never quite round
    let split = 0; CRACKS.forEach(([a, high, deep], i) => { let d = turn - a; d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI; const long = (v - high) / (0.09 + 0.05 * deep), wide = 0.075 * Math.max(0.3, 1 - 0.5 * Math.abs(long)); split += deep * bell((d + 0.04 * Math.sin(v * 38 + i * 2)) / wide) * bell(long); }); split = Math.min(1, split) * rim; g *= 1 - 0.2 * split;
    const far = r * g; if (far > end) g *= (end + (far - end) * 0.35) / far;      // what sticks out is pushed back into itself, not drawn out thin
    const X = x * g, Z = z * g, top = v ** 5; let up = Y * (1 + 0.1 * (X / wide) * v) - top * high * (0.05 + 0.13 * Math.min(1, DENTS.reduce((a, d) => a + bell((X / wide - d) / 0.062), 0)) * bell((Z / wide) / 0.42));      // not quite level
    out[0] = X + 0.05 * high * v; out[1] = up; out[2] = Z; out[3] = 1 - 0.5 * split ** 1.5; return out;      // and how much light gets in there
  };
  return { high, warp };
}

// Each triangle in four, for there to be clay enough to crack.
function finer(pos, nor, col, index) {
  const P = [...pos], N = [...nor], C = col && [...col], I = [], mids = new Map(), mid = (a, b) => { const key = a < b ? a * 1e6 + b : b * 1e6 + a; let m = mids.get(key); if (m === undefined) { m = P.length / 3; mids.set(key, m); for (const l of [P, N, C]) if (l) for (let i = 0; i < 3; i++) l.push((l[a * 3 + i] + l[b * 3 + i]) / 2); } return m; };
  for (let i = 0; i < index.length; i += 3) { const [a, b, c] = [index[i], index[i + 1], index[i + 2]], x = mid(a, b), y = mid(b, c), z = mid(c, a); I.push(a, x, z, x, b, y, z, y, c, x, y, z); } return { P, N, C, I };
}

const size = (eye) => { const s = eye.children.find((o) => o.isMesh)?.geometry; if (!s) return 0.05; if (!s.boundingBox) s.computeBoundingBox(); return s.boundingBox.max.y; };
export const eyesOf = (model) => { const l = []; model.traverse((o) => { if (o.userData.pupil) l.push(o); }); return l; };

// A squashed copy of a model that stands on y = 0. The model stays as it was. Its clay is shared, its shape is not: call dispose() in the end.
export function squashed(model, left = LEFT) {
  const g = new THREE.Group(), own = [], parts = [], points = [], eyes = eyesOf(model), p = new THREE.Vector3(), n = new THREE.Vector3(), M = new THREE.Matrix4(), T = new THREE.Matrix3(); model.updateMatrixWorld(true); const home = model.parent ? model.parent.matrixWorld.clone().invert() : new THREE.Matrix4();
  const look = (o) => { if (!o.visible || eyes.includes(o)) return; if (o.isMesh && !o.isInstancedMesh) parts.push(o); o.children.forEach(look); }; look(model);
  const shapes = parts.map((o) => {
    const a = o.geometry.attributes, count = a.position.count, pos = [], nor = [], col = a.color && []; M.multiplyMatrices(home, o.matrixWorld); T.getNormalMatrix(M);
    for (let i = 0; i < count; i++) { p.fromBufferAttribute(a.position, i).applyMatrix4(M); pos.push(p.x, p.y, p.z); points.push([p.x, p.y, p.z]); n.fromBufferAttribute(a.normal, i).applyMatrix3(T).normalize(); nor.push(n.x, n.y, n.z); if (col) col.push(a.color.getX(i), a.color.getY(i), a.color.getZ(i)); }
    const index = o.geometry.index ? [...o.geometry.index.array] : pos.slice(0, count).map((_, i) => i); if (M.determinant() < 0) for (let i = 0; i < index.length; i += 3) [index[i], index[i + 1]] = [index[i + 1], index[i]]; return { o, ...finer(pos, nor, col, index) };
  });
  const { high, warp } = crush(points, left), E = 0.004, here = [], X = [], Y = [], Z = [], c = new THREE.Vector3(), dx = new THREE.Vector3(), dy = new THREE.Vector3(), dz = new THREE.Vector3(), sum = new THREE.Vector3();
  for (const { o, P, N, C, I } of shapes) {
    for (let i = 0; i < P.length; i += 3) {
      const q = [P[i], P[i + 1], P[i + 2]]; warp(q, here); warp([q[0] + E, q[1], q[2]], X); warp([q[0], q[1] + E, q[2]], Y); warp([q[0], q[1], q[2] + E], Z);
      // Which way the surface faces now: the old way, turned by how the clay around it was stretched.
      dx.set(X[0] - here[0], X[1] - here[1], X[2] - here[2]); dy.set(Y[0] - here[0], Y[1] - here[1], Y[2] - here[2]); dz.set(Z[0] - here[0], Z[1] - here[1], Z[2] - here[2]);
      sum.set(0, 0, 0).addScaledVector(c.crossVectors(dy, dz), N[i]).addScaledVector(c.crossVectors(dz, dx), N[i + 1]).addScaledVector(c.crossVectors(dx, dy), N[i + 2]); if (sum.lengthSq() > 1e-20) { sum.normalize(); N[i] = sum.x; N[i + 1] = sum.y; N[i + 2] = sum.z; }
      if (C) for (let j = 0; j < 3; j++) C[i + j] *= here[3]; P[i] = here[0]; P[i + 1] = Math.max(0, here[1]); P[i + 2] = here[2];
    }
    const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); s.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); if (C) s.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); s.setIndex(I); own.push(s);
    const m = new THREE.Mesh(s, o.material); m.castShadow = o.castShadow; m.receiveShadow = o.receiveShadow; g.add(m);
  }
  // Eyes are hard beads. They are carried along, and pop out from under whatever came down over them.
  for (const e of eyes) { M.multiplyMatrices(home, e.matrixWorld); const o = e.clone(); M.decompose(o.position, o.quaternion, o.scale); warp(o.position.toArray(), here); const big = 1.3, out = Math.hypot(here[0], here[2]) || 1, r = size(e) * o.scale.x; o.position.set(here[0] * (1 + (0.55 * r) / out), Math.max(r * big, here[1] - 0.75 * r), here[2] * (1 + (0.55 * r) / out)); o.scale.multiplyScalar(big); g.add(o); }
  return { model: g, high, dispose() { for (const s of own) s.dispose(); } };
}

// What a figure does that stands still: a blink now and then, sometimes two, and once in a while a twitch. Never the same wait twice.
// Returns { lid: how far open the eyes are, tall, lean }, for a time in seconds, at twelve poses to the second.
const LIDS = [0.45, 0.08, 0.5], JERK = [[1.08, 0.03], [0.93, 0.02], [1.04, 0.008], [0.985, 0]], WAIT = 3.4;
export function fidget(t, fps = 12) {
  const round = Math.floor(t / WAIT), luck = (n) => { const v = Math.sin(round * 12.9898 + n * 78.233) * 43758.5453; return v - Math.floor(v); }, pose = Math.floor((t - round * WAIT) * fps + 1e-6), blink = pose - Math.floor((0.5 + luck(1) * 1.2) * fps), jerk = pose - Math.floor((2.2 + luck(2) * 0.6) * fps);
  const lid = LIDS[blink] ?? (luck(3) > 0.6 ? LIDS[blink - 4] : undefined) ?? (round % 2 ? LIDS[jerk + 1] : undefined) ?? 1, [tall, lean] = (round % 2 && JERK[jerk]) || [1, 0]; return { lid, tall, lean };
}
