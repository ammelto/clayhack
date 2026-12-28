export default { name: ['cockatrice', 'chickatrice'], make({ THREE, sd, op, piece, eye }) {       // a chicken you must not touch
  const g = new THREE.Group();
  g.add(piece(op.blend(0.06, sd.ellipsoid(0, 0.3, -0.02, 0.2, 0.19, 0.24), sd.capsule([0, 0.4, 0.12], [0, 0.6, 0.17], 0.11, 0.115), sd.ellipsoid(-0.19, 0.32, -0.04, 0.05, 0.11, 0.15), sd.ellipsoid(0.19, 0.32, -0.04, 0.05, 0.11, 0.15), sd.coil([[0, 0.3, -0.2], [0.03, 0.2, -0.36], [0.13, 0.12, -0.44], [0.24, 0.16, -0.42]], 0.09, 0.022)), [-0.29, 0.05, -0.52, 0.32, 0.76, 0.34], 0xf4d558, { detail: 38, paint: (x, y, z) => (z < -0.2 ? 0x7fb84f : 0xf4d558) }));
  g.add(piece(op.blend(0.02, ...[0.24, 0.16, 0.08].map((z, i) => sd.sphere(0, 0.72 + (i === 1 ? 0.035 : 0), z, 0.05)), sd.ellipsoid(0, 0.5, 0.29, 0.03, 0.055, 0.03)), [-0.08, 0.42, 0, 0.08, 0.84, 0.35], 0xd1483f, { detail: 48 }));
  g.add(piece(op.union(sd.capsule([0, 0.59, 0.26], [0, 0.57, 0.38], 0.045, 0.012), ...[-1, 1].flatMap((s) => [sd.capsule([s * 0.09, 0.03, 0.02], [s * 0.08, 0.18, 0], 0.03), sd.ellipsoid(s * 0.09, 0.025, 0.07, 0.065, 0.027, 0.085)])), [-0.18, 0, -0.06, 0.18, 0.66, 0.42], 0xf0893a, { detail: 46 }));
  for (const s of [-1, 1]) { const e = eye(0.052); e.position.set(s * 0.075, 0.645, 0.225); e.rotation.y = s * 0.45; g.add(e); }
  return g;
} };
