export default { cls: ['gem'], make({ THREE, sd, op, piece }, { color }) {
  const g = new THREE.Group(); g.add(piece(op.blend(0.015, sd.cone(0, 0.13, 0, 0.17, 0.09, 0.09, 0.02), op.move(op.rotateX(sd.cone(0, 0, 0, 0.17, 0.02, 0.14, 0.02), Math.PI), 0, 0.145, 0)), [-0.2, 0, -0.2, 0.2, 0.26, 0.2], color, { detail: 46, lumps: 0.5, material: { shine: 1 } })); g.rotation.y = 0.3; return g;
} };
