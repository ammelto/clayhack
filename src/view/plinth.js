// Where the finished sculpture stands (sculpture/view.js), and where the kiln is that the hero goes into (ending.js): the clay class again (classroom.js), when the day's work is done. It is a miniature, and stands in the
// middle of a table, where somebody has put it down: whoever made it can carry it in their arms. So the room is a great deal bigger than it: `k` times as big as the workshop.
// Everything else is along a wall and belongs to it, so that it is gone when the camera is on the other side: nothing ever stands before the sculpture. No three.js here.
import { CLASS, isShed } from '../game/venue.js';
import { PUSHED } from './classroom.js';
import { BENCH } from './room.js';
import { dress, hallCorner, lookOf, showOf } from './places.js';
import { shackCorner, trestleOf } from './shack.js';
import { MINI } from './size.js';
import { shelfWith } from './whoops.js';

const LEAST = 37, MARGIN = 2.3, SIDE = 11, BEHIND = 13, BEFORE = 13, L = Math.PI / 2;      // LEAST: how wide the room is at least. MARGIN: the table round it. SIDE, BEHIND and BEFORE: from the tables to the walls.
const rack = (things, wall, x, z, turn, on) => {
  const boards = [2.5, 5.4, 8.3], along = (d) => [x + Math.cos(turn) * d, z - Math.sin(turn) * d]; things.push({ make: 'rack', x, y: 0, z, turn, size: 1, w: 8.4, d: 2.4, high: 11.2, boards, walls: [wall] });
  on.forEach((row, i) => row.forEach(([what, d, size = 1]) => { const [px, pz] = along(d); things.push({ name: what, x: px, y: boards[i], z: pz, turn: turn + d * 0.07, size, walls: [wall] }); }));
};
const WORKS = [[['class-bricks', -2.3], ['class-cylinder', 1], ['class-cylinder', 3, 0.8]], [['class-slab', -2], ['class-cup', 1.4, 0.9]], [['class-cup', -2.9, 0.8], ['class-balls', -0.6, 0.8], ['class-cylinder', 2.3, 0.8]]];
const OTHERS = [[['class-slab', -2.2], ['class-balls', 1.8]], [['class-cup', -2.8, 0.8], ['class-balls', -0.6, 0.7], ['class-cylinder', 2.4, 0.8]], [['class-cylinder', -2.6, 0.9], ['class-bricks', 1.6, 0.9]]];
// Half done: [what, from the middle of the table, towards us, turned, size].
const LEFT = [[{ name: 'class-cylinder' }, -4.7, 0.6, 0.4, 0.9], [{ name: 'class-coils' }, 0.3, 0.7, -0.2, 0.75], [{ name: 'class-strips' }, 4.9, 0.5, -0.1, 0.8], [{ name: 'class-mug' }, -2.6, 0.2, 0.5, 1], [{ name: 'class-specs' }, 2.3, 1.4, -0.3, 1], [{ name: 'class-sketch' }, 2.2, -1.15, 0.2, 0.9], [{ name: 'class-tools' }, -1.6, -1.2, 0.3, 0.8]];

// How many of the sizes of the sculpture are one of the workshop, if the hero stands on it `big` times as big as they were modelled. It is what makes them just as big there as they were in the dungeon and in the kiln, and as everybody is on the title (size.js). A longer game simply makes a larger piece.
export const roomFor = (big) => big * MINI;
// What lies on the table round it, and is as big there as it is on the one the levels were made on (table.js). It goes with a wall like all the rest, so none of it is ever between the sculpture and whoever looks. w, d: the sculpture, in the sizes of the workshop.
export const beside = (w, d) => { const x = w / 2 + 1.35, z = d / 2; return [
  { name: 'mini-brushes', x: -x + 0.1, z: -z - 1.15, turn: 0.4, walls: ['back'] }, { name: 'mini-helper', x: x - 0.25, z: -z - 1.15, turn: -0.2, walls: ['back'] },
  { name: 'mini-paints', x: -x - 0.1, z: z * 0.35, turn: 1.45, walls: ['left'] }, { name: 'mini-picks', x: x + 0.1, z: z * 0.3, turn: 1.35, walls: ['right'] },
].map((o) => ({ y: BENCH, size: 1, ...o })); };
// And what lies round the small kiln, to the right of it. The door and the shelf are the ending's own.
export const FIRED = { w: 7.4, d: 3.8 }, byKiln = [{ name: 'mini-brushes', x: 1.75, z: -0.55, turn: 1.1 }, { name: 'mini-paints', x: 1.9, z: 0.75, turn: -0.35 }, { name: 'mini-brush', x: -2.7, z: -0.7, turn: 0.5 }].map((o) => ({ y: BENCH, size: 1, walls: [], ...o }));
// wide, deep: the sculpture. step: how far the sculptor had come when it was made (game/venue.js): before the class it was in a shed (shack.js). big: how big the hero is on it. Returns { k, room }: how much bigger the room has to be made, and what is in it, with the middle of the tables at x = 0, z = 0.
export function plinthOf(wide, deep, step = CLASS, big = 1.45) {
  const k = roomFor(big), w = wide / k, d = deep / k, tw = w + 2 * MARGIN, td = d + 2 * MARGIN, x1 = Math.max(tw / 2 + SIDE, LEAST / 2), x0 = -x1, z0 = -td / 2 - BEHIND, z1 = td / 2 + BEFORE, things = []; if (isShed(step) || lookOf(step)) return { k, room: (isShed(step) ? trestleOf : showOf)(step, { w, d, tw, td, on: beside(w, d) }) }; const put = (o, wall) => things.push({ y: 0, turn: 0, size: 1, walls: wall ? [wall] : [], ...o });
  put({ make: 'tables', x: 0, z: 0, w: tw, d: td }); put({ make: 'board', x: 0, y: BENCH, z: 0, w: w + 0.3, d: d + 0.3 }); things.push(...beside(w, d));
  // At the back: the kiln, what has been made, and a table somebody has just got up from.
  put({ name: 'shop-kiln', x: x0 + 5.6, z: z0 + 4.6, turn: 0.3 }, 'back'); shelfWith(put, { x: x0 + 15.4, z: z0, neat: true }); put({ name: 'class-clock', x: x0 + 22, y: 13, z: z0, size: 1.4 }, 'back');
  const cx = x1 - 9.4, cz = z0 + 7.6; put({ make: 'table', x: cx, z: cz, w: 13.8, d: 4.6 }, 'back'); for (const [what, dx, dz, turn, size] of LEFT) put({ ...what, x: cx + dx, y: BENCH, z: cz + dz, turn, size }, 'back');
  for (const [dx, dz, turn] of [[-4.2, 1.7, 0.5], [2.4, 2.2, 1.9]]) put({ name: 'shop-stool', x: cx + dx, z: cz - 2.3 - dz, turn, size: PUSHED }, 'back'); const by = { x: cx - 8.6, z: cz + 0.7, turn: 0.5 }; put({ name: 'shop-stool', size: PUSHED, ...by }, 'back'); put({ name: 'class-cardigan', y: 2.28 * PUSHED, ...by }, 'back');
  put({ name: 'shop-window', x: cx, y: 11.4, z: z0, size: 1.35 }, 'back');
  // On the left more to dry, on the right the glazes, and behind whoever looks the way out.
  rack(things, 'left', x0 + 1.6, 1.5, L, OTHERS); put({ name: 'shop-window', x: x0, y: 9.6, z: -9, turn: L, size: 1.35 }, 'left'); put({ name: 'shop-broom', x: x0 + 0.1, z: 7.6, turn: L }, 'left');
  put({ name: 'shop-shelf-glazed', x: x1, y: 5.6, z: 0, turn: -L }, 'right'); put({ name: 'shop-shelf-raw', x: x1, y: 9.4, z: 0, turn: -L }, 'right'); put({ name: 'shop-bags', x: x1 - 1.8, z: 0, turn: -L }, 'right'); put({ name: 'shop-window', x: x1, y: 9.6, z: 10, turn: -L, size: 1.35 }, 'right');
  put({ name: 'shop-door', x: -8, z: z1 - 0.15, turn: Math.PI, size: 1.15 }, 'front'); put({ name: 'shop-window', x: 3, y: 9.4, z: z1, turn: Math.PI, size: 1.35 }, 'front'); rack(things, 'front', 12, z1 - 1.6, Math.PI, WORKS);
  dress(step, put, { x0, x1, z0, z1 }, { walls: [['left', 7.6, 10, 1.6], ['back', x0 + 22, 17, 1.6]], floors: [[x0 + 2.4, 10.6, L, 'left', 1]], strung: [0, 21, 26] });
  return { k, room: { x0, x1, y0: 0, y1: 30, z0, z1, things } };
}

// The corner with the small kiln, which stands on a table at x = 0, z = 0, and is the ending's own.
export function kilnCorner(step = CLASS) {
  if (isShed(step) || lookOf(step)) return (isShed(step) ? shackCorner : hallCorner)(step, FIRED, byKiln);
  const z0 = -4.2, things = [{ make: 'table', x: 0, y: 0, z: 0, turn: 0, size: 1, walls: [], ...FIRED }, ...byKiln]; shelfWith((o, wall) => things.push({ y: 0, turn: 0, size: 1, walls: [wall], ...o }), { x: 11.6, z: z0, neat: true }); rack(things, 'back', -12.6, z0 + 1.6, 0, OTHERS); things.push({ name: 'class-clock', x: 5.6, y: 9.4, z: z0, turn: 0, size: 1.2, walls: ['back'] });
  dress(step, (o, ...walls) => things.push({ y: 0, turn: 0, size: 1, walls, ...o }), { z0 }, { walls: [['back', -4.8, 9.2, 1.4], ['back', 17.6, 9.2, 1.4]], floors: [[18, z0 + 2, 0.1, 'back', 1]], strung: [0, 14.6, 30] });
  return { x0: -26, x1: 26, y0: 0, y1: 32, z0, z1: 30, things };
}
