// The slabs are miniatures. All of the real world round them, which is the table, the tools, the workshop and whatever a slab is carried with, is that much bigger than they are: a slab is two hands and a half wide, and one person
// carries it. Everything that is made in the sizes of the workshop (models/props, room.js), where a hand is about 1.2 long, is REAL times as big in the sizes of the small slabs (tablet.js). No three.js here.
export const REAL = 2.5;
// A square of a level is 25 times smaller than the sizes of the workshop, so whoever lives there is about 0.04 high: six millimetres, if a hand is as long as a hand. That is how big they are wherever they are seen, in the dungeon, in the kiln, on the finished
// piece and on the title, and whatever they are seen with, a pair of tweezers, a paintbrush or a kiln, is always as big as it really is. So nothing is ever another size in one place than in the next. HERO: how high they are. MINI: how many times as big everything real is where a hero is 1 high.
export const HERO = 0.04, MINI = 1 / HERO;
