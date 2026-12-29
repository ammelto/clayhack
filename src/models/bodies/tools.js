// A sculptor's bench on top of the claymation kit. Shapes here carry their own bounds, so a piece is only a colour
// and a list of shapes. Everything faces +z and stands on y = 0.
//
//   const F = bench(K);
//   F.put(0xff8800, [F.ball(0, 0.3, 0, 0.2), F.rod([0, 0.4, 0], [0, 0.7, 0], 0.05)]);
//   F.eyes(0.07, 0.4, 0.18, 0.05);
//   return F.g;
const around = (pts, r) => [0, 1, 2].map((i) => Math.min(...pts.map((p, j) => p[i] - (r[j] ?? r[0])))).concat([0, 1, 2].map((i) => Math.max(...pts.map((p, j) => p[i] + (r[j] ?? r[0])))));
const join = (list) => [0, 1, 2].map((i) => Math.min(...list.map((b) => b[i]))).concat([3, 4, 5].map((i) => Math.max(...list.map((b) => b[i]))));

export function bench(K) {
  const { THREE, sd, op, piece, eye } = K, S = (f, b) => ({ f, b }), g = new THREE.Group(); let here = g;
  const F = {
    K, g,
    // Everything put while make() runs hangs from a joint at [x, y, z], so that the view can move it (view/moves.js, or a trap's own `move`).
    part(name, [x, y, z], make) { const o = new THREE.Group(), in_ = new THREE.Group(), was = here; o.name = name; o.position.set(x, y, z); in_.position.set(-x, -y, -z); o.add(in_); was.add(o); here = in_; make(); here = was; return in_; },
    ball: (x, y, z, rx, ry = rx, rz = rx) => S(rx === ry && ry === rz ? sd.sphere(x, y, z, rx) : sd.ellipsoid(x, y, z, rx, ry, rz), [x - rx, y - ry, z - rz, x + rx, y + ry, z + rz]),
    rod: (a, b, ra, rb = ra) => S(sd.capsule(a, b, ra, rb), around([a, b], [ra, rb])),
    coil: (pts, r0, r1 = r0) => S(sd.coil(pts, r0, r1), around(pts, [Math.max(r0, r1)])),
    box: (x, y, z, hx, hy, hz, r = 0.03) => S(sd.box(x, y, z, hx, hy, hz, Math.min(r, hx, hy, hz)), [x - hx, y - hy, z - hz, x + hx, y + hy, z + hz]),
    cone: (x, y, z, r1, r2, h, r) => S(sd.cone(x, y, z, r1, r2, h, r), [x - Math.max(r1, r2), y, z - Math.max(r1, r2), x + Math.max(r1, r2), y + h, z + Math.max(r1, r2)]),
    disc: (x, y, z, R, half, r = 0.02) => S(sd.cylinder(x, y, z, R, half, Math.min(r, half)), [x - R, y - half, z - R, x + R, y + half, z + R]),
    ring: (x, y, z, R, r) => S(sd.torus(x, y, z, R, r), [x - R - r, y - r, z - R - r, x + R + r, y + r, z + R + r]),
    // A flat shape cut from a rolled-out sheet: points in the xy plane, half as thick as `t`, soft at the edges.
    sheet: (pts, t = 0.014, r = 0.012) => S((x, y, z) => {
      let d = Infinity, inside = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [ax, ay] = pts[i], [bx, by] = pts[j], ex = bx - ax, ey = by - ay, wx = x - ax, wy = y - ay, h = Math.max(0, Math.min(1, (wx * ex + wy * ey) / (ex * ex + ey * ey || 1e-9)));
        d = Math.min(d, Math.hypot(wx - ex * h, wy - ey * h)); if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
      }
      const a = inside ? -d : d, b = Math.abs(z) - t; return Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) - r;
    }, around(pts.map(([x, y]) => [x, y, 0]), [t + r])),
    // Move, then turn about the origin first: at(shape, [x, y, z], { x, y, z })
    at: (s, [dx, dy, dz], turn = {}) => {
      let f = s.f, c = []; for (const x of [s.b[0], s.b[3]]) for (const y of [s.b[1], s.b[4]]) for (const z of [s.b[2], s.b[5]]) c.push([x, y, z]);
      const spin = (a, i, j) => { const C = Math.cos(a), N = Math.sin(a); c = c.map((p) => { const q = [...p]; q[i] = p[i] * C - p[j] * N; q[j] = p[i] * N + p[j] * C; return q; }); };
      if (turn.x) { f = op.rotateX(f, turn.x); spin(turn.x, 1, 2); } if (turn.y) { f = op.rotateY(f, turn.y); spin(turn.y, 2, 0); } if (turn.z) { f = op.rotateZ(f, turn.z); spin(turn.z, 0, 1); }
      return S(op.move(f, dx, dy, dz), around(c.map((p) => [p[0] + dx, p[1] + dy, p[2] + dz]), [0]));
    },
    cut: (a, b, k = 0.02) => S(op.carve(k, a.f, b.f), a.b),
    keep: (a, b) => S(op.intersect(a.f, b.f), [0, 1, 2].map((i) => Math.max(a.b[i], b.b[i])).concat([3, 4, 5].map((i) => Math.min(a.b[i], b.b[i])))),
    melt: (k, ...list) => S(op.blend(k, ...list.map((s) => s.f)), join(list.map((s) => s.b))),
    both: (make) => [make(-1), make(1)].flat(),
    many: (n, make) => Array.from({ length: n }, (_, i) => make(i, i / n)).flat(),
    round: (n, make, from = 0) => Array.from({ length: n }, (_, i) => { const a = from + (i / n) * Math.PI * 2; return make(Math.cos(a), Math.sin(a), i); }).flat(),
    // One piece of clay, in one colour or painted: paint(x, y, z) => colour.
    put(color, parts, { k = 0.04, d, paint = null, shine, lumps, seed = 1, into = here } = {}) {
      const list = parts.flat().filter(Boolean), b = join(list.map((s) => s.b)), pad = 0.02 + k * 0.25, box = b.map((v, i) => (i < 3 ? v - pad : v + pad)), span = Math.max(b[3] - b[0], b[4] - b[1], b[5] - b[2]);
      const m = piece(list.length > 1 ? op.blend(k, ...list.map((s) => s.f)) : list[0].f, box, color, { detail: d || (span < 0.2 ? 66 : span < 0.36 ? 54 : span < 0.6 ? 44 : 36), paint, seed, floor: b[1] < -0.03 ? null : 0, ...(lumps !== undefined && { lumps }), material: { ...(shine && { shine }) } });
      into.add(m); return m;
    },
    group(x = 0, y = 0, z = 0, into = here) { const o = new THREE.Group(); o.position.set(x, y, z); into.add(o); return o; },
    eye(x, y, z, r, { white, pupil, size = 0.6, out = 0, up = 0, into = here } = {}) { const e = eye(r, { pupilSize: size, ...(white !== undefined && { white }), ...(pupil !== undefined && { pupil }) }); e.position.set(x, y, z); e.rotation.set(-up, out, 0); into.add(e); return e; },
    eyes(x, y, z, r, o = {}) { for (const s of [-1, 1]) F.eye(s * x, y, z, r, { ...o, out: s * (o.out ?? 0.12) }); },
  };
  return F;
}

// Ways to colour one piece in patches.
export const paint = {
  belly: (coat, belly, y = 0.2, z = 0.02) => (_, yy, zz) => (yy < y && zz > z ? belly : coat),
  bands: (a, b, n = 40, tilt = 0.25, w = 0.5) => (x, y) => (Math.sin((y + x * tilt) * n) > w ? b : a),
  rings: (a, b, n = 34, w = 0.2) => (_, __, z) => (Math.sin(z * n) > w ? b : a),
  spots: (a, b, n = 15, w = 0.42) => (x, y, z) => (Math.sin(x * n + 1) * Math.sin(y * n * 0.9 + 2) * Math.sin(z * n * 1.1 + 0.6) > w * 0.6 ? b : a),
  patches: (a, b, n = 9) => (x, y, z) => (Math.sin(x * n + y * 5) + Math.sin(y * n * 1.2 - z * 4) + Math.sin(z * n + x * 3) > 1 ? b : a),
  stripes: (a, b, n = 38, w = 0.35) => (x, y, z) => (Math.sin(z * n + Math.abs(x) * 9 + y * 6) > w ? b : a),
  top: (a, b, y) => (_, yy) => (yy > y ? b : a),
};
