// Where it all begins: a shed, before there is a class to go to. One person works here, and is never seen. The tiny rack with the heroes is as big as that of the class (classroom.js), so
// that whoever chooses one finds them in the same places, and the camera goes the same ways (title.js). What is different is what it is made of, and all that is round it. It is poor, but it is warm, and somebody takes care of it.
// It gets better in steps, 1 to 5, and nobody is told: the room says it. After that comes the class. What the shed is built of is in room.js, and what is in it in models/props/shed.js. This is needed before anything else is there (start.js), so nothing big may be imported here.
import { RACK, TALL, besideThem, castOn, classOf, house, rackFor, roundOf, sculptsOf, standOf } from './classroom.js';
import { BY, PRIDE, WHOOPS, roomOf } from './desk.js';
import { prideWith, shelfWith } from './whoops.js';

export const CLASS = 6;      // the step at which one goes to the class
// The boards are those of the rack, without the topmost one: there is less to put on it.
const shelves = (rack, top) => ({ ...rack, high: rack.boards[top] + 1.9, boards: rack.boards.slice(0, top + 1), shed: true });
export const SHELVES = shelves(RACK, 3), HIGHER = shelves(TALL, 6);
// Where the rain comes in: [x, z, how wide to either side]. Down the wall it only leaves a stain. Where it drips there is a pail.
const DROPS = [[-3, 0, 0.5], [1.05, 2.5, 0.4]];

// The light of it: one bulb, and what comes in between the planks, and from the fourth step on the morning, through a window. from: where the light seems to come from, lower than the bulb, as it does from a wall that is lit by it, or the
// boards would leave those below them in the dark. key, fill, rim, dark: as in title.js. torch: the colour of the bulb itself, how bright it is, and how far its light goes.
const BULB = { key: [0xffd6a2, 2.1], from: [0.62, 0.52, 1], fill: [0xbcb8c6, 0x745e52, 1.1], rim: [0x9fb6e0, 0.35], dark: 0x2a1f1c, torch: [0xffc888, 52, 26] }, SHADED = { ...BULB, torch: [0xffd090, 66, 24] }, WINDOW = { ...BULB, key: [0xffe8c8, 2.5], fill: [0xc2cee6, 0x846c5e, 1.35], rim: [0xd4e6ff, 1.5], dark: 0x3a302c, torch: [0xffd090, 36, 24] };
const LIGHTS = [BULB, BULB, SHADED, WINDOW, WINDOW]; export const GAPS = [1, 0.55, 0.4, 0.28, 0.2];      // GAPS: how much of the day still shows between the planks, as more and more of them are stopped up

// The rack, with the heroes and some of what they meet down there.
export function shedOf(step, rack) { const things = [], on = (o, y) => things.push({ turn: 0, size: 1, walls: [], z: rack.z, y, ...o }); on({ make: 'stand', x: 0, w: rack.w, d: rack.d, high: rack.high, boards: rack.boards }, 0); castOn(rack, on); besideThem(rack, on); house(rack, on); return standOf(rack, things); }
// The shed round it, in the sizes of the workshop. What one sees of it is what is over the bench: a strip of the wall, and the bulb. tall: for an upright picture, which shows less to the sides and more above.
// pieces: what the player has made so far (game/venue.js), which is on the shelf at the back.
// 1: where it drips there is a pail. 2: the roof is mended, and where the pail was the clay stays dry. 3: a bench, a shade for the bulb, and a glaze. 4: a window. 5: a sign.
export const shackRound = (step, tall = false, pieces = []) => roomOf(step, step < 3 ? { make: 'trestle', top: 'worn' } : { make: 'bench', boards: [1.15, 4.6], top: 'worn' }, { built: 'planks', gaps: GAPS[step - 1], leaks: DROPS.map((l) => [...l, step < 2 ? 1 : 0]) }, (put) => {
  put({ make: 'bulb', x: tall ? -0.6 : 0.5, y: tall ? 6.5 : 6.2, z: 2.6, shade: step > 2 }); put({ name: 'shed-key', x: -4.6, y: 7.1, z: 0, size: 0.95 }, 'back');
  shelfWith(put, pieces, WHOOPS); prideWith(put, pieces, PRIDE);
  const F = { x: 1.6, y: 5.85, size: 0.8 }; put({ name: `shed-flyer-${Math.min(step, 5)}`, x: F.x, y: F.y, z: 0.02, size: F.size }, 'back'); put({ sign: [{ text: 'CLAY', head: true }, { text: 'CLASS', head: true }, { text: 'all welcome' }], bare: true, x: F.x, y: F.y + 0.1, z: 0.16, w: 1.2, h: 1.2, big: 0.4 }, 'back');
  const [, [x, z]] = DROPS; put({ make: 'crate', x, z, w: 2.4, d: 2.4, high: 4 }); if (step < 2) { put({ name: 'shed-pail', x, y: 4, z, turn: 0.3, size: 0.95 }); }
  else { put({ name: 'shed-patch', x: -6.6, y: 7.6, z: 0 }, 'back'); put({ name: 'shop-bags', x: x + 0.1, y: 4, z: z - 0.4, turn: 0.05, size: 0.42 }); if (step > 2) put({ name: 'shop-bucket-glaze', x: x - 0.5, y: 4, z: z + 0.6, turn: 0.5, size: 0.42 }); }
  if (step > 3) put({ name: 'shop-window', x: -1.6, y: 7.5, z: 0, size: 0.85 }, 'back'); if (step > 4) { const [sx, sy, k] = [3.7, 7.75, 0.8]; put({ name: 'shed-sign', x: sx, y: sy, z: 0, size: k }, 'back'); put({ sign: [{ text: 'POTTERY', head: true }], bare: true, ink: '#f3e4bd', x: sx, y: sy, z: 0.28 * k, w: 4.5 * k, h: 1.3 * k, big: 1.25 * k }, 'back'); }
});

// Everything about the place at some step, for a picture of this shape, with what has been made so far: { step, rack, light, top, room(), round() }. room: the rack, and round: the workshop. light is only said for the shed: the class has the sun. top: what the bench is like (yonder.js).
export function placeAt(step, aspect, pieces = []) {
  const tall = rackFor(aspect) === TALL; if (!(step < CLASS)) { const rack = rackFor(aspect); return { step: CLASS, rack, light: null, top: 'canvas', room: () => classOf(rack), round: () => roundOf(pieces) }; }
  const rack = tall ? HIGHER : SHELVES; return { step, rack, light: LIGHTS[step - 1], top: 'worn', room: () => shedOf(step, rack), round: () => shackRound(step, tall, pieces) };
}
// What there is to sculpt for it.
export const sculptsAt = (step, aspect, pieces = []) => { const p = placeAt(step, aspect, pieces); return sculptsOf({ things: [...p.room().things, BY, ...p.round().things] }, p.rack); };
