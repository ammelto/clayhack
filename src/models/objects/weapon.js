export default { cls: ['weapon'], make({ THREE, sd, op, piece }, { color }) {
  const g = new THREE.Group();
  g.add(piece(sd.box(0, 0.07, 0.14, 0.055, 0.032, 0.27, 0.028), [-0.1, 0, -0.17, 0.1, 0.14, 0.45], 0xd9dde4, { detail: 44, material: { shine: 0.9 } }));
  g.add(piece(op.blend(0.02, sd.capsule([-0.13, 0.075, -0.13], [0.13, 0.075, -0.13], 0.035), sd.capsule([0, 0.075, -0.14], [0, 0.07, -0.32], 0.04), sd.sphere(0, 0.075, -0.34, 0.052)), [-0.2, 0, -0.42, 0.2, 0.15, -0.07], color, { detail: 44 }));
  g.rotation.y = 0.8; const o = new THREE.Group(); o.add(g); return o;
} };
