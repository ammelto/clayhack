export default { cls: ['amulet'], make({ THREE, sd, op, piece }, { color }) {
  const g = new THREE.Group();
  g.add(piece(op.scale(sd.torus(0, 0.04, -0.06, 0.17, 0.026), 1, 1, 1.15), [-0.25, 0, -0.35, 0.25, 0.09, 0.2], 0xf3cd4b, { detail: 50 }), piece(op.blend(0.02, sd.ellipsoid(0, 0.07, 0.2, 0.1, 0.05, 0.11)), [-0.13, 0, 0.06, 0.13, 0.14, 0.34], color, { detail: 46, material: { shine: 1 } })); return g;
} };
