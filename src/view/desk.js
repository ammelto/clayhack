// The bench that the title is on (title.js): what stands on it round the tiny rack with the heroes, and the rest of the workshop behind it, all in the sizes of the workshop (size.js). It is needed before anything else is there (start.js), so there is no three.js here.
// Whoever works there makes miniatures, and has the things for it. In the shed there are few of them at first, and then more and better ones.
import { MINI } from './size.js';
import { BENCH } from './specs.js';

const L = Math.PI / 2;
export const K = 1.4 * MINI, SPOT = { x: 0, y: BENCH, z: 8.6 };      // K: how many times as big everything is where the heroes are as high as on the title. SPOT: where on the bench the rack stands: the middle of it, at the back
// The small kiln, which turns its side to us, with the settings on it (kiln.js), and its mouth away from the rack. size, and shut, where its door is: as in the ending (KILN in models/props/mini.js). from: the middle of that side, seen from where the kiln stands, and high, wide: how much room there is on it, all three in the sizes of the model.
export const KILN = { x: -1.3, y: BENCH, z: 6.1, turn: -L, size: 0.6, shut: [0.47, 1.105], from: [-0.02, 1.39, 1.25], high: 2.06, wide: 1.9 };
// How far the room goes, from wall to wall and up. What is further down than the bench is never seen, and what is past the walls neither.
const ROOM = { x0: -9.5, x1: 9.5, y0: 0, y1: 21, z0: 0, z1: 17 }, TOP = { x: -0.4, z: 7.6, w: 11, d: 6.8 };      // TOP: the bench itself
// What lies round the rack: [what, to the right, to the front, turned], and from which step on it is there (shed.js). 6 is the class.
const ROUND = [['brushes', 1.8, -2.3, 0.4, 1], ['paints', 0.98, -0.9, -0.25, 1], ['helper', 0.3, -2.1, 0.25, 3], ['palette', 1.5, -1.5, 0.5, 4], ['magnifier', -0.45, -0.95, 0.5, 5]], FURTHER = 0.6;      // FURTHER: how much further back all of it is behind the tall box, which is longer
export const WHOOPS = { x: 5.7, z: 0 };      // where the shelf with the finished pieces is at the back (whoops.js), to the right of the rack
// The one thing that lies so near to the rack that it is as sharp as that: a brush. In the sizes of the title.
export const BY = { name: 'mini-brush', x: 22.2, y: 0.24, z: 13.8, turn: 2.2, size: K };

// A room with that in it: { ...room, things }. put(o, ...walls) adds something, and has to be told what the bench is like: `make` and what goes with it.
export function roomOf(step, bench, { tall, ...more }, fill) {
  const things = [], put = (o, ...walls) => things.push({ turn: 0, size: 1, y: 0, walls, ...o }); put({ ...TOP, ...bench });
  put({ name: 'mini-kiln', x: KILN.x, y: KILN.y, z: KILN.z, turn: KILN.turn, size: KILN.size }); put({ name: 'mini-kiln-door', x: KILN.x - KILN.shut[1] * KILN.size, y: BENCH + KILN.shut[0] * KILN.size, z: KILN.z, turn: KILN.turn, size: KILN.size }); for (const [name, dx, dz, turn, from] of ROUND) if (step >= from) put({ name: `mini-${name}`, x: SPOT.x + dx, y: BENCH, z: SPOT.z + dz - (tall ? FURTHER : 0), turn });
  fill(put); return { ...ROOM, ends: [0, 12], ...more, things };      // the storeroom is to the left of it (store.js)
}
