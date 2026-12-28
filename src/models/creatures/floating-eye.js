export default { name: 'floating eye', make({ THREE, sd, op, piece, bead }) {   // do not hit it. it is so sad. do not hit it.
  const g = new THREE.Group(), i = new THREE.Group();
  i.add(piece(sd.sphere(0, 0, 0, 0.31), [-0.35, -0.35, -0.35, 0.35, 0.35, 0.35], 0xf8f3ea, { detail: 34, floor: null, material: { shine: 1 }, paint: (x, y, z) => { const d = Math.hypot(x, y); return z > 0 && d < 0.17 ? (d < 0.155 ? 0x4b83e0 : 0x24407e) : z < -0.05 && Math.sin(Math.atan2(y, x) * 7 + z * 9) > 0.86 ? 0xe58b86 : 0xf8f3ea; } }));
  const p = new THREE.Mesh(new THREE.SphereGeometry(0.092, 28, 20), bead(0x120e14)); p.scale.z = 0.5; p.position.z = 0.29; i.add(p);
  i.add(piece(op.intersect(op.inflate(sd.sphere(0, 0, 0, 0.31), 0.032), sd.box(0, 0.33, 0, 0.5, 0.2, 0.5, 0.03)), [-0.37, 0.08, -0.37, 0.37, 0.38, 0.37], 0x5f8fe0, { detail: 34, floor: null }));
  i.add(piece(op.blend(0.02, sd.coil([[0, -0.29, -0.02], [0.05, -0.38, 0], [-0.02, -0.45, 0.02]], 0.035, 0.015), sd.coil([[-0.1, -0.27, 0], [-0.13, -0.36, 0.02], [-0.09, -0.42, 0]], 0.028, 0.012), sd.coil([[0.11, -0.27, 0], [0.16, -0.34, -0.02], [0.13, -0.4, 0]], 0.028, 0.012)), [-0.2, -0.48, -0.08, 0.22, -0.22, 0.08], 0xe58b86, { detail: 48, floor: null }));
  i.position.y = 0.6; g.add(i); return g;
} };
