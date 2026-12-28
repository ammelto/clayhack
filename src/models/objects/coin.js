export default { cls: ['coin'], make({ THREE, sd, op, piece }) {
  const at = [[0, 0.03, 0], [0.16, 0.03, 0.08], [-0.15, 0.03, 0.09], [0.03, 0.03, -0.17], [0.05, 0.085, 0.02], [-0.07, 0.085, 0.07], [0, 0.14, 0.03]];
  const g = new THREE.Group(); g.add(piece(op.union(...at.map(([x, y, z], i) => op.move(op.rotateX(sd.cylinder(0, 0, 0, 0.1, 0.03, 0.016), (i % 3 - 1) * 0.16), x, y, z))), [-0.29, 0, -0.29, 0.29, 0.22, 0.22], 0xf5c83c, { detail: 48, lumps: 0.5, material: { shine: 1 } })); return g;
} };
