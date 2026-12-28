export default { name: ['acid blob', 'quivering blob'], make({ THREE, sd, op, piece, eye }) {
  const g = new THREE.Group(), body = op.blend(0.1, sd.ellipsoid(0, 0.17, 0, 0.29, 0.19, 0.27), sd.sphere(0.05, 0.33, -0.02, 0.16), sd.ellipsoid(-0.24, 0.06, 0.12, 0.13, 0.065, 0.12), sd.ellipsoid(0.25, 0.055, 0.09, 0.12, 0.06, 0.11), sd.ellipsoid(0.02, 0.05, 0.27, 0.12, 0.055, 0.09));
  g.add(piece(op.carve(0.02, body, sd.ellipsoid(0.02, 0.17, 0.27, 0.085, 0.045, 0.07)), [-0.42, 0, -0.33, 0.42, 0.54, 0.4], 0x8fdc4a, { detail: 36, material: { shine: 1 } }));
  g.add(piece(op.union(sd.sphere(-0.17, 0.36, 0.06, 0.045), sd.sphere(-0.23, 0.47, 0.03, 0.03), sd.sphere(0.23, 0.33, 0.08, 0.036)), [-0.29, 0.28, -0.03, 0.29, 0.52, 0.14], 0xd6f7a0, { detail: 50, material: { shine: 1 } }));
  [[-0.05, 0.075], [0.13, 0.06]].forEach(([x, r]) => { const e = eye(r); e.position.set(x, 0.32, 0.135); g.add(e); });
  return g;
} };
