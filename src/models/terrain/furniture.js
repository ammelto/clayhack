export default [
  { sym: ['S_fountain'], make({ THREE, sd, op, piece }) {
    const g = new THREE.Group();
    g.add(piece(op.carve(0.03, sd.cylinder(0, 0.14, 0, 0.42, 0.14, 0.06), sd.cylinder(0, 0.25, 0, 0.32, 0.12, 0.04)), [-0.48, 0, -0.48, 0.48, 0.34, 0.48], 0xb5aeb8, { detail: 30 }), piece(sd.cylinder(0, 0.18, 0, 0.33, 0.04, 0.03), [-0.37, 0.1, -0.37, 0.37, 0.27, 0.37], 0x5fb0e6, { detail: 30, material: { shine: 1 } }));
    g.add(piece(op.blend(0.05, sd.drop(0, 0.24, 0, 0.09, 0.045, 0.34), sd.drop(0.12, 0.26, 0, 0.05, 0.02, 0.12), sd.drop(-0.11, 0.25, 0.05, 0.05, 0.02, 0.14)), [-0.24, 0.15, -0.16, 0.24, 0.64, 0.16], 0x9ad4f5, { detail: 38, material: { shine: 1 } })); g.children[2].name = 'jet'; return g;
  }, move(part, t) { const o = part('jet'); o.scale.y = 1 + 0.16 * Math.sin(t * 5) + 0.07 * Math.sin(t * 8.3); o.rotation.y = t * 1.1; } },
  { sym: ['S_altar'], tint: true, make({ THREE, sd, op, piece }, { color }) {
    const g = new THREE.Group();
    g.add(piece(op.blend(0.04, sd.box(0, 0.07, 0, 0.36, 0.07, 0.26, 0.04), sd.box(0, 0.25, 0, 0.24, 0.16, 0.17, 0.05), sd.box(0, 0.44, 0, 0.42, 0.06, 0.29, 0.04)), [-0.47, 0, -0.34, 0.47, 0.54, 0.34], 0xe4ddd2, { detail: 28 }), piece(sd.box(0, 0.505, 0, 0.16, 0.02, 0.3, 0.016), [-0.2, 0.46, -0.34, 0.2, 0.56, 0.34], color, { detail: 36 }));
    for (const s of [-1, 1]) g.add(piece(sd.capsule([s * 0.31, 0.52, 0], [s * 0.31, 0.62, 0], 0.035), [s * 0.31 - 0.06, 0.48, -0.06, s * 0.31 + 0.06, 0.68, 0.06], 0xf6f0e4, { detail: 48 }), piece(sd.drop(s * 0.31, 0.67, 0, 0.03, 0.01, 0.08), [s * 0.31 - 0.05, 0.63, -0.05, s * 0.31 + 0.05, 0.78, 0.05], 0xffb040, { detail: 56 }));
    return g;
  } },
  { sym: ['S_grave'], make({ THREE, sd, op, piece }) {
    const g = new THREE.Group();
    g.add(piece(op.blend(0.02, sd.box(0, 0.28, -0.22, 0.24, 0.26, 0.07, 0.05), sd.ellipsoid(0, 0.5, -0.22, 0.24, 0.2, 0.075)), [-0.3, 0, -0.33, 0.3, 0.74, -0.1], 0xaaa5b0, { detail: 32 }), piece(sd.ellipsoid(0, 0.03, 0.14, 0.27, 0.11, 0.3), [-0.31, 0, -0.2, 0.31, 0.17, 0.47], 0x8a6242, { detail: 30, lumps: 2 })); return g;
  } },
  { sym: ['S_throne'], make({ THREE, sd, op, piece }) {
    const g = new THREE.Group();
    g.add(piece(op.blend(0.03, sd.box(0, 0.17, 0, 0.3, 0.17, 0.27, 0.05), sd.box(0, 0.5, -0.23, 0.3, 0.46, 0.07, 0.06), sd.box(-0.29, 0.34, 0.02, 0.06, 0.14, 0.24, 0.04), sd.box(0.29, 0.34, 0.02, 0.06, 0.14, 0.24, 0.04)), [-0.4, 0, -0.34, 0.4, 1.02, 0.34], 0xf0c04a, { detail: 28 }), piece(sd.box(0, 0.37, 0.03, 0.21, 0.05, 0.21, 0.045), [-0.26, 0.28, -0.2, 0.26, 0.47, 0.3], 0xc0405a, { detail: 32 })); return g;
  } },
  { sym: ['S_sink'], make({ THREE, sd, op, piece }) {
    const g = new THREE.Group();
    g.add(piece(op.blend(0.05, sd.cylinder(0, 0.18, 0, 0.09, 0.18, 0.03), op.carve(0.03, sd.box(0, 0.4, 0, 0.32, 0.11, 0.26, 0.07), sd.ellipsoid(0, 0.52, 0.03, 0.23, 0.13, 0.17))), [-0.38, 0, -0.32, 0.38, 0.56, 0.32], 0xeef0f2, { detail: 32 }), piece(sd.coil([[0, 0.48, -0.2], [0, 0.66, -0.2], [0, 0.7, -0.12], [0, 0.62, -0.05]], 0.03), [-0.06, 0.42, -0.26, 0.06, 0.76, 0.01], 0xb9b3aa, { detail: 50 })); return g;
  } },
  { sym: ['S_tree'], make({ THREE, sd, op, piece }) {
    const g = new THREE.Group();
    g.add(piece(sd.cone(0, 0, 0, 0.14, 0.09, 0.5), [-0.18, 0, -0.18, 0.18, 0.55, 0.18], 0x8a5a36, { detail: 28 }), piece(op.blend(0.08, sd.sphere(0, 0.78, 0, 0.3), sd.sphere(-0.2, 0.62, 0.08, 0.2), sd.sphere(0.2, 0.62, 0.05, 0.21), sd.sphere(0.03, 0.66, 0.2, 0.18)), [-0.5, 0.36, -0.4, 0.5, 1.14, 0.45], 0x5c9c4c, { detail: 24, lumps: 2 })); return g;
  } },
  { sym: ['S_bars'], make({ THREE, sd, op, piece }) { const g = new THREE.Group(); g.add(piece(op.union(...[-0.36, -0.12, 0.12, 0.36].map((x) => sd.capsule([x, 0, 0], [x, 0.78, 0], 0.045)), sd.capsule([-0.46, 0.62, 0], [0.46, 0.62, 0], 0.04)), [-0.54, 0, -0.08, 0.54, 0.86, 0.08], 0x6f7f96, { detail: 34 })); return g; } },
  { sym: ['S_vodbridge', 'S_hodbridge', 'S_vcdbridge', 'S_hcdbridge'], make({ THREE, sd, op, piece }) { const g = new THREE.Group(); g.add(piece(op.union(...[-0.36, -0.12, 0.12, 0.36].map((x) => sd.box(x, 0.04, 0, 0.11, 0.05, 0.48, 0.03))), [-0.52, -0.02, -0.52, 0.52, 0.12, 0.52], 0xb4733a, { detail: 24 })); return g; } },
];
