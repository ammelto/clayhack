export default { cls: ['wand'], make({ THREE, sd, op, piece }, { color }) {
  const g = new THREE.Group(), i = new THREE.Group(), star = Array.from({ length: 5 }, (_, k) => { const a = k * Math.PI * 0.4; return sd.capsule([0, 0.08, 0.26], [Math.sin(a) * 0.1, 0.08, 0.26 + Math.cos(a) * 0.1], 0.045, 0.02); });
  i.add(piece(sd.capsule([0, 0.06, -0.3], [0, 0.075, 0.2], 0.033), [-0.07, 0, -0.36, 0.07, 0.14, 0.26], color, { detail: 50 }), piece(op.blend(0.02, ...star), [-0.17, 0, 0.1, 0.17, 0.15, 0.42], 0xf3cd4b, { detail: 52, material: { shine: 1 } })); i.rotation.y = 0.7; g.add(i); return g;
} };
