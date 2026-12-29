// The loose parts of the tower (src/view/tower.js). Sizes are those of the small slabs (view/tablet.js): one is 8 wide and 2.4 deep.
// What stands on the grass is in props/meadow.js.
export default [
  // A bead on the string that joins one part of the dungeon to another.
  { name: 'spark', make: ({ sd, piece }) => piece(sd.sphere(0, 0, 0, 0.1), [-0.14, -0.14, -0.14, 0.14, 0.14, 0.14], 0xc765c2, { detail: 40, floor: null, material: { shine: 1 } }) },
  // Something the hero saw lying there. Its colour says what kind of thing.
  { name: 'pip', make: ({ sd, piece }) => piece(sd.ellipsoid(0, 0.05, 0, 0.075, 0.055, 0.075), [-0.1, -0.02, -0.1, 0.1, 0.13, 0.1], 0xffffff, { detail: 44, ao: 0.4 }) },
];
