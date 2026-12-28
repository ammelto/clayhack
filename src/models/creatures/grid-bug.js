// It only moves along the grid, so it is built out of one: a purple cross, crackling.
export default { name: 'grid bug', make({ THREE, sd, op, piece, eye }) {
  const g = new THREE.Group(), legs = [0, 1, 2, 3].flatMap((i) => { const a = i * Math.PI / 2, x = Math.cos(a), z = Math.sin(a); return [sd.capsule([x * 0.1, 0.17, z * 0.1], [x * 0.3, 0.24, z * 0.3], 0.045), sd.capsule([x * 0.3, 0.24, z * 0.3], [x * 0.37, 0.04, z * 0.37], 0.042, 0.03)]; });
  g.add(piece(op.blend(0.04, sd.box(0, 0.2, 0, 0.16, 0.11, 0.16, 0.06), ...legs), [-0.44, 0, -0.44, 0.44, 0.36, 0.44], 0x9d4fc4, { detail: 38, material: { shine: 0.9 }, paint: (x, y, z) => (y > 0.27 && (Math.abs(x) < 0.025 || Math.abs(z) < 0.025) ? 0xf7e05a : 0x9d4fc4) }));
  for (const s of [-1, 1]) {
    g.add(piece(sd.coil([[s * 0.06, 0.3, 0.05], [s * 0.1, 0.4, 0.05], [s * 0.06, 0.45, 0.05], [s * 0.13, 0.55, 0.06]], 0.018), [s * 0.1 - 0.09, 0.27, 0, s * 0.1 + 0.09, 0.59, 0.1], 0xf7e05a, { detail: 60 }));
    const e = eye(0.06); e.position.set(s * 0.072, 0.25, 0.155); e.rotation.y = s * 0.15; g.add(e);
  }
  return g;
} };
