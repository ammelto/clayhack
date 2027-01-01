// How everybody gets from one square to the next. NetHack has already moved them: this is only what it looks like. No three.js here, so it can be tested alone.
//
// It is made the way an animator of clay makes it, pose by pose, twelve to a second. A step is three poses and then the landing: PUSH off, in the AIR, REACH for the floor, LAND. After that comes what
// the clay still does by itself, SETTLE. The next step may begin before that is over and simply cuts it short, so nobody ever waits for it.
//
// step(gait, u, side) is the body u poses into a step. side is the foot that leads, 1 or -1, and changes with every step. It gives any of:
//   y, s, lean, roll, turn           as in moves.js: how high, squashed or stretched, and how the whole body is turned about its feet
//   right, left, head, tail          [x, y, z] turns of those joints
//   feet: [first, second]            for legs with joints: where the foot that leads is, and the other one, from where it hangs: [forward, up, tipped with its toes down]
//   clay: {...}                      how the clay itself is bent (limber.js)
export const POSES = 3, SETTLES = 3, RATE = 12;      // POSES: as long as LAST.move in actors.js

// A value for each pose: push, air, reach, land, and two of settling. In between it goes straight from one to the next, and it begins and ends at rest.
const at = (u, list, rest = 0) => { const v = (i) => (i < 0 || i >= list.length ? rest : list[i]), q = u - 0.5, i = Math.floor(q); return v(i) + (v(i + 1) - v(i)) * (q - i); };
// How high. Whoever has landed is down.
const up = (u, list) => (u >= POSES ? 0 : at(u, list));

// ---- On two legs. The arm swings with the leg on the other side; in the air both come up a little, and they drop as the weight does.
// high: of the hop. heavy: how far the landing goes down. swing: of the arms. sway: from side to side. lift: how high the knees come
const two = ({ high = 0.19, heavy = 0.17, swing = 1, sway = 1, lift = 1, lean = 1 } = {}) => (u, side) => {
  const arm = (k) => [k * swing * at(u, [0.45, 0.95, 0.6, -0.15, -0.12, 0.05]), 0, 0], out = swing * at(u, [0.1, 0.42, 0.3, -0.06, 0.05, 0]), near = arm(1), far = arm(-1); const right = side > 0 ? near : far, left = side > 0 ? far : near; right[2] = out; left[2] = -out;
  return {
    y: up(u, [high * 0.34, high, high * 0.5]), s: at(u, [0.9, 1.08, 1.06, 1 - heavy, 1 + heavy * 0.35, 0.985], 1), lean: lean * at(u, [0.2, 0.1, -0.07, 0.13, -0.04, 0]), roll: side * sway * at(u, [0.07, 0.02, -0.06, -0.08, 0.03, 0]), turn: side * sway * at(u, [0.1, 0.2, 0.12, -0.04, 0, 0]),
    right, left, head: [at(u, [0.08, -0.14, -0.06, 0.2, -0.07, 0]), 0, side * sway * at(u, [-0.05, -0.03, 0.03, 0.05, 0, 0])],
    feet: [[at(u, [0.12, 0.16, 0.1]), lift * at(u, [0.075, 0.05, -0.01]), at(u, [-0.35, -0.5, -0.4])], [at(u, [-0.11, -0.16, -0.07]), at(u, [-0.035, 0.05, 0.065]), at(u, [0.5, 0.95, 0.5])]],
    clay: { hem: at(u, [-0.045, -0.06, 0.01, 0.045, -0.02, 0]) },
  };
};
const walk = two(), stomp = two({ high: 0.1, heavy: 0.2, swing: 0.75, sway: 2, lift: 1.3, lean: 0.8 }), skips = two({ high: 0.27, heavy: 0.2, swing: 1.25, sway: 1.5, lean: 0.6 });
// A hem that touches the floor hides the legs: it rocks from foot to foot like a skittle, and the cloth comes along behind.
const robe = two({ high: 0.12, heavy: 0.13, swing: 0.6, sway: 1.9, lean: 0.7 });
const GAITS = {
  walk, stomp,
  sway: (u, side) => ({ ...robe(u, side), feet: null, clay: { hem: at(u, [-0.07, -0.1, -0.02, 0.07, -0.03, 0.01]) } }),
  // Heels together at the top of it.
  skip: (u, side) => ({ ...skips(u, side), feet: [[at(u, [0.1, 0, 0.08]), at(u, [0.09, 0.07, 0]), at(u, [-0.3, 0.3, -0.3])], [at(u, [-0.1, -0.02, -0.06]), at(u, [-0.04, 0.08, 0.06]), at(u, [0.5, 0.5, 0.4])]] }),
  // The dead hold their arms out in front. One foot is put forward and the other is dragged after it.
  shamble: (u, side) => ({
    y: up(u, [0.02, 0.05, 0.02]), s: at(u, [0.97, 1.03, 1, 0.9, 1.02, 1], 1), lean: at(u, [0.07, 0.2, 0.17, 0.14, 0.08, 0.03]), roll: side * at(u, [0.06, 0.16, 0.1, -0.05, -0.03, 0]), turn: side * at(u, [-0.05, 0.1, 0.14, 0.06, 0, 0]),
    right: [at(u, [-0.5, -0.85, -0.95, -0.6, -0.45, -0.2]), 0, 0], left: [at(u, [-0.4, -0.95, -0.8, -0.7, -0.4, -0.2]), 0, 0], head: [at(u, [0.05, -0.05, 0, 0.16, 0.08, 0]), 0, side * at(u, [-0.06, -0.2, -0.14, 0.1, 0.05, 0])],
    feet: [[at(u, [0.08, 0.13, 0.08]), at(u, [0.05, 0.02, -0.01]), at(u, [-0.2, -0.3, -0.15])], [at(u, [-0.1, -0.15, -0.12]), at(u, [-0.02, -0.045, -0.02]), at(u, [0.25, 0.55, 0.5])]], clay: { hem: at(u, [-0.03, -0.05, -0.02, 0.03, 0, 0]) },
  }),
  // ---- On four. A bound goes off the hind legs, flies at full stretch, and lands on the front ones with the hind ones gathered under it.
  bound: (u, side) => bounding(u, side, 0.15, 1), pounce: (u, side) => bounding(u, side, 0.1, 1.1), canter: (u, side) => bounding(u, side, 0.15, 1.05, 0.7),
  // Whoever is as heavy as that has three feet on the floor, or nearly: one pair from corner to corner, and then the other.
  plod: (u, side) => { const a = side * at(u, [0.25, 0.5, 0.35, -0.05, 0, 0]); return { y: up(u, [0.02, 0.055, 0.025]), s: at(u, [0.96, 1.03, 1.02, 0.88, 1.04, 0.99], 1), lean: at(u, [-0.04, 0, 0.05, 0.06, -0.02, 0]), roll: side * at(u, [0.05, 0.1, 0.05, -0.06, 0.02, 0]), turn: side * at(u, [0.03, 0.06, 0.03, 0, 0, 0]), head: [at(u, [-0.06, -0.1, 0.05, 0.18, 0.03, 0]), side * at(u, [-0.04, -0.08, 0, 0.04, 0, 0]), 0], tail: [0, side * at(u, [0.15, 0.3, 0.1, -0.2, 0, 0]), 0], clay: { legs: [a, -a, -a, a], lift: at(u, [0.03, 0.045, 0.02]) } }; },
  // So fast that it is only a patter of feet, close to the floor.
  scurry: (u, side) => { const a = side * at(u, [0.6, -0.6, 0.6, -0.2, 0, 0]); return { y: up(u, [0.045, 0.015, 0.05]), s: at(u, [1.03, 0.95, 1.05, 0.9, 1.03, 1], 1), lean: at(u, [-0.07, 0.05, -0.05, 0.07, 0, 0]), turn: side * at(u, [0.1, -0.1, 0.08, 0, 0, 0]), head: [at(u, [-0.1, 0.06, -0.08, 0.1, -0.04, 0]), 0, 0], tail: [at(u, [-0.2, -0.1, -0.2, 0.05, 0, 0]), side * at(u, [-0.35, 0.35, -0.3, 0.15, 0, 0]), 0], clay: { legs: [a, -a, -a, a], lift: at(u, [0.02, 0.02, 0.02]) } }; },
  // Legs that stand out to the side: on lizards they row, and the body goes through it like an S.
  waddle: (u, side) => ({ y: up(u, [0.015, 0.03, 0.015]), s: at(u, [0.98, 1.04, 1.02, 0.92, 1.02, 1], 1), turn: side * at(u, [0.16, 0.02, -0.14, -0.06, 0.02, 0]), roll: side * at(u, [0.06, 0, -0.06, 0, 0, 0]), head: [0, side * at(u, [-0.2, 0.05, 0.2, 0.05, 0, 0]), 0], tail: [0, side * at(u, [0.4, 0, -0.4, -0.15, 0.08, 0]), 0], clay: { row: at(u, [0.11, 0.13, 0.11, 0.03]), beat: u * 1.9 + (side > 0 ? 0 : Math.PI), waves: 7, lift: 0.07, wind: side * at(u, [0.03, 0.05, -0.03, -0.02, 0, 0]) } }),
  // On insects every leg goes a little after the one before it.
  skitter: (u, side) => ({ y: up(u, [0.035, 0.01, 0.04]), s: at(u, [1.02, 0.97, 1.03, 0.93, 1.02, 1], 1), turn: side * at(u, [0.07, -0.08, 0.06, -0.02, 0, 0]), lean: at(u, [0.03, -0.04, 0.03, 0.04, 0, 0]), roll: side * at(u, [-0.04, 0.05, -0.04, 0, 0, 0]), head: [at(u, [0.08, -0.08, 0.08, 0.05, 0, 0]), 0, 0], tail: [at(u, [-0.1, 0.06, -0.1, 0.12, -0.04, 0]), 0, 0], clay: { row: at(u, [0.1, 0.12, 0.1, 0.03]), beat: u * 2.3, waves: 14, lift: 0.09 } }),
  // A bird on foot: its head goes first, and the rest catches up.
  strut: (u, side) => { const a = side * at(u, [0.5, 0.7, 0.3, 0, 0, 0]); return { y: up(u, [0.04, 0.09, 0.04]), s: at(u, [0.95, 1.05, 1.02, 0.9, 1.04, 1], 1), lean: at(u, [0.16, 0.02, -0.08, 0.06, 0, 0]), roll: side * at(u, [0.08, 0.1, 0, -0.06, 0.02, 0]), head: [at(u, [0.3, 0.1, -0.25, -0.1, 0.08, 0]), 0, 0], tail: [at(u, [-0.15, 0.1, 0.15, -0.1, 0, 0]), 0, 0], clay: { legs: [a, -a, a, -a], lift: at(u, [0.03, 0.04, 0.02]), hip: 0.36 } }; },
  // ---- On the belly. The head goes ahead and winds to one side, and then the coils are pulled after it.
  slither: (u, side) => ({ y: up(u, [0, 0.015, 0]), s: at(u, [0.9, 0.97, 1.08, 0.94, 1.03, 1], 1), turn: side * at(u, [0.14, 0, -0.14, -0.05, 0, 0]), head: [at(u, [0.12, 0.05, -0.12, 0.06, 0, 0]), side * at(u, [-0.2, 0.05, 0.2, 0.05, 0, 0]), 0], tail: [0, side * at(u, [0.3, -0.1, -0.3, 0.1, 0, 0]), 0], clay: { ahead: at(u, [0.2, 0.2, -0.1, -0.06, 0.03, 0]), wind: side * at(u, [0.1, -0.1, -0.08, 0.05, 0, 0]), long: at(u, [1.06, 1.22, 0.88, 0.97, 1.02, 1], 1), whole: true } }),
  // It lets itself run out flat, heaps itself up again over there, and wobbles.
  ooze: (u) => ({ s: at(u, [0.78, 0.82, 1.14, 0.9, 1.06, 0.98], 1), clay: { ahead: at(u, [-0.14, 0.16, 0.13, -0.09, 0.05, -0.02]), long: at(u, [1.16, 1.28, 0.94, 1.04, 0.98, 1], 1), whole: true } }),
  // The water it is in lies flat, so only what comes up out of it bends.
  swim: (u, side) => ({ s: at(u, [0.95, 1.05, 1.02, 0.96, 1.01, 1], 1), turn: side * at(u, [0.16, -0.02, -0.14, -0.04, 0, 0]), tail: [0, side * at(u, [0.4, 0, -0.4, 0.1, 0, 0]), 0], clay: { ahead: at(u, [0.12, 0.08, -0.08, -0.04, 0.02, 0]), wind: side * at(u, [0.07, -0.07, 0.05, -0.02, 0, 0]), whole: true } }),
  // ---- In the air. Wings go down once for a bird, twice as fast for a bee, and slowly for a dragon.
  flutter: (u, side) => ({ y: up(u, [0.08, 0.17, 0.1]), s: at(u, [0.97, 1.05, 1, 0.94, 1.02, 1], 1), lean: at(u, [0.2, 0.14, -0.1, -0.06, 0, 0]), roll: side * at(u, [0.08, -0.05, 0.05, 0, 0, 0]), clay: { flap: at(u, [0.75, -0.6, 0.55, -0.35, 0.2, 0]) } }),
  buzz: (u, side) => ({ y: up(u, [0.07, 0.03, 0.08]), lean: at(u, [0.12, 0.16, 0.06, -0.06, 0, 0]), roll: side * at(u, [-0.1, 0.1, -0.06, 0, 0, 0]), turn: side * at(u, [0.08, -0.08, 0.05, 0, 0, 0]), clay: { flap: at(u, [0.5, -0.5, 0.5, -0.5, 0.3, 0]) } }),
  soar: (u, side) => ({ y: up(u, [0.08, 0.19, 0.1]), s: at(u, [0.93, 1.05, 1.02, 0.9, 1.03, 0.99], 1), lean: at(u, [0.14, 0.12, -0.05, 0.05, -0.02, 0]), roll: side * at(u, [0.03, -0.04, 0, 0, 0, 0]), head: [at(u, [-0.1, -0.06, 0.08, 0.1, -0.03, 0]), 0, 0], right: [at(u, [0.2, 0.35, 0.1, -0.1, 0, 0]), 0, 0], left: [at(u, [0.2, 0.35, 0.1, -0.1, 0, 0]), 0, 0], tail: [0, side * at(u, [0.12, 0.2, -0.1, -0.1, 0, 0]), 0], feet: [[at(u, [-0.03, -0.07, 0]), at(u, [0, 0.02, 0.01]), at(u, [0.3, 0.6, 0.1])], [at(u, [-0.05, -0.1, -0.02]), at(u, [0, 0.02, 0.02]), at(u, [0.4, 0.7, 0.2])]], clay: { flap: at(u, [0.45, -0.45, -0.1, 0.18, -0.06, 0]) } }),
  // No wings, and nothing to push off from: it leans into it, whatever hangs down trails behind, and swings on when it stops.
  drift: (u, side) => ({ y: up(u, [0.02, 0.04, 0.02]), s: at(u, [0.98, 1.03, 1.02, 0.98, 1, 1], 1), lean: at(u, [0.1, 0.19, 0.11, -0.05, -0.05, 0.02]), roll: side * at(u, [0.02, 0.05, 0.02, -0.02, 0, 0]), right: [at(u, [0.15, 0.4, 0.3, -0.1, 0, 0]), 0, 0], left: [at(u, [0.15, 0.4, 0.3, -0.1, 0, 0]), 0, 0], head: [at(u, [-0.06, -0.12, -0.06, 0.06, 0, 0]), 0, 0], feet: [[at(u, [-0.04, -0.09, -0.06]), 0, at(u, [0.2, 0.5, 0.3])], [at(u, [-0.05, -0.1, -0.08]), 0, at(u, [0.3, 0.6, 0.4])]], clay: { hem: at(u, [-0.07, -0.15, -0.12, 0.06, 0.04, -0.02]) } }),
  // Once all the way round, and it ends as it began.
  whirl: (u, side) => ({ y: up(u, [0.02, 0.05, 0.02]), s: at(u, [0.94, 1.1, 1.05, 0.95, 1.02, 1], 1), lean: at(u, [0.1, 0.16, 0.08, -0.04, 0, 0]), turn: side * Math.PI * 2 * Math.min(1, Math.max(0, u / (POSES + 0.5))), clay: { wind: side * at(u, [0.05, -0.06, 0.05, -0.02, 0, 0]), whole: true } }),
  // Whoever has nothing to move with, like a letter, hops.
  hop: (u) => ({ y: up(u, [0.1, 0.2, 0.1]), s: at(u, [0.92, 1.08, 1.05, 0.86, 1.05, 1], 1), lean: at(u, [0.1, 0.03, -0.05, 0.04, 0, 0]) }),
};
// high: the hop. far: how far the legs go. tilt: how far the whole body rocks, less for whoever is tall.
function bounding(u, side, high, far, tilt = far) {
  const fore = far * at(u, [0.45, 0.85, 0.3, -0.3, -0.08, 0]), hind = far * at(u, [-0.6, -0.85, 0.15, 0.45, 0.1, 0]), a = side * 0.14 * at(u, [1, 1, 1, 0.6, 0, 0]);
  return { y: up(u, [high * 0.4, high, high * 0.55]), s: at(u, [0.96, 1.03, 1, 0.87, 1.04, 0.99], 1), lean: tilt * at(u, [-0.24, -0.05, 0.2, 0.08, -0.04, 0]), roll: side * at(u, [0.02, 0.04, 0, -0.03, 0, 0]), head: [at(u, [0.1, -0.08, -0.16, 0.14, -0.05, 0]), 0, 0], tail: [at(u, [0.25, -0.3, -0.35, 0.25, -0.1, 0]), side * at(u, [0, 0.15, 0, -0.1, 0, 0]), 0], clay: { legs: [fore + a, fore - a, hind + a, hind - a], lift: at(u, [0.02, 0.05, 0.03]), long: at(u, [0.97, 1.07, 1, 0.94, 1.01, 1], 1) } };
}
// The step of whoever asks for less motion, and of a hero who has yet to learn to walk: a plain hop, lower for whoever goes on their belly. Nothing swings and nothing bends.
export const plain = (u, belly) => { const p = u / POSES, h = 4 * p * (1 - p); return p < 1 ? { y: (belly ? 0.03 : 0.2) * h, s: 0.94 + 0.16 * h } : { s: 0.9 }; };
// A hero earns their walk, a part of it with every ten levels of experience: first the legs, and with them the push and the weight of it, then the arms and the head, and at last the roll of the whole body and the cloth that trails behind.
export const learnt = (level) => Math.max(0, Math.min(3, Math.floor((level || 1) / 10)));
export function learning(pose, much) { const { y, s, lean, feet, right, left, head } = pose; return much >= 3 ? pose : { y, s, lean, feet, ...(much >= 2 && { right, left, head }) }; }
export const GAIT_NAMES = Object.keys(GAITS);
export const step = (gait, u, side = 1) => (GAITS[gait] || GAITS.hop)(Math.max(0, u), side);

// How somebody goes, by what NetHack says of them (who: { name, letter, size, moves }) and by the body they have here (has: { legs, arms, flat }: joints in the legs and arms; a letter that faces the camera).
const LETTERS = { a: 'skitter', s: 'skitter', x: 'skitter', c: 'strut', d: 'bound', f: 'pounce', q: 'plod', r: 'scurry', u: 'canter', C: 'canter', R: 'plod', ':': 'waddle', l: 'skip', n: 'skip', Z: 'shamble', M: 'shamble' };
const AIR = { a: 'buzz', x: 'buzz', B: 'flutter', D: 'soar', '&': 'soar', A: 'soar', g: 'soar', J: 'soar', i: 'flutter', t: 'flutter', v: 'whirl' }, BELLY = { S: 'slither', N: 'slither', w: 'slither', '~': 'slither', ':': 'slither', '&': 'slither', ';': 'swim' };
export function gaitFor({ name = '', letter = '', size = 2, moves = 'feet' } = {}, { legs = false, arms = false, flat = false } = {}) {
  if (flat) return 'hop'; if (moves === 'air') return name === 'fog cloud' ? 'drift' : AIR[letter] || 'drift'; if (moves === 'belly') return BELLY[letter] || 'ooze'; if (letter === ';') return 'swim';
  if (LETTERS[letter]) return LETTERS[letter]; if (size >= 3) return 'stomp'; return legs ? 'walk' : arms ? 'sway' : 'hop';
}
