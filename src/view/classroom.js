// The clay class, which the title takes place in. Yesterday's work stands on a rack at the back to dry: the name of the game, and under it every hero there is to be, on two boards, in the
// order of game/roles.js. Nobody of the class is ever seen. What they left tells of them: a stool that is pushed back, a cardigan, glasses, tea, a drawing, and work that is only half done.
// It is early in the morning, and they are just coming in: their shadows are on the wall (arrivals.js). What the room is built of is in room.js. Sizes are those of the
// workshop: a figure is one high, a table 4.6. The floor is at y = 0, the back wall at z = 0, and the middle of the rack at x = 0.
import { ROLES } from '../game/roles.js';
import { BENCH, specOf } from './specs.js';

// cast: which of its boards have the heroes on them, and rows: how many there are on each. sign: which board has the name of the game on it, or the first word of it. name: what stands on which board. letter, pitch: how big the letters are, and how far it is from one to the next.
export const RACK = { w: 15.6, d: 2.5, z: 1.55, high: 14.3, boards: [1.6, 4.3, 6.95, 9.6, 13], cast: [2, 1], rows: [7, 6], sign: 3, name: [[3, 'CLAYHACK']], letter: 1.62, pitch: 1.8 };
// The same work on a rack for a picture that is taller than it is wide, as on a phone: higher and not so wide, with the name in two lines and fewer heroes on a board, so that all of it is bigger, and a finger finds whom it means.
export const TALL = { w: 11.2, d: 2.5, z: 1.55, high: 20.9, boards: [1.6, 4.3, 6.95, 9.6, 12.4, 16, 19.6], cast: [3, 2, 1], rows: [5, 4, 4], sign: 5, name: [[5, 'CLAY'], [4, 'HACK']], letter: 2.05, pitch: 2.4, tall: true };
export const rackFor = (aspect) => (aspect < 0.95 ? TALL : RACK);
export const KILN = { x: -14.6, z: 2.7, size: 0.88 };      // the kiln beside the rack, which has the settings on its side (kiln.js)
export const PUSHED = 1.25;      // how big the stools of the class are
const APART = 2.05, BIG = 1.55, L = Math.PI / 2, INNER = 7.3, DEEP = 4.6, LONG = 9, FROM = 5.4;      // how far it is from one hero to the next, and how big they are. INNER, DEEP, LONG, FROM: the tables, on either side: from the middle, across, along, and from the back wall

// Where hero n stands. The boards below have one less, and a pet in the middle.
export function seatOf(n, rack = RACK) { let row = 0, i = n; while (i >= rack.rows[row]) i -= rack.rows[row++]; const mid = rack.rows[0] >> 1; if (rack.rows[row] < rack.rows[0] && i >= mid) i++; return { n, row, x: (i - mid) * APART, y: rack.boards[rack.cast[row]], z: rack.z - 0.25 }; }
// The two pets one can begin with have the middle of the boards below: one each, or where there is only one such board, both.
export function petAt(name, rack = RACK) { const two = rack.cast.length > 2, dog = name === 'dog'; return { x: two ? 0 : dog ? 0.52 : -0.52, y: rack.boards[rack.cast[two && dog ? 2 : 1]], z: rack.z }; }
// The letters of the name: which board each is on, which of how many it is there, and its colour.
const COLORS = [1, 9, 11, 10, 6, 12, 5, 13];
export const lettersOf = (rack = RACK) => rack.name.flatMap(([board, word]) => [...word].map((letter, i) => ({ board, i, of: word.length, letter }))).map((l, k) => ({ ...l, k, spec: { kind: 'sign', letter: l.letter, color: COLORS[k] } }));
// What there is to sculpt for it, each of it once. What takes by far the longest is begun first, or in the end everybody would wait for that alone. Then comes what is looked at first, the heroes and the name, and then the rest of the class, creatures before things, as they take longer.
const LONGEST = 'red dragon';
export const onRack = (rack = RACK) => sculptsOf(classOf(rack), rack);
export function sculptsOf(room, rack) {
  const all = room.things.filter((t) => !t.make && !t.sign), of = (t) => t.spec || specOf(t), list = [...all.filter((t) => t.hero !== undefined).map(specOf), ...lettersOf(rack).map((l) => l.spec), ...all.filter((t) => t.hero === undefined && t.creature).map(of), ...all.filter((t) => !t.creature).map(specOf)]; list.sort((a, b) => (b.name === LONGEST) - (a.name === LONGEST)); return [...new Map(list.map((s) => [JSON.stringify(s), s])).values()];
}
// What stands half done on the tables, on either side.
const WORKS = [{ x: -8.15, y: BENCH, z: 6.4, creature: 'dwarf', side: -1 }, { x: 8.15, y: BENCH, z: 6.4, creature: 'white unicorn', side: 1 }];

export function classOf(rack = RACK) {
  const things = [], put = (o, ...walls) => things.push({ turn: 0, size: 1, y: 0, walls, ...o }), W = 17.5, z1 = 42, tall = rack === TALL, low = rack.boards[0], top = rack.boards.at(-1), letters = rack.boards[rack.name.at(-1)[0]];
  // The rack. The heroes come first, since they are what is looked at.
  put({ make: 'rack', x: 0, z: rack.z, w: rack.w, d: rack.d, high: rack.high, boards: rack.boards }, 'back'); const on = (o, y) => put({ z: rack.z, y, ...o }, 'back');
  ROLES.forEach((role, n) => { const s = seatOf(n, rack); on({ creature: role.model, level: 1, x: s.x, z: s.z, turn: -s.x * 0.03, size: BIG, hero: n }, s.y); });
  for (const [name, creature, turn] of [['cat', 'kitten', 0.45], ['dog', 'little dog', -0.35]]) { const s = petAt(name, rack); on({ creature, x: s.x, turn, size: 1.4 }, s.y); }
  (tall ? [['gnome', -4.4, 0.3, 1.5], ['newt', 4.4, -0.5, 1.5]] : [['gnome', -6.3, 0.3, 1.5], ['cockatrice', -4.4, 0.45, 1.4], ['newt', 5.4, -0.5, 1.5]]).forEach(([creature, x, turn, size]) => on({ creature, x, turn, size }, low)); [['cylinder', -2.3, 0.8], ['bricks', 0.2, 1], ['cylinder', 2.5, 0.7]].forEach(([name, x, size]) => on({ name: `class-${name}`, x, size }, low));
  (tall ? [['red dragon', -4.2, 0.35, 1.2, 1], ['mumak', 4.2, -0.4, 1.15, 1]] : [['red dragon', -6.4, 0.35, 1.2, 1], ['grid bug', -4.5, 0.3, 1.2], ['floating eye', 2.7, -0.2, 1.15], ['minotaur', 4.5, -0.15, 1.15, 1], ['mumak', 6.5, -0.4, 1.15, 1]]).forEach(([creature, x, turn, size, raw]) => on({ creature, x, turn, size, raw: !!raw }, top));
  const card = (text, x, y, tilt, more) => on({ sign: [].concat(text).map((t, i) => ({ text: t, head: !i })), x, z: rack.z + rack.d / 2 + 0.17, tilt, ...more }, y);
  card(["YESTERDAY'S WORK", 'please let it dry'], tall ? 0 : -0.75, top + 0.2, -0.025, { w: 5, h: 1.3, big: 0.55 }); card('LOW-FIRE WARE', tall ? 3.2 : 5.2, letters - 0.42, 0.03, { w: 3.6, h: 0.66, paper: '#a9d8ea' }); card('HANDS OFF', tall ? -3.8 : -5.6, letters - 0.4, -0.04, { w: 2.4, h: 0.66 });
  // The tables on either side, just as they were left.
  for (const s of [-1, 1]) { const x = s * (INNER + DEEP / 2), z = FROM + LONG / 2; put({ make: 'table', x, z, turn: L, w: LONG, d: DEEP }); put({ make: 'lamp', x, y: 17.5, z, turn: L, w: 7 }); }
  for (const w of WORKS) put({ creature: w.creature, x: w.x, y: w.y, z: w.z, turn: -w.side * 0.5, size: 1.5, raw: true });
  const left = (name, side, x, z, turn = 0, size = 1) => put({ name: `class-${name}`, x: side * x, y: BENCH, z, turn, size });
  left('mug', -1, 9.7, 6.2, 0.6); left('specs', -1, 8.05, 9.9, 0.5, 0.85); left('tools', -1, 9.9, 8.3, 1.2, 0.8); left('coils', -1, 9.9, 11.4, 0.4, 0.8); left('cup', -1, 11.2, 6.6); left('balls', -1, 8.5, 12.9, 1, 0.8);
  left('sketch', 1, 10.1, 6.7, -0.25); left('mug', 1, 9.4, 9.3, 2.4); left('roller', 1, 10.6, 9, 1.2); left('spray', 1, 11.2, 11.2); left('slab', 1, 8.9, 11.6, 0.2, 0.8);
  // Whoever sat here has gone.
  const stool = (x, z, turn, ...walls) => put({ name: 'shop-stool', x, z, turn, size: PUSHED }, ...walls); stool(-9.5, 2.3, 0.4, 'back'); put({ name: 'class-cardigan', x: -9.5, y: 2.28 * PUSHED, z: 2.3, turn: 0.35 }, 'back'); stool(5.9, 10.4, 1); stool(-5.7, 12.6, 2.2);
  // Along the walls.
  put({ name: 'shop-apron', x: -9.9, y: 7, z: 0 }, 'back'); put({ name: 'class-clock', x: -10.3, y: 12.2, z: 0, size: 1.35 }, 'back'); put({ name: 'class-kiln', ...KILN }, 'back');
  put({ make: 'rack', x: 12.9, z: 1.5, w: 7, d: 2.3, high: 10.6, boards: [2.2, 5, 7.8] }, 'back'); put({ name: 'class-whoops', x: 12.6, y: 7.8, z: 1.5 }, 'back'); put({ name: 'class-bricks', x: 11.9, y: 5, z: 1.5 }, 'back'); put({ name: 'class-cylinder', x: 11, y: 2.2, z: 1.5 }, 'back'); put({ name: 'class-slab', x: 14, y: 2.2, z: 1.5 }, 'back'); card('WHOOPS SHELF', 12.7, 7.35, 0.04, { z: 2.85, w: 3.6, h: 0.72 });
  const wall = (name, side, y, z, more) => put({ name: `shop-${name}`, x: side * W, y, z, turn: -side * L, ...more }, side < 0 ? 'left' : 'right'); wall('shelf-raw', -1, 9.6, 9); wall('window', -1, 9.6, 18, { size: 1.35 }); wall('shelf-glazed', 1, 9.6, 9); wall('window', 1, 9.6, 18, { size: 1.35 });
  return { x0: -W, x1: W, y0: 0, y1: 40, z0: 0, z1, things };
}
