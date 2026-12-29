// How the hero looks over what lies at their feet, once they have stood there for a moment. Only a picture: it takes no time in
// the game and says nothing the player has not been told. No three.js here, so it can be tested alone.
//
// wayFor(thing) picks a way of looking. inspect(way, t) is the body t seconds into it, in the terms of moves.js: lean, turn, roll,
// s, y and the turns of the joints. Nobody sways. The hero takes up a pose, holds it quite still, and now and then does something.
import { path } from './moves.js';

export const WAIT = 1.1;      // seconds of standing still before the hero takes an interest
const FIRST = 0.9, EVERY = 5.2;      // when the first gesture comes, and how long from one to the next

// Things that look alike before they are identified get the same look, so this goes by class, and by name only where NetHack
// always tells: a chest is a chest (test/inspect.test.js checks).
const NAMED = { 'large box': 'knock', chest: 'knock', 'ice box': 'knock', boulder: 'shove', 'heavy iron ball': 'shove', 'iron chain': 'shove' };
const CLASS = { weapon: 'reach', armor: 'measure', ring: 'peer', amulet: 'peer', gem: 'peer', tool: 'tinker', food: 'sniff', potion: 'swirl', scroll: 'read', spellbook: 'read', wand: 'wary', coin: 'gloat', rock: 'shove', ball: 'shove', chain: 'shove', venom: 'wary' };
export function wayFor(thing, blind = false) {
  if (!thing || !['object', 'corpse', 'statue'].includes(thing.kind)) return null; if (blind) return 'feel';
  return thing.kind === 'corpse' ? 'poke' : thing.kind === 'statue' ? 'mimic' : NAMED[thing.name] || CLASS[thing.cls] || 'tinker';
}

// Each gives the pose it holds and what it does for `long` seconds, p from 0 to 1 of the way through. A gesture is added to the
// pose, and starts and ends at nothing. The camera is high, so chins stay up, or all there is to see is a hat. `near` is the hand that is free to reach out, `far` the other one.
const tap = (p, at, by, wide = 0.09) => path(p, [0, 0], [at - wide, 0], [at, by], [at + wide, 0], [1, 0]);
const hold = (p, by, from = 0.2, to = 0.8) => path(p, [0, 0], [from, by], [to, by], [1, 0]);
const WAYS = {
  // Follows the writing down the page a line at a time, then nods.
  read: { pose: { lean: 0.2, s: 0.95, head: [0.1, 0, 0], near: [-0.35, -0.35, 0], far: [-0.35, 0.35, 0] }, long: 2.2, does: (p) => ({ head: [p < 0.62 ? 0.07 * Math.min(3, Math.floor(p * 6.4)) : tap(p, 0.82, 0.2) + path(p, [0, 0.21], [0.62, 0.21], [0.72, 0], [1, 0]), 0, 0] }) },
  // Nose down, two sniffs, and a hand to the belly.
  sniff: { pose: { lean: 0.36, s: 0.88, head: [-0.12, 0, 0], near: [0.35, 0, 0], far: [0.35, 0, 0] }, long: 1.7, does: (p) => ({ lean: tap(p, 0.12, 0.09, 0.07) + tap(p, 0.28, 0.11, 0.07) - hold(p, 0.24, 0.5, 0.85), s: tap(p, 0.12, 0.05, 0.07) + tap(p, 0.28, 0.06, 0.07), near: [-hold(p, 0.9, 0.55, 0.85), -hold(p, 0.7, 0.55, 0.85), 0] }) },
  // Is it dead? Two prods, and back in a hurry.
  poke: { pose: { lean: 0.2, s: 0.95, head: [-0.06, 0, 0.16], near: [-0.55, -0.1, 0], far: [0.4, 0, 0] }, long: 1.5, does: (p) => ({ lean: tap(p, 0.18, 0.12) + tap(p, 0.4, 0.14) - hold(p, 0.42, 0.56, 0.72), near: [tap(p, 0.18, 0.4) + tap(p, 0.4, 0.45) - hold(p, 0.6, 0.56, 0.72), 0, 0], y: tap(p, 0.56, 0.07) }) },
  // Runs a hand along it from end to end, and approves.
  reach: { pose: { lean: 0.26, s: 0.92, head: [-0.08, 0, -0.14], near: [-0.3, 0.1, 0], far: [0.3, 0, 0] }, long: 1.8, does: (p) => ({ near: [-hold(p, 0.12, 0.1, 0.6), path(p, [0, 0], [0.12, 0.35], [0.6, -0.65], [0.75, 0], [1, 0]), 0], head: [tap(p, 0.8, 0.22), 0, 0] }) },
  // Would it fit? Hands apart for the size of it, then to their own chest, with a look down.
  measure: { pose: { lean: 0.17, s: 0.96, head: [0.02, 0, 0], near: [-0.6, 0.3, 0], far: [-0.6, -0.3, 0] }, long: 2, does: (p) => ({ lean: -hold(p, 0.2, 0.25, 0.75), near: [-hold(p, 0.2, 0.25, 0.75), -hold(p, 0.85, 0.25, 0.75), 0], far: [-hold(p, 0.2, 0.25, 0.75), hold(p, 0.85, 0.25, 0.75), 0], head: [hold(p, 0.14, 0.3, 0.7), 0, 0] }) },
  // Down low for something small: one eye to it, then the other.
  peer: { pose: { lean: 0.36, s: 0.8, head: [-0.16, 0, 0.2], near: [0.25, 0, 0], far: [0.25, 0, 0] }, long: 1.8, does: (p) => ({ head: [0, 0, -hold(p, 0.42, 0.12, 0.82)], lean: hold(p, 0.07, 0.2, 0.6) }) },
  // Level with the bottle, and a flick of a finger to see it swirl.
  swirl: { pose: { lean: 0.28, s: 0.82, head: [-0.16, 0, 0.26], near: [-0.35, 0, 0], far: [0.3, 0, 0] }, long: 1.5, does: (p) => ({ near: [-tap(p, 0.2, 0.45), 0, 0], lean: hold(p, 0.09, 0.4, 0.7), head: [0, 0, -tap(p, 0.62, 0.16)] }) },
  // At arm's length. A finger goes out, touches it, and comes straight back.
  wary: { pose: { lean: -0.1, s: 0.98, head: [0.1, 0, 0], near: [-0.3, 0, 0], far: [-0.7, 0.5, 0] }, long: 1.7, does: (p) => ({ lean: path(p, [0, 0], [0.45, 0.32], [0.53, 0.32], [0.6, -0.1], [0.8, -0.06], [1, 0]), near: [path(p, [0, 0], [0.45, -0.5], [0.53, -0.5], [0.6, 0.5], [0.8, 0.3], [1, 0]), 0, 0], y: tap(p, 0.62, 0.05, 0.07) }) },
  // Mine! A little hop, and hands together.
  gloat: { pose: { lean: 0.24, s: 0.86, head: [-0.12, 0, 0], near: [-0.6, -0.5, 0], far: [-0.6, 0.5, 0] }, long: 1.3, does: (p) => ({ y: tap(p, 0.2, 0.07) + tap(p, 0.42, 0.05), s: tap(p, 0.2, 0.14) + tap(p, 0.42, 0.1), near: [tap(p, 0.62, 0.2, 0.06) + tap(p, 0.8, 0.2, 0.06), 0, 0], far: [-tap(p, 0.62, 0.2, 0.06) - tap(p, 0.8, 0.2, 0.06), 0, 0] }) },
  // Knocks on the lid, and listens.
  knock: { pose: { lean: 0.26, s: 0.9, head: [-0.06, 0, 0], near: [-0.45, 0, 0], far: [-0.3, 0, 0] }, long: 2, does: (p) => ({ near: [-tap(p, 0.1, 0.35, 0.06) - tap(p, 0.24, 0.35, 0.06), 0, 0], lean: hold(p, 0.12, 0.45, 0.82), head: [0, 0, hold(p, 0.42, 0.45, 0.82)] }) },
  // A hand to the chin, and a prod to see what it does.
  tinker: { pose: { lean: 0.22, s: 0.94, head: [-0.04, 0, 0.12], near: [-0.2, 0, 0], far: [-1.5, 0.75, 0] }, long: 1.7, does: (p) => ({ near: [-tap(p, 0.2, 0.5), 0, 0], lean: tap(p, 0.2, 0.1), head: [0, 0, -hold(p, 0.26, 0.42, 0.8)] }) },
  // Both hands on it, a good shove, and it is not going anywhere.
  shove: { pose: { lean: 0.26, s: 0.93, near: [-0.7, 0, 0], far: [-0.7, 0, 0] }, long: 1.6, does: (p) => ({ lean: path(p, [0, 0], [0.15, -0.1], [0.32, 0.2], [0.58, 0.2], [0.72, -0.12], [1, 0]), s: hold(p, -0.09, 0.3, 0.58), head: [hold(p, 0.2, 0.3, 0.58), 0, 0] }) },
  // Looks a statue in the eye, and strikes a pose of their own.
  mimic: { pose: { lean: -0.05, head: [-0.08, 0, 0.14] }, long: 2, does: (p) => ({ s: hold(p, 0.05, 0.15, 0.8), near: [-hold(p, 2.1, 0.15, 0.8), 0, 0], far: [hold(p, 0.3, 0.15, 0.8), -hold(p, 0.5, 0.15, 0.8), 0], head: [0, 0, -hold(p, 0.14, 0.15, 0.8)] }) },
  // Blind: both hands go over it in turn.
  feel: { pose: { lean: 0.34, s: 0.86, head: [-0.24, 0, 0], near: [-0.5, 0, 0], far: [-0.5, 0, 0] }, long: 1.8, does: (p) => ({ near: [tap(p, 0.15, 0.3) + tap(p, 0.55, 0.3), 0, 0], far: [tap(p, 0.35, 0.3) + tap(p, 0.75, 0.3), 0, 0] }) },
};
export const INSPECTIONS = Object.keys(WAYS);

// `free` is the hand with nothing in it: 'right' or 'left'. The sides are mirror images, so a pose is written once, for the right.
// `up` is for whoever cannot bend down to it, in the air or in the saddle: they only look. `calm` leaves the gestures out.
// `head` is whether the body has a head that turns. One that has not tips over as a whole.
export function inspect(way, t, { free = 'right', up = false, calm = false, head = true } = {}) {
  const { pose, long, does } = WAYS[way], since = t - FIRST, p = calm || since < 0 ? 0 : (since % EVERY) / long, g = p > 0 && p < 1 ? does(p) : {}, side = free === 'right' ? 1 : -1;
  const add = (k) => (pose[k] || 0) + (g[k] || 0), joint = (k) => [0, 1, 2].map((i) => (pose[k]?.[i] || 0) + (g[k]?.[i] || 0)), turned = ([x, y, z]) => [x, side * y, side * z], h = turned(joint('head'));
  if (up) return { lean: 0.12, head: [h[0] + 0.15, h[1], h[2]], ...(!head && { roll: h[2] * 0.5 }) };
  return { lean: add('lean'), y: Math.max(0, add('y')), s: 1 + (pose.s ? pose.s - 1 : 0) + (g.s || 0), head: h, ...(!head && { roll: h[2] * 0.5 }), [free]: turned(joint('near')), [side > 0 ? 'left' : 'right']: turned(joint('far')) };
}
// Part of the way into a pose, for getting into it and out of it again.
export function partly(pose, w) {
  if (w >= 1) return pose; const out = {}; for (const [k, v] of Object.entries(pose)) out[k] = Array.isArray(v) ? v.map((x) => x * w) : k === 's' ? 1 + (v - 1) * w : v * w; return out;
}
