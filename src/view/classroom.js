// The clay class, which the title takes place in. Yesterday's work stands on a rack at the back to dry: the name of the game, and under it every hero there is to be, on two boards, in the
// order of game/roles.js. Nobody of the class is ever seen. What they left tells of them: a stool that is pushed back, a cardigan, glasses, tea, a drawing, and work that is only half done.
// Now and then an arm comes in from outside of the picture, does something to a figure, and goes (title.js). What the room is built of is in room.js. Sizes are those of the
// workshop: a figure is one high, a table 4.6. The floor is at y = 0, the back wall at z = 0, and the middle of the rack at x = 0.
import { ROLES } from '../game/roles.js';
import { BENCH } from './room.js';

export const RACK = { w: 15.6, d: 2.5, z: 1.55, high: 14.3, boards: [1.6, 4.3, 6.95, 9.6, 13], cast: [2, 1], sign: 3 };      // which of its boards have the heroes on them, and which the name of the game
export const PUSHED = 1.25;      // how big the stools of the class are
const ROW = 7, APART = 2.05, BIG = 1.55, L = Math.PI / 2, INNER = 7.3, DEEP = 4.6, LONG = 9, FROM = 5.4;      // how many heroes there are to a board, how far it is from one to the next, and how big they are. INNER, DEEP, LONG, FROM: the tables, on either side: from the middle, across, along, and from the back wall

// Where hero n stands. The board below has one less, and a kitten in the middle.
export function seatOf(n) { const row = n < ROW ? 0 : 1, i = row ? n - ROW + (n - ROW > 2 ? 1 : 0) : n; return { n, row, x: (i - 3) * APART, y: RACK.boards[RACK.cast[row]], z: RACK.z - 0.25 }; }
// Where on the tables there is something for an arm to do: at which figure, and from which side.
export const WORKS = [{ x: -8.15, y: BENCH, z: 6.4, creature: 'dwarf', side: -1 }, { x: 8.15, y: BENCH, z: 6.4, creature: 'white unicorn', side: 1 }];

export function classOf() {
  const things = [], put = (o, ...walls) => things.push({ turn: 0, size: 1, y: 0, walls, ...o }), W = 17.5, z1 = 42, [low, , , letters, top] = RACK.boards;
  // The rack. The heroes come first, since they are what is looked at.
  put({ make: 'rack', x: 0, z: RACK.z, w: RACK.w, d: RACK.d, high: RACK.high, boards: RACK.boards }, 'back'); const on = (o, y) => put({ z: RACK.z, y, ...o }, 'back');
  ROLES.forEach((role, n) => { const s = seatOf(n); on({ creature: role.model, x: s.x, z: s.z, turn: -s.x * 0.03, size: BIG, hero: n }, s.y); });
  on({ creature: 'kitten', x: 0, turn: 0.45, size: 1.4, idle: 1 }, RACK.boards[RACK.cast[1]]);
  [['gnome', -6.3, 0.3, 1.5], ['cockatrice', -4.4, 0.45, 1.4], ['newt', 4.3, -0.5, 1.5], ['little dog', 6.3, -0.4, 1.4]].forEach(([creature, x, turn, size], i) => on({ creature, x, turn, size, idle: i + 2 }, low)); [['cylinder', -2.3, 0.8], ['bricks', 0.2, 1], ['cylinder', 2.5, 0.7]].forEach(([name, x, size]) => on({ name: `class-${name}`, x, size }, low));
  [['red dragon', -6.4, 0.35, 1.2, 1], ['grid bug', -4.5, 0.3, 1.2], ['floating eye', 2.7, -0.2, 1.15], ['minotaur', 4.5, -0.15, 1.15, 1], ['mumak', 6.5, -0.4, 1.15, 1]].forEach(([creature, x, turn, size, raw], i) => on({ creature, x, turn, size, raw: !!raw, ...(raw ? {} : { idle: i + 6 }) }, top));
  const card = (text, x, y, tilt, more) => on({ sign: [].concat(text).map((t, i) => ({ text: t, head: !i })), x, z: RACK.z + RACK.d / 2 + 0.17, tilt, ...more }, y);
  card(["YESTERDAY'S WORK", 'please let it dry'], -0.75, top + 0.2, -0.025, { w: 5, h: 1.3, big: 0.55 }); card('LOW-FIRE WARE', 5.2, letters - 0.42, 0.03, { w: 3.6, h: 0.66, paper: '#a9d8ea' }); card('HANDS OFF', -5.6, letters - 0.4, -0.04, { w: 2.4, h: 0.66 });
  // The tables on either side, just as they were left.
  for (const s of [-1, 1]) { const x = s * (INNER + DEEP / 2), z = FROM + LONG / 2; put({ make: 'table', x, z, turn: L, w: LONG, d: DEEP }); put({ make: 'lamp', x, y: 17.5, z, turn: L, w: 7 }); }
  for (const w of WORKS) put({ creature: w.creature, x: w.x, y: w.y, z: w.z, turn: -w.side * 0.5, size: 1.5, raw: true });
  const left = (name, side, x, z, turn = 0, size = 1) => put({ name: `class-${name}`, x: side * x, y: BENCH, z, turn, size });
  left('mug', -1, 9.7, 6.2, 0.6); left('specs', -1, 8.05, 9.9, 0.5, 0.85); left('tools', -1, 9.9, 8.3, 1.2, 0.8); left('coils', -1, 9.9, 11.4, 0.4, 0.8); left('cup', -1, 11.2, 6.6); left('balls', -1, 8.5, 12.9, 1, 0.8);
  left('sketch', 1, 10.1, 6.7, -0.25); left('mug', 1, 9.4, 9.3, 2.4); left('roller', 1, 10.6, 9, 1.2); left('spray', 1, 11.2, 11.2); left('slab', 1, 8.9, 11.6, 0.2, 0.8);
  // Whoever sat here has gone.
  const stool = (x, z, turn, ...walls) => put({ name: 'shop-stool', x, z, turn, size: PUSHED }, ...walls); stool(-9.5, 2.3, 0.4, 'back'); put({ name: 'class-cardigan', x: -9.5, y: 2.28 * PUSHED, z: 2.3, turn: 0.35 }, 'back'); stool(5.9, 10.4, 1); stool(-5.7, 12.6, 2.2);
  // Along the walls.
  put({ name: 'shop-apron', x: -9.9, y: 7, z: 0 }, 'back'); put({ name: 'class-clock', x: -10.3, y: 12.2, z: 0, size: 1.35 }, 'back'); put({ name: 'class-kiln', x: -14.6, z: 2.7, size: 0.88 }, 'back');
  put({ make: 'rack', x: 12.9, z: 1.5, w: 7, d: 2.3, high: 10.6, boards: [2.2, 5, 7.8] }, 'back'); put({ name: 'class-whoops', x: 12.6, y: 7.8, z: 1.5 }, 'back'); put({ name: 'class-bricks', x: 11.9, y: 5, z: 1.5 }, 'back'); put({ name: 'class-cylinder', x: 11, y: 2.2, z: 1.5 }, 'back'); put({ name: 'class-slab', x: 14, y: 2.2, z: 1.5 }, 'back'); card('WHOOPS SHELF', 12.7, 7.35, 0.04, { z: 2.85, w: 3.6, h: 0.72 });
  const wall = (name, side, y, z, more) => put({ name: `shop-${name}`, x: side * W, y, z, turn: -side * L, ...more }, side < 0 ? 'left' : 'right'); wall('shelf-raw', -1, 9.6, 9); wall('window', -1, 9.6, 18, { size: 1.35 }); wall('shelf-glazed', 1, 9.6, 9); wall('window', 1, 9.6, 18, { size: 1.35 });
  return { x0: -W, x1: W, y0: 0, y1: 40, z0: 0, z1, things };
}

// Whose arm it is, the nth time: somebody else each time, until all of them have been here.
export const whose = (n) => ROLES[(n * 5 + 11) % ROLES.length].model;
// When an arm comes, t seconds after somebody began to look, at twelve poses to the second: null while there is none, or how far away it still is (off, 1 is out of the picture), how far the
// hand is lifted, and how many times one has been here before. It is there for a moment only, and gone for much longer.
const EVERY = 13, FIRST = 4, STAY = 3.4, IN = 0.5, DAB = [0, 0.5, 1, 0.5, 0, 0.15, 0.6, 0.2, 0, 0, 0.5, 1, 0.45, 0, 0, 0.3];
export const comes = (t) => Math.max(0, Math.floor(t / EVERY));      // which time it is, or will be next
export function visit(t, fps = 12) {
  const n = Math.floor(t / EVERY), at = Math.floor((t - n * EVERY - FIRST) * fps + 1e-6) / fps; if (t < 0 || at < 0 || at >= STAY) return null;
  const far = Math.max(0, 1 - at / IN, 1 - (STAY - at) / IN); return { n, off: far * far * (3 - 2 * far), lift: far ? 0.6 : DAB[Math.floor((at - IN) * fps + 1e-6)] ?? 0 };
}
