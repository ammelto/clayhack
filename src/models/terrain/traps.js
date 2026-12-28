export default [
  { sym: ['trap'], tint: true, make({ THREE, sd, op, piece }, { color }) {      // a tinted ring of teeth
    const g = new THREE.Group(), teeth = Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4; return op.move(sd.cone(0, 0, 0, 0.055, 0.008, 0.15), Math.cos(a) * 0.27, 0.05, Math.sin(a) * 0.27); });
    g.add(piece(sd.torus(0, 0.045, 0, 0.27, 0.05), [-0.36, 0, -0.36, 0.36, 0.12, 0.36], color, { detail: 32 }), piece(op.union(...teeth), [-0.36, 0.03, -0.36, 0.36, 0.23, 0.36], 0xf6f0e4, { detail: 38 }), piece(sd.ellipsoid(0, 0.01, 0, 0.23, 0.03, 0.23), [-0.27, 0, -0.27, 0.27, 0.07, 0.27], 0x43364a, { detail: 32 })); return g;
  } },
  { sym: ['S_pit', 'S_spiked_pit', 'S_hole', 'S_trap_door'], make({ THREE, sd, piece }) { const g = new THREE.Group(); g.add(piece(sd.torus(0, 0.03, 0, 0.36, 0.06), [-0.46, -0.02, -0.46, 0.46, 0.12, 0.46], 0xb98d63, { detail: 28 }), piece(sd.ellipsoid(0, 0.0, 0, 0.34, 0.03, 0.34), [-0.38, 0, -0.38, 0.38, 0.06, 0.38], 0x2a2230, { detail: 28 })); return g; } },
  { sym: ['S_web'], make({ THREE, sd, op, piece }) { const g = new THREE.Group(), c = []; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; c.push(sd.capsule([0, 0.05, 0], [Math.cos(a) * 0.44, 0.05, Math.sin(a) * 0.44], 0.02)); } g.add(piece(op.union(...c, sd.torus(0, 0.05, 0, 0.17, 0.018), sd.torus(0, 0.05, 0, 0.33, 0.018)), [-0.48, 0, -0.48, 0.48, 0.09, 0.48], 0xf6f0e4, { detail: 44 })); return g; } },
  // Anything without a model of its own is a plain question mark until someone makes one.
  { sym: ['symbol'], tint: true, make({ THREE, piece, letter }, { color }) { const g = new THREE.Group(), { f, bounds } = letter('?', 0.6, 0.08); const m = piece(f, bounds, color, { detail: 30 }); m.position.x = -(bounds[0] + bounds[3]) / 2; g.add(m); return g; } },
];
