// The loose parts of the map that are not carved from the block (src/view/tower.js, bodies/block.js). Sizes are the map's own:
// a level is at most 8 wide and 2 deep. What stands on the grass is in props/meadow.js.
export default [
  // A level the hero went past: dough that nobody has made anything of, with a thumb pushed into it.
  { name: 'lump', make: ({ sd, op, piece }) => piece(op.carve(0.1, op.blend(0.25, sd.ellipsoid(0, 0, 0, 0.85, 0.27, 0.5), sd.ellipsoid(0.7, -0.03, 0.12, 0.5, 0.2, 0.36), sd.ellipsoid(-0.68, 0.02, -0.12, 0.46, 0.23, 0.4)), sd.ellipsoid(-0.15, 0.33, 0.1, 0.24, 0.2, 0.18), sd.ellipsoid(0.55, 0.26, 0.05, 0.19, 0.16, 0.15)), [-1.3, -0.45, -0.7, 1.35, 0.45, 0.7], 0xffffff, { detail: 26, floor: null, dents: 1, lumps: 1.4 }) },
  // A bead on the string that stands for a portal.
  { name: 'spark', make: ({ sd, piece }) => piece(sd.sphere(0, 0, 0, 0.1), [-0.14, -0.14, -0.14, 0.14, 0.14, 0.14], 0xc765c2, { detail: 40, floor: null, material: { shine: 1 } }) },
  // From a floor up to the hole in its ceiling, 1.2 above it.
  { name: 'ladder', make({ THREE, sd, op, piece }) { const g = new THREE.Group(), rungs = Array.from({ length: 6 }, (_, i) => sd.capsule([-0.09, 0.1 + i * 0.19, 0], [0.09, 0.11 + i * 0.19, 0], 0.02)); g.add(piece(op.blend(0.015, sd.capsule([-0.1, -0.1, 0], [-0.09, 1.25, 0], 0.026), sd.capsule([0.1, -0.1, 0], [0.09, 1.25, 0], 0.026), ...rungs), [-0.16, -0.14, -0.05, 0.16, 1.3, 0.05], 0xd9a05c, { detail: 44, floor: null })); return g; } },
  // Something the hero saw lying there. Its colour says what kind of thing.
  { name: 'pip', make: ({ sd, piece }) => piece(sd.ellipsoid(0, 0.05, 0, 0.075, 0.055, 0.075), [-0.1, -0.02, -0.1, 0.1, 0.13, 0.1], 0xffffff, { detail: 44, ao: 0.4 }) },
];
