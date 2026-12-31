// What stands in the way when the clay is dug open is not taken away: it is clay too. It gets soft, is pushed along the way the hero is going, rolls before them as a lump, and is pressed and smeared into the clay where there is some left,
// until it is a part of it. If they dig on into that place too, it is pushed on. This says where to and how, twelve poses a second. crew.js shows it. Plain numbers only.
const { PI, abs, hypot, max, min, round, sqrt } = Math;
export const SPEED = 0.42, FIRM = 0.9, FAR = 4.5;      // how far it goes at each pose, and how far it is pushed at the least and at the most, in squares
const SQUEEZED = [{ way: 0, raw: 0.5, tall: 0.86, wide: 1.04, hold: 1 }, { way: 0.04, raw: 0.88, tall: 0.9, wide: 1, hold: 0.7 }];
const SMEARED = [[0.74, 1.08, 0.3], [0.5, 1.22, 0.55], [0.32, 1.36, 0.78], [0.18, 1.5, 0.94], [0.09, 1.6, 1], [0.03, 1.66, 1]];      // [tall, wide, how much of it is of the colour of the clay round it]
// Each time it is pushed on some of it stays behind in the clay, so it gets smaller, and more and more like the clay. After so many times there is no more to push.
export const LEAVES = 0.85, PUSHES = 5;
export const PRESSED = SQUEEZED.length, RUBS = SMEARED.length;
export const rolls = (far) => max(2, min(12, round(far / SPEED))), poses = (far) => PRESSED + rolls(far) + RUBS;
const still = { twist: 0, run: 0, up: 0, lit: 0 };
// How it is at pose n of a way so far: { way: how much of it is behind it, 0 to 1, form: what the clay is like (grip.js), rub: how much of its seam has been rubbed away, or null while it is still on its way }. Null: there is nothing left of it but clay.
// pushes: how often it had been pushed on before that.
export function ploughed(n, far, pushes = 0) { const is = pose(n, far); if (is?.form && pushes) { const left = LEAVES ** pushes, { form } = is; form.tall *= left; form.wide *= left; form.into = min(1, form.into + pushes * 0.16); } return is; }
function pose(n, far) {
  if (n < 0) return { way: 0, form: null, rub: null }; const many = rolls(far); if (n >= poses(far)) return null;
  if (n < PRESSED) { const { way, ...form } = SQUEEZED[n]; return { way, form: { ...still, ...form, turn: 0, into: 0 }, rub: null }; }
  if (n < PRESSED + many) { const k = n - PRESSED + 1, last = SQUEEZED.at(-1).way, way = last + (1 - last) * (k / many); return { way, form: { ...still, raw: 1, tall: k % 2 ? 0.94 : 1, wide: k % 2 ? 1.04 : 1, hold: k % 2 ? 0.5 : 0.15, turn: k * 0.9, into: 0.25 * (k / many) }, rub: null }; }      // it takes some of the clay it rolls over with it
  const k = n - PRESSED - many, [tall, wide, into] = SMEARED[k]; return { way: 1, form: { ...still, raw: 1, tall, wide, hold: k < 2 ? 0.4 : 0, turn: k * 1.4, into: max(0.25, into) }, rub: (k + 1) / RUBS };
}
// How far a lump has turned that has rolled so far of its way: just as far as it went over the clay, and at the end it lies flat again. r: how thick it is, from: how far it had turned before.
export const turnedBy = (way, far, r, from = 0) => way * (PI * max(Math.floor(from / PI + 1e-6) + 1, round((from + far / max(0.05, r)) / PI)) - from);
// How high its middle is over the clay then: it is wider than it is high. high: half of that, wide: half of how wide.
export const heldAt = (angle, high, wide) => sqrt((high * Math.cos(angle)) ** 2 + (wide * Math.sin(angle)) ** 2);
// Where it is pushed: the way the hero is going, or as nearly that way as there is clay. heading: [x, z]. free(x, z): how good a place is: 0 or more, the less the better, or Infinity if there is no clay. Null if there is none near by.
export function aheadOf({ x, z }, [hx, hz], free) {
  let best = null, least = Infinity; const a0 = Math.atan2(hz, hx); for (let far = FIRM; far <= FAR + 1e-6; far += 0.3) for (let i = -8; i < 8; i++) { const off = (i * PI) / 8, cost = far + 1.3 * abs(off); if (cost >= least) continue; const X = x + far * Math.cos(a0 + off), Z = z + far * Math.sin(a0 + off), c = cost + free(X, Z); if (c < least) { least = c; best = { x: X, z: Z, far: hypot(X - x, Z - z) }; } } return best;
}
