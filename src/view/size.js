// The slabs are miniatures. All of the real world round them, which is the table, the tools, the workshop and whatever a slab is carried with, is that much bigger than they are. Here is the one scale of all of it. No three.js here.
// Two things say how big all of it is. A slab, which is a whole level, is no larger than what one person can lift off a table and carry by themselves: 64 cm long, 19 wide and not quite 2 thick, which is some two and a half kilos of wet clay. And what comes of a short game is small enough to hold in one's
// hands, as large as a plate, while a long one is as wide as a table, as it is put together out of many pieces (plinth.js). Everybody and everything takes its size from that.
// HERO: how high somebody is who takes up one square of a level, in the sizes of the workshop (models/props, room.js), where a hand is about 1.2 long and 1 is 15.4 cm. So they are not quite 8 mm high, and a dragon is as high as a finger is wide. They are that big wherever they are seen, in the dungeon, in the kiln, on the
// finished piece and on the title, and so are the houses, the trees and the things round them. Whatever they are seen with, a pair of tweezers, a paintbrush or a kiln, is always as big as it really is. So nothing is ever another size in one place than in the next.
// MINI: how many times as big everything real is where a square is 1 wide, and REAL: the same where it is 0.1, in the sizes of the small slabs (SQUARE in tablet.js).
export const HERO = 0.05, MINI = 1 / HERO, REAL = 0.1 * MINI;
// How big creatures are, by what NetHack says of them (msize): tiny, small, medium as a hero is, large, huge, and gigantic. Models are all made to about one square, so this goes on top of that, wherever one of them is seen.
const SIZES = [0.72, 0.85, 1, 1.18, 1.35, 1.5, 1.5, 1.7];
export const bigOf = (size) => SIZES[size] ?? 1;
