// A ghost's letter in NetHack is a blank space, which is hard to roll out of clay.
export default { name: ['ghost', 'shade'], make({ THREE, sd, op, piece, eye }) {
  const g = new THREE.Group(), hem = Array.from({ length: 7 }, (_, i) => { const a = i / 7 * Math.PI * 2; return sd.capsule([Math.cos(a) * 0.2, 0.3, Math.sin(a) * 0.18], [Math.cos(a) * 0.27, 0.1, Math.sin(a) * 0.24], 0.09, 0.055); });
  g.add(piece(op.blend(0.07, sd.capsule([0, 0.35, 0], [0, 0.72, 0], 0.24, 0.2), ...hem, sd.capsule([-0.2, 0.5, 0.05], [-0.37, 0.56, 0.12], 0.07, 0.05), sd.capsule([0.2, 0.5, 0.05], [0.37, 0.56, 0.12], 0.07, 0.05)), [-0.46, 0, -0.36, 0.46, 0.96, 0.36], 0xf4f1f7, { detail: 32 }));
  for (const s of [-1, 1]) { const e = eye(0.06, { white: 0x2a2230, pupil: 0xf4f1f7, pupilSize: 0.3 }); e.position.set(s * 0.085, 0.72, 0.175); g.add(e); } return g;
} };
