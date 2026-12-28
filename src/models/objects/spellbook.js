export default { cls: ['spellbook'], make({ THREE, sd, piece }, { color }) {
  const g = new THREE.Group(), i = new THREE.Group();
  i.add(piece(sd.box(0, 0.09, 0, 0.2, 0.09, 0.26, 0.035), [-0.24, 0, -0.3, 0.24, 0.2, 0.3], color, { detail: 38 }), piece(sd.box(0.03, 0.09, 0, 0.19, 0.055, 0.235, 0.02), [-0.2, 0.02, -0.26, 0.24, 0.16, 0.26], 0xf4e6c4, { detail: 38 }), piece(sd.ellipsoid(0, 0.18, 0, 0.08, 0.025, 0.08), [-0.1, 0.14, -0.1, 0.1, 0.22, 0.1], 0xf3cd4b, { detail: 54 })); i.rotation.y = 0.5; g.add(i); return g;
} };
