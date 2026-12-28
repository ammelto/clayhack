export default { cls: ['potion', 'venom'], make({ THREE, sd, op, piece }, { color }) {
  const g = new THREE.Group();
  g.add(piece(op.blend(0.05, sd.sphere(0, 0.17, 0, 0.165), sd.cylinder(0, 0.36, 0, 0.06, 0.08, 0.03)), [-0.21, 0, -0.21, 0.21, 0.47, 0.21], color, { detail: 40, material: { shine: 1 } }));
  g.add(piece(sd.cylinder(0, 0.46, 0, 0.05, 0.05, 0.02), [-0.08, 0.38, -0.08, 0.08, 0.54, 0.08], 0xb98a5a, { detail: 50 }), piece(sd.torus(0, 0.35, 0, 0.066, 0.022), [-0.11, 0.3, -0.11, 0.11, 0.4, 0.11], 0xf6f0e4, { detail: 60 })); return g;
} };
