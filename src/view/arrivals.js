// Who comes into the clay class in the morning, when, and what they do there: all that is ever seen of them is a shadow on the wall (shadows.js), as somebody walks past the window, stops, ties an apron, has a
// sip of hot coffee, says hello, or gets a better hold of a bag of clay. They are getting ready for the day, and leave yesterday's work alone. No three.js here.
// How they walk and drink is how real people did it, recorded at Carnegie Mellon (scripts/shadow-motion.mjs). All else they do is made up here.
//
// Sizes of a body are in heights of it. A figure is drawn from the side, walking towards +x: [x, y] of its joints. Its feet stay where they come down, and its arms and legs are as long as they are.
import MOTION from '../data/shadow-motion.json';

export const LIMBS = { thigh: 0.245, shin: 0.245, upper: 0.17, fore: 0.16 }, MUG = { r: 0.036, up: 0.04 };      // MUG: how wide a mug is from its middle, and how far its rim is above that
const { PI, sin, cos, max, min, hypot, sqrt, floor, abs } = Math, HIP = 0.524, BACK = 0.345, cl = (v) => max(0, min(1, v)), ease = (k) => k * k * (3 - 2 * k), mix = (a, b, k) => a + (b - a) * k;      // BACK: how long it is, from the hip to the neck
export const SPEED = 0.46;      // how many heights somebody walks in a second. Those who were recorded went a little faster
// WALKS: two steps of two people, over and over. Each row: how far the hip is ahead, how high it is, how far the left one is ahead of the middle, lean, bend, nod, how far the left shoulder is ahead, and then for the left
// side and the right one: the ankle [x, y], how far the toes point down, and how the upper arm and the forearm hang. SIP: three sips, [how near the mug is to the lips, how far the hip has gone, lean, bend, nod, how far the mug is tilted].
const { walks: WALKS, sip: SIP } = MOTION, SIPS = (SIP.rows.length - 1) / SIP.fps, STANDS = [0, HIP, 0, 0, 0, 0, 0, -0.005, 0.04, 0, 0.05, 0.2, -0.035, 0.04, 0, 0.02, 0.16];      // STANDS: the same as a row of WALKS, for somebody who stands
const rowAt = (rows, i) => { const n = floor(i), a = rows[n % rows.length], b = rows[(n + 1) % rows.length]; return a.map((v, c) => mix(v, b[c], i - n)); };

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
  { who: 2, at: 22.5, side: 1, stops: [[9.55, 'sip', SIPS]], on: 1 }, { who: 3, at: 47, side: 1, stops: [[8.6, 'heave', 1.9]], on: 1 },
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
// How a body is held: { hip, neck, head, lean, bend: how much more they lean at the neck than at the hip, legs: [{ hip, knee, ankle, toe }], arms: [{ shoulder, elbow, hand }], nod: how their head is tilted }. It is made from where the
// hip is, how the back and the head are, how far the left hip and the left shoulder are ahead of the middle (gap, twist), feet: [ankle x, y, how far the toes point down] of the left one and the right one, and where the hands go.
// hands: what says that, once it is known where the shoulders are (ends) and the head, and with from(y, x) a point of the back, y up from the hip and x ahead of it.
export function body({ hip, lean, bend: bent, nod, gap = 0, twist = 0, feet }, hands) {
  const from = (y, x = 0) => { const a = lean + (bent * y) / BACK, c = lean + (bent * y) / BACK / 2; return [hip[0] + sin(c) * y + cos(a) * x, hip[1] + cos(c) * y - sin(a) * x]; }, neck = from(BACK), head = [neck[0] + 0.082 * sin(nod) + 0.012, neck[1] + 0.082 * cos(nod)], ends = [from(0.315, twist), from(0.315, -twist)];
  const legs = feet.map(([x, y, tip], i) => { const root = [hip[0] + (i ? -gap : gap), hip[1]], [knee, end] = bend(root, [x, y], LIMBS.thigh, LIMBS.shin, 1); return { hip: root, knee, ankle: end, toe: [end[0] + 0.085 * cos(tip), max(0.012, end[1] - 0.025 - 0.085 * sin(tip))] }; });
  const to = hands({ from, head, ends }), arms = to.map((q, i) => { const [elbow, hand] = bend(ends[i], q, LIMBS.upper, LIMBS.fore, -1); return { shoulder: ends[i], elbow, hand }; }); return { hip, neck, head, lean, bend: bent, nod, legs, arms, feet, to };
}
// Whoever is on the wall. Also held: where the thing they carry is, or null, tip: how far it is tilted towards them, turn: how it is turned in all. What is in somebody's hands says where the hands are, and not the other way
// round, so they never let go of it.
export function figure({ who, gone, near, act, k }) {
  const { has } = CLASS[who], out = { held: null, tip: 0, turn: 0 }, on = act ? ease(cl(k * 5)) * ease(cl((1 - k) * 5)) : 0, heave = act === 'heave' ? sin(PI * cl(k * 1.5 - 0.25)) : 0, [lift, sipX, sipLean, sipBend, sipNod, tilt] = act === 'sip' ? rowAt(SIP.rows, min(k, 0.9999) * (SIP.rows.length - 1)) : [0, 0, 0, 0, 0, 0];
  // Whoever slows down puts their feet together.
  const walk = WALKS[who % 2], row = rowAt(walk.rows, (((gone / walk.stride) % 1) + 1) % 1 * walk.rows.length).map((v, c) => mix(STANDS[c], v, near));
  const hold = 0.035 * near - (has === 'clay' ? 0.07 : 0) - 0.08 * heave + (has === 'backpack' ? 0.05 : 0), lean = hold + row[3] + sipLean, bent = row[4] + sipBend / 2, hip = [row[0] + sipX, row[1] - 0.03 * heave];      // whoever was recorded went down to the cup so far that it looks sad as a shadow
  const nod = hold * 0.4 + row[5] + sipNod + (act === 'tie' ? 0.3 * on : 0) + (act === 'greet' ? 0.1 * on * sin(k * 4 * PI) : 0) - (act === 'look' ? 0.14 * on : 0);
  // Where the hands go. While they walk the arms swing, unless there is something in them.
  const hands = ({ from, head, ends }) => {
  const shoulder = from(0.315), beat = sin(k * 8 * PI), at = ends.map(([x, y], i) => { const [a, b] = row.slice(10 + 5 * i); return [x + LIMBS.upper * sin(a) + LIMBS.fore * sin(b), y - LIMBS.upper * cos(a) - LIMBS.fore * cos(b)]; });
  if (has === 'clay') { at[0] = [shoulder[0] + 0.2, shoulder[1] - 0.2]; at[1] = [shoulder[0] + 0.21, shoulder[1] - 0.19]; } if (has === 'tote') at[1] = [shoulder[0] + 0.09, shoulder[1] - 0.09];
  const go = (i, to, m = on) => { at[i] = [mix(at[i][0], to[0], m), mix(at[i][1], to[1], m)]; };
  if (act === 'greet') go(0, [shoulder[0] + 0.075 + 0.035 * beat, shoulder[1] + 0.225]);
  if (act === 'tie') { go(0, [hip[0] - 0.105 + 0.02 * beat, hip[1] + 0.075]); go(1, [hip[0] - 0.1 - 0.02 * beat, hip[1] + 0.1]); } if (act === 'look') { go(0, from(0.04, -0.1)); go(1, from(0.03, -0.1)); }
  // A mug is held in both hands, to keep them warm. To drink, its rim goes to their lips.
  if (has === 'mug') { const tip = (out.tip = out.turn = 0.62 * tilt), lips = [head[0] + 0.062 * cos(nod) - 0.03 * sin(nod), head[1] - 0.03 * cos(nod) - 0.062 * sin(nod)], [rx, ry] = [-MUG.r * cos(tip) - MUG.up * sin(tip), -MUG.r * sin(tip) + MUG.up * cos(tip)]; out.held = [mix(shoulder[0] + 0.17, lips[0] - rx, lift), mix(shoulder[1] - 0.045, lips[1] - ry, lift)]; for (const i of [0, 1]) at[i] = [out.held[0] - 0.004 + 0.02 * i, out.held[1] - 0.026]; }
  if (has === 'clay') { at[0][1] += 0.07 * heave; at[1][1] += 0.07 * heave; out.held = [at[1][0] - 0.03, at[1][1] + 0.05]; out.turn = -lean; } else if (has === 'tote') out.held = from(0.02, -0.03); else if (has === 'backpack') { out.held = from(0.19, -0.095); out.turn = -lean - bent * 0.55; }
  return at; }; return Object.assign(out, body({ hip, lean, bend: bent, nod, gap: row[2], twist: row[6], feet: [row.slice(7, 10), row.slice(12, 15)] }, hands));
}

// What rises from the coffee of somebody held as f says: two threads that wind about each other, each a row of [x, y, how thick]. They begin in the mug, below its rim, and come out of the middle of it however it is
// tilted. Their waves go up and they get thinner until there is nothing left, so they never end all at once, and they are there all the time. When the mug is at somebody's lips, they are lower and go away from the face.
export const WISP = 18;
export function steam(f, t) {
  const { turn } = f, sip = cl(f.tip / 0.62), x = f.held[0] - MUG.up * sin(turn), y = f.held[1] + MUG.up * cos(turn) - 0.022;
  return [[0, 0.2], [2.6, 0.165]].map(([from, high]) => Array.from({ length: WISP + 1 }, (_, i) => { const u = i / WISP, up = u * high * (1 - 0.35 * sip); return [x + (0.002 + 0.019 * u) * sin(from + 7 * u - 1.7 * t) + 0.5 * sip * up, y + up, 0.0115 * (1 - u) ** 0.6]; }));
}
