export default { cls: ['tool', 'illegal', 'random'], make({ THREE, sd, op, piece }, { color }) {      // a drawstring bag
  const g = new THREE.Group();
  g.add(piece(op.blend(0.06, sd.ellipsoid(0, 0.17, 0, 0.22, 0.18, 0.19), sd.cone(0, 0.27, 0, 0.12, 0.08, 0.14)), [-0.27, 0, -0.24, 0.27, 0.46, 0.24], color, { detail: 38 }));
  g.add(piece(op.blend(0.02, sd.torus(0, 0.33, 0, 0.09, 0.028), sd.capsule([0.07, 0.33, 0.06], [0.15, 0.24, 0.14], 0.022)), [-0.15, 0.2, -0.15, 0.2, 0.38, 0.2], 0x6b4a34, { detail: 52 })); return g;
} };
