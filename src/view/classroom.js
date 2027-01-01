// The clay class, which the title takes place in once there is one (shed.js). What one looks at is the box that whoever works here keeps their figures in: a printer's tray, with a cell for every hero there is to be, in the order of game/roles.js, one for each letter of the
// name of the game, and some for what they meet there: a house, a well. All of that is as small as it is in play, and as big next to each other: everything is FIGURE times as big as it was modelled. Round it is the real class, and everything there is as big as it
// really is (desk.js). See agents 41.01 for why it is a box. In the code it is called the rack.
// Nobody of the class is ever seen. It is early in the morning, and they are just coming in: their shadows are on the wall (arrivals.js). What rooms and racks are built of is in room.js.
// Sizes are those of the title, where a hero is 1.4 high, and 1 is half a centimetre. The top of the bench is at y = 0, and the middle of the box at x = 0. The class itself (roundOf) is in the sizes of the workshop, where a table is 4.6 high.
import { ROLES } from '../game/roles.js';
import { WHOOPS, roomOf } from './desk.js';
import { bigOf } from './size.js';
import { dress } from './places.js';
import { BENCH, specOf } from './specs.js';
import { prideWith, shelfWith } from './whoops.js';

export const APART = 2.12, FIGURE = 1.4, FOOT = { r: 0.66, high: 0.15 };      // how far it is from one hero to the next, which is how wide a cell is, how big everything here is next to how it was modelled, which is the same for all of it, and the bat of clay that each stands on, like a figure of a game on its base
const FRAME = 0.42, FLOOR = 0.2, HIGH = 1;      // of the box: how thick it is, how high the bottom of its cells is, and its edge
// Where the walls are between n cells of the same width, and n heroes next to each other.
const even = (n, wide) => Array.from({ length: n - 1 }, (_, i) => (i + 1) * (wide / n) - wide / 2), line = (...at) => at.map((n) => n * APART), between = (xs) => [...xs.map((x) => x - APART / 2), xs.at(-1) + APART / 2];
// The box lies flat on the bench, open at the top, with rows of cells from the back to the front. Nobody stands right behind anybody else. The lid slides, and is pushed back from all but the front, where the labels with what there is to choose are on it (title.js).
// wide: how wide it is inside. names: each row with letters of the name in it, [word, how deep]. cast: each row of heroes, [how far to the right each stands, where the walls are]. deep: how deep those are, and lid: how much of it is still covered. Gives where all of that is in the sizes of the title.
function laid({ wide, names, letter, cast, deep, lid, pets, ...more }) {
  const long = names.reduce((n, [, d]) => n + d, 0) + cast.length * deep + lid, d = long + 2 * FRAME, front = 7.2, z = front - d / 2, rows = []; let at = front - FRAME - long; const row = (depth, o) => { rows.push({ z0: at, z1: at + depth, ...o }); at += depth; };
  for (const [word, depth] of names) row(depth, { word, walls: even(word.length, wide) }); for (const [seats, walls] of cast) row(deep, { seats, walls });
  return { w: wide + 2 * FRAME, d, z, front, back: front - d, high: HIGH, floor: FLOOR, rows, lid: { z0: at, z1: front - FRAME }, letter, pitch: wide / names[0][0].length, pets, ...more };
}
const SEVEN = line(-3, -2, -1, 0, 1, 2, 3), SIX = line(-2.5, -1.5, -0.5, 0.5, 1.5, 2.5), FIVE = SEVEN.slice(1, 6), FOUR = SIX.slice(1, 5), PAIRS = line(-2, -1, 1, 2);
// pets: [which row, the cat, the dog].
export const RACK = laid({ wide: 7 * APART + 0.24, names: [['CLAYHACK', 2]], letter: 1.36, cast: [[SEVEN, between(SEVEN).slice(1, -1)], [SIX, between(SIX)]], deep: 2.3, lid: 3.1, pets: [1, -6.98, 6.98] });
// The same work in a box for a picture that is taller than it is wide, as on a phone: longer and not so wide, with the name in two lines and fewer heroes in a row, so that all of it is bigger, and a finger finds whom it means.
export const TALL = laid({ wide: 5 * APART + 0.24, names: [['CLAY', 3.7], ['HACK', 2.5]], letter: 1.8, cast: [[FIVE, between(FIVE).slice(1, -1)], [FOUR, between(FOUR)], [PAIRS, between(FIVE).slice(1, -1)]], deep: 2.5, lid: 6.2, pets: [2, -0.52, 0.52], tall: true });
export const rackFor = (aspect) => (aspect < 1.15 ? TALL : RACK);      // in a square picture it is as big
export const PUSHED = 1.25;      // how big the stools of the class are

// Where hero n stands: this is the one place that says so. y is the top of what they stand on.
const castOf = (rack) => rack.rows.filter((r) => r.seats), middle = (r) => (r.z0 + r.z1) / 2 - 0.1;
export function seatOf(n, rack = RACK) { let row = 0, i = n; const all = castOf(rack); while (i >= all[row].seats.length) i -= all[row++].seats.length; return { n, row, x: all[row].seats[i], y: rack.floor + FOOT.high, z: middle(all[row]) }; }
// The two pets one can begin with have cells of their own, or share one.
export function petAt(name, rack = RACK) { const [row, cat, dog] = rack.pets; return { x: name === 'dog' ? dog : cat, y: rack.floor + LOW, z: middle(castOf(rack)[row]) }; }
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
  for (const [name, creature, turn] of [['cat', 'kitten', 0.45], ['dog', 'little dog', -0.35]]) { const s = petAt(name, rack); set(on, creature, { x: s.x, z: s.z, turn }, s.y - LOW); }
  if (rack.tall) for (const [who, x] of [['newt', -4.84], ['grid bug', 4.84]]) set(on, who, { x, z: middle(castOf(rack)[1]), turn: -x * 0.05 }, rack.floor);
}
// What they meet there and what is too big for any cell stands round the box on the bench: [what, from the middle, from its back edge, turned]. In a picture that is taller than wide one sees nothing to the sides.
const ROUND = [['market', 9.6, 1.4, -0.35], ['well', -9.3, 1.9, 0.3], ['toadstool', 11.6, 3.4, 0.3], ['barrels', 11.9, 0.6, -0.4]];
export function besideThem(rack, on) { if (!rack.tall) for (const [what, x, z, turn] of ROUND) on(built(what, { x, z: rack.back + z, turn }), what === 'toadstool' ? 0.17 : 0); }
// The letters of the name: where each is, and its colour.
const COLORS = [1, 9, 11, 10, 6, 12, 5, 13];
export const lettersOf = (rack = RACK) => rack.rows.filter((r) => r.word).flatMap((r) => [...r.word].map((letter, i) => ({ letter, x: (i - (r.word.length - 1) / 2) * rack.pitch, y: rack.floor, z: r.z0 + 0.62 }))).map((l, k) => ({ ...l, k, spec: { kind: 'sign', letter: l.letter, color: COLORS[k] } }));
// What there is to sculpt for it, each of it once. What takes by far the longest is begun first, or in the end everybody would wait for that alone. Then comes what is looked at first, the heroes and the name, and then the rest of the class, creatures before things, as they take longer.
const LONGEST = 'red dragon';
export function sculptsOf(room, rack) {
  const all = room.things.filter((t) => !t.make && !t.sign && !t.kept), list = [...all.filter((t) => t.hero !== undefined).map(specOf), ...lettersOf(rack).map((l) => l.spec), ...all.filter((t) => t.hero === undefined && t.creature).map(specOf), ...all.filter((t) => !t.creature).map(specOf)]; list.sort((a, b) => (b.name === LONGEST) - (a.name === LONGEST)); return [...new Map(list.map((s) => [JSON.stringify(s), s])).values()];
}
// The box with nothing round it, in the sizes of the title: how far it goes, and what is on it.
export const standOf = (rack, things) => ({ x0: rack.tall ? -rack.w / 2 - 1.2 : -14, x1: rack.tall ? rack.w / 2 + 1.2 : 14, y0: 0, y1: 5, z0: rack.back - 9.4, z1: rack.front + 2, things, bare: true });
// Who has only just been made, and was set down on the bench to either side of the wide box: [who, to the right, from its back edge, turned, not fired yet]. What is made out of the lump while the title loads is one of those who are about here (ui/kneading.js).
const DOWN = [['gnome', -9.2, 6.2, 0.3], ['dwarf', -10.4, 7.6, 0.5, 1], ['cockatrice', 9.1, 5.6, -0.35], ['newt', 10.3, 7.4, -0.5], ['white unicorn', 11.9, 6.2, -0.6, 1]];
// A house stands there too, that is too big for any cell, with the gnome before its door.
export const house = (rack, on) => { if (!rack.tall) on(built('hut-red', { x: -11.4, z: rack.back + 4.4, turn: 0.5 }), 0); };
// The box itself, and what it is made of: of the box, its walls, what it is lined with, and its corners, if it has any (room.js).
export const TRAY = { box: 'tray', slat: 'birch', lining: 'paper' };
export const trayOf = (rack, of) => ({ make: 'case', x: 0, z: rack.z, w: rack.w, d: rack.d, high: rack.high, floor: rack.floor, cells: rack.rows.map((r) => [r.z0 - rack.z, r.z1 - rack.z, r.walls]), lid: [rack.lid.z0 - rack.z, rack.lid.z1 - rack.z], ...of });
// of: what it is made of somewhere else (places.js).
export function classOf(rack = RACK, of = TRAY) {
  const things = [], on = (o, y) => things.push({ turn: 0, size: 1, walls: [], z: rack.z, y, ...o }), tall = !!rack.tall;
  // The heroes come first, since they are what is looked at.
  on(trayOf(rack, of), 0); castOn(rack, on); besideThem(rack, on); house(rack, on);
  if (!tall) for (const [creature, x, z, turn, raw] of DOWN) set(on, creature, { x, z: rack.back + z, turn, raw: !!raw }, 0);
  // Who is too big for a cell stands behind it, and who was only just made, and has to dry.
  (tall ? [['red dragon', -3.6, -3.6, 0.35, 1], ['floating eye', 0.2, -3.4, -0.2], ['mumak', 3.6, -3.4, -0.4, 1]] : [['red dragon', -6.9, -6.4, 0.35, 1], ['grid bug', -2.5, -6.9, 0.3], ['floating eye', 0.6, -7.2, -0.2], ['minotaur', 4.1, -6.6, -0.15, 1], ['mumak', 8.4, -6, -0.4, 1]]).forEach(([creature, x, z, turn, raw]) => set(on, creature, { x, z: rack.back + z, turn, raw: !!raw }, 0));
  return standOf(rack, things);
}
// The class round it, in the sizes of the workshop: painted blocks, with the whoops shelf, a clock and a window. Most of the wall behind the rack is bare, for the shadows of whoever comes in.
export const slotsOf = (tall) => ({ walls: tall ? [['back', -1.5, 8.2, 0.85], ['back', 1.5, 8, 0.85], ['back', -1.5, 11.6, 0.85]] : [['back', -6.4, 8.1, 0.95], ['back', -0.9, 7.3, 1], ['back', -10.9, 8, 0.95]], floors: [[10.65, 1.7, 0, 'back', 0.72], [3.9, 5.3, -0.3, BENCH, 0.8], [4.4, 7.3, 0.3, BENCH, 0.8]], strung: [0, 11.8, 21] });      // where there is space in the title for what comes with the steps (dress in places.js), which for an upright picture is nearer to the middle
export const roundOf = (pieces = [], step = 6, tall = false) => roomOf(6, { make: 'table' }, { tall, x0: -12.5, x1: 12.5 }, (put) => {
  shelfWith(put, { ...WHOOPS, neat: true }); prideWith(put, pieces, step); dress(step, put, { z0: 0 }, { ...slotsOf(tall), walls: [['back', tall ? 1.4 : -3.65, tall ? 9 : 6.4, 0.8], ['back', tall ? -1.6 : -9.6, tall ? 9 : 6.9, 0.9]], floors: [[3.9, 5.3, -0.3, BENCH, 0.9]] }); put({ name: 'class-clock', x: -0.7, y: 6.1, z: 0, size: 1.1 }, 'back'); put({ name: 'shop-window', x: -6.4, y: 7.6, z: 0, size: 0.85 }, 'back');
});
