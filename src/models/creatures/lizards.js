// Newts and geckos: long, low, and pleased with themselves.
const lizard = ({ coat, spots, belly, crest }) => ({ THREE, sd, op, piece, eye }) => {
  const g = new THREE.Group(), tail = [[0, 0.13, -0.2], [0.05, 0.1, -0.36], [0.16, 0.07, -0.46], [0.29, 0.055, -0.44]];
  const legs = [[-1, 0.17], [1, 0.17], [-1, -0.15], [1, -0.15]].flatMap(([s, z]) => [sd.capsule([s * 0.09, 0.12, z], [s * 0.24, 0.045, z + 0.06], 0.045, 0.036), sd.ellipsoid(s * 0.25, 0.028, z + 0.09, 0.055, 0.03, 0.06)]);
  const body = op.blend(0.05, sd.ellipsoid(0, 0.14, 0, 0.145, 0.115, 0.27), sd.ellipsoid(0, 0.2, 0.32, 0.165, 0.12, 0.16), sd.coil(tail, 0.085, 0.022), ...legs);
  const mouth = sd.coil([[-0.13, 0.185, 0.39], [-0.07, 0.165, 0.465], [0, 0.16, 0.49], [0.07, 0.165, 0.465], [0.13, 0.185, 0.39]], 0.012);
  const dots = [[0, 0.02, 0.05], [0.08, -0.1, 0.04], [-0.08, 0.1, 0.045], [-0.05, -0.17, 0.035], [0.07, 0.17, 0.035], [-0.07, 0.28, 0.035]];
  g.add(piece(op.carve(0.01, body, mouth), [-0.36, -0.01, -0.6, 0.4, 0.36, 0.52], coat, { detail: 40, material: { shine: 0.8 }, paint: (x, y, z) => (y < 0.1 && Math.abs(x) < 0.13 ? belly : y > 0.15 && dots.some(([dx, dz, r]) => Math.hypot(x - dx, z - dz) < r) ? spots : coat) }));
  if (crest) g.add(piece(op.blend(0.03, ...[0.14, 0.05, -0.04, -0.13].map((z) => sd.cone(0, 0.22, z, 0.045, 0.012, 0.09))), [-0.07, 0.18, -0.2, 0.07, 0.34, 0.21], spots, { detail: 50 }));
  // Kept in its mouth. It shows only when it is flicked out (view/actors.js).
  const tongue = new THREE.Group(); tongue.name = 'tongue'; tongue.userData.kept = true; tongue.position.set(0, 0.165, 0.46); tongue.add(piece(sd.coil([[0, 0, 0], [0, 0.012, 0.1], [0, 0.045, 0.16]], 0.026, 0.018), [-0.05, -0.05, -0.04, 0.05, 0.09, 0.2], 0xe8607a, { detail: 60, floor: null, material: { shine: 0.9 } })); tongue.scale.setScalar(0.001); g.add(tongue);
  for (const s of [-1, 1]) { const e = eye(0.06, { pupilSize: 0.6 }); e.position.set(s * 0.105, 0.3, 0.33); e.rotation.set(-0.25, s * 0.35, 0); g.add(e); }
  return g;
};
export default [
  { name: 'newt', make: lizard({ coat: 0xf6cf3d, spots: 0xe8832e, belly: 0xfdeeb0, crest: true }) },
  { name: 'gecko', make: lizard({ coat: 0x62c4b4, spots: 0xf08a5a, belly: 0xd8f3e2 }) },
];
