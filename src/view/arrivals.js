// Who comes into the clay class in the morning, when, and what they do there: all that is ever seen of them is a shadow on the wall (shadows.js), as somebody walks past the window, stops, ties an apron, has a
// sip of coffee, says hello, or gets a better hold of a bag of clay. They are getting ready for the day, and leave yesterday's work alone. No three.js here.
//
// Sizes of a body are in heights of it. A figure is drawn from the side, walking towards +x: [x, y] of its joints. Its feet stay where they come down, and its arms and legs are as long as they are.
export const LIMBS = { thigh: 0.245, shin: 0.245, upper: 0.17, fore: 0.16 };
const { PI, sin, cos, max, min, hypot, sqrt, floor, abs } = Math, HIP = 0.5, STEP = 0.4, SPEED = 0.5, cl = (v) => max(0, min(1, v)), ease = (k) => k * k * (3 - 2 * k), mix = (a, b, k) => a + (b - a) * k;      // STEP: how long one is. SPEED: how many heights somebody walks in a second

// The class. tall: how high they are. hair: what shows of their head from the side. wears: what hangs from their shoulders or waist. has: what they come with. broad: how stout they are.
export const CLASS = [
  { tall: 10.4, hair: 'beanie', wears: 'coat', has: 'backpack', broad: 1 },
  { tall: 9.2, hair: 'bun', wears: 'skirt', has: 'tote', broad: 0.92 },
  { tall: 9.9, hair: 'curls', wears: 'apron', has: 'mug', broad: 1.08 },
  { tall: 9.6, hair: 'tail', wears: 'shirt', has: 'clay', broad: 0.95 },
  { tall: 10.7, hair: 'short', wears: 'apron', has: null, broad: 1.16 },
  { tall: 9, hair: 'brim', wears: 'coat', has: 'tote', broad: 1.05 },
];
// When each comes in, from which side (1: towards the right), where they stop, what they do there and for how long, and which way they go then. Two of them are there at once to say hello.
const FIRST = 0.7, EVERY = 54, EDGE = 24;      // when the first one comes, after how long it starts again, and how far from the middle nobody can be seen any more
export const CAST = 1.5;      // how much bigger than themselves their shadows are, as the light comes from close behind them: so they show above and beside what stands on the rack
export const DAY = [
  { who: 0, at: 0, side: 1, stops: [[7.4, 'greet', 2]], on: 1 }, { who: 1, at: 1.7, side: -1, stops: [[12.4, 'greet', 2.2]], on: 1 },
  { who: 2, at: 8.6, side: 1, stops: [[-11.4, 'sip', 2.6], [11.2, 'sip', 1.8]], on: 1 }, { who: 3, at: 16.4, side: 1, stops: [[11, 'heave', 1.5]], on: 1 }, { who: 4, at: 19.6, side: -1, stops: [[-11.6, 'tie', 3.2]], on: 1 },
  { who: 5, at: 29, side: 1, stops: [[-11.8, 'look', 2.2]], on: 1 }, { who: 1, at: 33.5, side: 1, stops: [[11.6, 'stretch', 2.8]], on: -1 },
];

// Where somebody is t seconds after they set out: { x, way, gone (how far they have walked, in heights), act, k (0 to 1 through it) }, or null when they are out of sight.
export function along(trip, t) {
  if (t < 0) return null; const { tall } = CLASS[trip.who], pace = SPEED * tall * CAST; let x = -trip.side * EDGE, way = trip.side, gone = 0;
  for (const [to, act, long] of [...trip.stops, [(trip.on > 0 ? trip.side : -trip.side) * EDGE, null, 0]]) {
    way = Math.sign(to - x) || way; const far = abs(to - x), walk = far / pace; if (t < walk) return { x: x + way * pace * t, way, gone: gone + (pace * t) / tall / CAST, near: min(1, t * 3, (walk - t) * 3), act: null, k: 0 };
    t -= walk; x = to; gone += far / tall / CAST; if (t < long) return { x, way, gone, near: 0, act, k: t / long }; t -= long;
  } return null;
}
// Everybody who can be seen t seconds after somebody began to look: [{ trip, who, x, way, gone, near, act, k }].
export function arrivals(t) { t -= FIRST; if (t < 0) return []; const u = t % EVERY; return DAY.flatMap((trip, i) => { const s = along(trip, u - trip.at); return s ? [{ trip: i, who: trip.who, ...s }] : []; }); }
export const STILL = 5.2;      // a moment to stop at for whoever wants nothing to move: two of them say hello, one so close to the rack that a narrow picture has somebody in it too

// Two bones of lengths a and b from p towards q: where the joint between them is, and where they end. side: which way it bends.
export function bend(p, q, a, b, side) {
  let dx = q[0] - p[0], dy = q[1] - p[1], d = hypot(dx, dy) || 1e-6; const most = (a + b) * 0.998, least = abs(a - b) + 0.02; if (d > most || d < least) { const k = max(least, min(most, d)) / d; dx *= k; dy *= k; d *= k; } const x = (a * a - b * b + d * d) / (2 * d), h = sqrt(max(0, a * a - x * x)) * side; return [[p[0] + (dx * x - dy * h) / d, p[1] + (dy * x + dx * h) / d], [p[0] + dx, p[1] + dy]];
}
// How a body is held: { hip, neck, head, lean, legs: [{ hip, knee, ankle, toe }], arms: [{ shoulder, elbow, hand }], nod: how their head is tilted, held: where the thing they carry is, or null }.
export function figure({ who, gone, near, act, k }) {
  const { has } = CLASS[who], out = { legs: [], arms: [], held: null }, on = act ? ease(cl(k * 5)) * ease(cl((1 - k) * 5)) : 0, heave = act === 'heave' ? sin(PI * cl(k * 1.5 - 0.25)) : 0, half = STEP / 2;
  // Each foot stands for one step and swings for the next. Whoever slows down puts their feet together.
  const feet = [0, 1].map((s) => { const u = (((gone / STEP + s) % 2) + 2) % 2; if (u < 1) return [(half - STEP * u) * near, 0, 0]; const v = u - 1, w = ease(v); return [(-half + STEP * w) * near, 0.055 * sin(PI * v) * near, (0.5 - v) * 0.9 * near]; }), sway = cos((gone / STEP) * 2 * PI);
  const hip = (out.hip = [0, HIP + 0.012 * (1 - sway) * near - 0.02 * near - 0.03 * heave]), lean = (out.lean = 0.05 * near - (has === 'clay' ? 0.07 : 0) - 0.08 * heave + (has === 'backpack' ? 0.05 : 0) - 0.09 * (act === 'stretch' ? on : 0) - 0.05 * (act === 'sip' ? on : 0)), up = [sin(lean), cos(lean)], from = (y, x = 0) => [hip[0] + up[0] * y + up[1] * x, hip[1] + up[1] * y - up[0] * x];
  out.neck = from(0.345); const nod = lean * 0.4 - (act === 'sip' ? 0.22 * on * sin(PI * cl(k * 1.4 - 0.2)) : 0) + (act === 'tie' ? 0.35 * on : 0) - (act === 'stretch' ? 0.25 * on : 0); out.nod = nod; out.head = [out.neck[0] + 0.082 * sin(nod) + 0.012, out.neck[1] + 0.082 * cos(nod)];
  for (const [x, y, tip] of feet) { const ankle = [x - 0.02, y + 0.04 + max(0, tip) * 0.04], [knee, end] = bend(hip, ankle, LIMBS.thigh, LIMBS.shin, 1); out.legs.push({ hip, knee, ankle: end, toe: [end[0] + 0.085 * cos(tip), max(0.012, end[1] - 0.025 - 0.085 * sin(tip))] }); }
  // Where the hands go. While they walk the arms swing against the legs, unless there is something in them.
  const shoulder = from(0.315), low = (s) => { const w = 0.42 * near * sin((gone / STEP + s) * PI + PI / 2) + 0.06; return [shoulder[0] + 0.31 * sin(w), shoulder[1] - 0.31 * cos(w)]; }, beat = sin(k * 6 * PI), at = [low(1), low(0)];
  if (has === 'mug') at[1] = [shoulder[0] + 0.17, shoulder[1] - 0.1]; if (has === 'clay') { at[0] = [shoulder[0] + 0.2, shoulder[1] - 0.2]; at[1] = [shoulder[0] + 0.21, shoulder[1] - 0.19]; } if (has === 'tote') at[1] = [shoulder[0] + 0.09, shoulder[1] - 0.09];
  const go = (i, to, m = on) => { at[i] = [mix(at[i][0], to[0], m), mix(at[i][1], to[1], m)]; }, { head } = out;
  if (act === 'greet') go(0, [shoulder[0] + 0.15 + 0.045 * beat, shoulder[1] + 0.22]); if (act === 'sip') go(1, [head[0] + 0.078, head[1] - 0.05], on * sin(PI * cl(k * 1.4 - 0.2)) ** 0.5);
  if (act === 'tie') { go(0, [hip[0] - 0.085 + 0.012 * beat, hip[1] + 0.085]); go(1, [hip[0] - 0.08 - 0.012 * beat, hip[1] + 0.1]); } if (act === 'stretch') { go(0, [head[0] - 0.02, head[1] + 0.2]); go(1, [head[0] + 0.02, head[1] + 0.2]); } if (act === 'look') { go(0, from(0.05, 0.07)); go(1, from(0.05, 0.07)); }
  if (has === 'clay') { at[0][1] += 0.07 * heave; at[1][1] += 0.07 * heave; out.held = [at[1][0] - 0.03, at[1][1] + 0.05]; } else if (has === 'mug') out.held = [at[1][0] + 0.02, at[1][1] + 0.012]; else if (has === 'tote') out.held = from(0.02, -0.03); else if (has === 'backpack') out.held = from(0.19, -0.095);
  at.forEach((q, i) => { const [elbow, hand] = bend(shoulder, q, LIMBS.upper, LIMBS.fore, act === 'stretch' && on > 0.5 ? 1 : -1); out.arms.push({ shoulder, elbow, hand }); }); return out;
}
