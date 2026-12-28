export default { cls: ['ring'], make({ THREE, sd, op, piece }, { color }) {
  const g = new THREE.Group(), ring = op.move(op.rotateX(sd.torus(0, 0, 0, 0.13, 0.036), Math.PI / 2 - 0.35), 0, 0.17, 0);
  g.add(piece(ring, [-0.2, 0, -0.14, 0.2, 0.36, 0.14], 0xf3cd4b, { detail: 52, material: { shine: 1 } }), piece(sd.sphere(0, 0.33, -0.05, 0.065), [-0.09, 0.24, -0.14, 0.09, 0.42, 0.04], color, { detail: 50, material: { shine: 1 } })); return g;
} };
