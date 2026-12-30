// A level in a castle, a mountain or a city (builds.js) is cut in two, as a potter cuts a slab that is too wide for where it is to go: whole they would lie in there like trays in a rack. The half
// with the way in lies higher than the one with the way out, so that whoever comes down goes on down, and either can be turned round, so that its cut edge is on the side where the stairs of the
// place are. Every hallway and room that was cut through has a door there. Plain numbers only.
//
//   Half { side, from, many, turned, cut, ends, doors }   side: -1 the left part of the map, 1 the right. from, many: which columns of the map it has. turned: whether it lies the other way round.
//          cut: on which side its cut edge is now, -1 left, 1 right.
//          ends: the rows, as it lies, where something was cut through, and doors: where the doors for them are
// A half has a map of its own as large as any, with its columns in the middle of it, so that all that is made for whole slabs is made for it too.
import { KINDS } from '../../game/atlas.js';
import { COLS, ROWS } from '../../protocol.js';
import { SQUARE } from './measures.js';
import { holeOf } from './slabs.js';

export const DOWN = ['down', 'branch down', 'portal'], UP = ['up', 'branch up', 'portal'], LEAST = 32;      // no half has fewer columns than that
const kinds = (list) => new Set(list.map((k) => KINDS.indexOf(k))), NOWAY = kinds(['none', 'wall', 'water', 'lava']), NARROW = kinds(['hall', 'door', 'doorway', 'bridge']), HOLES = kinds([...UP, ...DOWN]), FLOOR = KINDS.indexOf('floor'), HALL = KINDS.indexOf('hall');
const RIM = 0.17, walk = (k) => !NOWAY.has(k), column = (c) => c % COLS;
export const wideOf = (many) => (many * SQUARE) / 2 + RIM;
// Where a square, or a point between squares, of the whole map is on the half, and the other way.
const shift = (h) => (COLS - h.many) / 2;
export const ontoHalf = (h, x, y) => (h.turned ? [h.from + h.many - 1 - x + shift(h), ROWS - 1 - y] : [x - h.from + shift(h), y]);
export const offHalf = (h, x, y) => (h.turned ? [h.from + h.many - 1 - (x - shift(h)), ROWS - 1 - y] : [x - shift(h) + h.from, y]);
export const within = (h, x) => x > h.from - 0.5 && x < h.from + h.many - 0.5;

// Between which columns a map is best cut: between the way in and the way out, if there is any such place, and through as little as can be, hallways rather than rooms. It gives the first column
// of the right part. Always an even one, so that both halves have a middle. want: where it would be if nothing were in the way, so that not all halves are as wide as each other.
export function cutAt(squares, want = COLS / 2) {
  const up = holeOf(squares, UP), dn = holeOf(squares, DOWN); let best = null;
  for (let c = LEAST; c <= COLS - LEAST; c += 2) {
    let cost = Math.abs(c - want) * 0.12; for (let y = 0; y < ROWS; y++) { const a = squares[y * COLS + c - 1], b = squares[y * COLS + c]; if (walk(a) && walk(b)) cost += NARROW.has(a) || NARROW.has(b) ? 0.7 : 1.6; for (let d = -2; d < 2; d++) if (HOLES.has(squares[y * COLS + c + d])) cost += 5; }
    if (up !== null && dn !== null && column(up) < c === column(dn) < c) cost += 9; if (!best || cost < best.cost) best = { c, cost };
  } return best.c;
}
// The rows of the cut where one can walk from the one side to the other, those that are next to each other as one.
export function crossings(squares, c) {
  const out = []; let run = []; const close = () => { if (run.length) out.push((run[0] + run.at(-1)) / 2); run = []; }; for (let y = 0; y < ROWS; y++) if (walk(squares[y * COLS + c - 1]) && walk(squares[y * COLS + c])) run.push(y); else close(); close();
  return out;
}
// A door is almost six squares wide: what comes out nearer to another than that goes along the wall to the same one.
const near = (rows) => rows.reduce((all, y) => (all.length && y - all.at(-1) < 6 ? all : [...all, y]), []);
// Both halves of a map, the one with the way in first. on: on which side their cut edges are to be, -1 left, 1 right, or 0 for each where it is; or [the first, the second].
export function halve(squares, on = 0, want = COLS / 2) {
  const c = cutAt(squares, want), rows = crossings(squares, c), make = (side, k) => { const to = Array.isArray(on) ? on[k] : on, h = { side, from: side < 0 ? 0 : c, many: side < 0 ? c : COLS - c, turned: side === to, cut: to || -side, ends: [] }, lie = (y) => (h.turned ? ROWS - 1 - y : y); h.ends = rows.map(lie); h.doors = near(rows).map(lie); return h; }, up = holeOf(squares, UP), dn = holeOf(squares, DOWN), left = (i) => column(i) < c, turn = up !== null ? !left(up) : dn !== null && left(dn);
  return (turn ? [1, -1] : [-1, 1]).map(make);
}
// The map of a half. What was cut through goes on over the edge, to its door.
export function mapOf(squares, h) {
  const to = h.cut, out = new Array(COLS * ROWS).fill(0), s = shift(h); for (let y = 0; y < ROWS; y++) for (let x = h.from; x < h.from + h.many; x++) { const [a, b] = ontoHalf(h, x, y); out[b * COLS + a] = squares[y * COLS + x]; }
  const edge = to < 0 ? s : COLS - 1 - s; for (const row of h.ends) { const door = Math.floor(h.doors.reduce((a, d) => (Math.abs(d - row) < Math.abs(a - row) ? d : a))), y = Math.floor(row), on = NARROW.has(out[y * COLS + edge]) ? HALL : FLOOR; for (let v = Math.min(y, door); v <= Math.max(y, door); v++) out[v * COLS + edge + to] = on; out[door * COLS + edge + 2 * to] = on; } return out;
}
// What happened on that half (game/deeds.js), where it is now.
export function deedsOf(deeds, h) { if (!deeds) return deeds; const list = (all) => all.filter((o) => within(h, o.x)).map((o) => { const [x, y] = ontoHalf(h, o.x, o.y); return { ...o, x, y }; }); return { ...deeds, scars: list(deeds.scars), firsts: list(deeds.firsts), taken: list(deeds.taken), glaze: deeds.glaze.filter(([x]) => within(h, x)).map(([x, y]) => ontoHalf(h, x, y)) }; }
