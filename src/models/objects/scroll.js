export default { cls: ['scroll'], make({ THREE, sd, op, piece }) {
  const g = new THREE.Group(), i = new THREE.Group();
  i.add(piece(op.union(sd.capsule([-0.23, 0.09, 0], [0.23, 0.09, 0], 0.075), sd.sphere(-0.24, 0.09, 0, 0.055), sd.sphere(0.24, 0.09, 0, 0.055)), [-0.34, 0, -0.12, 0.34, 0.2, 0.12], 0xf4e6c4, { detail: 42 }));
  i.add(piece(op.move(op.rotateZ(sd.torus(0, 0, 0, 0.082, 0.024), Math.PI / 2), 0, 0.09, 0), [-0.05, -0.01, -0.13, 0.05, 0.21, 0.13], 0xd1483f, { detail: 56 })); i.rotation.y = 0.45; g.add(i); return g;
} };
