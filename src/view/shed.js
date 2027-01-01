// Where it all begins: a shed, before there is a class to go to. One person works here, and is never seen. The shelves with the heroes stand where the rack of the clay class is (classroom.js), and are as high, so
// that whoever chooses one finds them in the same places, and the camera goes the same ways (title.js). What is different is all that is round them. It is poor, but it is warm, and somebody takes care of it.
// It gets better in steps, 1 to 5, and nobody is told: the room says it. After that comes the class. What the shed is built of is in room.js, and what is in it in models/props/shed.js. This is needed before anything else is there (start.js), so nothing big may be imported here.
import { ROLES } from '../game/roles.js';
import { KILN, PUSHED, RACK, TALL, classOf, petAt, rackFor, sculptsOf, seatOf } from './classroom.js';

export const CLASS = 6;      // the step at which one goes to the class
// The boards are those of the rack, without the topmost one: there is less to put on it.
const shelves = (rack, top) => ({ ...rack, high: rack.boards[top] + 1.9, boards: rack.boards.slice(0, top + 1), shed: true });
export const SHELVES = shelves(RACK, 3), HIGHER = shelves(TALL, 5), DRUM = { x: -10.75, z: 2.5, size: 0.72 };      // DRUM: the small kiln, with the settings on its front
// Where the rain comes in: [x, z, how wide to either side]. Down a wall it only leaves a stain. Where it drips on the floor there is a pail, and where it would drip on the shelves, one on the topmost board.
const DROPS = { wide: [[-9.1, 0, 0.95], [-6.5, 4.1, 0.6], [5.3, 4, 0.55]], tall: [[-3.3, 0, 0.9], [5.25, 4.1, 0.6]] };

// The light of it: one bulb, and what comes in between the planks. bulb: where that hangs. from: where the light seems to come from, lower than the bulb, as it does from a wall that is lit by it, or the boards would leave those below them in the dark.
// key, fill, rim, dark: as in title.js. reach, much: how far the light of the bulb itself goes, and how bright it is.
const LIGHT = { key: [0xffd6a2, 2.1], from: [0.62, 0.52, 1], fill: [0xbcb8c6, 0x745e52, 1.1], rim: [0x9fb6e0, 0.35], dark: 0x2a1f1c, torch: [0xffc888, 52, 26] };

export function shedOf(step, rack) {
  const things = [], put = (o, ...walls) => things.push({ turn: 0, size: 1, y: 0, walls, ...o }), tall = !!rack.tall, W = 15.4, [low] = rack.boards, top = rack.boards.at(-1), wet = step < 2, on = (o, y) => put({ z: rack.z, y, ...o }, 'back');
  put({ make: 'planks', x: 0, z: rack.z, w: rack.w, d: rack.d, high: rack.high, boards: rack.boards }, 'back');
  ROLES.forEach((role, n) => { const s = seatOf(n, rack); on({ creature: role.model, level: 1, x: s.x, z: s.z, turn: -s.x * 0.03, size: 1.55, hero: n }, s.y); });
  for (const [name, creature, turn] of [['cat', 'kitten', 0.45], ['dog', 'little dog', -0.35]]) { const s = petAt(name, rack); on({ creature, x: s.x, turn, size: 1.4 }, s.y); }
  // Below them is what was made here and did not come out as it was meant to. It is kept all the same.
  on({ name: 'class-whoops', x: tall ? -2.9 : -5, size: 0.95 }, low); on({ name: 'class-balls', x: tall ? 0.4 : -1.2, turn: 0.4, size: 0.9 }, low); on({ name: 'class-cylinder', x: tall ? 2.5 : 1.6, size: 0.8 }, low); if (!tall) { on({ name: 'class-cup', x: 4 }, low); on({ name: 'class-tools', x: 6.1, turn: 0.3, size: 0.85 }, low); }
  // The one piece that is being worked on, on a crate, and whoever works on it has just got up.
  const bulb = tall ? [0.2, top + 3.3, 4.2] : [3.4, 12.75, 4.2]; put({ make: 'bulb', x: bulb[0], y: bulb[1], z: bulb[2] }); const C = { x: 9.1, z: 5.6, high: 2.9 }; put({ make: 'crate', x: C.x, z: C.z, w: 3.5, d: 2.8, high: C.high, turn: -0.14 });
  put({ creature: 'dwarf', x: C.x - 0.35, y: C.high, z: C.z, turn: -0.5, size: 1.75, raw: true }); put({ name: 'class-mug', x: C.x + 1.2, y: C.high, z: C.z + 0.5, turn: 0.7, size: 0.8 }); put({ name: 'shop-stool', x: 12.1, z: 4.2, turn: 0.5, size: PUSHED });
  // Round the walls: the kiln, the door with the key beside it, and the flyer.
  put({ name: 'shed-kiln', ...DRUM }, 'back'); put({ name: 'shed-door', x: 12.7, z: 0, size: 0.94 }, 'back'); put({ name: 'shed-key', x: 9.75, y: 5.5, z: 0, size: 0.95 }, 'back'); put({ name: 'shop-broom', x: 10.3, z: 0.35, turn: 0.1, size: 1.05 }, 'back');
  const F = { x: 9.63, y: 8, size: 0.85 }; put({ name: `shed-flyer-${Math.min(step, 5)}`, x: F.x, y: F.y, z: 0.02, size: F.size }, 'back'); put({ sign: [{ text: 'CLAY', head: true }, { text: 'CLASS', head: true }, { text: 'all welcome' }], bare: true, x: F.x, y: F.y + 0.1, z: 0.16, w: 1.2, h: 1.2, big: 0.4 }, 'back');
  // Where it drips there is a pail. Flowers stand where there is no room for anything else.
  const drops = DROPS[tall ? 'tall' : 'wide']; if (wet) drops.filter(([, z]) => z).forEach(([x, z], i) => put({ name: 'shed-pail', x, z, turn: i * 2.2 + 0.3, size: 1.05 - 0.2 * i })); on({ name: 'shed-jar', x: tall ? 4.4 : 2.85, size: 1.05 }, low);
  return { x0: -W, x1: W, y0: 0, y1: 40, z0: 0, z1: 42, things, built: 'planks', gaps: 1, leaks: drops.map((l) => [...l, wet ? 1 : 0]) };
}

// Everything about the place at some step, for a picture of this shape: { step, rack, kiln, light, room() }. light is only said for the shed: the class has the sun.
export function placeAt(step, aspect) {
  if (!(step < CLASS)) { const rack = rackFor(aspect); return { step: CLASS, rack, kiln: KILN, light: null, room: () => classOf(rack) }; }
  const rack = aspect < 0.95 ? HIGHER : SHELVES; return { step, rack, kiln: DRUM, light: LIGHT, room: () => shedOf(step, rack) };
}
// What there is to sculpt for it, as onRack says it for the class.
export const sculptsAt = (step, aspect) => { const p = placeAt(step, aspect); return sculptsOf(p.room(), p.rack); };
