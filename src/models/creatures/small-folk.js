// Gnomes, dwarves and kobolds share a build: short legs, big head, strong opinions.
const folk = (o) => ({ THREE, sd, op, piece, eye }) => {
  const g = new THREE.Group(), h = o.head, w = o.wide;
  g.add(piece(op.blend(0.03, sd.ellipsoid(-0.1, 0.05, 0.05, 0.085, 0.055, 0.12), sd.ellipsoid(0.1, 0.05, 0.05, 0.085, 0.055, 0.12), sd.capsule([-0.09, 0.06, 0], [-0.08, 0.16, 0], 0.06), sd.capsule([0.09, 0.06, 0], [0.08, 0.16, 0], 0.06)), [-0.22, 0, -0.12, 0.22, 0.25, 0.21], o.boots, { detail: 40 }));
  g.add(piece(op.blend(0.05, sd.ellipsoid(0, 0.27, 0, 0.2 * w, 0.18, 0.17 * w)), [-0.3, 0.06, -0.26, 0.3, 0.52, 0.26], o.coat, { detail: 38 }));
  const arm = (s, name) => {
    const j = new THREE.Group(), in_ = new THREE.Group(), z = s > 0 ? 0.11 : 0.09, x = 0.14 * w; j.name = name; j.position.set(s * x, 0.35, 0); in_.position.set(-s * x, -0.35, 0); j.add(in_); g.add(j);
    const at = (x0, x1, ...r) => (s > 0 ? [x0, r[0], r[1], x1, r[2], r[3]] : [-x1, r[0], r[1], -x0, r[2], r[3]]);
    in_.add(piece(sd.capsule([s * x, 0.35, 0], [s * 0.27 * w, 0.24, z], 0.062, 0.06), at(0.04, 0.27 * w + 0.09, 0.14, -0.1, 0.45, 0.21), o.coat, { detail: 38 }), piece(sd.sphere(s * 0.29 * w, 0.21, z + 0.03, 0.055), at(0.29 * w - 0.08, 0.29 * w + 0.08, 0.13, 0.03, 0.29, 0.22), o.skin, { detail: 46 })); return in_;
  };
  const right = arm(1, 'arm-right'); arm(-1, 'arm-left');
  const nose = o.snout ? [sd.capsule([0, h - 0.03, 0.12], [0, h - 0.05, 0.27], 0.085, 0.06)] : [sd.ellipsoid(0, h - 0.02, 0.185, 0.055, 0.05, 0.055)];
  const ears = [-1, 1].map((s) => (o.snout ? sd.capsule([s * 0.13, h + 0.05, -0.02], [s * 0.3, h + 0.13, -0.05], 0.05, 0.015) : sd.ellipsoid(s * 0.19, h, 0, 0.035, 0.05, 0.04)));
  g.add(piece(op.blend(0.025, sd.ellipsoid(0, h, 0, 0.19, 0.165, 0.175), ...nose, ...ears), [-0.36, 0.3, -0.21, 0.36, h + 0.24, 0.36], o.skin, { detail: 40, paint: (x, y, z) => (!o.snout && z > 0.19 && Math.hypot(x, y - h + 0.02) < 0.05 ? o.nose : o.skin) }));
  for (const s of [-1, 1]) { const e = eye(0.047, { pupilSize: 0.6, white: o.white }); e.position.set(s * 0.075, h + 0.045, o.snout ? 0.145 : 0.155); e.rotation.y = s * 0.12; g.add(e); }
  if (o.beard) g.add(piece(op.blend(0.04, sd.ellipsoid(0, h - 0.13, 0.13, o.beard * 0.16, 0.1, 0.075), sd.capsule([0, h - 0.15, 0.15], [0, h - 0.17 - o.beard * 0.14, 0.17], 0.09, 0.03), sd.capsule([-0.03, h - 0.075, 0.19], [-0.13, h - 0.1, 0.16], 0.034, 0.018), sd.capsule([0.03, h - 0.075, 0.19], [0.13, h - 0.1, 0.16], 0.034, 0.018)), [-0.26, h - 0.4, 0.02, 0.26, h, 0.28], o.hair, { detail: 44 }));
  if (o.hat === 'point') g.add(piece(op.blend(0.03, sd.cone(0, h + 0.08, -0.01, 0.2, 0.05, 0.22, 0.03), sd.capsule([0, h + 0.26, -0.01], [0.09, h + 0.42, -0.05], 0.06, 0.028)), [-0.25, h + 0.04, -0.25, 0.25, h + 0.48, 0.24], o.cap, { detail: 38 }));
  if (o.hat === 'helm') {
    g.add(piece(op.blend(0.02, op.intersect(sd.ellipsoid(0, h + 0.03, 0, 0.215, 0.19, 0.205), sd.box(0, h + 0.2, 0, 0.3, 0.12, 0.3, 0.02)), sd.torus(0, h + 0.095, 0, 0.197, 0.027)), [-0.26, h + 0.05, -0.26, 0.26, h + 0.26, 0.26], o.cap, { detail: 42, material: { shine: 0.9 } }));
    for (const s of [-1, 1]) g.add(piece(sd.coil([[s * 0.18, h + 0.13, 0], [s * 0.28, h + 0.17, 0], [s * 0.31, h + 0.28, 0]], 0.045, 0.014), s < 0 ? [-0.38, h + 0.07, -0.06, -0.12, h + 0.31, 0.06] : [0.12, h + 0.07, -0.06, 0.38, h + 0.31, 0.06], 0xf6ecd6, { detail: 48 }));
    const pick = new THREE.Group(); pick.add(piece(sd.capsule([0, -0.16, 0], [0, 0.34, 0], 0.028), [-0.05, -0.21, -0.05, 0.05, 0.39, 0.05], 0x8a5a36, { detail: 50 }), piece(sd.coil([[-0.18, 0.25, 0], [-0.08, 0.32, 0], [0.08, 0.32, 0], [0.18, 0.25, 0]], 0.036), [-0.24, 0.19, -0.05, 0.24, 0.38, 0.05], 0xb9c2cc, { detail: 50, material: { shine: 0.9 } })); pick.position.set(0.33, 0.24, 0.17); pick.rotation.set(0.3, 0.5, -0.2); pick.name = 'weapon'; right.add(pick);
  }
  if (o.tail) g.add(piece(sd.coil([[0, 0.17, -0.13], [0.05, 0.1, -0.27], [0.18, 0.08, -0.34], [0.27, 0.12, -0.31]], 0.05, 0.016), [-0.07, 0, -0.42, 0.33, 0.24, -0.06], o.skin, { detail: 44 }));
  return g;
};
export default [
  { name: ['gnome', 'gnome leader'], make: folk({ head: 0.55, wide: 0.92, boots: 0x6b4a34, coat: 0x5a9c52, skin: 0xf2bf94, nose: 0xe88e76, beard: 0.85, hair: 0xf7f1e6, hat: 'point', cap: 0xd1483f }) },
  { name: ['dwarf', 'dwarf leader'], make: folk({ head: 0.56, wide: 1.18, boots: 0x4d3a32, coat: 0xc0473a, skin: 0xeeb088, nose: 0xe07f66, beard: 1.3, hair: 0xc8622c, hat: 'helm', cap: 0xa9b3c0 }) },
  { name: ['kobold', 'large kobold'], make: folk({ head: 0.54, wide: 0.9, boots: 0x8a3f36, coat: 0x7a5c44, skin: 0xc8604a, snout: true, tail: true, white: 0xffe27a }) },
];
