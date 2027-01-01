// The clay class, which the title takes place in once there is one (shed.js). What one looks at is a tiny rack that is glued together out of sticks, on a bench of the class: the name of the game, and under it every hero there is to be, on two boards, in the
// order of game/roles.js, and below them some of what they meet there: a house, a well, a chest. All of that is as small as it is in play, and as big next to each other: everything is FIGURE times as big as it was modelled. Round it is the real class, and everything there is as big as it really is (desk.js): the small kiln, brushes, paints, and the wall at the back.
// Nobody of the class is ever seen. It is early in the morning, and they are just coming in: their shadows are on the wall (arrivals.js). What rooms and racks are built of is in room.js.
// Sizes are those of the title, where a hero is 1.4 high and a matchstick 0.4 thick. The top of the bench is at y = 0, and the middle of the rack at x = 0. The class itself (roundOf) is in the sizes of the workshop, where a table is 4.6 high.
import { ROLES } from '../game/roles.js';
import { WHOOPS, roomOf } from './desk.js';
import { bigOf } from './size.js';
import { dress } from './places.js';
import { BENCH, specOf } from './specs.js';
import { prideWith, shelfWith } from './whoops.js';

// cast: which of its boards have the heroes on them, and rows: how many there are on each. sign: which board has the name of the game on it, or the first word of it. name: what stands on which board. letter, pitch: how big the letters are, and how far it is from one to the next.
export const RACK = { w: 15.6, d: 2.5, z: 1.55, high: 14.3, boards: [1.6, 4.3, 6.95, 9.6, 13], cast: [2, 1], rows: [7, 6], kept: 0, sign: 3, name: [[3, 'CLAYHACK']], letter: 1.62, pitch: 1.8 };
// The same work on a rack for a picture that is taller than it is wide, as on a phone: higher and not so wide, with the name in two lines and fewer heroes on a board, so that all of it is bigger, and a finger finds whom it means.
// kept: the board right below the heroes, of which one sees all. What there is to choose hangs below that. On the wide one it is the lowest.
export const TALL = { w: 11.2, d: 2.5, z: 1.55, high: 23.1, boards: [2.4, 5.3, 7.4, 9.8, 12.2, 14.7, 18.25, 21.8], cast: [4, 3, 2], rows: [5, 4, 4], kept: 1, sign: 6, name: [[6, 'CLAY'], [5, 'HACK']], letter: 2.05, pitch: 2.4, tall: true };
export const rackFor = (aspect) => (aspect < 1.15 ? TALL : RACK);      // in a square picture it is as big
export const PUSHED = 1.25;      // how big the stools of the class are
export const APART = 2.05, FIGURE = 1.4, FOOT = { r: 0.66, high: 0.15 };      // how far it is from one hero to the next, how big everything here is next to how it was modelled, which is the same for all of it, and the bat of clay that each stands on, like a figure of a game on its base

// Where hero n stands: this is the one place that says so. y is the top of what they stand on. The boards below have one less, and the middle of them is for the pets, or for a chest.
export function seatOf(n, rack = RACK) { let row = 0, i = n; while (i >= rack.rows[row]) i -= rack.rows[row++]; const mid = rack.rows[0] >> 1; if (rack.rows[row] < rack.rows[0] && i >= mid) i++; return { n, row, x: (i - mid) * APART, y: rack.boards[rack.cast[row]] + FOOT.high, z: rack.z - 0.25 }; }
// The two pets one can begin with have the middle of the last board.
export function petAt(name, rack = RACK) { return { x: name === 'dog' ? 0.52 : -0.52, y: rack.boards[rack.cast.at(-1)] + LOW, z: rack.z }; }
// How big the creatures are next to a hero, by what NetHack says of them (bigOf in size.js). Its list of all of them is too long to be needed this early, so those who are here have theirs here as well (test/classroom.test.js).
export const KINDS = { newt: 0, 'grid bug': 0, gnome: 1, kitten: 1, 'little dog': 1, cockatrice: 1, 'floating eye': 1, dwarf: 2, 'white unicorn': 3, mumak: 3, minotaur: 3, 'red dragon': 7 };
export const beast = (creature, more) => ({ creature, size: FIGURE * bigOf(KINDS[creature]), ...more });
// The creatures have such a bat as well, as large as they are.
const LOW = 0.1, set = (on, creature, more, y) => { const o = beast(creature, more); on(o, y + LOW); on({ make: 'foot', x: o.x, ...(o.z !== undefined && { z: o.z }), r: 0.42 * o.size, high: LOW }, y); };
// What is built and grows down there, and what lies about: how many times as big as it was modelled it is in the dungeon (LOTS in diorama.js, and for a thing terrain.js). sunk: how far its model goes into the ground that it grows out of there.
export const PLAY = { 'hut-red': 2.1, market: 1.9, well: 1.55, barrels: 1.7, toadstool: 2.5, mound: 1.6 }, built = (scenery, more) => ({ scenery, size: FIGURE * PLAY[scenery], ...(scenery === 'toadstool' && { sunk: 0.17 }), ...more }), thing = (object, cls, color, more) => ({ object, cls, color, size: FIGURE * 0.95, ...more });
// The heroes, each on a bat of clay, and the pets. put(o, y) sets something on a board.
export function castOn(rack, on) {
  ROLES.forEach((role, n) => { const s = seatOf(n, rack); on({ creature: role.model, level: 1, x: s.x, z: s.z, turn: -s.x * 0.03, size: FIGURE, hero: n }, s.y); on({ make: 'foot', x: s.x, z: s.z, ...FOOT }, s.y - FOOT.high); });
  for (const [name, creature, turn] of [['cat', 'kitten', 0.45], ['dog', 'little dog', -0.35]]) { const s = petAt(name, rack); set(on, creature, { x: s.x, turn }, s.y - LOW); }
  if (rack.tall) on(thing('chest', 'tool', 3, { x: 0, turn: 0.2 }), rack.boards[rack.cast[1]]);
}
// What there is next to them, on the board below: [what, from the middle, turned]. In the middle of the wide one hang the cards with what there is to choose.
const BELOW = { wide: [['market', -6.1, 0.25], ['chest', -4.25, 0.5], ['well', -2.7, 0.2], ['barrels', 2.5, -0.3], ['mound', 4.35, -0.2], ['toadstool', 6.3, 0.3]], tall: [['well', -4.3, 0.3], ['barrels', -2.3, 0.2], ['chest', -0.25, -0.3], ['mound', 1.9, 0.2], ['toadstool', 4.1, -0.3]] };
export function besideThem(rack, on) { for (const [what, x, turn] of BELOW[rack.tall ? 'tall' : 'wide']) on(what === 'chest' ? thing('chest', 'tool', 3, { x, turn }) : built(what, { x, turn }), rack.boards[rack.kept] + (what === 'toadstool' ? 0.17 : 0)); }
// The letters of the name: which board each is on, which of how many it is there, and its colour.
const COLORS = [1, 9, 11, 10, 6, 12, 5, 13];
export const lettersOf = (rack = RACK) => rack.name.flatMap(([board, word]) => [...word].map((letter, i) => ({ board, i, of: word.length, letter }))).map((l, k) => ({ ...l, k, spec: { kind: 'sign', letter: l.letter, color: COLORS[k] } }));
// What there is to sculpt for it, each of it once. What takes by far the longest is begun first, or in the end everybody would wait for that alone. Then comes what is looked at first, the heroes and the name, and then the rest of the class, creatures before things, as they take longer.
const LONGEST = 'red dragon';
export function sculptsOf(room, rack) {
  const all = room.things.filter((t) => !t.make && !t.sign && !t.kept), list = [...all.filter((t) => t.hero !== undefined).map(specOf), ...lettersOf(rack).map((l) => l.spec), ...all.filter((t) => t.hero === undefined && t.creature).map(specOf), ...all.filter((t) => !t.creature).map(specOf)]; list.sort((a, b) => (b.name === LONGEST) - (a.name === LONGEST)); return [...new Map(list.map((s) => [JSON.stringify(s), s])).values()];
}
// A rack with nothing round it, in the sizes of the title: how far it goes, and what is on it.
export const standOf = (rack, things) => ({ x0: rack.tall ? -rack.w / 2 - 1.2 : -13, x1: rack.tall ? rack.w / 2 + 1.2 : 13, y0: 0, y1: rack.high + 3, z0: rack.z - 3, z1: rack.z + 4.2, things, bare: true });
// Who has only just been made, and was set down on the bench to either side of the wide rack: [who, to the right, to the front, turned, not fired yet]. What is made out of the lump while the title loads is one of those who are about here (ui/kneading.js).
const DOWN = [['gnome', -8.95, 2.3, 0.3], ['dwarf', -9.9, 3.1, 0.5, 1], ['cockatrice', 8.95, 1.8, -0.35], ['newt', 9.9, 2.9, -0.5], ['white unicorn', 11.3, 1.5, -0.6, 1]];
// A house stands there too, with the gnome before its door.
export const house = (rack, on) => { if (!rack.tall) on(built('hut-red', { x: -10.9, z: rack.z + 0.9, turn: 0.5 }), 0); };
// look: how it is made somewhere else (places.js): the paint of its sticks, and what its cards say.
export function classOf(rack = RACK, look = null) {
  const things = [], on = (o, y) => things.push({ turn: 0, size: 1, walls: [], z: rack.z, y, ...o }), tall = !!rack.tall, low = rack.boards[0], top = rack.boards.at(-1), letters = rack.boards[rack.name.at(-1)[0]];
  // The rack. The heroes come first, since they are what is looked at.
  on({ make: 'stand', neat: true, ...(look && { paint: look.paint }), x: 0, w: rack.w, d: rack.d, high: rack.high, boards: rack.boards }, 0); castOn(rack, on); besideThem(rack, on); house(rack, on);
  if (tall) { for (const [creature, x, turn] of [['gnome', -4.2, 0.3], ['newt', 4.4, -0.5]]) set(on, creature, { x, turn }, low); on(built('market', { x: 1.9, turn: -0.2 }), low); }
  if (!tall) for (const [creature, x, z, turn, raw] of DOWN) set(on, creature, { x, z: rack.z + z, turn, raw: !!raw }, 0);
  (tall ? [['red dragon', -4.1, 0.35, 1], ['mumak', 4.2, -0.4, 1]] : [['red dragon', -6.1, 0.35, 1], ['grid bug', -4.2, 0.3], ['floating eye', 2.75, -0.2], ['minotaur', 4.4, -0.15, 1], ['mumak', 6.5, -0.4, 1]]).forEach(([creature, x, turn, raw]) => set(on, creature, { x, turn, raw: !!raw }, top));
  const card = (text, x, y, tilt, more) => on({ sign: [].concat(text).map((t, i) => ({ text: t, head: !i })), x, z: rack.z + rack.d / 2 + 0.17, tilt, ...more }, y);
  const [first, second, third] = look?.cards || [["YESTERDAY'S WORK", 'please let it dry'], 'LOW-FIRE WARE', 'HANDS OFF'];
  card(first, tall ? 0 : -0.75, top + 0.2, -0.025, { w: 5, h: 1.3, big: 0.55 }); card(second, tall ? 3.2 : 5.2, letters - 0.42, 0.03, { w: 3.6, h: 0.66, paper: '#a9d8ea' }); card(third, tall ? -3.8 : -5.6, letters - 0.4, -0.04, { w: 2.4, h: 0.66 });
  return standOf(rack, things);
}
// The class round it, in the sizes of the workshop: painted blocks, with the whoops shelf, a clock and a window. Most of the wall behind the rack is bare, for the shadows of whoever comes in.
export const slotsOf = (tall) => ({ walls: tall ? [['back', -1.5, 8.2, 0.85], ['back', 1.5, 8, 0.85], ['back', -1.5, 11.6, 0.85]] : [['back', -6.4, 8.1, 0.95], ['back', -0.9, 7.3, 1], ['back', -10.9, 8, 0.95]], floors: [[10.65, 1.7, 0, 'back', 0.72], [3.9, 5.3, -0.3, BENCH, 0.8], [4.4, 7.3, 0.3, BENCH, 0.8]], strung: [0, 11.8, 21] });      // where there is space in the title for what comes with the steps (dress in places.js), which for an upright picture is nearer to the middle
export const roundOf = (pieces = [], step = 6, tall = false) => roomOf(6, { make: 'table' }, { x0: -12.5, x1: 12.5 }, (put) => {
  shelfWith(put, { ...WHOOPS, neat: true }); prideWith(put, pieces, step); dress(step, put, { z0: 0 }, { ...slotsOf(tall), walls: [['back', tall ? 1.4 : -3.5, tall ? 9 : 6.3, 0.85], ['back', tall ? -1.6 : -9.6, tall ? 9 : 6.9, 0.9]], floors: [[3.9, 5.3, -0.3, BENCH, 0.5]] }); put({ name: 'class-clock', x: -0.7, y: 6.1, z: 0, size: 1.1 }, 'back'); put({ name: 'shop-window', x: -6.4, y: 7.6, z: 0, size: 0.85 }, 'back');
});
