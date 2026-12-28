const flight = (up) => ({ THREE, sd, op, piece }) => {
  const g = new THREE.Group();
  if (up) {
    g.add(piece(op.union(...[0, 1, 2, 3].map((i) => sd.box(0, 0.075 * (i + 1), 0.33 - i * 0.22, 0.4, 0.075 * (i + 1), 0.115, 0.03))), [-0.45, -0.01, -0.5, 0.45, 0.66, 0.5], 0xe9c79c, { detail: 26 }));
  } else {     // a dark well with the first steps going down into it
    g.add(piece(op.carve(0.04, sd.box(0, 0.05, 0, 0.46, 0.07, 0.46, 0.04), sd.box(0, 0.1, 0, 0.35, 0.2, 0.35, 0.03)), [-0.5, -0.03, -0.5, 0.5, 0.16, 0.5], 0xe9c79c, { detail: 28 }));
    const steps = [0x9a7a68, 0x6b5360, 0x43364a, 0x2a2230]; steps.forEach((c, i) => g.add(piece(sd.box(0, 0.045 - i * 0.012, 0.25 - i * 0.17, 0.34, 0.03, 0.09, 0.02), [-0.38, -0.05, 0.13 - i * 0.17, 0.38, 0.1, 0.36 - i * 0.17], c, { detail: 30 })));
  }
  return g;
};
const ladder = (up) => ({ THREE, sd, op, piece }) => {
  const g = new THREE.Group(), i = new THREE.Group(), rungs = [0.15, 0.38, 0.61, 0.84].map((y) => sd.capsule([-0.2, y, 0], [0.2, y, 0], 0.035));
  i.add(piece(op.union(sd.capsule([-0.22, 0, 0], [-0.22, 1, 0], 0.045), sd.capsule([0.22, 0, 0], [0.22, 1, 0], 0.045), ...rungs), [-0.3, -0.02, -0.08, 0.3, 1.07, 0.08], 0xb4733a, { detail: 34 })); i.rotation.x = -0.25;
  if (!up) { g.add(piece(sd.ellipsoid(0, 0.02, 0, 0.4, 0.04, 0.4), [-0.44, 0, -0.44, 0.44, 0.09, 0.44], 0x2a2230, { detail: 28 })); i.scale.setScalar(0.55); }
  g.add(i); return g;
};
export default [
  { sym: ['S_upstair', 'S_brupstair'], make: flight(true) }, { sym: ['S_dnstair', 'S_brdnstair'], make: flight(false) },
  { sym: ['S_upladder', 'S_brupladder'], make: ladder(true) }, { sym: ['S_dnladder', 'S_brdnladder'], make: ladder(false) },
];
