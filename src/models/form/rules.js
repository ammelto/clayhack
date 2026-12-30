// How a thing is made depends on how late in the game it belongs (models/late.js), 0 to 1: early things are broad and low, their weight at the bottom and long finger
// strokes over them; late ones are slim and put together from more pieces. It is one scale, so what lies between is between in everything.
// These are the pilot's numbers. The late one of a pair is the measure: an early one is so many times as wide, or as thick in the limbs. The rest is in squares.
const mix = (a, b, t) => a + (b - a) * t;
export const LEAST = 0.035;             // a fingertip: nothing that has to be seen is smaller
export const RUB = 0.018, MELT = 0.036;             // how far a seam is rubbed: between bits of one piece, and between two pieces
export const rules = (late) => ({
  wide: mix(1.22, 1, late), limb: mix(1.35, 1, late),
  stroke: mix(0.03, 0.022, late), depth: mix(0.58, 0.45, late),             // how wide a finger's stroke is (half of it), and how deep for that width
  thumb: mix(0.052, 0.04, late),             // half as wide as a thumb press
});
