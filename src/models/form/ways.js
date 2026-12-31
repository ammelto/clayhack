// How each sculptor lays a floor or builds a wall. All thirteen have the same tiles and blocks (floor.js, wall.js), and none of those is made anew for anybody: a hand only bends the lines that a
// form is divided by and the patterns in it, cuts them in its own way, and rounds the edges as it does. So what is new here is new for every floor and wall there is, and whatever is added later has it too.
//
//   flag~swirled      the name of a form, and whose hand it is from (`finish` in models/props/hands.js). Without one it is as the form itself has it.
//
// A hand has any of these, and what it lacks is as it was:
//   bend(x, z, v, much) => [x, z, wide]    where a line is looked for: this is what makes it curl, or go in waves. v: which copy of the tile it is. much: how far to go, less where stones are small. wide: how much closer lines lie there
//   true                       its lines are straight, and all alike: nothing in them is left to luck
//   cut(t)                     how deep a joint is, 0 to 1, from its edge, where t is 0, to its middle, where it is 1
//   face(t)                    the same on the face of a wall, if it is another
//   wide, deep                 how much wider and deeper it is
//   rim(u, k)                  how far the edge of a tile has gone in, in squares, u along it. k: which side it is, 0 to 3
//   round, soft                how much rounder the corners of a tile are, seen from above, and the edge of its top, in squares
//   trace(x, z, v)             the same as `bend`, for a pattern (models/bodies/marks.js), if that is to go another way than the joints
//   off(a, b)                  how far a place is from the corner of a tile, which is the shape of what lies in there
//   blur, mix                  how much softer the edge of another clay is that was worked in, and how much there is of its colour
//   fine                       how much finer it has to be made for that to be seen
const { PI, abs, cos, exp, floor, sin } = Math, TAU = 2 * PI;
const luck = (a, b = 0) => { const n = sin(a * 127.1 + b * 311.7) * 43758.5453; return n - floor(n); }, zig = (t) => 4 * abs(t - floor(t + 0.5)) - 1;
// Everything around a place is turned, and the more so the nearer it is: a line that goes by there is wound up. It lies closer there, so what is cut along it has to be so much wider to look the same.
const whirl = ([x, z, s], [cx, cz, turn, size], much) => { const a = x - cx, b = z - cz, k = (a * a + b * b) / (size * size), q = turn * much * exp(-k), c = cos(q), n = sin(q); return [cx + a * c - b * n, cz + b * c + a * n, s * Math.hypot(1, 1.7 * k * q)]; };
const EDDIES = [[[0.07, 0.05, 2.5, 0.23], [-0.3, -0.27, -1.7, 0.17]], [[-0.13, 0.08, 2.6, 0.23], [0.29, -0.24, -1.7, 0.17]], [[0.1, -0.08, -2.6, 0.24], [-0.27, 0.28, 1.7, 0.17]]];

// How far a place is from a corner, a to one side and b to the other, where p is 2. With 1 what is as far as that is a straight line across the corner, with more it is squarer, and with less it goes in. All of them cover as much.
const sized = (p, k) => (a, b) => (a ** p + b ** p) ** (1 / p) / k;
const ease = (t) => t * t * (3 - 2 * t), up = (a, b, t) => ease(Math.max(0, Math.min(1, (t - a) / (b - a)))), slant = (t) => { const f = t - floor(t); return (f < 0.72 ? f / 0.72 : (1 - f) / 0.28) - 0.5; };

export const WAYS = {
  // One finger that never left the clay: whatever line it draws, it winds up on the way, and it goes round a corner and not into it.
  swirled: { bend: (x, z, v, much) => EDDIES[v % 3].reduce((p, e) => whirl(p, e, much), [x, z, 1]), trace: (x, z) => whirl([x, z, 1], [0, 0, 0.5, 0.42], 1), off: (a, b) => Math.hypot(a, b) * (1 + 0.12 * sin(4 * Math.atan2(b, a))), cut: ease, wide: 0.8, deep: 0.7, rim: (u, k) => 0.009 * (1 - cos(u * TAU * 1.5 + k * 2)), round: 0.075, soft: 0.02, blur: 2, mix: 0.85, fine: 1.35 },
  // Ruled, and then drawn once with the edge of a brush.
  brushed: { true: true, cut: (t) => t, wide: 0.66, deep: 0.8, off: sized(1.15, 1.176), round: -0.015, blur: 0.8 },
  // Struck with a blade, one blow after the other: no two in the same direction, and pieces of the edge went with them.
  hacked: { bend: (x, z, v, much) => [x + much * 0.05 * zig(z / 0.44 + v * 0.3), z + much * 0.05 * zig(x / 0.47 + v * 0.45), 1], cut: (t) => t, wide: 0.9, rim: (u, k) => { const i = floor(u * 3 + 0.5), a = luck(i, k + 3); return a > 0.5 ? 0 : 0.034 * Math.max(0, 1 - abs(u * 3 - i) / 0.4); }, off: sized(1.3, 1.122), fine: 1.15 },
  // Pushed together with a thumb, a press at a time.
  thumbed: { bend: (x, z, v, much) => [x + much * 0.022 * sin(z * 13 + v * 2), z + much * 0.022 * sin(x * 12 + v), 1], cut: (t) => Math.sqrt(t) * t, wide: 1.4, deep: 0.75, rim: (u) => 0.02 * cos(u * PI * 4) ** 2, round: 0.05, soft: 0.02, blur: 1.5, fine: 1.1 },
  // A comb that sways as it goes: waves, one like the other.
  combed: { true: true, bend: (x, z, v, much) => [x + much * 0.05 * sin(z * TAU * 1.5), z + much * 0.05 * sin(x * TAU * 1.5), 1], cut: ease, wide: 0.8, deep: 0.8, rim: (u) => 0.01 * (1 + sin(u * TAU * 1.5)), round: 0.03, fine: 1.35 },
  // Rubbed with a spoon until nothing was left that a hand could catch on: one long sweep, and no edge anywhere.
  burnished: { bend: (x, z, v, much) => [x + much * 0.05 * sin(z * PI * 1.6 + v), z + much * 0.05 * sin(x * PI * 1.6 + v * 2), 1], cut: ease, wide: 1.2, deep: 0.6, round: 0.09, soft: 0.04, blur: 2 },
  // A fork, pulled along: two furrows, and a ridge between them.
  scored: { true: true, cut: (t) => up(0, 0.5, t) * (1 - 0.55 * up(0.6, 1, t)), face: ease, wide: 1.3, deep: 0.62, rim: (u) => 0.007 * (1 + zig(u * 4)), off: sized(1.6, 1.052), fine: 1.25 },
  // Built of coils, and one more was laid in every joint.
  coiled: { bend: (x, z, v, much) => [x + much * 0.022 * sin(z * 7 + v * 2), z + much * 0.022 * sin(x * 7 + v), 1], cut: (t) => up(0, 0.45, t) * (1 - 0.6 * up(0.5, 0.95, t)), face: (t) => t * t, wide: 1.4, deep: 0.65, round: 0.05, soft: 0.015, blur: 1.2, fine: 1.2 },
  // Fingers dragged across it in an arc, as far as an arm goes.
  dragged: { bend: (x, z, v, much) => [x + much * [0.3, -0.3, 0.24][v % 3] * (z * z - 0.08), z + much * [-0.26, 0.3, 0.3][v % 3] * (x * x - 0.08), 1], cut: (t) => Math.sqrt(t) * t, wide: 1.3, deep: 0.85, rim: (u, k) => 0.011 * (1 + sin(u * 6 + k * 1.7)), round: 0.035, soft: 0.01, blur: 1.4 },
  // Gone over with a wet sponge: all of it has run a little.
  sponged: { bend: (x, z, v, much) => [x + much * 0.018 * (sin(z * 9 + v) + sin(z * 17 + x * 5)), z + much * 0.018 * (sin(x * 10 + v * 2) + sin(x * 16 + z * 6)), 1], cut: ease, wide: 1.35, deep: 0.6, round: 0.065, soft: 0.04, blur: 2.4, mix: 0.8 },
  // Beaten flat with a paddle against a board: square, with a flat bed to every joint.
  paddled: { true: true, cut: (t) => up(0, 0.45, t), face: ease, wide: 0.85, deep: 0.7, off: sized(5, 0.909), round: -0.025, soft: -0.015, blur: 0.8 },
  // Nipped together between finger and thumb, like the edge of a pie.
  pinched: { bend: (x, z, v, much) => [x + much * 0.02 * sin(z * TAU * 3), z + much * 0.02 * sin(x * TAU * 3), 1], cut: (t) => t * t, wide: 0.95, deep: 0.9, rim: (u) => 0.013 * abs(sin(u * PI * 5)), off: (a, b) => Math.hypot(a, b) * (1 + 0.022 * cos(8 * Math.atan2(b, a))), round: 0.02, fine: 1.25 },
  // Slanting cuts, one after the other, all the same way: what a feather looks like from its side.
  fletched: { true: true, bend: (x, z, v, much) => [x + much * 0.045 * slant(z * 3), z + much * 0.045 * slant(x * 3), 1], cut: (t) => t, wide: 0.8, deep: 0.85, rim: (u) => 0.01 * (0.5 + slant(u * 3)), off: sized(1.4, 1.094), fine: 1.2 },
};
export const nameOf = (form) => form.split('~')[0], handIn = (form) => form.split('~')[1] || '';
export const by = (form, hand) => (WAYS[hand] ? `${nameOf(form)}~${hand}` : nameOf(form));
const SAME = (x, z) => [x, z, 1];
export const wayOf = (form) => { const w = WAYS[handIn(form)]; return { bend: SAME, true: false, cut: (t) => t * t, wide: 1, deep: 1, rim: null, face: w?.cut || ((t) => t * t), round: 0, soft: 0, trace: null, off: Math.hypot, blur: 1, mix: 1, fine: 1, ...w, own: !w }; };
