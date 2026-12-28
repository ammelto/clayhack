export default { name: ['sewer rat', 'giant rat'], make: ({ critter, forward, THREE, piece, sd, op }) => {
  const r = critter({ ears: 'round', muzzle: 0.7, tail: 'thin', legs: 0.05, plump: 1.05, seed: 11, colors: { coat: 0x8a7d86, belly: 0xc9b9bd, points: 0xe79aa0, nose: 0xf08a98, eye: 0xc4302b }, white: 0xffd9d4, headSize: 1.55 });
  const teeth = piece(op.union(sd.box(0.2, -0.105, 0.016, 0.012, 0.03, 0.013, 0.008), sd.box(0.2, -0.105, -0.016, 0.012, 0.03, 0.013, 0.008)), [0.17, -0.15, -0.04, 0.23, -0.06, 0.04], 0xfffbe8, { detail: 90, lumps: 0.2, floor: null }); r.head.add(teeth);
  return forward(r.group, 0.82);
} };
