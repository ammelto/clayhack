const LEATHER = 0x6b4a34, STEEL = 0xcfd6e0;
export default [
  { cls: ['armor'], make({ THREE, sd, op, piece }, { color }) {
    const g = new THREE.Group(), body = op.blend(0.05, sd.box(0, 0.24, 0, 0.17, 0.2, 0.09, 0.07), sd.capsule([-0.15, 0.38, 0], [-0.28, 0.27, 0.03], 0.075), sd.capsule([0.15, 0.38, 0], [0.28, 0.27, 0.03], 0.075));
    g.add(piece(op.carve(0.02, body, sd.sphere(0, 0.47, 0, 0.09)), [-0.4, 0, -0.2, 0.4, 0.52, 0.2], color, { detail: 40 }));
    g.add(piece(sd.torus(0, 0.12, 0, 0.145, 0.035), [-0.24, 0.05, -0.24, 0.24, 0.2, 0.24], LEATHER, { detail: 40 })); g.rotation.x = -0.35; const o = new THREE.Group(); o.add(g); return o;
  } },
  { name: ['small shield', 'shield of drain resistance', 'shield of shock resistance', 'elven shield', 'Uruk-hai shield', 'orcish shield', 'large shield', 'dwarvish roundshield', 'shield of reflection'], flat: true, make({ THREE, sd, op, piece }, { color }) {
    const g = new THREE.Group(), studs = Array.from({ length: 6 }, (_, i) => sd.sphere(Math.cos(i * Math.PI / 3) * 0.21, 0.1, Math.sin(i * Math.PI / 3) * 0.21, 0.028));
    g.add(piece(sd.ellipsoid(0, 0.035, 0, 0.31, 0.075, 0.31), [-0.35, 0, -0.35, 0.35, 0.14, 0.35], color, { detail: 38 }), piece(sd.torus(0, 0.045, 0, 0.29, 0.042), [-0.36, 0, -0.36, 0.36, 0.12, 0.36], LEATHER, { detail: 38 }),
      piece(op.union(sd.ellipsoid(0, 0.1, 0, 0.085, 0.07, 0.085), ...studs), [-0.27, 0.05, -0.27, 0.27, 0.2, 0.27], STEEL, { detail: 46, material: { shine: 0.9 } })); return g;
  } },
  { name: ['elven leather helm', 'orcish helm', 'dwarvish iron helm', 'fedora', 'cornuthaum', 'dunce cap', 'dented pot', 'helm of brilliance', 'helmet', 'helm of caution', 'helm of opposite alignment', 'helm of telepathy'], make({ THREE, sd, op, piece }, { color }) {
    const g = new THREE.Group(), dome = op.intersect(sd.ellipsoid(0, 0.1, 0, 0.23, 0.25, 0.23), sd.box(0, 0.2, 0, 0.3, 0.17, 0.3, 0.02));
    g.add(piece(op.blend(0.03, dome, sd.torus(0, 0.075, 0, 0.22, 0.04), sd.sphere(0, 0.36, 0, 0.04)), [-0.28, 0, -0.28, 0.28, 0.42, 0.28], color, { detail: 40, material: { shine: 0.8 } }), piece(sd.capsule([0, 0.05, 0.24], [0, 0.17, 0.225], 0.03), [-0.06, 0, 0.17, 0.06, 0.23, 0.29], STEEL, { detail: 50 })); return g;
  } },
  { name: ['leather gloves', 'gauntlets of fumbling', 'gauntlets of power', 'gauntlets of dexterity'], flat: true, make({ THREE, sd, op, piece }, { color }) {
    const g = new THREE.Group(), glove = (s) => op.blend(0.03, sd.ellipsoid(s * 0.15, 0.07, 0.02, 0.09, 0.06, 0.12), sd.capsule([s * 0.15, 0.07, 0.1], [s * 0.16, 0.06, 0.24], 0.065, 0.05), sd.capsule([s * 0.09, 0.07, 0.03], [s * 0.035, 0.06, 0.13], 0.035), sd.torus(s * 0.15, 0.07, -0.1, 0.055, 0.035));
    g.add(piece(op.union(glove(-1), glove(1)), [-0.29, 0, -0.2, 0.29, 0.16, 0.32], color, { detail: 44 })); return g;
  } },
  { name: ['low boots', 'iron shoes', 'high boots', 'speed boots', 'water walking boots', 'jumping boots', 'elven boots', 'kicking boots', 'fumble boots', 'levitation boots'], make({ THREE, sd, op, piece }, { color }) {
    const g = new THREE.Group(), boot = (s) => op.blend(0.05, sd.capsule([s * 0.13, 0.08, -0.05], [s * 0.13, 0.27, -0.06], 0.082), sd.ellipsoid(s * 0.14, 0.065, 0.07, 0.085, 0.065, 0.14));
    g.add(piece(op.union(boot(-1), boot(1)), [-0.27, 0, -0.18, 0.27, 0.37, 0.25], color, { detail: 42 }), piece(op.union(sd.torus(-0.13, 0.31, -0.06, 0.07, 0.03), sd.torus(0.13, 0.31, -0.06, 0.07, 0.03)), [-0.25, 0.26, -0.18, 0.25, 0.36, 0.06], 0xf6f0e4, { detail: 48 })); return g;
  } },
  { name: ['mummy wrapping', 'elven cloak', 'orcish cloak', 'dwarvish cloak', 'oilskin cloak', 'robe', 'alchemy smock', 'leather cloak', 'cloak of protection', 'cloak of invisibility', 'cloak of magic resistance', 'cloak of displacement'], make({ THREE, sd, op, piece }, { color }) {
    const g = new THREE.Group(), cloth = op.scale(sd.cone(0, 0, 0, 0.32, 0.12, 0.5, 0.05), 1, 1, 0.45);
    g.add(piece(op.folds(cloth, [1, 0, 0], 0.13, 0.035, 3), [-0.36, 0, -0.18, 0.36, 0.54, 0.18], color, { detail: 40 }), piece(sd.sphere(0, 0.44, 0.075, 0.045), [-0.07, 0.37, 0, 0.07, 0.51, 0.14], 0xf3cd4b, { detail: 50, material: { shine: 1 } })); g.rotation.x = -0.2; const o = new THREE.Group(); o.add(g); return o;
  } },
];
