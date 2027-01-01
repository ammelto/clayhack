// The one scale of everything, in every scene. See agents 41.03 before changing any size. No three.js here.
// HERO: how high somebody is who takes up one square, in the sizes of the workshop, where 1 is 15.4 cm. MINI: how many times as big everything real is where a square is 1 wide. REAL: the same where it is 0.1 (SQUARE in tablet.js).
export const HERO = 0.05, MINI = 1 / HERO, REAL = 0.1 * MINI;
// By NetHack's msize. Models are all made to about one square, so this goes on top of that.
const SIZES = [0.72, 0.85, 1, 1.18, 1.35, 1.5, 1.5, 1.7];
export const bigOf = (size) => SIZES[size] ?? 1;
