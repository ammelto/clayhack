export default { cls: ['armor'], make({ THREE, sd, op, piece }, { color }) {
  const g = new THREE.Group(), body = op.blend(0.05, sd.box(0, 0.24, 0, 0.17, 0.2, 0.09, 0.07), sd.capsule([-0.15, 0.38, 0], [-0.28, 0.27, 0.03], 0.075), sd.capsule([0.15, 0.38, 0], [0.28, 0.27, 0.03], 0.075));
  g.add(piece(op.carve(0.02, body, sd.sphere(0, 0.47, 0, 0.09)), [-0.4, 0, -0.2, 0.4, 0.52, 0.2], color, { detail: 40 }));
  g.add(piece(sd.torus(0, 0.12, 0, 0.145, 0.035), [-0.24, 0.05, -0.24, 0.24, 0.2, 0.24], 0x6b4a34, { detail: 40 })); g.rotation.x = -0.35; const o = new THREE.Group(); o.add(g); return o;
} };
