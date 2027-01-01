// Where it all begins: a shed, before there is a class to go to. One person works here, and is never seen. The shelves with the heroes stand where the rack of the clay class is (classroom.js), and are as high, so
// that whoever chooses one finds them in the same places, and the camera goes the same ways (title.js). What is different is all that is round them. It is poor, but it is warm, and somebody takes care of it.
// It gets better in steps, 1 to 5, and nobody is told: the room says it. After that comes the class. What the shed is built of is in room.js, and what is in it in models/props/shed.js. This is needed before anything else is there (start.js), so nothing big may be imported here.
import { KILN, PUSHED, RACK, TALL, WIDE, bestAt, castOn, classOf, keptAs, onKept, rackFor, sculptsOf } from './classroom.js';
import { sorted } from './kept.js';

export const CLASS = 6;      // the step at which one goes to the class
// The boards are those of the rack, without the topmost one: there is less to put on it.
const shelves = (rack, top) => ({ ...rack, high: rack.boards[top] + 1.9, boards: rack.boards.slice(0, top + 1), shed: true });
export const SHELVES = shelves(RACK, 3), HIGHER = shelves(TALL, 6), DRUM = { x: -10.75, z: 2.5, size: 0.72 };      // DRUM: the small kiln, with the settings on its front
// Where the rain comes in: [x, z, how wide to either side]. Down a wall it only leaves a stain. Where it drips on the floor there is a pail, and where it would drip on the shelves, one on the topmost board.
const DROPS = { wide: [[-9.1, 0, 0.95], [-6.5, 4.1, 0.6], [5.3, 4, 0.55]], tall: [[-3.3, 0, 0.9], [5.25, 4.1, 0.6]] };

// The light of it: one bulb, and what comes in between the planks, and from the fourth step on the morning, through a window. from: where the light seems to come from, lower than the bulb, as it does from a wall that is lit by it, or the
// boards would leave those below them in the dark. key, fill, rim, dark: as in title.js. torch: the colour of the bulb itself, how bright it is, and how far its light goes.
const BULB = { key: [0xffd6a2, 2.1], from: [0.62, 0.52, 1], fill: [0xbcb8c6, 0x745e52, 1.1], rim: [0x9fb6e0, 0.35], dark: 0x2a1f1c, torch: [0xffc888, 52, 26] }, SHADED = { ...BULB, torch: [0xffd090, 66, 24] }, WINDOW = { ...BULB, key: [0xffe8c8, 2.5], fill: [0xc2cee6, 0x846c5e, 1.35], rim: [0xd4e6ff, 1.5], dark: 0x3a302c, torch: [0xffd090, 36, 24] };
const LIGHTS = [BULB, BULB, SHADED, WINDOW, WINDOW]; export const GAPS = [1, 0.55, 0.4, 0.28, 0.2];      // GAPS: how much of the day still shows between the planks, as more and more of them are stopped up

// What the player has made so far (game/venue.js), the oldest first. Only the newest few are out. With many, the pots make room for them.
const FEW = 3, MANY = 6, PROUD = { x: 12.1, y: 9.45, z: 1.05, w: 4.3 };      // PROUD: the board by the door, for whoever got out alive. Nobody puts it up before there is something to stand on it

export function shedOf(step, rack, pieces = []) {
  const things = [], put = (o, ...walls) => things.push({ turn: 0, size: 1, y: 0, walls, ...o }), tall = !!rack.tall, { lost, won } = sorted(pieces, tall ? 5 : MANY, tall ? 1 : 2), W = 15.4, [low] = rack.boards, top = rack.boards.at(-1), wet = step < 2, on = (o, y) => put({ z: rack.z, y, ...o }, 'back');
  put({ make: 'planks', x: 0, z: rack.z, w: rack.w, d: rack.d, high: rack.high, boards: rack.boards }, 'back');
  castOn(rack, on);
  // Below them is the whoops shelf: first only pots that did not come out as they were meant to, and then the games that did not either, the newest first. All of it is kept. Whoever got out alive has a place of their own.
  if (tall) { onKept(rack, on, lost); on({ name: 'class-balls', x: -3.2, turn: 0.4, size: 0.9 }, low); on({ name: 'class-cylinder', x: 0.2, size: 0.8 }, low); on({ name: 'class-tools', x: 3.4, turn: 0.3, size: 0.85 }, low); if (lost.length < 5) on({ name: 'shed-jar', x: 4.6, size: 0.95 }, rack.boards[rack.kept]); }
  else {
    const few = lost.length <= FEW; if (few) on({ name: 'class-whoops', x: lost.length ? 2.2 : -5, size: 0.95 }, low); lost.forEach((p, i) => on({ ...keptAs(p, i), x: -6.5 + i * WIDE }, low)); if (!lost.length) { on({ name: 'class-balls', x: -1.2, turn: 0.4, size: 0.9 }, low); on({ name: 'class-cylinder', x: 1.6, size: 0.8 }, low); }
    on({ name: 'class-tools', x: 6.5, turn: 0.3, size: 0.85 }, low); if (few) on({ name: 'shed-jar', x: lost.length ? 4.6 : 2.95, size: 1.05 }, low); if (!lost.length) on({ name: 'class-cup', x: 4.1 }, low); on({ sign: [{ text: 'WHOOPS SHELF', head: true }], x: -5, z: rack.z + rack.d / 2 + 0.17, tilt: 0.03, w: 3.2, h: 0.62 }, low - 0.44);
  }
  if (tall) won.forEach((p) => { const at = bestAt(rack); on({ ...keptAs(p), ...at }, at.y); }); else if (won.length) { put({ make: 'ledge', x: PROUD.x, z: PROUD.z, w: PROUD.w, d: 2.1, boards: [PROUD.y] }, 'back'); won.forEach((p, i) => put({ ...keptAs(p, i), x: PROUD.x - 1.02 + i * 2.05, y: PROUD.y, z: PROUD.z + 0.2, size: 0.92 }, 'back')); }
  // The one piece that is being worked on, on a crate at first and then on a bench, and whoever works on it has just got up.
  const bulb = tall ? [0.2, top + 3.3, 4.2] : [3.4, 12.75, 4.2]; put({ make: 'bulb', x: bulb[0], y: bulb[1], z: bulb[2], shade: step > 2 }); const C = { x: 9.1, z: 5.6, high: 2.9, turn: -0.14 }, B = { x: 9.65, z: 6, high: 3.5, turn: 0 }, at = step < 3 ? C : B;
  if (step < 3) put({ make: 'crate', x: C.x, z: C.z, w: 3.5, d: 2.8, high: C.high, turn: C.turn }); else { put({ make: 'bench', x: B.x, z: B.z, w: 4, d: 2.5, boards: [1.15, B.high] }); put({ name: 'shop-bags', x: B.x - 0.1, y: 1.15, z: B.z, turn: 0.1, size: 0.5 }); }
  put({ creature: 'dwarf', x: at.x - 0.35, y: at.high, z: at.z, turn: -0.5, size: 1.75, raw: true }); put({ name: 'class-mug', x: at.x + 1.2, y: at.high, z: at.z + 0.5, turn: 0.7, size: 0.8 }); put({ name: 'shop-stool', x: 12.1, z: 4.2, turn: 0.5, size: PUSHED });
  // Round the walls: the kiln, the door with the key beside it, and the flyer.
  put({ name: 'shed-kiln', ...DRUM }, 'back'); put({ name: 'shed-door', x: 12.7, z: 0, size: 0.94 }, 'back'); put({ name: 'shed-key', x: 9.75, y: 5.5, z: 0, size: 0.95 }, 'back'); put({ name: 'shop-broom', x: 10.3, z: 0.35, turn: 0.1, size: 1.05 }, 'back');
  const F = { x: 9.63, y: 8, size: 0.85 }; put({ name: `shed-flyer-${Math.min(step, 5)}`, x: F.x, y: F.y, z: 0.02, size: F.size }, 'back'); put({ sign: [{ text: 'CLAY', head: true }, { text: 'CLASS', head: true }, { text: 'all welcome' }], bare: true, x: F.x, y: F.y + 0.1, z: 0.16, w: 1.2, h: 1.2, big: 0.4 }, 'back');
  // 1: where it drips there is a pail. 2: the roof is mended, and there is a shelf where things stay dry. 3: a bench, and a shade for the bulb. 4: a window. 5: a sign, and a rug.
  const drops = DROPS[tall ? 'tall' : 'wide']; if (wet) drops.filter(([, z]) => z).forEach(([x, z], i) => put({ name: 'shed-pail', x, z, turn: i * 2.2 + 0.3, size: 1.05 - 0.2 * i }));
  else { put({ name: 'shed-patch', x: tall ? -4.75 : -9.1, y: tall ? top + 4 : 13.2, z: 0, size: tall ? 0.68 : 1, turn: 0 }, 'back'); const y = 8.1, z = 0.85; put({ make: 'ledge', x: -11, z, w: 5, d: 1.7, boards: [y] }, 'back'); put({ name: 'shop-bags', x: -11.9, y, z, turn: 0.05, size: 0.6 }, 'back'); if (step > 2) put({ name: 'shop-bucket-glaze', x: -9.3, y, z, turn: 0.5, size: 0.62 }, 'back'); }
  if (step > 3) put({ name: 'shop-window', x: tall ? 4 : 11.75, y: tall ? top + 4.5 : 12.1, z: 0, size: tall ? 0.62 : 0.85 }, 'back');
  if (step > 4) { const [x, y, k] = tall ? [-2.45, top + 3.95, 0.42] : [-11, 10.75, 0.8]; put({ name: 'shed-sign', x, y, z: 0, size: k }, 'back'); put({ sign: [{ text: 'POTTERY', head: true }], bare: true, ink: '#f3e4bd', x, y, z: 0.28 * k, w: 4.5 * k, h: 1.3 * k, big: 1.25 * k }, 'back'); put({ name: 'shed-rug', x: 0, z: 4.9 }); }
  return { x0: -W, x1: W, y0: 0, y1: tall ? 44 : 40, z0: 0, z1: 42, things, built: 'planks', gaps: GAPS[step - 1], leaks: drops.map((l) => [...l, wet ? 1 : 0]) };
}

// Everything about the place at some step, for a picture of this shape, with what has been made so far: { step, rack, kiln, light, room() }. light is only said for the shed: the class has the sun.
export function placeAt(step, aspect, pieces = []) {
  if (!(step < CLASS)) { const rack = rackFor(aspect); return { step: CLASS, rack, kiln: KILN, light: null, room: () => classOf(rack, pieces) }; }
  const rack = rackFor(aspect) === TALL ? HIGHER : SHELVES; return { step, rack, kiln: DRUM, light: LIGHTS[step - 1], room: () => shedOf(step, rack, pieces) };
}
// What there is to sculpt for it, as onRack says it for the class.
export const sculptsAt = (step, aspect, pieces = []) => { const p = placeAt(step, aspect, pieces); return sculptsOf(p.room(), p.rack); };
