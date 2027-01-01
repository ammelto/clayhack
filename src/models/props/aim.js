// The arrows round the hero while the game wants to know which way (view/ways.js). One lies flat and points up the map, with its middle at 0, and is as fat as a thumb, with room for the letter of its key.
// Units: 4 to a square.
import { sized } from '../form/prop.js';
const one = sized(4); export const SHAPE = [[0, -1.3], [0.86, 0.12], [0.44, 0.12], [0.4, 1], [-0.4, 1], [-0.44, 0.12], [-0.86, 0.12]];      // a sharp head: a square one that is turned halfway looks like a box
const arrow = (name, colour) => one(name, (F) => F.put(colour, F.flat(SHAPE, { y: 0.17, t: 0.17, rim: 0.09, bevel: 0.16, soft: 0.07 }), { d: 24, shine: 0.2 }));

export default [arrow('aim-arrow', 0xe8743a), arrow('aim-arrow-picked', 0xffdc55)];
