// The hero: winged helmet, braids, blue tunic, round shield and a stubby sword.
const SKIN = 0xf5c9a0, TUNIC = 0x4f8fd0, HAIR = 0xf5c542, STEEL = 0xcfd6e0, LEATHER = 0x8a5a3a;
export default { name: 'valkyrie', make({ THREE, sd, op, piece, eye }) {
  const g = new THREE.Group();
  g.add(piece(op.blend(0.05, sd.capsule([-0.1, 0.05, 0.02], [-0.09, 0.2, 0], 0.075), sd.capsule([0.1, 0.05, 0.02], [0.09, 0.2, 0], 0.075), sd.ellipsoid(-0.1, 0.045, 0.06, 0.08, 0.05, 0.11), sd.ellipsoid(0.1, 0.045, 0.06, 0.08, 0.05, 0.11)), [-0.23, -0.01, -0.14, 0.23, 0.32, 0.22], LEATHER, { detail: 42 }));
  g.add(piece(op.blend(0.06, sd.cone(0, 0.17, 0, 0.23, 0.14, 0.34, 0.05)), [-0.3, 0.13, -0.28, 0.3, 0.6, 0.28], TUNIC, { detail: 40, material: { hand: 1 } }));
  g.add(piece(sd.torus(0, 0.29, 0, 0.19, 0.032), [-0.27, 0.23, -0.27, 0.27, 0.35, 0.27], LEATHER, { detail: 46 }), piece(sd.sphere(0, 0.29, 0.21, 0.045), [-0.07, 0.22, 0.14, 0.07, 0.36, 0.27], HAIR, { detail: 54 }));
  g.add(piece(op.blend(0.03, sd.ellipsoid(0, 0.69, 0.01, 0.2, 0.185, 0.185), sd.sphere(0, 0.66, 0.2, 0.032)), [-0.26, 0.46, -0.22, 0.26, 0.92, 0.27], SKIN, { detail: 40, material: { hand: 1 }, paint: (x, y, z) => (Math.hypot(Math.abs(x) - 0.12, y - 0.63, z - 0.17) < 0.045 ? 0xf0a088 : SKIN) }));
  const braid = (s) => [0, 1, 2, 3].map((i) => sd.sphere(s * (0.21 + i * 0.012), 0.62 - i * 0.085, 0.04 + i * 0.012, 0.062 - i * 0.007));
  g.add(piece(op.blend(0.03, op.carve(0.03, sd.ellipsoid(0, 0.71, -0.03, 0.225, 0.2, 0.2), sd.box(0, 0.62, 0.17, 0.155, 0.17, 0.12, 0.08)), ...braid(-1), ...braid(1)), [-0.33, 0.3, -0.26, 0.33, 0.94, 0.17], HAIR, { detail: 42 }));
  g.add(piece(op.blend(0.02, op.intersect(sd.ellipsoid(0, 0.78, 0, 0.225, 0.2, 0.215), sd.box(0, 0.93, 0, 0.3, 0.13, 0.3, 0.02)), sd.torus(0, 0.81, 0, 0.208, 0.026), sd.sphere(0, 0.985, 0, 0.035)), [-0.27, 0.75, -0.27, 0.27, 1.04, 0.27], STEEL, { detail: 44, material: { shine: 0.9 } }));
  for (const s of [-1, 1]) {
    g.add(piece(op.blend(0.02, sd.capsule([s * 0.21, 0.86, 0], [s * 0.35, 1.06, -0.03], 0.042, 0.018), sd.capsule([s * 0.22, 0.85, -0.01], [s * 0.37, 0.97, -0.04], 0.038, 0.016), sd.capsule([s * 0.22, 0.84, -0.01], [s * 0.35, 0.89, -0.04], 0.034, 0.014)), s < 0 ? [-0.42, 0.78, -0.1, -0.15, 1.1, 0.06] : [0.15, 0.78, -0.1, 0.42, 1.1, 0.06], 0xfdf6e8, { detail: 52 }));
    const e = eye(0.05, { pupilSize: 0.6 }); e.position.set(s * 0.075, 0.705, 0.165); e.rotation.y = s * 0.12; g.add(e);
  }
  // Arms on joints at the shoulders, so that she can swing them.
  const arm = (s, name) => {
    const o = new THREE.Group(), in_ = new THREE.Group(), z = s > 0 ? 0.1 : 0.08; o.name = name; o.position.set(s * 0.14, 0.45, 0); in_.position.set(-s * 0.14, -0.45, 0); o.add(in_); g.add(o);
    const at = (x0, y0, z0, x1, y1, z1) => (s > 0 ? [x0, y0, z0, x1, y1, z1] : [-x1, y0, z0, -x0, y1, z1]);
    in_.add(piece(sd.capsule([s * 0.14, 0.45, 0], [s * 0.29, 0.33, z], 0.067, 0.06), at(0.04, 0.23, -0.1, 0.38, 0.55, 0.2), TUNIC, { detail: 40, material: { hand: 1 } }), piece(sd.sphere(s * 0.33, 0.29, z + 0.03, 0.058), at(0.25, 0.21, 0.02, 0.41, 0.37, 0.21), SKIN, { detail: 46, material: { hand: 1 } })); return in_;
  };
  const left = arm(-1, 'arm-left'), right = arm(1, 'arm-right');
  const shield = new THREE.Group(); shield.add(piece(op.move(op.rotateX(sd.cylinder(0, 0, 0, 0.17, 0.028, 0.02), Math.PI / 2), 0, 0, 0), [-0.2, -0.2, -0.05, 0.2, 0.2, 0.05], 0xd1483f, { detail: 44 }), piece(sd.ellipsoid(0, 0, 0.03, 0.055, 0.055, 0.04), [-0.08, -0.08, -0.02, 0.08, 0.08, 0.09], STEEL, { detail: 54, material: { shine: 0.9 } }));
  shield.name = 'shield'; shield.position.set(-0.38, 0.33, 0.15); shield.rotation.y = -0.45; left.add(shield);
  const sword = new THREE.Group(); sword.add(piece(sd.box(0, 0.24, 0, 0.038, 0.2, 0.02, 0.018), [-0.07, 0.02, -0.05, 0.07, 0.47, 0.05], STEEL, { detail: 54, material: { shine: 0.9 } }), piece(op.union(sd.capsule([-0.075, 0.045, 0], [0.075, 0.045, 0], 0.026), sd.capsule([0, 0.03, 0], [0, -0.08, 0], 0.028)), [-0.12, -0.13, -0.05, 0.12, 0.09, 0.05], HAIR, { detail: 56 }));
  sword.name = 'weapon'; sword.position.set(0.35, 0.31, 0.17); sword.rotation.set(0.45, 0, -0.3); right.add(sword);
  return g;
} };
