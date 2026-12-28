export default { name: 'lichen', make({ THREE, sd, op, piece, eye }) {       // a clingy little heap of frills
  const g = new THREE.Group(), frill = (y, r, n, k) => Array.from({ length: n }, (_, i) => { const a = (i + k) / n * Math.PI * 2; return sd.ellipsoid(Math.cos(a) * r, y + 0.02 * (i % 2), Math.sin(a) * r, 0.105, 0.05, 0.105); });
  g.add(piece(op.blend(0.03, sd.ellipsoid(0, 0.1, 0, 0.27, 0.12, 0.27), ...frill(0.07, 0.29, 9, 0)), [-0.45, 0, -0.45, 0.45, 0.27, 0.45], 0x9fc06a, { detail: 34, lumps: 1.6 }));
  g.add(piece(op.blend(0.03, sd.ellipsoid(0, 0.24, 0, 0.19, 0.13, 0.19), ...frill(0.2, 0.19, 7, 0.5)), [-0.34, 0.08, -0.34, 0.34, 0.42, 0.34], 0xd9e6b0, { detail: 36, lumps: 1.6 }));
  g.add(piece(op.blend(0.02, sd.capsule([-0.03, 0.33, -0.04], [-0.12, 0.5, -0.06], 0.026), sd.sphere(-0.125, 0.52, -0.06, 0.05), sd.capsule([0.05, 0.33, -0.05], [0.1, 0.45, -0.1], 0.024), sd.sphere(0.105, 0.47, -0.1, 0.042)), [-0.2, 0.28, -0.17, 0.17, 0.6, 0.02], 0xf2a35e, { detail: 48 }));
  for (const s of [-1, 1]) { const e = eye(0.055, { pupilSize: 0.6 }); e.position.set(s * 0.075, 0.28, 0.185); g.add(e); }
  return g;
} };
