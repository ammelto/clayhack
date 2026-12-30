// The clay class, which the title takes place in. Yesterday's work stands on a rack at the back to dry. On both sides of the aisle in front of it there are tables, where
// whoever takes the class sits behind the hero they are making: one for each hero there is to be, in the order of game/roles.js. Everybody looks at the aisle, so
// the camera can go from one to the next without going through anyone (title.js). What the room is built of is in room.js. Sizes are those of the
// workshop: a figure is one high, a table 4.6. The floor is at y = 0, the back wall at z = 0, and the middle of the aisle at x = 0.
import { ROLES } from '../game/roles.js';
import { EDGE, SEAT, WORK } from '../models/bodies/student.js';
import { BENCH } from './room.js';

export const RACK = { w: 15.6, d: 2.5, z: 1.55, high: 13.6, boards: [2.5, 5.85, 8.75, 12.35], cast: 1, sign: 2 };      // which of its boards has yesterday's figures on it, and which the name of the game
const AISLE = 4.4, DEEP = 4.6, FIRST = 6.4, APART = 4.5, LEFT = 7, STOOL = 2.28, BIG = 1.5, L = Math.PI / 2;      // from the middle of the aisle to the tables; how deep those are; where the first student sits, how far it is to the next, and how many are on the left. STOOL: how high shop-stool is. BIG: how big the figures are
const TABLES = [[-1, 0, 4], [-1, 4, 3], [1, 0, 4], [1, 4, 2]];      // on which side, from which seat, and how many sit there

// Where hero n is made: they are at x, y, z and look along (way, 0, 0), at the aisle. Those on the left go away from the rack and those on the right come back.
export function seatOf(n) { const left = n < LEFT, row = left ? n : ROLES.length - 1 - n, way = left ? 1 : -1; return { n, way, row, x: -way * (AISLE + DEEP + EDGE - WORK), y: BENCH, z: FIRST + row * APART }; }
// What belongs to each hero and is still to be put on them, in clay without any colour yet, and what else lies there: [what, towards the aisle, along the table, turned, size].
const GEAR = { archeologist: 'pick-axe', barbarian: 'two-handed sword', 'cave dweller': 'club', healer: 'wand', knight: 'long sword', monk: 'leather gloves', cleric: 'mace', rogue: 'dagger', ranger: 'bow', samurai: 'katana', tourist: 'expensive camera', valkyrie: 'small shield', wizard: 'quarterstaff' };
const KIND = { 'pick-axe': 'tool', 'expensive camera': 'tool', 'leather gloves': 'armor', 'small shield': 'armor', wand: 'wand' };
const BITS = [[['coils', 0.75, 1.75, 0.5, 0.65], ['cup', -1.35, 1.95, 0, 1]], [['slab', 0.6, 1.85, 0.2, 0.62], ['balls', -1.35, 1.95, 1, 0.75]], [['roller', 0.7, 1.9, 1.2, 0.95], ['strips', -1.2, 1.95, 1.5, 0.75]], [['window', 0.65, 1.95, 1.4, 0.7], ['spray', -1.4, 1.85, 0.6, 1]], [['cylinder', 0.6, 1.95, 0, 0.85], ['tools', -1.4, 1.95, 1.45, 0.75]]];

export function classOf() {
  const things = [], put = (o, ...walls) => things.push({ turn: 0, size: 1, y: 0, walls, ...o }), W = 17.5, z1 = 42;
  put({ make: 'rack', x: 0, z: RACK.z, w: RACK.w, d: RACK.d, high: RACK.high, boards: RACK.boards }, 'back');
  for (const [side, from, n] of TABLES) { const x = side * (AISLE + DEEP / 2), z = FIRST + (from + (n - 1) / 2) * APART; put({ make: 'table', x, z, turn: L, w: n * APART - 0.03, d: DEEP }); put({ make: 'lamp', x, y: 16.5, z, turn: L, w: n * 2.4 }); }
  for (const [n, role] of ROLES.entries()) {
    const s = seatOf(n), turn = s.way * L, away = s.x - s.way * WORK; put({ name: `student-${n}`, x: away, z: s.z, turn, student: n }); put({ name: 'shop-stool', x: away, z: s.z, size: SEAT / STOOL }); put({ creature: role.model, x: s.x, y: BENCH, z: s.z, turn, size: BIG, hero: n });
    const gear = GEAR[role.model]; put({ object: gear, cls: KIND[gear] || 'weapon', x: s.x + s.way * 1.05, y: BENCH, z: s.z - s.way * 1.3, turn: turn + 0.5 + n, size: 1, raw: true });
    for (const [name, out, along, spin, size] of BITS[n % BITS.length]) put({ name: `class-${name}`, x: s.x + s.way * out, y: BENCH, z: s.z + s.way * along, turn: spin + (n % 3) * 0.4, size });
  }
  // The rack: under the figures a few pots, and over the name what was too big for anywhere else. title.js puts the rest on it.
  const [low, , letters, top] = RACK.boards, on = (o, y) => put({ z: RACK.z, y, ...o }, 'back'), card = (text, x, y, tilt, more) => on({ sign: [].concat(text).map((t, i) => ({ text: t, head: !i })), x, z: RACK.z + RACK.d / 2 + 0.17, tilt, ...more }, y);
  ['class-cylinder', 'class-slab', 'class-bricks', 'class-cylinder', 'class-balls', 'class-window'].forEach((name, i) => on({ name, x: -6.4 + i * 2.6, turn: i === 2 ? 0 : i * 0.7, size: i === 3 || i === 1 ? 0.8 : 1 }, low));
  [['red dragon', -6.1, 0.35, 1.3, 1], ['minotaur', 4.4, -0.15, 1.2, 1], ['mumak', 6.3, -0.4, 1.25, 1]].forEach(([creature, x, turn, size, raw]) => on({ creature, x, turn, size, raw: !!raw }, top)); on({ name: 'class-cylinder', x: -4.1, size: 0.75 }, top); on({ name: 'class-coils', x: 2.4, size: 0.7 }, top);
  card(["YESTERDAY'S WORK", 'please let it dry'], -0.75, top + 0.2, -0.025, { w: 5, h: 1.3, big: 0.55 }); card('LOW-FIRE WARE', 5.2, letters - 0.42, 0.03, { w: 3.6, h: 0.66, paper: '#a9d8ea' }); card('HANDS OFF', -5.6, letters - 0.4, -0.04, { w: 2.4, h: 0.66 });
  // Along the walls.
  put({ name: 'class-kiln', x: -14.4, z: 2.7, size: 0.88 }, 'back'); put({ name: 'class-clock', x: -12.6, y: 12.4, z: 0, size: 1.35 }, 'back');
  put({ make: 'rack', x: 12.9, z: 1.5, w: 7, d: 2.3, high: 10.6, boards: [2.2, 5, 7.8] }, 'back'); put({ name: 'class-whoops', x: 12.6, y: 7.8, z: 1.5 }, 'back'); put({ name: 'class-bricks', x: 11.9, y: 5, z: 1.5 }, 'back'); put({ name: 'class-cylinder', x: 11, y: 2.2, z: 1.5 }, 'back'); put({ name: 'class-slab', x: 14, y: 2.2, z: 1.5 }, 'back'); card('WHOOPS SHELF', 12.7, 7.35, 0.04, { z: 2.85, w: 3.6, h: 0.72 });
  const wall = (name, side, y, z, more) => put({ name: `shop-${name}`, x: side * W, y, z, turn: -side * L, ...more }, side < 0 ? 'left' : 'right');
  wall('shelf-raw', -1, 9.6, 8); wall('window', -1, 9.6, 17, { size: 1.35 }); wall('shelf-glazed', -1, 9.8, 26); wall('tools', -1, 10, 34.5); wall('bags', -1, 0, 38.5, { x: -W + 1.8 }); wall('broom', -1, 0, 12.6, { x: -W + 0.1 });
  wall('shelf-glazed', 1, 9.6, 8); wall('window', 1, 9.6, 17, { size: 1.35 }); wall('shelf-raw', 1, 9.8, 26); wall('apron', 1, 9.2, 32.8, { size: 1.2 }); wall('door', 1, 0, 38.4, { x: W - 0.15, size: 1.15 }); put({ name: 'shop-wheel', x: 13.4, z: 34.2, turn: -0.6, size: 1.15 }); put({ name: 'shop-stool', x: 9.6, z: 38.6, size: 1.05 });
  put({ name: 'shop-window', x: -8, y: 9.6, z: z1, turn: Math.PI, size: 1.35 }, 'front'); put({ name: 'shop-window', x: 8, y: 9.6, z: z1, turn: Math.PI, size: 1.35 }, 'front'); put({ name: 'class-bag', x: -9.2, z: 39.6, turn: 1.3 });
  return { x0: -W, x1: W, y0: 0, y1: 40, z0: 0, z1, things };
}

// What a hand of student n is doing at time t, at twelve poses to the second: how far it is lifted and turned in from the elbow. They work for a moment, a hand at a time, and then hold still and look.
const DAB = [0.35, 1, 0.5, 0, 0.45, 1, 0.4, 0, 0.7, 0.3, 0], ROUND = 3.1;
export function working(t, n, side, fps = 12) {
  const at = t + n * 1.37, round = Math.floor(at / ROUND), luck = (k) => { const v = Math.sin(round * 12.9898 + n * 37.7 + k * 78.233) * 43758.5453; return v - Math.floor(v); }; if ((luck(1) > 0.5 ? 1 : -1) !== side || luck(2) < 0.2) return { lift: 0, turn: 0 };
  const lift = DAB[Math.floor((at - round * ROUND) * fps + 1e-6) - Math.floor((0.3 + luck(3) * 1.4) * fps)] ?? 0; return { lift, turn: lift * (luck(4) - 0.3) };
}
