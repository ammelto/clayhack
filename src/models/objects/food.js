export default [
  { cls: ['food'], make({ THREE, sd, op, piece }) {                 // a drumstick
    const g = new THREE.Group(), i = new THREE.Group();
    i.add(piece(op.blend(0.05, sd.ellipsoid(-0.07, 0.15, 0, 0.18, 0.14, 0.14), sd.capsule([0, 0.14, 0], [0.12, 0.12, 0], 0.07, 0.045)), [-0.3, 0, -0.2, 0.2, 0.34, 0.2], 0xb8692f, { detail: 42, material: { shine: 0.9 } }));
    i.add(piece(op.blend(0.02, sd.capsule([0.1, 0.12, 0], [0.27, 0.1, 0], 0.032), sd.sphere(0.29, 0.13, 0, 0.042), sd.sphere(0.3, 0.075, 0, 0.042)), [0.05, 0.01, -0.08, 0.37, 0.2, 0.08], 0xf6f0e4, { detail: 52 })); i.rotation.y = 0.5; g.add(i); return g;
  } },
  { name: ['apple', 'orange', 'pear', 'melon'], make({ THREE, sd, op, piece }, { color }) {
    const g = new THREE.Group();
    g.add(piece(op.carve(0.04, sd.ellipsoid(0, 0.16, 0, 0.17, 0.16, 0.17), sd.sphere(0, 0.34, 0, 0.05)), [-0.21, 0, -0.21, 0.21, 0.36, 0.21], color, { detail: 38, material: { shine: 0.9 } }), piece(op.blend(0.01, sd.capsule([0, 0.27, 0], [0.03, 0.38, 0], 0.02), sd.ellipsoid(0.09, 0.36, 0, 0.07, 0.02, 0.04)), [-0.05, 0.22, -0.07, 0.19, 0.42, 0.07], 0x5c9c4c, { detail: 60 })); return g;
  } },
  { name: ['food ration', 'cram ration', 'K-ration', 'C-ration', 'lembas wafer', 'tripe ration'], make({ THREE, sd, op, piece }) {      // a parcel tied with string
    const g = new THREE.Group(), i = new THREE.Group();
    i.add(piece(sd.box(0, 0.13, 0, 0.24, 0.125, 0.17, 0.05), [-0.28, 0, -0.21, 0.28, 0.29, 0.21], 0xe0bd86, { detail: 40 }));
    i.add(piece(op.union(op.skin(sd.box(0, 0.13, 0, 0.24, 0.125, 0.17, 0.05), sd.box(0, 0.13, 0, 0.026, 0.3, 0.3, 0.01), 0.022, 0.015), op.skin(sd.box(0, 0.13, 0, 0.24, 0.125, 0.17, 0.05), sd.box(0, 0.13, 0, 0.4, 0.3, 0.026, 0.01), 0.022, 0.015), sd.sphere(0, 0.28, 0, 0.045)), [-0.29, 0, -0.22, 0.29, 0.34, 0.22], 0xd1483f, { detail: 52, lumps: 0.3, dents: 0 })); i.rotation.y = 0.4; g.add(i); return g;
  } },
  { name: 'tin', make({ THREE, sd, piece }) { const g = new THREE.Group(); g.add(piece(sd.cylinder(0, 0.14, 0, 0.16, 0.14, 0.03), [-0.2, 0, -0.2, 0.2, 0.3, 0.2], 0xc9cfd8, { detail: 42, material: { shine: 0.9 } }), piece(sd.cylinder(0, 0.14, 0, 0.17, 0.08, 0.015), [-0.2, 0.04, -0.2, 0.2, 0.24, 0.2], 0xd1483f, { detail: 42 })); return g; } },
  { name: 'egg', make({ THREE, sd, piece }) { const g = new THREE.Group(); g.add(piece(sd.capsule([0, 0.13, 0], [0, 0.21, 0], 0.13, 0.1), [-0.17, 0, -0.17, 0.17, 0.34, 0.17], 0xf8f1e0, { detail: 46 })); return g; } },
];
