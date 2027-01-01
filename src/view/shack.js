// The rooms the work goes on in, for as long as that is a shed: round the table and the rack (shop.js), round the kiln and under the finished sculpture (plinth.js). It is the same shed as the one of the title (shed.js), seen from somewhere else, so
// what hangs by the door there hangs by the door here. There is one of everything, as there is one person: one stool, one mug, one key. Nobody tells how far the shed has got (game/venue.js): the room says it.
// Sizes are those of the workshop. No three.js here.
import { GAPS } from './shed.js';
import { BENCH } from './specs.js';

const L = Math.PI / 2, CURLS = 5, SHELF = [2.3, 5, 7.6];      // CURLS: how many flyers there are, each curled further than the one before
const planks = (step) => ({ built: 'planks', gaps: GAPS[step - 1] });
const putter = (things, y0 = 0) => (o, ...walls) => things.push({ turn: 0, size: 1, walls, ...o, y: y0 + (o.y || 0) });
// Shelves along a wall, with what was made here and did not come out as it was meant to, and what there is to work with. In the first shed the topmost board is still empty: the rain came in there.
function shelves(put, step, wall, x, z, turn = 0) {
  const at = (d) => ({ x: x + Math.cos(turn) * d, z: z - Math.sin(turn) * d, turn }); put({ make: 'planks', ...at(0), w: 7, d: 2.3, high: 9.2, boards: SHELF }, wall);
  for (const [name, d, board, size] of [['class-cylinder', -1.9, 0, 0.9], ['class-balls', 1.5, 0, 0.9], ['class-whoops', 0, 1, 0.62], ...(step > 1 ? [['class-cup', -1.8, 2, 0.95], ['class-cylinder', 1.4, 2, 0.75]] : [])]) put({ name, ...at(d), y: SHELF[board], size }, wall);
}
// The door, with the key on its nail and the flyer for the class beside it, on the wall to the right, x being where that is.
function door(put, step, x, z) {
  put({ name: 'shed-door', x, z, turn: -L, size: 0.94 }, 'right'); put({ name: 'shed-key', x, y: 5.5, z: z - 3, turn: -L, size: 0.95 }, 'right'); put({ name: `shed-flyer-${Math.min(step, CURLS)}`, x: x - 0.02, y: 8, z: z - 3.1, turn: -L, size: 0.85 }, 'right');
  put({ sign: [{ text: 'CLAY', head: true }, { text: 'CLASS', head: true }, { text: 'all welcome' }], bare: true, x: x - 0.16, y: 8.1, z: z - 3.1, turn: -L, w: 1.2, h: 1.2, big: 0.4 }, 'right'); put({ name: 'shop-broom', x: x - 0.1, z: z + 3.6, turn: -L, size: 1.05 }, 'right');
}
// Where the rain comes in, as long as nobody has been on the roof: a pail stands there. After that there is only the stain.
function drips(put, step, spots) { if (step < 2) spots.forEach(([x, z], i) => put({ name: 'shed-pail', x, z, turn: i * 2.2 + 0.3, size: 1.05 - 0.15 * i })); return spots.map(([x, z]) => [x, z, 0.6, step < 2 ? 1 : 0]); }

// What has been done to the shed by each step, as at the title. 2: the roof is mended. 4: a window. 5: a sign, and a rug where it once rained in. Each is [x, y] on the back wall, and the rug [x, z] on the floor.
function mended(put, step, z, { patch, window, sign, rug }) {
  if (step > 1) put({ name: 'shed-patch', x: patch[0], y: patch[1], z }, 'back'); if (step > 3 && window) put({ name: 'shop-window', x: window[0], y: window[1], z, size: 1.1 }, 'back'); if (step < 5) return;
  const [x, y] = sign, k = 0.8; put({ name: 'shed-sign', x, y, z, size: k }, 'back'); put({ sign: [{ text: 'POTTERY', head: true }], bare: true, ink: '#f3e4bd', x, y, z: z + 0.28 * k, w: 4.5 * k, h: 1.3 * k, big: 1.25 * k }, 'back'); put({ name: 'shed-rug', x: rug[0], z: rug[1] });
}
// 3: a bench in the place of the crate, with the mug on it. walls: which of them it stands against.
function bench(put, step, x, z, ...walls) {
  const high = step > 2 ? 3.5 : 2.9; if (step > 2) { put({ make: 'bench', x, z, w: 4, d: 2.5, boards: [1.15, high] }, ...walls); put({ name: 'shop-bags', x: x - 0.1, y: 1.15, z, turn: 0.1, size: 0.5 }, ...walls); } else put({ make: 'crate', x, z, w: 3.5, d: 2.8, high, turn: -0.14 }, ...walls);
  put({ name: 'class-mug', x: x + 0.6, y: high, z: z + 0.4, turn: 0.7, size: 0.8 }, ...walls);
}

// Round the table and the rack. d: where those are (shop.js), which is all a shed has to go by.
export function shackOf(step, { rack, work, d0, d1, d3, z0, y0, y1, stand }) {
  const things = [], put = putter(things, y0), hearth = Math.min(rack.x0 - 4.7, d0 - 4.6), x0 = hearth - 7.2, R = Math.max(rack.x1, d1), x1 = R + 15, z1 = d3 + 13, mid = (z0 + z1) / 2;
  // The old kiln is on the left, and what goes into it.
  put({ name: 'shop-kiln', x: hearth, z: z0 + 4.4, turn: 0.3, size: 1.12 }, 'back', '(left)'); put({ name: 'shop-logs', x: x0 + 0.5, z: z0 + 11.4, turn: L, size: 1.1 }, 'left'); put({ name: 'shop-apron', x: x0, y: 6, z: mid + 6, turn: L, size: 1.15 }, 'left');
  // On the right the shelves, a bag of clay, and a crate with the one mug on it.
  shelves(put, step, 'back', R + 5.4, z0 + 1.55); put({ name: 'shop-bags', x: R + 12, z: z0 + 1.8, turn: -0.1 }, 'back'); put({ make: 'bulb', x: R + 5.4, y: 13.4, z: z0 + 4.4, shade: step > 2 }); door(put, step, x1, work.z + 3);
  bench(put, step, R + 4.4, work.z + 1.5); mended(put, step, z0, { patch: [R + 11.6, 13.8], sign: [R + 11.6, 10.4], rug: [R + 9, work.z + 7] }); put({ name: 'shop-stool', x: d0 + 3.4, z: d3 + 1.9, turn: 1.3, size: 1.05, seat: true });
  if (step > 3) put({ name: 'shop-window', x: x0, y: 9.2, z: mid, turn: L, size: 1.35 }, 'left');
  const leaks = drips(put, step, [[R + 9, work.z + 7], [x0 + 3, mid + 6]]);
  // What the tower stands on.
  put({ make: 'planks', x: (rack.x0 + rack.x1) / 2, z: rack.z1 - stand.deep / 2, w: rack.x1 - rack.x0 + 0.7, d: stand.deep, high: BENCH - 0.35, boards: [stand.board, BENCH] });
  return { x0, x1, y0, y1, z0, z1, things, ...planks(step), leaks, hearth };
}

// Under the finished sculpture: boards laid on crates, for that is the largest table there is. w, d: the sculpture, and tw, td the table under it. on: what lies on that.
export function trestleOf(step, { w, d, tw, td, on = [] }) {
  const things = [], put = putter(things), x1 = Math.max(tw / 2 + 9.5, 15), x0 = -x1, z0 = -td / 2 - 11, z1 = td / 2 + 11; put({ make: 'trestle', x: 0, z: 0, w: tw, d: td }); put({ make: 'board', x: 0, y: BENCH, z: 0, w: w + 0.3, d: d + 0.3 }); things.push(...on);
  put({ name: 'shop-kiln', x: x0 + 5.6, z: z0 + 4.6, turn: 0.3 }, 'back'); shelves(put, step, 'back', x1 - 5.4, z0 + 1.55); put({ make: 'bulb', x: 1, y: 14.5, z: z0 + 3.6, shade: step > 2 }, 'back'); put({ name: 'shop-bags', x: x0 + 1.8, z: 3, turn: L }, 'left'); put({ name: 'shop-apron', x: x0, y: 6, z: -4, turn: L, size: 1.15 }, 'left'); door(put, step, x1, 2);
  const cx = x1 - 3.4, cz = z1 - 3.6; bench(put, step, cx, cz, 'front'); put({ name: 'shop-stool', x: cx - 4.4, z: cz, turn: 0.5, size: 1.25 }, 'front');
  mended(put, step, z0, { patch: [x1 - 2.6, 13.4], window: [-2.4, 11], sign: [x1 - 7.2, 12.4], rug: [x0 + 3.6, z1 - 3.4] });
  return { x0, x1, y0: 0, y1: 30, z0, z1, things, ...planks(step), leaks: drips(put, step, [[x0 + 3.4, z1 - 3.2], [x1 - 2.6, z0 + 7.4]]) };
}

// The corner with the small kiln, which stands on trestles at x = 0, z = 0, and is the ending's own. on: how big that table is. by: what lies on it.
export function shackCorner(step, on, by) {
  const things = [], put = putter(things), z0 = -4.2; put({ make: 'trestle', x: 0, z: 0, ...on }); things.push(...by); shelves(put, step, 'back', 11.6, z0 + 1.55); put({ name: 'shop-bags', x: -11, z: z0 + 1.8, turn: 0.1 }, 'back'); put({ make: 'bulb', x: 6.8, y: 12.6, z: z0 + 3, shade: step > 2 }, 'back'); put({ name: 'shop-apron', x: -7, y: 6.4, z: z0, size: 1.1 }, 'back'); mended(put, step, z0, { patch: [-15.4, 14.6], window: [-12.8, 11], sign: [11.6, 11.8], rug: [-13.2, 3.6] });
  return { x0: -18, x1: 18, y0: 0, y1: 32, z0, z1: 24, things, ...planks(step), leaks: drips(put, step, [[-13.5, 3.4]]) };
}
