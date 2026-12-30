// The sculptors' workshop. The tower (rack.js) stands on its floor, against the back wall, and their table (table.js) in front of that. The old kiln is on the left,
// and their clay, pots and tools are all round. On the right the clay class is at work (classroom.js). It is as wide as the tower needs it to be, and as high.
// What it is built of, and what a wall is, is in room.js.
import * as THREE from 'three';
import { EDGE, SEAT, WORK } from '../models/bodies/student.js';
import { BOARD } from './rack.js';
import { BENCH, Room, prepare } from './room.js';
import { DESK } from './table.js';
import { SIZE, SQUARE, flat } from './tablet.js';

const BEHIND = 4.2, ROOM = 29, BEFORE = 13, LEAST = 32, OVER = 14, DUSK = 12, STOREY = 15, SCHOOL = 7.6, DEEP = 4.6;      // from the tower to the back wall, on the right of it, and from the table to the front wall. LEAST: the lowest the walls are, and OVER how far they go past the tower, where they are lost in the dark for the last DUSK of it. STOREY: from one row of windows to the next. SCHOOL: from the sculptors' table to that of the class, which is DEEP from side to side
const LOW = [[['bags', -2.45, 0.05, 0.95], ['block', 1.6, -0.12, 0.85], ['bucket-glaze', 3.4, 2.4, 0.72]], [['bucket-slip', -3.35, 0.6, 0.72], ['block', -1.25, 0.1, 0.85], ['bags', 1.5, -0.05, 0.95]]];      // which, how far from the middle, how it is turned and how big
const FIGURES = ['kitten', 'gnome leader', 'newt', 'floating eye', 'little dog'];      // trials, not yet fired

// Who of the class comes here, with what they are making, and what else lies on their table.
const CLASS = [[11, 'dwarf'], [1, 'red dragon'], [6, 'white unicorn']], BITS = [['class-window', -0.6, 1.9], ['class-coils', -0.5, 2.1], ['class-roller', -0.9, 2.2]], APART = 4.6, RACKED = ['gnome', 'kitten', 'cockatrice', 'floating eye'], STOOL = 2.28;
// Where the table is, in the sizes of the small slabs: [x0, x1, z0, z1].
export function deskAt(work) { const [x, z] = flat(0, 0); return [work.x + x + DESK.x0 * SQUARE, work.x + x + DESK.x1 * SQUARE, work.z + z + DESK.z0 * SQUARE, work.z + z + DESK.z1 * SQUARE]; }
// How big the room is, and what is where in it. Each thing: which model, where, how it is turned, how big, and the walls it goes with. A wall in
// brackets only counts for whoever looks at the slab on the table: it would be in the way.
export function shopOf(rack, work) {
  const [d0, d1, , d3] = deskAt(work), hearth = Math.min(rack.x0 - 4.7, d0 - 4.6), x0 = hearth - 8.6, x1 = Math.max(rack.x1, d1) + ROOM, z0 = rack.z0 - BEHIND, z1 = d3 + BEFORE, y0 = rack.y0, y1 = Math.max(y0 + LEAST, rack.y1 + OVER), things = [], put = (name, x, y, z, turn = 0, size = 1, ...walls) => things.push({ name: `shop-${name}`, x, y: y0 + y, z, turn, size, walls });
  const right = x1 - 6.4, L = Math.PI / 2, mid = (z0 + z1) / 2;
  // On the left the fire, and what goes into it.
  put('kiln', hearth, 0, z0 + 4.4, 0.3, 1.12, 'back', '(left)'); put('logs', x0 + 0.5, 0, z0 + 11.4, L, 1.1, 'left'); put('kiln-door', hearth - 5.7, 0, z0 + 0.1, 0, 1.1, 'back'); put('bucket-slip', hearth - 2.2, 0, z0 + 11, 0.4, 0.95);
  // On the right clay, pots and tools.
  put('shelf-glazed', right, 5.6, z0, 0, 1, 'back'); put('shelf-raw', right, 9.2, z0, 0, 1, 'back'); put('tools', right, 13.8, z0, 0, 1, 'back'); put('bags', right + 1.6, 0, z0 + 1.8, -0.1, 1.15, 'back'); put('bucket-glaze', right - 2.9, 0, z0 + 2.2, 0.8, 1, 'back'); put('block', x1 - 1.9, 0, z0 + 6.2, -L, 1.1, 'right');
  // What the class made yesterday, on a rack to dry, and what went wrong.
  const rx = right - 11.4, rz = z0 + 1.6, more = (o, ...walls) => things.push({ turn: 0, size: 1, walls, ...o, y: y0 + o.y }), boards = [2.6, 5.4, 8.2]; more({ make: 'rack', x: rx, y: 0, z: rz, w: 8.4, d: 2.5, high: 11.2, boards }, 'back');
  more({ name: 'class-bricks', x: rx - 2, y: boards[0], z: rz }, 'back'); more({ name: 'class-cylinder', x: rx + 1.4, y: boards[0], z: rz }, 'back'); more({ name: 'class-cylinder', x: rx + 3, y: boards[0], z: rz, turn: 1, size: 0.8 }, 'back'); more({ name: 'class-whoops', x: rx, y: boards[1], z: rz }, 'back');
  RACKED.forEach((name, i) => more({ creature: name, x: rx + (i - 1.5) * 1.95, y: boards[2], z: rz, turn: 0.2 - i * 0.12, size: 1.4 }, 'back')); more({ sign: [{ text: 'WHOOPS SHELF', head: true }], w: 3.4, h: 0.8, x: rx, y: boards[1] - 0.45, z: rz + 1.42, tilt: 0.03 }, 'back'); more({ sign: [{ text: 'LEAVE TO DRY', head: true }], w: 3.4, h: 0.8, x: rx - 0.4, y: boards[2] - 0.45, z: rz + 1.42, tilt: -0.03 }, 'back');
  // The class, along one side of a table of their own, so that nobody is between them and whoever looks.
  const cx = d1 + SCHOOL + DEEP / 2, cz = work.z + 2.2, long = APART * CLASS.length; more({ make: 'table', x: cx, y: 0, z: cz, turn: L, w: long, d: DEEP });
  CLASS.forEach(([n, name], i) => { const sx = cx + DEEP / 2 + EDGE, sz = cz + (i - (CLASS.length - 1) / 2) * APART, [bit, bx, bz] = BITS[i]; more({ name: `student-${n}`, x: sx, y: 0, z: sz, turn: -L }); more({ name: 'shop-stool', x: sx, y: 0, z: sz, size: SEAT / STOOL }); more({ creature: name, x: sx - WORK, y: BENCH, z: sz, turn: -L, size: 1.4 }); more({ name: bit, x: sx - WORK + bx, y: BENCH, z: sz + bz * 0.9, turn: i * 1.3, size: 0.75 }); });
  // The wheel, where whoever sits at it has the light from the window, and stools at it and at the table.
  put('wheel', x1 - 6, 0, work.z + 2.6, -0.5, 1.15); put('stool', x1 - 7.8, 0, work.z + 6.3, 0.5, 1.05); put('stool', d0 + 3.4, 0, d3 + 1.9, 1.3, 1.05); put('bucket-slip', x1 - 1.6, 0, work.z + 5.4, 2, 0.8, 'right');
  put('window', x0, 9.2, mid + 1, L, 1.35, 'left'); put('apron', x0, 6, mid + 8, L, 1.15, 'left'); put('broom', x0 + 0.1, 0, mid + 11.6, L, 1.15, 'left'); put('window', x1, 9.2, mid + 1, -L, 1.35, 'right'); put('shelf-bare', x1, 5.8, mid - 7.5, -L, 1, 'right'); more({ name: 'class-clock', x: right - 5.6, y: 14.4, z: z0, size: 1.3 }, 'back');
  put('door', -7, 0, z1 - 0.15, Math.PI, 1.15, 'front'); put('window', 4, 8.6, z1, Math.PI, 1.35, 'front'); put('shelf-raw', x1 - 7, 6.4, z1, Math.PI, 1, 'front'); put('bags', x1 - 7, 0, z1 - 1.8, Math.PI, 1.1, 'front');
  for (let y = 23; y < y1 - y0 - DUSK - 3; y += STOREY) for (const x of [hearth, right]) put('window', x, y, z0, 0, 1.35, 'back');      // the taller the tower, the more light it needs
  // On the low boards of the tower, more of it.
  rack.boards.forEach((x, i) => { const o = LOW[i % LOW.length]; for (const [name, dx, turn, size] of o) put(name, x + dx, BOARD, 0, turn, size); });
  FIGURES.forEach((name, i) => things.push({ statue: name, x: x1 - 0.85, y: y0 + 5.8, z: mid - 7.5 + (i - 2) * 1.75, turn: -L, size: 1.5, walls: ['right'] }));
  return { x0, x1, y0, y1, z0, z1, things, kiln: [hearth - 4.2, hearth + 4.2, y0, y0 + 10, z0, z0 + 9.4], fire: new THREE.Vector3(hearth + 1.4, y0 + 2.6, z0 + 9) };
}

// Have all of it made, before anyone comes to look.
export function furnish() { prepare(shopOf({ x0: -5, x1: 5, y0: 0, y1: 0, z0: SIZE.z0, boards: [0, 0] }, new THREE.Vector3())); }

export class Shop extends Room {
  constructor(changed) { super(changed); this.key = null; this.fire = new THREE.PointLight(0xff8a3c, 0, 17, 1.4); }      // it is always somewhere: the number of lamps never changes
  // Around a tower and a table. It stays as it is when they are no bigger or smaller.
  fit(rack, work) { const room = shopOf(rack, work), key = [room.x0, room.x1, room.y0, room.y1].map((v) => v.toFixed(3)).join(); if (key === this.key) return; this.raise(room); this.key = key; this.fire.position.copy(room.fire); }
  // The fire in the kiln, at a pose of the clock.
  burn(frame) { this.fire.intensity = 26 * (1 + 0.1 * Math.sin(frame * 1.9) + 0.07 * Math.sin(frame * 0.8 + 2)); }
  clear() { super.clear(); this.key = null; }
}
