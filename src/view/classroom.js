// The clay class, which the title takes place in once there is one (shed.js). What one looks at is a tiny rack that is glued together out of sticks, on a bench of the class: the name of the game, and under it every hero there is to be, on two boards, in the
// order of game/roles.js, and below them what is left of the games that are over. All of that is as small as it is in play. Round it is the real class, and everything there is as big as it really is (desk.js): the small kiln, brushes, paints, and the wall at the back.
// Nobody of the class is ever seen. It is early in the morning, and they are just coming in: their shadows are on the wall (arrivals.js). What rooms and racks are built of is in room.js.
// Sizes are those of the title, where a hero is 1.4 high and a matchstick 0.4 thick. The top of the bench is at y = 0, and the middle of the rack at x = 0. The class itself (roundOf) is in the sizes of the workshop, where a table is 4.6 high.
import { ROLES } from '../game/roles.js';
import { roomOf } from './desk.js';
import { partsOf, sorted } from './kept.js';
import { specOf } from './specs.js';

// cast: which of its boards have the heroes on them, and rows: how many there are on each. sign: which board has the name of the game on it, or the first word of it. name: what stands on which board. letter, pitch: how big the letters are, and how far it is from one to the next.
export const RACK = { w: 15.6, d: 2.5, z: 1.55, high: 14.3, boards: [1.6, 4.3, 6.95, 9.6, 13], cast: [2, 1], rows: [7, 6], kept: 0, sign: 3, name: [[3, 'CLAYHACK']], letter: 1.62, pitch: 1.8 };
// The same work on a rack for a picture that is taller than it is wide, as on a phone: higher and not so wide, with the name in two lines and fewer heroes on a board, so that all of it is bigger, and a finger finds whom it means.
// The games that went wrong are on the board right below the heroes (kept), and what there is to choose hangs below that. On the wide one that is the lowest.
export const TALL = { w: 11.2, d: 2.5, z: 1.55, high: 23.1, boards: [2.4, 5.3, 7.4, 9.8, 12.2, 14.7, 18.25, 21.8], cast: [4, 3, 2], rows: [5, 4, 4], kept: 1, sign: 6, name: [[6, 'CLAY'], [5, 'HACK']], letter: 2.05, pitch: 2.4, tall: true };
export const rackFor = (aspect) => (aspect < 1.15 ? TALL : RACK);      // in a square picture it is as big
export const PUSHED = 1.25;      // how big the stools of the class are
export const APART = 2.05, BIG = 1.5, FOOT = { r: 0.66, high: 0.15 };      // how far it is from one hero to the next, how big they are, and the bat of clay that each stands on

// Where hero n stands: this is the one place that says so. y is the top of what they stand on. The boards below have one less, and the middle of them is for the pets, or kept free (bestAt).
export function seatOf(n, rack = RACK) { let row = 0, i = n; while (i >= rack.rows[row]) i -= rack.rows[row++]; const mid = rack.rows[0] >> 1; if (rack.rows[row] < rack.rows[0] && i >= mid) i++; return { n, row, x: (i - mid) * APART, y: rack.boards[rack.cast[row]] + FOOT.high, z: rack.z - 0.25 }; }
// The two pets one can begin with have the middle of the last board.
export function petAt(name, rack = RACK) { return { x: name === 'dog' ? 0.52 : -0.52, y: rack.boards[rack.cast.at(-1)], z: rack.z }; }
// On the tall rack there is one more place among the heroes, in the very middle. It is kept free for whoever gets out alive.
export const bestAt = (rack) => ({ x: 0, y: rack.boards[rack.cast[1]], z: rack.z + 0.05, size: 0.9 });
// The heroes, each on a bat of clay, and the pets. put(o, y) sets something on a board.
export function castOn(rack, on) {
  ROLES.forEach((role, n) => { const s = seatOf(n, rack); on({ creature: role.model, level: 1, x: s.x, z: s.z, turn: -s.x * 0.03, size: BIG, hero: n }, s.y); on({ make: 'foot', x: s.x, z: s.z, ...FOOT }, s.y - FOOT.high); });
  for (const [name, creature, turn] of [['cat', 'kitten', 0.45], ['dog', 'little dog', -0.35]]) { const s = petAt(name, rack); on({ creature, x: s.x, turn, size: 1.4 }, s.y); }
}
// What is left of a game, as a thing to put in a room (kept.js): it is put together when all that is on it has been sculpted.
export const keptAs = (piece, n = 0) => ({ piece, parts: partsOf(piece), turn: 0.07 * Math.sin(n * 2.3 + 1) });
export const WIDE = 2.12;      // how much of a board one of them needs
// The letters of the name: which board each is on, which of how many it is there, and its colour.
const COLORS = [1, 9, 11, 10, 6, 12, 5, 13];
export const lettersOf = (rack = RACK) => rack.name.flatMap(([board, word]) => [...word].map((letter, i) => ({ board, i, of: word.length, letter }))).map((l, k) => ({ ...l, k, spec: { kind: 'sign', letter: l.letter, color: COLORS[k] } }));
// What there is to sculpt for it, each of it once. What takes by far the longest is begun first, or in the end everybody would wait for that alone. Then comes what is looked at first, the heroes and the name, and then the rest of the class, creatures before things, as they take longer.
const LONGEST = 'red dragon';
export function sculptsOf(room, rack) {
  const all = room.things.filter((t) => !t.make && !t.sign), list = [...all.filter((t) => t.hero !== undefined).map(specOf), ...lettersOf(rack).map((l) => l.spec), ...all.filter((t) => t.hero === undefined && t.creature).map(specOf), ...all.flatMap((t) => t.parts || []).sort((a, b) => (b.kind === 'creature') - (a.kind === 'creature')), ...all.filter((t) => !t.creature && !t.parts).map(specOf)]; list.sort((a, b) => (b.name === LONGEST) - (a.name === LONGEST)); return [...new Map(list.map((s) => [JSON.stringify(s), s])).values()];
}
// The whoops shelf, in the class and in the shed: what is left of the games, the newest first, and as long as there are few of them, pots that did not come out as they were meant to.
const FEW = 3;
export function onKept(rack, on, lost) {
  const y = rack.boards[rack.kept], card = (x, w, h, at) => on({ sign: [{ text: 'WHOOPS SHELF', head: true }], x, z: rack.z + rack.d / 2 + 0.17, tilt: 0.03, w, h }, at);
  if (rack.tall) { lost.forEach((p, i) => on({ ...keptAs(p, i), x: (i - 2) * WIDE, size: 0.97 }, y)); if (lost.length < FEW) on({ name: 'class-whoops', x: [-1.6, 2.3, 2.9][lost.length], size: 0.85 }, y); if (!lost.length) on({ name: 'class-cup', x: 3.2, size: 0.9 }, y); card(-3.3, 3, 0.6, rack.boards[rack.kept + 1] - 0.42); return; }
  lost.forEach((p, i) => on({ ...keptAs(p, i), x: -6.4 + i * WIDE }, y)); if (lost.length <= FEW) { on({ name: 'class-whoops', x: lost.length ? 2.2 : -4.6, size: 0.95 }, y); on({ name: 'class-cup', x: lost.length ? 5.5 : 4.6, size: 0.9 }, y); } if (!lost.length) { on({ name: 'class-balls', x: -0.9, turn: 0.4, size: 0.9 }, y); on({ name: 'class-cylinder', x: 1.9, size: 0.8 }, y); } card(-5, 3.2, 0.62, y - 0.44);
}
// Whoever got out alive is on the topmost board of the wide rack, or on the tall one in the middle of the heroes.
export const onTop = (rack, on, won, at = [0]) => won.forEach((p, i) => { const s = rack.tall ? bestAt(rack) : { x: at[i], y: rack.boards.at(-1), size: 0.92 }; on({ ...keptAs(p, i), ...s }, s.y); });
// A rack with nothing round it, in the sizes of the title: how far it goes, and what is on it.
export const standOf = (rack, things) => ({ x0: -rack.w / 2 - 1.2, x1: rack.w / 2 + 1.2, y0: 0, y1: rack.high + 3, z0: rack.z - 3, z1: rack.z + 3, things, bare: true });
// Who has only just been made, and was set down on the bench to either side of the wide rack: [who, to the right, to the front, turned, not fired yet]. What is made out of the lump while the title loads is one of those who are about here (ui/kneading.js).
const DOWN = [['gnome', -9, 1.9, 0.3], ['dwarf', -10.25, 1.1, 0.4, 1], ['white unicorn', -11.55, 1.7, 0.75, 1], ['cockatrice', 9.05, 1.8, -0.35], ['newt', 10.3, 2.3, -0.5]];
// pieces: what has been made so far (game/venue.js), the oldest first.
export function classOf(rack = RACK, pieces = []) {
  const things = [], on = (o, y) => things.push({ turn: 0, size: 1, walls: [], z: rack.z, y, ...o }), tall = !!rack.tall, { lost, won } = sorted(pieces, tall ? 5 : 6, tall ? 1 : 3), low = rack.boards[0], top = rack.boards.at(-1), letters = rack.boards[rack.name.at(-1)[0]];
  // The rack. The heroes come first, since they are what is looked at.
  on({ make: 'stand', neat: true, x: 0, w: rack.w, d: rack.d, high: rack.high, boards: rack.boards }, 0); castOn(rack, on);
  if (tall) { for (const [creature, x, turn] of [['gnome', -4.4, 0.3], ['newt', 4.4, -0.5]]) on({ creature, x, turn, size: 1.5 }, low); for (const [name, x, size] of [['cylinder', -2, 0.8], ['balls', 1.4, 0.9]]) on({ name: `class-${name}`, x, size }, low); }
  if (!tall) for (const [creature, x, z, turn, raw] of DOWN) on({ creature, x, z: rack.z + z, turn, size: BIG, raw: !!raw }, 0);
  (tall ? [['red dragon', -4.2, 0.35, 1.2, 1], ['mumak', 4.2, -0.4, 1.15, 1]] : [['red dragon', -6.4, 0.35, 1.2, 1], ['grid bug', -4.5, 0.3, 1.2], ['floating eye', 2.7, -0.2, 1.15], ['minotaur', 4.5, -0.15, 1.15, 1], ['mumak', 6.5, -0.4, 1.15, 1]]).filter(([, x]) => tall || !(won.length && x > 2 && x < 3 || won.length > 1 && x > 4 && x < 5 || won.length > 2 && x > -5 && x < -4)).forEach(([creature, x, turn, size, raw]) => on({ creature, x, turn, size, raw: !!raw }, top));
  const card = (text, x, y, tilt, more) => on({ sign: [].concat(text).map((t, i) => ({ text: t, head: !i })), x, z: rack.z + rack.d / 2 + 0.17, tilt, ...more }, y);
  card(["YESTERDAY'S WORK", 'please let it dry'], tall ? 0 : -0.75, top + 0.2, -0.025, { w: 5, h: 1.3, big: 0.55 }); card('LOW-FIRE WARE', tall ? 3.2 : 5.2, letters - 0.42, 0.03, { w: 3.6, h: 0.66, paper: '#a9d8ea' }); card('HANDS OFF', tall ? -3.8 : -5.6, letters - 0.4, -0.04, { w: 2.4, h: 0.66 });
  onTop(rack, on, won, [2.95, 4.95, -4.5]); onKept(rack, on, lost); const stand = standOf(rack, things); return tall ? stand : { ...stand, x0: -13, x1: 13 };
}
// The class round it, in the sizes of the workshop: painted blocks, with a shelf of pots, a clock and a window. Most of the wall behind the rack is bare, for the shadows of whoever comes in.
export const roundOf = () => roomOf(6, { make: 'table' }, { x0: -12.5, x1: 12.5 }, (put) => {
  put({ name: 'shop-shelf-glazed', x: 7.7, y: 5.8, z: 0 }, 'back'); put({ name: 'class-clock', x: -3, y: 6.1, z: 0, size: 1.1 }, 'back'); put({ name: 'shop-window', x: -6.4, y: 6.6, z: 0, size: 0.85 }, 'back');
});
