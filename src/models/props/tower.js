// The loose parts of the tower (src/view/tower.js). Sizes are those of the small slabs (view/tablet.js): one is 8 wide and 2.4 deep.
// What stands on the grass is in props/meadow.js.
import { sized } from '../form/prop.js';
const one = sized(1), hung = { hung: true };
export default [
  // A bead on the string that joins one part of the dungeon to another.
  one('spark', (F) => F.put(0xc765c2, F.ball(0, 0, 0, 0.1), { d: 40, shine: 0.7 }), hung),
  // What the paper flag is on that stands by a piece somebody is still working on: a skewer, pushed into the clay, which gave a little round it.
  one('skewer', (F) => F.put(0xc9a06a, F.point([0, -0.05, 0], [0, 1.98, 0], 0.045, { flat: 1, tip: 0.6 }), { d: 40 }), hung),
  // Something the hero saw lying there. Its colour says what kind of thing.
  one('pip', (F) => F.put(0xffffff, F.ball(0, 0.05, 0, 0.075, 0.055, 0.075), { d: 44 }), hung),
];
