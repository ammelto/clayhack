// The parts of the dough tower that are not maps (src/view/tower.js, bodies/relief.js). Sizes are the tower's own: a level is
// at most 8 wide and 2 deep.
const GRASS = 0x7fbf4d, STONE = 0xb5a7a0;
export default [
  // A level the hero went past: dough that nobody has made anything of, with a thumb pushed into it.
  { name: 'lump', make: ({ sd, op, piece }) => piece(op.carve(0.1, op.blend(0.25, sd.ellipsoid(0, 0, 0, 0.85, 0.27, 0.5), sd.ellipsoid(0.7, -0.03, 0.12, 0.5, 0.2, 0.36), sd.ellipsoid(-0.68, 0.02, -0.12, 0.46, 0.23, 0.4)), sd.ellipsoid(-0.15, 0.33, 0.1, 0.24, 0.2, 0.18), sd.ellipsoid(0.55, 0.26, 0.05, 0.19, 0.16, 0.15)), [-1.3, -0.45, -0.7, 1.35, 0.45, 0.7], 0xffffff, { detail: 26, floor: null, dents: 1, lumps: 1.4 }) },
  // A bead on the string that stands for a portal.
  { name: 'spark', make: ({ sd, piece }) => piece(sd.sphere(0, 0, 0, 0.1), [-0.14, -0.14, -0.14, 0.14, 0.14, 0.14], 0xc765c2, { detail: 40, floor: null, material: { shine: 1 } }) },
  // The world above: a pat of green, and the way in.
  { name: 'meadow', make({ THREE, sd, op, piece }) {
    const g = new THREE.Group(), pat = op.blend(0.35, sd.ellipsoid(0, 0, 0, 1.7, 0.2, 1.0), sd.ellipsoid(-1.4, 0, 0.2, 1.0, 0.19, 0.75), sd.ellipsoid(1.4, 0.02, -0.15, 1.2, 0.21, 0.8), sd.ellipsoid(1.6, 0.16, -0.3, 0.5, 0.22, 0.36));
    g.add(piece(pat, [-2.6, -0.35, -1.15, 2.75, 0.5, 1.15], GRASS, { detail: 18, floor: null, dents: 1, lumps: 1.3 }));
    g.add(piece(op.carve(0.04, op.blend(0.08, sd.box(0, 0.34, 0, 0.33, 0.26, 0.25, 0.1), sd.ellipsoid(0, 0.6, 0, 0.44, 0.16, 0.34)), sd.ellipsoid(0, 0.28, 0.3, 0.17, 0.26, 0.24)), [-0.5, 0, -0.4, 0.5, 0.82, 0.4], STONE, { detail: 30, floor: null, lumps: 1.2 }));
    for (const [x, z, s] of [[-1.8, 0.2, 1.1], [-1.0, -0.45, 0.9], [1.05, 0.4, 0.95], [2.1, 0.05, 1.2]]) { g.add(piece(sd.capsule([x, 0.05, z], [x + 0.03, 0.42 * s, z], 0.055), [x - 0.1, -0.05, z - 0.1, x + 0.14, 0.6, z + 0.1], 0xb4733a, { detail: 40, floor: null })); g.add(piece(op.blend(0.06, sd.sphere(x + 0.02, 0.56 * s, z, 0.21 * s), sd.sphere(x + 0.15 * s, 0.47 * s, z + 0.05, 0.13 * s)), [x - 0.3, 0.2, z - 0.3, x + 0.4, 1.0, z + 0.3], 0x4fa050, { detail: 28, floor: null, lumps: 1.3 })); }
    return g;
  } },
  // Something the hero saw lying there. Its colour says what kind of thing.
  { name: 'pip', make: ({ sd, piece }) => piece(sd.ellipsoid(0, 0.05, 0, 0.075, 0.055, 0.075), [-0.1, -0.02, -0.1, 0.1, 0.13, 0.1], 0xffffff, { detail: 44, ao: 0.4 }) },
];
