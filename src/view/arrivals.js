// Who comes into the clay class in the morning, when, and what they do there: all that is ever seen of them is a shadow on the wall (shadows.js), as somebody walks past the window, stops, ties an apron, has a
// sip of hot coffee, says hello, or gets a better hold of a bag of clay. They are getting ready for the day, and leave yesterday's work alone. No three.js here.
//
// Sizes of a body are in heights of it. A figure is drawn from the side, walking towards +x: [x, y] of its joints. Its feet stay where they come down, and its arms and legs are as long as they are.
export const LIMBS = { thigh: 0.245, shin: 0.245, upper: 0.17, fore: 0.16 }, MUG = { r: 0.036, up: 0.04 };      // MUG: how wide a mug is from its middle, and how far its rim is above that
const { PI, sin, cos, max, min, hypot, sqrt, floor, abs } = Math, HIP = 0.524, STEP = 0.36, SPEED = 0.38, cl = (v) => max(0, min(1, v)), ease = (k) => k * k * (3 - 2 * k), mix = (a, b, k) => a + (b - a) * k;      // STEP: how long one is. SPEED: how many heights somebody walks in a second

// The class. tall: how high they are. hair: what shows of their head from the side. wears: what hangs from their shoulders or waist. has: what they come with. broad: how stout they are.
export const CLASS = [
  { tall: 10.4, hair: 'beanie', wears: 'coat', has: 'backpack', broad: 1 },
  { tall: 9.2, hair: 'bun', wears: 'skirt', has: 'tote', broad: 0.92 },
  { tall: 9.9, hair: 'curls', wears: 'apron', has: 'mug', broad: 1.08 },
  { tall: 9.6, hair: 'tail', wears: 'shirt', has: 'clay', broad: 0.95 },
  { tall: 10.7, hair: 'short', wears: 'apron', has: null, broad: 1.16 },
  { tall: 9, hair: 'brim', wears: 'coat', has: 'tote', broad: 1.05 },
];
// When each is there, from which side they came (1: towards the right), where they stop, what they do there and for how long, and which way they go then. It is a quiet morning: nobody hurries, and half of the time
// there is only the sun on the wall. Two friends come first, say hello and walk on together; everybody else has the place to themselves. They stop to the right of the rack, where the wall is bare.
const FIRST = 0.7, EVERY = 88, EDGE = 24;      // when the first one comes, after how long it starts again, and how far from the middle nobody can be seen any more
export const CAST = 1.5;      // how much bigger than themselves their shadows are, as the light comes from close behind them: so they show above and beside what stands on the rack
export const DAY = [
  { who: 0, at: 5.6, side: 1, stops: [[7.4, 'greet', 3.2]], on: 1 }, { who: 1, at: 5.3, side: -1, stops: [[12, 'greet', 3.8]], on: 1 },
  { who: 2, at: 22.5, side: 1, stops: [[9.8, 'sip', 6.4]], on: 1 }, { who: 3, at: 47, side: 1, stops: [[8.6, 'heave', 1.9]], on: 1 },
  { who: 5, at: 62, side: 1, stops: [[10.1, 'look', 3.8]], on: 1 }, { who: 4, at: 76, side: -1, stops: [[10.1, 'tie', 4.2]], on: 1 },
];
// The less wide the picture, the less of the wall beside the rack is to be seen. So they stop further to the left, and in a tall picture in the middle, where they show above the rack. narrow: from 0, as wide as 16:10 or
// more, to 1, a square or a tall one. At 4:3 it is as much as brings a mug, or the second of two friends, back into the picture.
export const narrowOf = (aspect) => cl((1.6 - aspect) / 0.6) ** 1.5;
const place = (x, tall) => mix(x, (x - 9.7) * 1.6, tall), paceOf = (who) => SPEED * CLASS[who].tall * CAST;
const lead = ({ who, side, stops }, tall) => abs(place(stops[0][0], tall) + side * EDGE) / paceOf(who);      // how long they walk until they are there

// Where somebody is t seconds after they set out: { x, way, gone (how far they have walked, in heights), act, k (0 to 1 through it) }, or null when they are out of sight.
export function along(trip, t, narrow = 0) {
  if (t < 0) return null; const { tall } = CLASS[trip.who], pace = paceOf(trip.who); let x = -trip.side * EDGE, way = trip.side, gone = 0;
  for (const [to, act, long] of [...trip.stops.map(([x, ...what]) => [place(x, narrow), ...what]), [(trip.on > 0 ? trip.side : -trip.side) * EDGE, null, 0]]) {
    way = Math.sign(to - x) || way; const far = abs(to - x), walk = far / pace; if (t < walk) return { x: x + way * pace * t, way, gone: gone + (pace * t) / tall / CAST, near: min(1, t * 3, (walk - t) * 3), act: null, k: 0 };
    t -= walk; x = to; gone += far / tall / CAST; if (t < long) return { x, way, gone, near: 0, act, k: t / long }; t -= long;
  } return null;
}
// Everybody who can be seen t seconds after somebody began to look: [{ trip, who, x, way, gone, near, act, k }].
export function arrivals(t, narrow = 0) { t -= FIRST; if (t < 0) return []; const u = t % EVERY; return DAY.flatMap((trip, i) => { const s = along(trip, u - trip.at + lead(trip, narrow), narrow); return s ? [{ trip: i, who: trip.who, ...s }] : []; }); }
export const STILL = 7.9;      // a moment to stop at for whoever wants nothing to move: two of them say hello

// Two bones of lengths a and b from p towards q: where the joint between them is, and where they end. side: which way it bends.
export function bend(p, q, a, b, side) {
  let dx = q[0] - p[0], dy = q[1] - p[1], d = hypot(dx, dy) || 1e-6; const most = (a + b) * 0.998, least = abs(a - b) + 0.02; if (d > most || d < least) { const k = max(least, min(most, d)) / d; dx *= k; dy *= k; d *= k; } const x = (a * a - b * b + d * d) / (2 * d), h = sqrt(max(0, a * a - x * x)) * side; return [[p[0] + (dx * x - dy * h) / d, p[1] + (dy * x + dx * h) / d], [p[0] + dx, p[1] + dy]];
}
// How a body is held: { hip, neck, head, lean, legs: [{ hip, knee, ankle, toe }], arms: [{ shoulder, elbow, hand }], nod: how their head is tilted, held: where the thing they carry is, or null, tip: how far it is
// tilted towards them }. What is in somebody's hands says where the hands are, and not the other way round, so they never let go of it.
export function figure({ who, gone, near, act, k }) {
  const { has } = CLASS[who], out = { legs: [], arms: [], held: null, tip: 0 }, on = act ? ease(cl(k * 5)) * ease(cl((1 - k) * 5)) : 0, sip = act === 'sip' ? ease(cl(k * 5 - 0.7)) * ease(cl(2.9 - k * 5)) + 0.9 * ease(cl(k * 5 - 3)) * ease(cl(5 - k * 5)) : 0, heave = act === 'heave' ? sin(PI * cl(k * 1.5 - 0.25)) : 0, half = STEP / 2;
  // Each foot stands for one step and swings for the next. Whoever slows down puts their feet together.
  const feet = [0, 1].map((s) => { const u = (((gone / STEP + s) % 2) + 2) % 2; if (u < 1) return [(half - STEP * u) * near, 0, 0]; const v = u - 1, w = ease(v); return [(-half + STEP * w) * near, 0.055 * sin(PI * v) * near, (0.5 - v) * 0.9 * near]; }), sway = cos((gone / STEP) * 2 * PI);
  const hip = (out.hip = [0, HIP + 0.01 * (1 - sway) * near - 0.036 * near - 0.03 * heave]), lean = (out.lean = 0.035 * near - (has === 'clay' ? 0.07 : 0) - 0.08 * heave + (has === 'backpack' ? 0.05 : 0) - 0.03 * sip), up = [sin(lean), cos(lean)], from = (y, x = 0) => [hip[0] + up[0] * y + up[1] * x, hip[1] + up[1] * y - up[0] * x];
  out.neck = from(0.345); const nod = lean * 0.4 - 0.16 * sip + (act === 'tie' ? 0.3 * on : 0) + (act === 'greet' ? 0.1 * on * sin(k * 4 * PI) : 0) - (act === 'look' ? 0.14 * on : 0); out.nod = nod; out.head = [out.neck[0] + 0.082 * sin(nod) + 0.012, out.neck[1] + 0.082 * cos(nod)];
  for (const [x, y, tip] of feet) { const ankle = [x - 0.02, y + 0.04 + max(0, tip) * 0.04], [knee, end] = bend(hip, ankle, LIMBS.thigh, LIMBS.shin, 1); out.legs.push({ hip, knee, ankle: end, toe: [end[0] + 0.085 * cos(tip), max(0.012, end[1] - 0.025 - 0.085 * sin(tip))] }); }
  // Where the hands go. While they walk the arms swing against the legs, unless there is something in them.
  const shoulder = from(0.315), low = (s) => { const w = 0.32 * near * sin((gone / STEP + s) * PI + PI / 2) + 0.06; return [shoulder[0] + 0.31 * sin(w), shoulder[1] - 0.31 * cos(w)]; }, beat = sin(k * 8 * PI), at = [low(1), low(0)];
  if (has === 'clay') { at[0] = [shoulder[0] + 0.2, shoulder[1] - 0.2]; at[1] = [shoulder[0] + 0.21, shoulder[1] - 0.19]; } if (has === 'tote') at[1] = [shoulder[0] + 0.09, shoulder[1] - 0.09];
  const go = (i, to, m = on) => { at[i] = [mix(at[i][0], to[0], m), mix(at[i][1], to[1], m)]; }, { head } = out;
  if (act === 'greet') go(0, [shoulder[0] + 0.075 + 0.035 * beat, shoulder[1] + 0.225]);
  if (act === 'tie') { go(0, [hip[0] - 0.105 + 0.02 * beat, hip[1] + 0.075]); go(1, [hip[0] - 0.1 - 0.02 * beat, hip[1] + 0.1]); } if (act === 'look') { go(0, from(0.04, -0.1)); go(1, from(0.03, -0.1)); }
  // A mug is held in both hands, to keep them warm. To drink, its rim goes to their lips.
  if (has === 'mug') { const tip = (out.tip = 0.62 * sip), lips = [head[0] + 0.062 * cos(nod) - 0.03 * sin(nod), head[1] - 0.03 * cos(nod) - 0.062 * sin(nod)], [rx, ry] = [-MUG.r * cos(tip) - MUG.up * sin(tip), -MUG.r * sin(tip) + MUG.up * cos(tip)]; out.held = [mix(shoulder[0] + 0.17, lips[0] - rx, sip), mix(shoulder[1] - 0.045, lips[1] - ry, sip)]; for (const i of [0, 1]) at[i] = [out.held[0] - 0.004 + 0.02 * i, out.held[1] - 0.026]; }
  if (has === 'clay') { at[0][1] += 0.07 * heave; at[1][1] += 0.07 * heave; out.held = [at[1][0] - 0.03, at[1][1] + 0.05]; } else if (has === 'tote') out.held = from(0.02, -0.03); else if (has === 'backpack') out.held = from(0.19, -0.095);
  at.forEach((q, i) => { const [elbow, hand] = bend(shoulder, q, LIMBS.upper, LIMBS.fore, -1); out.arms.push({ shoulder, elbow, hand }); }); return out;
}

// What rises from the coffee of somebody held as f says: two threads that wind about each other, each a row of [x, y, how thick]. They begin in the mug, below its rim, and come out of the middle of it however it is
// tilted. Their waves go up and they get thinner until there is nothing left, so they never end all at once, and they are there all the time. When the mug is at somebody's lips, they are lower and go away from the face.
export const WISP = 18;
export function steam(f, t) {
  const turn = f.tip - f.lean, sip = cl(f.tip / 0.62), x = f.held[0] - MUG.up * sin(turn), y = f.held[1] + MUG.up * cos(turn) - 0.022;
  return [[0, 0.2], [2.6, 0.165]].map(([from, high]) => Array.from({ length: WISP + 1 }, (_, i) => { const u = i / WISP, up = u * high * (1 - 0.35 * sip); return [x + (0.002 + 0.019 * u) * sin(from + 7 * u - 1.7 * t) + 0.5 * sip * up, y + up, 0.0115 * (1 - u) ** 0.6]; }));
}
