export default [
  // No shade from the floor is baked in (`floor`): it rolls, and the shade would roll with it.
  { name: 'boulder', make({ THREE, sd, op, piece }) { const g = new THREE.Group(); g.add(piece(op.blend(0.12, sd.ellipsoid(0, 0.4, 0, 0.43, 0.4, 0.41), sd.sphere(0.15, 0.5, 0.1, 0.28)), [-0.5, 0, -0.5, 0.5, 0.88, 0.5], 0xa29a94, { detail: 26, lumps: 2, dents: 6, flats: 5, floor: null })); return g; } },
  { cls: ['rock', 'ball'], make({ THREE, sd, op, piece }, { color }) { const g = new THREE.Group(); g.add(piece(op.union(sd.ellipsoid(-0.07, 0.09, 0, 0.14, 0.1, 0.12), sd.ellipsoid(0.13, 0.06, 0.08, 0.08, 0.065, 0.08)), [-0.26, 0, -0.17, 0.26, 0.23, 0.2], color, { detail: 42, lumps: 1.6 })); return g; } },
  { cls: ['chain'], make({ THREE, sd, op, piece }, { color }) { const g = new THREE.Group(); g.add(piece(op.union(sd.torus(-0.15, 0.04, 0, 0.08, 0.03), sd.torus(0, 0.06, 0.02, 0.08, 0.03), sd.torus(0.15, 0.04, 0, 0.08, 0.03)), [-0.3, 0, -0.14, 0.3, 0.13, 0.16], color, { detail: 50 })); return g; } },
];
