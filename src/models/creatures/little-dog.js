export default { name: ['little dog', 'dog', 'large dog'], make: ({ critter, forward, piece, sd }) => {
  const d = critter({ ears: 'floppy', muzzle: 0.4, tail: 'stub', legs: 0.4, plump: 1.15, seed: 5, colors: { coat: 0xf4ead8, belly: 0xffffff, points: 0x9a6238, nose: 0x2a1d1a, eye: 0x1a1412 } });
  d.head.add(piece(sd.ellipsoid(-0.01, 0.07, 0.075, 0.105, 0.075, 0.07), [-0.14, -0.02, -0.01, 0.12, 0.17, 0.16], 0x9a6238, { detail: 70, floor: null }));       // a patch over one eye
  d.group.add(piece(sd.ellipsoid(-0.16, 0.44, 0.02, 0.15, 0.07, 0.13), [-0.33, 0.35, -0.13, 0.02, 0.53, 0.17], 0x9a6238, { detail: 48 }), piece(sd.torus(0, 0, 0, 0.088, 0.024), [-0.13, -0.04, -0.13, 0.13, 0.04, 0.13], 0xd1483f, { detail: 60, floor: null }));
  const collar = d.group.children.at(-1); collar.position.set(0.35, 0.51, 0); collar.rotation.z = -0.75;
  return forward(d.group, 0.85);
} };
