// Any monster without its own model is its NetHack letter, rolled in clay, with feet and googly eyes.
// The kit's font draws capitals only, and in NetHack d is a jackal while D is a dragon, so small letters are ours.
import { textShape } from 'claymation/text';

const arc = (cx, cy, r, a0, a1, ry = r) => { const n = Math.max(4, Math.ceil(Math.abs(a1 - a0) / 18)), out = []; for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * ry]); } return out; };
const bowl = arc(0.27, 0.3, 0.27, 0, 360), hump = (x) => [...arc(x + 0.22, 0.37, 0.22, 180, 0), [x + 0.44, 0]];
const SMALL = {                                       // [width, strokes], x-height 0.6, full height 1
  a: [0.54, [bowl, [[0.54, 0.6], [0.54, 0]]]], b: [0.54, [bowl, [[0, 1], [0, 0]]]], c: [0.5, [arc(0.28, 0.3, 0.28, 50, 310)]],
  d: [0.54, [bowl, [[0.54, 1], [0.54, 0]]]], e: [0.56, [[[0.02, 0.32], [0.55, 0.32], ...arc(0.28, 0.3, 0.28, 5, 310)]]],
  f: [0.42, [[...arc(0.32, 0.78, 0.18, 40, 180, 0.22), [0.14, 0]], [[0, 0.56], [0.36, 0.56]]]], g: [0.54, [bowl.map(([x, y]) => [x, y + 0.3]), [[0.54, 0.9], [0.54, 0.24], ...arc(0.27, 0.24, 0.27, 0, -150)]]],
  h: [0.46, [[[0, 1], [0, 0]], hump(0.02)]], i: [0, [[[0, 0.58], [0, 0]], [[0, 0.9]]]], j: [0.24, [[[0.24, 0.62], [0.24, 0.2], ...arc(0.06, 0.2, 0.18, 0, -110)], [[0.24, 0.94]]]],
  k: [0.46, [[[0, 1], [0, 0]], [[0.42, 0.62], [0.02, 0.28]], [[0.14, 0.38], [0.46, 0]]]], l: [0.2, [[[0, 1], [0, 0.14], [0.08, 0.02], [0.2, 0.02]]]],
  m: [0.8, [[[0, 0.62], [0, 0]], [...arc(0.2, 0.41, 0.2, 180, 0), [0.4, 0]], [...arc(0.6, 0.41, 0.2, 180, 0), [0.8, 0]]]], n: [0.46, [[[0, 0.62], [0, 0]], hump(0.02)]],
  o: [0.56, [arc(0.28, 0.3, 0.28, 0, 360)]], p: [0.54, [bowl.map(([x, y]) => [x, y + 0.3]), [[0, 0.9], [0, 0]]]], q: [0.54, [bowl.map(([x, y]) => [x, y + 0.3]), [[0.54, 0.9], [0.54, 0], [0.66, 0.08]]]],
  r: [0.4, [[[0, 0.62], [0, 0]], arc(0.24, 0.36, 0.23, 170, 40)]], s: [0.46, [[...arc(0.23, 0.47, 0.2, 25, 270, 0.16), ...arc(0.23, 0.16, 0.22, 90, -155, 0.16)]]],
  t: [0.42, [[[0.16, 0.96], [0.16, 0.2], ...arc(0.32, 0.18, 0.16, 180, 290)], [[0, 0.62], [0.38, 0.62]]]], u: [0.48, [[[0, 0.62], ...arc(0.24, 0.24, 0.24, 180, 360), [0.48, 0.62]], [[0.48, 0.3], [0.48, 0]]]],
  v: [0.5, [[[0, 0.62], [0.25, 0], [0.5, 0.62]]]], w: [0.76, [[[0, 0.62], [0.18, 0], [0.38, 0.52], [0.58, 0], [0.76, 0.62]]]], x: [0.48, [[[0, 0.62], [0.48, 0]], [[0, 0], [0.48, 0.62]]]],
  y: [0.5, [[[0, 0.9], [0.26, 0.34]], [[0.52, 0.9], [0.14, 0]]]], z: [0.5, [[[0, 0.62], [0.5, 0.62], [0, 0], [0.5, 0]]]],
  '@': [0.9, [arc(0.45, 0.5, 0.19, 0, 360), [[0.66, 0.68], [0.65, 0.38], ...arc(0.76, 0.4, 0.11, 200, 360), ...arc(0.45, 0.5, 0.45, 5, 315)]]],
  ';': [0.12, [[[0.1, 0.62]], [[0.1, 0.12], [0.02, -0.02]]]], "'": [0.1, [[[0.08, 0.62], [0.02, 0]]]], '~': [0.72, [[[0, 0.04], [0.12, 0.22], [0.26, 0.22], [0.46, 0.02], [0.6, 0.02], [0.72, 0.18]]]],
  ']': [0.3, [[[0, 1], [0.3, 1], [0.3, 0], [0, 0]]]], '^': [0.5, [[[0, 0.4], [0.25, 0.9], [0.5, 0.4]]]], '<': [0.5, [[[0.5, 0.9], [0, 0.5], [0.5, 0.1]]]], '>': [0.5, [[[0, 0.9], [0.5, 0.5], [0, 0.1]]]],
  '{': [0.4, [[...arc(0.36, 0.84, 0.16, 90, 180), [0.2, 0.62], [0.04, 0.5], [0.2, 0.38], ...arc(0.36, 0.16, 0.16, 180, 270)]]], '=': [0.5, [[[0, 0.62], [0.5, 0.62]], [[0, 0.32], [0.5, 0.32]]]],
};

// A letter as a shape standing on y = 0, centred on x = 0. r is the thickness of the roll.
export function letterShape(K, ch, size = 0.8, r = 0.13) {
  const { sd, op } = K, own = SMALL[ch];
  if (own) {
    const [w, strokes] = own, s = size - 2 * r, at = ([x, y]) => [(x - w / 2) * s, y * s + r + 0.02, 0];
    const f = op.blend(0.03, ...strokes.map((p) => (p.length < 2 ? sd.sphere(...at(p[0]), r * 1.15) : sd.coil(p.filter((q, i) => !i || Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) > 0.01).map(at), r))));     // a coil cannot have two points in one place
    return { f, bounds: [-w * s / 2 - r * 1.4, -0.03, -r * 1.4, w * s / 2 + r * 1.4, s + 2.6 * r, r * 1.4] };
  }
  const L = textShape(ch, { size, style: 'coil', weight: r / size, wobble: 0 }).letters[0];
  return L ? { f: L.f, bounds: L.bounds } : letterShape(K, 'x', size, r);
}

export function letterMonster(K, { letter, color }) {
  const { THREE, piece, eye, sd, op } = K, r = 0.115, up = 0.07;
  const { f, bounds: b } = letterShape(K, letter, 0.82, r), g = new THREE.Group(), cx = (b[0] + b[3]) / 2;
  // Feet go under whatever touches the ground: one stem (P, F), two legs (A, M) or a whole base (E, o).
  let lo = Infinity, hi = -Infinity; for (let x = b[0]; x <= b[3]; x += 0.01) if (f(x, 0.1, 0) < 0) { lo = Math.min(lo, x); hi = Math.max(hi, x); }
  if (lo > hi) lo = hi = cx;
  const stance = hi - lo > 0.36 ? [lo + 0.1, hi - 0.1] : [(lo + hi) / 2 - 0.1, (lo + hi) / 2 + 0.1];
  const feet = stance.map((x) => sd.ellipsoid(x, 0.05, 0.05, 0.085, 0.055, 0.13));
  const shape = op.blend(0.05, op.move(f, 0, up, 0), ...feet);
  g.add(piece(shape, [Math.min(b[0], stance[0] - 0.11), -0.01, -0.2, Math.max(b[3], stance[1] + 0.11), b[4] + up + 0.03, 0.22], color, { detail: 30, seed: letter.charCodeAt(0), material: { scale: 6 } }));
  // Sit the eyes on whatever is highest under each of them.
  for (const s of [-1, 1]) {
    const x = cx + s * 0.1; let y = b[4] + up; while (y > 0.2 && shape(x, y, 0.03) > 0) y -= 0.01;
    const e = eye(0.085, { pupilSize: 0.5 }); e.position.set(x, y + 0.045, 0.05); e.rotation.set(0.1, -s * 0.12, 0); g.add(e);
  }
  g.position.x = -cx; const out = new THREE.Group(); out.add(g); out.userData.facesCamera = true;
  return out;
}
