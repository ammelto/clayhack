export default [
  { cls: ['tool', 'illegal', 'random'], make({ THREE, sd, op, piece }, { color }) {      // a drawstring bag
    const g = new THREE.Group();
    g.add(piece(op.blend(0.06, sd.ellipsoid(0, 0.17, 0, 0.22, 0.18, 0.19), sd.cone(0, 0.27, 0, 0.12, 0.08, 0.14)), [-0.27, 0, -0.24, 0.27, 0.46, 0.24], color, { detail: 38 }));
    g.add(piece(op.blend(0.02, sd.torus(0, 0.33, 0, 0.09, 0.028), sd.capsule([0.07, 0.33, 0.06], [0.15, 0.24, 0.14], 0.022)), [-0.15, 0.2, -0.15, 0.2, 0.38, 0.2], 0x6b4a34, { detail: 52 })); return g;
  } },
  { name: ['large box', 'chest', 'ice box'], make({ THREE, sd, op, piece }, { color }) {
    const g = new THREE.Group();
    g.add(piece(op.union(sd.box(0, 0.15, 0, 0.32, 0.15, 0.2, 0.04), op.intersect(op.scale(op.move(op.rotateZ(sd.cylinder(0, 0, 0, 0.2, 0.32, 0.04), Math.PI / 2), 0, 0.33, 0), 1, 1, 1), sd.box(0, 0.5, 0, 0.4, 0.19, 0.3, 0.01))), [-0.37, 0, -0.25, 0.37, 0.57, 0.25], color, { detail: 36 }));
    g.add(piece(op.union(sd.box(-0.2, 0.22, 0.02, 0.035, 0.22, 0.2, 0.02), sd.box(0.2, 0.22, 0.02, 0.035, 0.22, 0.2, 0.02), sd.box(0, 0.29, 0.2, 0.06, 0.075, 0.035, 0.02)), [-0.27, 0, -0.2, 0.27, 0.47, 0.27], 0xf3cd4b, { detail: 42, material: { shine: 0.9 } })); return g;
  } },
  { name: ['oil lamp', 'magic lamp', 'brass lantern'], make({ THREE, sd, op, piece }) {
    const g = new THREE.Group(); g.add(piece(op.blend(0.05, sd.ellipsoid(0, 0.15, 0, 0.2, 0.12, 0.14), sd.capsule([0.13, 0.16, 0], [0.33, 0.26, 0], 0.055, 0.035), sd.cylinder(0, 0.03, 0, 0.12, 0.03, 0.02), sd.sphere(0, 0.29, 0, 0.045), op.move(op.rotateX(sd.torus(0, 0, 0, 0.09, 0.028), Math.PI / 2), -0.23, 0.17, 0)), [-0.37, 0, -0.18, 0.4, 0.36, 0.18], 0xf0b93c, { detail: 44, material: { shine: 1 } })); return g;
  } },
  { name: ['tallow candle', 'wax candle'], make({ THREE, sd, op, piece }) { const g = new THREE.Group(); g.add(piece(op.blend(0.03, sd.cylinder(0, 0.18, 0, 0.075, 0.18, 0.02), sd.sphere(0.07, 0.24, 0.02, 0.03)), [-0.12, 0, -0.12, 0.13, 0.38, 0.12], 0xf8f1e0, { detail: 48 }), piece(sd.capsule([0, 0.38, 0], [0, 0.46, 0], 0.045, 0.012), [-0.07, 0.32, -0.07, 0.07, 0.49, 0.07], 0xf0893a, { detail: 60 })); return g; } },
  { name: ['skeleton key', 'lock pick'], flat: true, yaw: 0.8, make({ THREE, sd, op, piece }) {
    const g = new THREE.Group(), o = new THREE.Group(); g.add(piece(op.blend(0.02, sd.torus(0, 0.045, -0.2, 0.09, 0.034), sd.capsule([0, 0.045, -0.1], [0, 0.045, 0.27], 0.032), sd.capsule([0, 0.045, 0.24], [0.1, 0.045, 0.24], 0.028), sd.capsule([0, 0.045, 0.14], [0.08, 0.045, 0.14], 0.028)), [-0.15, 0, -0.35, 0.16, 0.1, 0.33], 0xc9cfd8, { detail: 50, material: { shine: 0.9 } })); g.rotation.y = 0.8; o.add(g); return o;
  } },
  { name: 'pick-axe', flat: true, yaw: 0.8, make({ THREE, sd, piece }) {
    const g = new THREE.Group(), o = new THREE.Group(); g.add(piece(sd.capsule([0, 0.06, -0.4], [0, 0.06, 0.28], 0.038), [-0.07, 0, -0.47, 0.07, 0.13, 0.35], 0xa8703f, { detail: 46 }), piece(sd.coil([[-0.3, 0.07, 0.14], [-0.16, 0.08, 0.25], [0, 0.08, 0.29], [0.16, 0.08, 0.25], [0.3, 0.07, 0.14]], 0.045), [-0.37, 0, 0.07, 0.37, 0.15, 0.36], 0xc9cfd8, { detail: 44, material: { shine: 0.9 } })); g.rotation.y = 0.8; o.add(g); return o;
  } },
];
