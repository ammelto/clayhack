// The sculptor's workshop. The tower (rack.js) stands on a stand against the back wall, and the table (table.js) in front of that. The old kiln is on the left,
// and their clay, pots and tools are all round. On the right is a table of the clay class (classroom.js), who have just left it. It is as wide as the tower needs it to be, and as high.
// What it is built of, and what a wall is, is in room.js. Before there is a class to go to, all of this is in a shed (shack.js).
import * as THREE from 'three';
import { CLASS, venueHere } from '../game/venue.js';
import { setClock } from '../models/props/classroom.js';
import { PUSHED } from './classroom.js';
import { daylight, paned } from './daylight.js';
import { BENCH, Room, prepare } from './room.js';
import { shackOf } from './shack.js';
import { REAL } from './size.js';
import { DESK } from './table.js';
import { SIZE, SQUARE, flat } from './tablet.js';

const BEHIND = 4.2, ROOM = 29, BEFORE = 18, LEAST = 32, OVER = 14, DUSK = 12, STOREY = 15, SCHOOL = 7.6, DEEP = 4.6;      // from the tower to the back wall, on the right of it, and from the table to the front wall. LEAST: the lowest the walls are, and OVER how far they go past the tower, where they are lost in the dark for the last DUSK of it. STOREY: from one row of windows to the next. SCHOOL: from the sculptors' table to that of the class, which is DEEP from side to side
const STAND = { deep: 2.5, board: 1.5 }, LOW = [[['block', -0.86, -0.12, 0.66], ['bucket-glaze', 0.9, 2.4, 0.66]], [['bucket-slip', -0.88, 0.6, 0.66], ['block', 0.88, 0.1, 0.66]]];      // what the tower stands on: how deep it is, and how high its low board. On that, for each column: which, how far from the middle, how it is turned and how big
const FIGURES = ['kitten', 'gnome leader', 'newt', 'floating eye', 'little dog'];      // trials, not yet fired

// What the class has left on its table here, half done: [what, from the middle of the table, along it, turned, size]. Nobody is there: their stools are pushed back, and one has a cardigan over it.
const LEFT = [[{ creature: 'dwarf' }, -0.9, -4.6, 0, 1.4], [{ creature: 'red dragon' }, -0.9, 0, 0, 1.4], [{ creature: 'white unicorn' }, -0.9, 4.4, 0, 1.4], [{ name: 'class-window' }, 1, -2.6, 0.4, 0.75], [{ name: 'class-coils' }, 0.9, 1.7, 1.3, 0.75], [{ name: 'class-mug' }, -1.3, -2.4, 2, 0.9], [{ name: 'class-specs' }, -1.1, 2.2, 1.2, 0.9], [{ name: 'class-sketch' }, 0.9, -4.9, 0.3, 0.85], [{ name: 'class-roller' }, 1, 5, 0.9, 0.75]];
const STOOLS = [[2.1, -4.9, 0.4], [3, 0.5, 1.7], [1.9, 4.2, 2.6]], LONG = 13.8, RACKED = ['gnome', 'kitten', 'cockatrice', 'floating eye'];
// Where the table is, in the sizes of the small slabs: [x0, x1, z0, z1].
export function deskAt(work) { const [x, z] = flat(0, 0); return [work.x + x + DESK.x0 * SQUARE, work.x + x + DESK.x1 * SQUARE, work.z + z + DESK.z0 * SQUARE, work.z + z + DESK.z1 * SQUARE]; }
// How big the room is, and what is where in it, all in the sizes of the workshop: in those of the small slabs it is REAL times as big. Each thing: which model, where, how it is turned, how big, and the walls it goes with. A wall in
// brackets only counts for whoever looks at the slab on the table: it would be in the way. step: how far the sculptor has come (game/venue.js).
export function shopOf(tower, desk, step = CLASS) {
  const less = (v) => v / REAL, rack = Object.fromEntries(['x0', 'x1', 'y0', 'y1', 'z0', 'z1'].map((k) => [k, less(tower[k])])), work = desk.clone().divideScalar(REAL), [d0, d1, , d3] = deskAt(desk).map(less), hearth = Math.min(rack.x0 - 4.7, d0 - 4.6), x0 = hearth - 8.6, x1 = Math.max(rack.x1, d1) + ROOM, z0 = rack.z0 - BEHIND, z1 = d3 + BEFORE, y0 = rack.y0, y1 = Math.max(y0 + LEAST, rack.y1 + OVER), things = [], put = (name, x, y, z, turn = 0, size = 1, ...walls) => things.push({ name: `shop-${name}`, x, y: y0 + y, z, turn, size, walls });
  const fire = new THREE.Vector3(hearth + 1.4, y0 + 2.6, z0 + 9), kiln = [hearth - 4.2, hearth + 4.2, y0, y0 + 10, z0, z0 + 9.4]; if (step < CLASS) return { ...shackOf(step, { rack, work, d0, d1, d3, z0, y0, y1, stand: STAND }), kiln, fire };
  const right = x1 - 6.4, L = Math.PI / 2, mid = (z0 + z1) / 2;
  // On the left the fire, and what goes into it.
  put('kiln', hearth, 0, z0 + 4.4, 0.3, 1.12, 'back', '(left)'); put('logs', x0 + 0.5, 0, z0 + 11.4, L, 1.1, 'left'); put('kiln-door', hearth - 5.7, 0, z0 + 0.1, 0, 1.1, 'back'); put('bucket-slip', hearth - 2.2, 0, z0 + 11, 0.4, 0.95);
  // On the right clay, pots and tools.
  put('shelf-glazed', right, 5.6, z0, 0, 1, 'back'); put('shelf-raw', right, 9.2, z0, 0, 1, 'back'); put('tools', right, 13.8, z0, 0, 1, 'back'); put('bags', right + 1.6, 0, z0 + 1.8, -0.1, 1.15, 'back'); put('bucket-glaze', right - 2.9, 0, z0 + 2.2, 0.8, 1, 'back'); put('block', x1 - 1.9, 0, z0 + 6.2, -L, 1.1, 'right');
  // What the class made yesterday, on a rack to dry, and what went wrong.
  const rx = right - 11.4, rz = z0 + 1.6, more = (o, ...walls) => things.push({ turn: 0, size: 1, walls, ...o, y: y0 + o.y }), boards = [2.6, 5.4, 8.2]; more({ make: 'rack', x: rx, y: 0, z: rz, w: 8.4, d: 2.5, high: 11.2, boards }, 'back');
  more({ name: 'class-bricks', x: rx - 2, y: boards[0], z: rz }, 'back'); more({ name: 'class-cylinder', x: rx + 1.4, y: boards[0], z: rz }, 'back'); more({ name: 'class-cylinder', x: rx + 3, y: boards[0], z: rz, turn: 1, size: 0.8 }, 'back'); more({ name: 'class-whoops', x: rx, y: boards[1], z: rz }, 'back');
  RACKED.forEach((name, i) => more({ creature: name, x: rx + (i - 1.5) * 1.95, y: boards[2], z: rz, turn: 0.2 - i * 0.12, size: 1.4 }, 'back')); more({ sign: [{ text: 'WHOOPS SHELF', head: true }], w: 3.4, h: 0.8, x: rx, y: boards[1] - 0.45, z: rz + 1.42, tilt: 0.03 }, 'back'); more({ sign: [{ text: 'LEAVE TO DRY', head: true }], w: 3.4, h: 0.8, x: rx - 0.4, y: boards[2] - 0.45, z: rz + 1.42, tilt: -0.03 }, 'back');
  // The table of the class, as they left it.
  const cx = d1 + SCHOOL + DEEP / 2, cz = work.z + 5; more({ make: 'table', x: cx, y: 0, z: cz, turn: L, w: LONG, d: DEEP }); for (const [what, dx, dz, turn, size] of LEFT) more({ ...what, x: cx + dx, y: BENCH, z: cz + dz, turn: turn - L, size });
  STOOLS.forEach(([dx, dz, turn], i) => { const at = { x: cx + DEEP / 2 + dx, z: cz + dz, turn }; more({ name: 'shop-stool', y: 0, size: PUSHED, ...at }); if (i === 1) more({ name: 'class-cardigan', y: 2.28 * PUSHED, ...at }); });
  // The wheel, where whoever sits at it has the light from the window, and stools at it and at the table.
  put('wheel', x1 - 6, 0, work.z + 2.6, -0.5, 1.15); put('stool', x1 - 7.8, 0, work.z + 6.3, 0.5, 1.05); more({ name: 'shop-stool', x: d0 + 3.4, y: 0, z: d3 + 1.9, turn: 1.3, size: 1.05, seat: true }); put('bucket-slip', x1 - 1.6, 0, work.z + 5.4, 2, 0.8, 'right');
  put('window', x0, 9.2, mid + 1, L, 1.35, 'left'); put('apron', x0, 6, mid + 8, L, 1.15, 'left'); put('broom', x0 + 0.1, 0, mid + 11.6, L, 1.15, 'left'); put('window', x1, 9.2, mid + 1, -L, 1.35, 'right'); put('shelf-bare', x1, 5.8, mid - 7.5, -L, 1, 'right'); more({ name: 'class-clock', x: right - 5.6, y: 14.4, z: z0, size: 1.3 }, 'back');
  put('door', -7, 0, z1 - 0.15, Math.PI, 1.15, 'front'); put('window', 4, 8.6, z1, Math.PI, 1.35, 'front'); put('shelf-raw', x1 - 7, 6.4, z1, Math.PI, 1, 'front'); put('bags', x1 - 7, 0, z1 - 1.8, Math.PI, 1.1, 'front');
  for (let y = 23; y < y1 - y0 - DUSK - 3; y += STOREY) for (const x of [hearth, right]) put('window', x, y, z0, 0, 1.35, 'back');      // the taller the tower, the more light it needs
  // What the tower stands on, and more of it on the low board of that.
  const sz = rack.z1 + 0.2 - STAND.deep / 2; more({ make: 'rack', x: (rack.x0 + rack.x1) / 2, y: 0, z: sz, w: rack.x1 - rack.x0 + 0.7, d: STAND.deep, high: BENCH - 0.1, boards: [STAND.board, BENCH] });
  tower.stands.map(less).forEach((x, i) => { const o = LOW[i % LOW.length]; for (const [name, dx, turn, size] of o) put(name, x + dx, STAND.board, sz, turn, size); });
  FIGURES.forEach((name, i) => things.push({ statue: name, x: x1 - 0.85, y: y0 + 5.8, z: mid - 7.5 + (i - 2) * 1.75, turn: -L, size: 1.5, walls: ['right'] }));
  return { x0, x1, y0, y1, z0, z1, things, kiln, fire };
}

// Have all of it made, before anyone comes to look.
export function furnish(hour = 8) { prepare(paned(shopOf({ x0: -5, x1: 5, y0: 0, y1: 0, z0: SIZE.z0, z1: SIZE.z1, stands: [0, 0] }, new THREE.Vector3(), venueHere()), daylight(hour).pane)); }

export class Shop extends Room {
  constructor(changed) { super(changed); this.key = null; this.seat = null;      // seat: the stool at the table, which is empty: on the map, where somebody works there, it must not be seen
    this.fire = new THREE.PointLight(0xff8a3c, 0, 17 * REAL, 1.4); }      // it is always somewhere: the number of lamps never changes
  // Around a tower and a table, at some hour. It stays as it is when they are no bigger or smaller, and there is nothing else to see in the windows.
  fit(rack, work, hour = 8) { const { pane } = daylight(hour), step = venueHere(), room = paned(shopOf(rack, work, step), pane), key = [step, ...[room.x0, room.x1, room.y0, room.y1].map((v) => v.toFixed(3)), pane].join(); this.hour = hour; if (this.dial) setClock(this.dial, hour); this.by = work.clone(); this.stand(0, 0, 0, REAL); if (this.hearth) this.fire.position.copy(this.hearth); if (key === this.key) return; this.dial = this.seat = null; this.raise(room, (o, t) => { if (t.name === 'class-clock') setClock((this.dial = o), this.hour); if (t.seat) this.seat = o; }); this.key = key; this.fire.position.copy(this.hearth = room.fire.clone().multiplyScalar(REAL)); }
  // The table is somewhere else now, as the rack has another board: until there is time to fit all of it to that, it goes along as it is, so that its floor is never above the table.
  along(work) { if (!this.by) return; this.g.position.copy(work).sub(this.by); this.fire.position.copy(this.hearth).add(this.g.position); }
  // Who looks at it does so in the sizes of the small slabs.
  face(eye, over, near) { super.face(eye.clone().sub(this.g.position).divideScalar(REAL), over, near); }
  // The fire in the kiln, at a pose of the clock.
  burn(frame) { this.fire.intensity = 26 * REAL ** 1.4 * (1 + 0.1 * Math.sin(frame * 1.9) + 0.07 * Math.sin(frame * 0.8 + 2)); }
  clear() { super.clear(); this.key = null; }
}
