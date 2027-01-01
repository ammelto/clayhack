// The whoops shelf, with what went wrong on the way, and the place of the newest finished piece. All the others are in the storeroom (store.js). See agents 41.02. Sizes are those of the workshop. No three.js here, as the title needs this first (start.js).
import { ROLES } from '../game/roles.js';
import { BENCH } from './specs.js';

export const SHELF = { w: 6.2, d: 2.4, high: 8.7, boards: [1.2, 2.9, 4.15, 5.45, 6.8] }, WALL = 0.36;      // WALL: how far off the wall furniture stands

// What is left of a piece says how big it is. Those that have nothing left are not out anywhere.
export const there = (pieces = []) => pieces.filter((p) => p.id && Array.isArray(p.size));
// Turned with its long side along the board.
export const lying = ([w, h, d]) => (d > w ? { w: d, h, d: w, turn: Math.PI / 2 } : { w, h, d, turn: 0 });
// Whether it is too large for the stand and for any shelf, as only the longest games make one: it has a table to itself in the storeroom.
export const vast = ({ size }) => { const o = lying(size); return o.w > 8.6 || o.d > 5; };
// The newest that the stand holds, or null, and the rest of them, the newest first.
export const latest = (pieces) => there(pieces).findLast((p) => !vast(p)) || null, older = (pieces) => { const on = latest(pieces); return there(pieces).filter((p) => p !== on).reverse(); };
// What is written on the label of one: who it was, and how it went. The first pieces do not know more than what they were.
export function labelOf({ who, name, points, end, xl }) {
  const role = ROLES.find((r) => r.model === who)?.role || who, lines = [{ text: name ? `${name}, ${role}` : role, head: true }]; if (points) lines.push({ text: `${points.toLocaleString('en')} points` }); else if (xl) lines.push({ text: `level ${xl}` });
  const words = (end || '').split(' '); let line = ''; for (const w of words) { if (line && `${line} ${w}`.length > 26) { lines.push({ text: line }); line = w; } else line = line ? `${line} ${w}` : w; } if (line) lines.push({ text: line }); return lines.slice(0, 4);
}

// What is on its boards: nothing but what sat down, cracked, came apart or lost its head. [what, on which board, to the right, size, turned]
const BROKEN = [['broken-slump', 0, -1.9, 0.8, 0.2], ['broken-shards', 0, 1.1, 0.95, 0.3], ['class-whoops', 1, -1.5, 0.5, 0], ['broken-tower', 1, 1.75, 0.5, -0.3], ['broken-plate', 2, -1.9, 0.5, 0.15], ['broken-head', 2, 0.3, 0.46, -0.2], ['broken-vase', 2, 2, 0.4, 0.5], ['class-whoops', 3, 1.2, 0.5, 0], ['broken-slump', 3, -1.8, 0.5, 2.4], ['broken-vase', 4, 1.9, 0.6, -0.4], ['broken-shards', 4, 0.2, 0.55, 1.9]];
// The shelf with all of that, against a wall. put(o, wall): as the room has it. x, z: the middle of it along the wall, and the wall. turn: the way it faces. neat: of steel, as the class has it, and not knocked together.
export function shelfWith(put, { x, z, turn = 0, wall = 'back', neat = false }) {
  const mid = SHELF.d / 2 + (neat ? 0.05 : WALL), at = (dx, dz) => ({ x: x + Math.cos(turn) * dx + Math.sin(turn) * dz, z: z - Math.sin(turn) * dx + Math.cos(turn) * dz }); put({ make: neat ? 'rack' : 'planks', ...at(0, mid), turn, ...SHELF }, wall);
  for (const [name, board, dx, size, way] of BROKEN) put({ name, ...at(dx, mid), y: SHELF.boards[board], turn: turn + way, size }, wall);
  put({ sign: [{ text: 'WHOOPS SHELF', head: true }], ...at(-0.9, mid + SHELF.d / 2 + (neat ? 0.2 : 0.06)), y: SHELF.boards[4] - (neat ? 0.2 : 0.1), turn, tilt: 0.03, w: 2.6, h: 0.6, big: 0.36 }, wall);
}
// Where the newest piece stands, which is never by that shelf, and somewhere else as the sculptor gets on: always the best place there is. By step: what it is, where the middle of it is, how wide and deep it is at least, and how high.
// wide: what it is when a piece is too wide for that. left, right: how far it may go to either side. up: how much there is to see over it.
const PRIDE = {
  1: { make: 'crate', wide: 'trestle', most: 3, x: -4.4, w: 2.6, d: 2.4 },      // a crate that clay came in
  2: { make: 'planks', x: -5.6, w: 4.4, d: 2.2, y: 5.5, low: 2.9 },      // a shelf of its own, off the wet floor
  3: { make: 'bench', x: -4.9, w: 6.4, d: 2.6 },      // the new bench
  4: { make: 'bench', x: -2.8, w: 4.8, d: 2.6, right: -0.3, up: 2.6 },      // by the window, in the light of the day
  5: { make: 'draped', x: -6.9, w: 4.8, d: 2.6, up: 1.8 },      // under the sign, with a cloth
  6: { make: 'plinth', x: -7, w: 3.4, d: 2.4, left: -12.3, up: 2.2, show: 'STUDENT SHOW' },      // the class shows it to everybody
  11: { make: 'draped', x: -7, w: 4.8, d: 2.6, left: -12.3, up: 2.2, show: 'NEW TODAY' },      // the best table of the stall
  16: { make: 'plinth', x: -7, w: 3.4, d: 2.4, left: -12.3, up: 2.6, show: 'NEW WORK' },      // a white box of its own, under a lamp
  21: { make: 'podium', x: -7, w: 3.6, d: 2.4, left: -12.3, up: 2.6, show: 'ON LOAN' },      // marble, and nobody gets too close
  26: { make: 'podium', x: -7, w: 4.4, d: 2.6, left: -12.3, up: 2.6, show: 'THE LATEST' },
  30: { make: 'bench', x: -2.8, w: 4.8, d: 2.6, right: -0.3, up: 2.6 },      // by the window again, for nobody but themselves
};
const LEFT = -9.3, RIGHT = 2.1, DEEP = 3.65, BESIDE = 6.6, LONGEST = 9;      // DEEP: as far as the workbench, which is as high, so that what is deeper than that lies on both. Where the stand is behind the workbench (`over`), its label stands on it, beside the piece (`beside`), or hangs past the end of the workbench if the piece is wider than BESIDE, and the stand is LONGEST then
// All of that for these pieces, or null if there is none: { p, make, x, z, w, d, y, up, at: { x, z, turn }, size }, with z from the wall, and size as it lies there. What it stands on is as wide as it has to be, and as deep as there is room for.
export function prideAt(step, pieces) {
  const p = latest(pieces), s = PRIDE[Object.keys(PRIDE).findLast((n) => n <= step) ?? 6]; if (!p) return null; const o = lying(p.size), big = s.wide && o.w > s.most, over = s.right !== undefined, beside = over && o.w <= BESIDE, w = Math.max(big ? 7.2 : s.w, beside ? o.w + 2.4 : over ? LONGEST : o.w + 0.3), d = Math.min(DEEP, Math.max(s.d, o.d + 0.2)), x = Math.max((s.left ?? LEFT) + w / 2, Math.min((s.right ?? RIGHT) - w / 2, s.x)), z = d / 2 + WALL;
  return { p, make: big ? s.wide : s.make, x, z, w, d, y: s.y ?? BENCH, low: s.low ?? 1.15, up: s.up ?? 1, over, show: s.show, beside, size: o, at: { x: beside ? x + w / 2 - 0.15 - o.w / 2 : x, z: Math.max(z, o.d / 2 + WALL), turn: o.turn } };
}
export function prideWith(put, pieces, step) {
  const s = prideAt(step, pieces); if (!s) return; const { p, make, x, z, w, d, y, low, at, show, beside } = s; put({ make, x, z, w, d, high: make === 'planks' ? y - 0.3 : y, ...((make === 'planks' || make === 'bench' || make === 'draped') && { boards: [low, y] }), goes: 'pride' }, 'back');
  put({ kept: p.id, goes: 'pride', size: 1, who: p.who, box: p.size, ...at, y }, 'back'); const out =      // with a large piece the label is at the left end, where the workbench does not hide it
    { draped: 0.2, planks: 0.14 }[make] ?? 0.08;
  put(beside ? { sign: labelOf(p), x: x - w / 2 + 1.1, y: y + 0.4, z: z + d / 2 - 0.4, lean: -0.3, tilt: -0.015, w: 2, h: 0.8, big: 0.22, goes: 'pride' } : { sign: [...(show ? [{ text: show, head: true }] : []), ...labelOf(p)], x: w > 5 ? x - w / 2 + 1.05 : x, y: y - (show ? 0.72 : 0.56), z: z + d / 2 + out, tilt: -0.015, w: 2, h: show ? 1 : 0.8, big: 0.22, goes: 'pride' }, 'back');
}
