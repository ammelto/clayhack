// How an attack looks. Only a picture of what NetHack has already decided. No three.js here, so it can be tested alone.
//
// pose(style, p, side) is the body p of the way (0 to 1) through a blow that lands at HIT. It gives any of:
//   reach   how far towards the target       y      how high off the floor
//   s       squash (below 1) or stretch      grow   size
//   lean, turn, roll                         the whole body, about its feet; leaning forward is positive
//   right, left, head, tail                  [x, y, z] turns of those joints, for bodies that have them
export const HIT = 0.45;

// NetHack's kinds of attack (include/monattk.h), and which of these poses each one is.
const KIND = { 1: 'claw', 2: 'bite', 3: 'kick', 4: 'butt', 5: 'touch', 6: 'sting', 7: 'hug', 10: 'spit', 11: 'engulf', 12: 'spit', 13: 'burst', 15: 'gaze', 16: 'bite', 254: 'weapon', 255: 'cast' };
const FAR = new Set([10, 12, 15, 255]);

// Which pose a creature's next blow gets. `n` counts its blows, so one with claws and teeth uses both. `holds` is the weapon in hand:
// its name, true when it holds something the view has no name for, or nothing. `hands` is whether the body has arms.
export function styleFor({ fights = [], n = 0, far = false, holds = null, hands = false } = {}) {
  const pick = fights.filter((a) => KIND[a] && FAR.has(a) === far), list = pick.length ? pick : fights.filter((a) => KIND[a]), kind = KIND[list[n % (list.length || 1)]] || 'butt';
  if (kind === 'claw') return hands ? 'rake' : 'paw';
  if (kind !== 'weapon') return kind;
  if (!holds) return hands ? 'punch' : 'paw';
  if (typeof holds === 'string' && /spear|javelin|trident|lance|pike|dagger|knife|stiletto|partisan|ranseur|spetum|awl|spike|horn/.test(holds)) return 'thrust';
  return n % 2 ? 'slash' : 'chop';
}
// What is drawn in the air as it lands.
export const TRAIL = { chop: 'swipe', slash: 'swipe', rake: 'scratch', paw: 'scratch', bite: 'chomp', spit: 'puff', cast: 'spark' };

const ease = (t) => t * t * (3 - 2 * t);
// A value that goes through [when, what] in turn.
export function path(p, ...keys) { let i = 0; while (i < keys.length - 2 && p > keys[i + 1][0]) i++; const [a, x] = keys[i], [b, y] = keys[i + 1]; return x + (y - x) * ease(Math.min(1, Math.max(0, (p - a) / (b - a)))); }
// Rest, wind up, strike, follow through, rest.
const blow = (p, back, hit, after = hit * 0.6) => path(p, [0, 0], [0.24, back], [HIT, hit], [0.66, after], [1, 0]);

const POSES = {
  chop: (p) => ({ reach: blow(p, -0.12, 0.34), lean: blow(p, -0.16, 0.3), turn: blow(p, 0.25, -0.25), y: blow(p, 0.05, 0.02, 0), right: [blow(p, -2.2, 0.75, 0.9), 0, blow(p, -0.2, 0.3)], left: [blow(p, 0.3, -0.5), 0, 0] }),
  slash: (p) => ({ reach: blow(p, -0.08, 0.36), lean: blow(p, 0, 0.16), turn: blow(p, 0.75, -0.65, -0.75), right: [blow(p, 0.55, 0.95), blow(p, 1.1, -1.0, -1.2), 0], left: [0, blow(p, 0.3, -0.5), 0] }),
  thrust: (p) => ({ reach: blow(p, -0.2, 0.46, 0.4), lean: blow(p, -0.1, 0.2), turn: blow(p, 0.45, -0.3), right: [blow(p, 0.75, 1.15), 0, blow(p, 0, 0.25)], left: [blow(p, -0.4, 0.4), 0, 0] }),
  punch: (p, side) => { const arm = [blow(p, 0.7, -0.95), -side * blow(p, 0.2, 0.45), 0], other = [blow(p, -0.4, 0.4), 0, 0]; return { reach: blow(p, -0.1, 0.44), lean: blow(p, -0.08, 0.18), turn: side * blow(p, 0.5, -0.55), right: side > 0 ? arm : other, left: side > 0 ? other : arm }; },
  rake: (p, side) => ({ reach: blow(p, -0.1, 0.4), lean: blow(p, -0.24, 0.32), y: blow(p, 0.08, 0.02, 0), turn: side * blow(p, 0.3, -0.35), right: [blow(p, -2.0, 0.35, 0.5), blow(p, 0.2, -0.4), 0], left: [blow(p, -2.0, 0.35, 0.5), blow(p, -0.2, 0.4), 0] }),
  paw: (p, side) => ({ reach: blow(p, -0.14, 0.42), lean: blow(p, -0.42, 0.1), y: path(p, [0, 0], [0.3, 0.14], [HIT, 0.1], [0.7, 0], [1, 0]), turn: side * blow(p, 0.35, -0.5), roll: side * blow(p, -0.2, 0.25), s: blow(p, -0.1, 0.06) + 1, head: [blow(p, -0.2, 0.15), 0, 0] }),
  bite: (p) => ({ reach: blow(p, -0.18, 0.52, 0.3), lean: blow(p, -0.2, 0.24), y: path(p, [0, 0], [0.24, 0], [0.38, 0.12], [HIT, 0.07], [0.6, 0], [1, 0]), s: 1 + blow(p, -0.14, 0.1), head: [blow(p, -0.6, 0.35, 0.1), 0, 0] }),
  kick: (p, side) => ({ reach: blow(p, -0.12, 0.42), lean: blow(p, 0.15, -0.4), y: blow(p, 0, 0.14, 0.05), turn: side * blow(p, 0.2, -0.4), right: [blow(p, 0.3, -0.7), 0, 0], left: [blow(p, 0.3, -0.7), 0, 0] }),
  butt: (p) => ({ reach: blow(p, -0.26, 0.55, 0.25), lean: blow(p, -0.1, 0.34), s: 1 + blow(p, -0.12, 0.05), head: [blow(p, 0.25, 0.55), 0, 0], right: [blow(p, 0.4, 0.7), 0, 0], left: [blow(p, 0.4, 0.7), 0, 0] }),
  touch: (p) => ({ reach: blow(p, -0.05, 0.36, 0.3), lean: blow(p, -0.05, 0.18), s: 1 + blow(p, -0.05, 0.1), right: [blow(p, 0.2, -0.8), blow(p, 0, -0.35), 0], left: [blow(p, 0.2, -0.8), blow(p, 0, 0.35), 0] }),
  // With a tail to sting with it comes over the top. Without one, the whole body curls under.
  sting: (p, side, has) => (has.tail ? { reach: blow(p, -0.1, 0.36), lean: blow(p, 0.1, 0.12), tail: [blow(p, -0.45, 0.85, 0.5), 0, 0] } : { reach: blow(p, -0.12, 0.46), lean: blow(p, 0.3, -0.95, -0.4), y: blow(p, 0.1, 0.22, 0.1) }),
  hug: (p) => ({ reach: blow(p, -0.05, 0.46, 0.44), lean: blow(p, -0.12, 0.12), grow: 1 + blow(p, 0.08, 0.05), s: 1 + blow(p, 0.08, -0.12), right: [blow(p, -0.9, -0.6), blow(p, 0.9, -1.0, -1.1), 0], left: [blow(p, -0.9, -0.6), blow(p, -0.9, 1.0, 1.1), 0] }),
  spit: (p) => ({ reach: blow(p, -0.14, 0.1), lean: blow(p, -0.32, 0.28), grow: 1 + blow(p, 0.1, 0), s: 1 + blow(p, 0.08, -0.12), head: [blow(p, -0.5, 0.3), 0, 0] }),
  engulf: (p) => ({ reach: path(p, [0, 0], [0.24, -0.1], [HIT, 0.72], [0.7, 0.7], [1, 0]), y: path(p, [0, 0], [0.24, 0], [0.36, 0.3], [HIT, 0.1], [0.6, 0], [1, 0]), grow: 1 + path(p, [0, 0], [0.24, 0.05], [HIT, 0.5], [0.7, 0.45], [1, 0]), s: 1 + path(p, [0, 0], [0.24, -0.2], [0.36, 0.2], [HIT, -0.3], [0.7, -0.25], [1, 0]) }),
  burst: (p) => ({ reach: blow(p, 0, 0.25), grow: 1 + path(p, [0, 0], [HIT, 0.42], [0.6, -0.1], [1, 0]), roll: 0.1 * Math.sin(p * 60) * (p < HIT ? 1 : 0) }),
  gaze: (p) => ({ y: blow(p, 0.03, 0.1), lean: blow(p, -0.1, 0.14), grow: 1 + blow(p, -0.05, 0.16), s: 1 + blow(p, -0.06, 0.08) }),
  // Letting go of something, at HIT: over the shoulder with the arm on that side, or off a string.
  throw: (p, side) => { const arm = [path(p, [0, 0], [0.24, -2.7], [HIT, -1.25], [0.64, 0.55], [1, 0]), side * blow(p, 0.25, -0.2), 0], other = [blow(p, -1.0, 0.45), 0, 0]; return { reach: blow(p, -0.12, 0.14), lean: blow(p, -0.24, 0.26, 0.3), turn: side * blow(p, 0.5, -0.45), s: 1 + blow(p, -0.08, 0.07), right: side > 0 ? arm : other, left: side > 0 ? other : arm }; },
  shoot: (p) => ({ reach: blow(p, -0.05, -0.1, -0.05), lean: blow(p, 0.04, -0.12), turn: blow(p, 0.55, 0.4), right: [path(p, [0, 0], [0.24, -1.4], [HIT, -1.4], [0.75, -1.2], [1, 0]), blow(p, 0.6, 0.2), 0], left: [path(p, [0, 0], [0.24, -1.5], [HIT, -1.5], [0.75, -1.4], [1, 0]), 0, 0] }),
  cast: (p) => ({ y: blow(p, 0, 0.12, 0.05), lean: blow(p, 0.12, -0.08), s: 1 + blow(p, -0.1, 0.1), right: [blow(p, -0.6, -2.3, -2.0), 0, 0], left: [blow(p, -0.6, -2.3, -2.0), 0, 0], head: [blow(p, 0.1, -0.25), 0, 0] }),
};
export const STYLES = Object.keys(POSES);
export const pose = (style, p, side = 1, has = {}) => (POSES[style] || POSES.butt)(Math.min(1, Math.max(0, p)), side, has);
