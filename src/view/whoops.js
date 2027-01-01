// The whoops shelf, and the place of whoever got out alive. See agents 41.02. Sizes are those of the workshop. No three.js here, as the title needs this first (start.js).
import { BENCH } from './specs.js';

export const LOST = 6, WON = 2;      // how many are out, at most: the newest
export const SHELF = { w: 6.2, d: 2.4, high: 8.7, boards: [1.2, 2.9, 4.15, 5.45, 6.8] };
const FILLED = [3, 2, 1, 4, 0], GAP = 0.18, AIR = 0.12;      // FILLED: which board is filled first: the one at the height of the eyes. GAP: how far it is from one piece to the next, and AIR how much room there has to be over one

const out = (list, many) => list.filter((p) => p.id && Array.isArray(p.size)).slice(-many).reverse();
// What is out of all that has been made, the newest first: { lost, won }.
export const shownOf = (pieces = []) => ({ lost: out(pieces.filter((p) => p.fate !== 'glazed'), LOST), won: out(pieces.filter((p) => p.fate === 'glazed'), WON) });
// Turned with its long side along the board.
const lying = ([w, h, d]) => (d > w ? { w: d, h, d: w, turn: Math.PI / 2 } : { w, h, d, turn: 0 });
// Where each of them stands: [{ piece, board, x, z, turn }], x from the middle of the board, and z from the wall. They are put down from the left to the right, and the next one goes onto the next board when there is no more room on this. A large one may look out over the front of its board,
// as long as it stands safely, and one that is too high or too wide goes on top of everything.
export function placed(pieces) {
  const at = [], free = new Map(FILLED.map((b) => [b, -SHELF.w / 2 + 0.25])), over = (b) => (b + 1 < SHELF.boards.length ? SHELF.boards[b + 1] - 0.45 - SHELF.boards[b] : Infinity);
  for (const piece of pieces) { const o = lying(piece.size), b = FILLED.find((n) => o.h + AIR < over(n) && free.get(n) + o.w <= SHELF.w / 2 - 0.2) ?? (free.get(4) === -SHELF.w / 2 + 0.25 ? 4 : null); if (b === null) continue; const x = Math.max(free.get(b), 0) === 0 && o.w > SHELF.w - 0.45 ? 0 : free.get(b) + o.w / 2; at.push({ piece, board: b, x, z: Math.max(0.12 + o.d / 2, Math.min(SHELF.d - o.d / 2 - 0.1, SHELF.d / 2 + 0.1)), turn: o.turn }); free.set(b, x + o.w / 2 + GAP); }
  return at;
}
// What is on the boards as long as there are few pieces: pots that went wrong as well, or are only there to dry.
const POTS = [['class-cylinder', 0, -1.9, 0.75], ['class-balls', 0, 1.3, 0.8], ['class-cup', 1, 1.9, 0.5], ['class-balls', 1, -1.6, 0.6], ['class-cup', 2, -1.9, 0.5], ['class-cup', 2, 1.2, 0.45], ['class-whoops', 3, -1.4, 0.52], ['class-cylinder', 4, 1.6, 0.75]];

// The shelf with all of that, against a wall. goes: what the camera of the title goes to, when that is pressed (title.js). put(o, wall): as the room has it. x, z: the middle of it along the wall, and the wall. turn: the way it faces. neat: of steel, as the class has it, and not knocked together.
export function shelfWith(put, pieces, { x, z, turn = 0, wall = 'back', neat = false }) {
  const { lost } = shownOf(pieces), set = placed(lost), mid = SHELF.d / 2 + (neat ? 0.05 : 0.36), at = (dx, dz) => ({ x: x + Math.cos(turn) * dx + Math.sin(turn) * dz, z: z - Math.sin(turn) * dx + Math.cos(turn) * dz }); put({ make: neat ? 'rack' : 'planks', ...at(0, mid), turn, ...SHELF, goes: 'shelf' }, wall);
  for (const o of set) put({ kept: o.piece.id, goes: 'shelf', size: 1, who: o.piece.who, box: o.piece.size, ...at(o.x, o.z + mid - SHELF.d / 2), y: SHELF.boards[o.board], turn: turn + o.turn }, wall);
  for (const [name, board, dx, size] of POTS) if (!set.some((o) => o.board === board)) put({ name, ...at(dx, mid), y: SHELF.boards[board], turn, size }, wall);
  put({ sign: [{ text: 'WHOOPS SHELF', head: true }], ...at(-0.9, mid + SHELF.d / 2 + (neat ? 0.2 : 0.06)), y: SHELF.boards[4] - (neat ? 0.2 : 0.1), turn, tilt: 0.03, w: 2.6, h: 0.6, big: 0.36 }, wall);
}
// Where whoever got out alive stands, which is never by the shelf, and somewhere else as the sculptor gets on: always the best place there is. By step: what it is, where the middle of it is, how wide and deep it is at least, and how high.
// wide: what it is when a piece is too wide for that. left, right: how far it may go to either side. up: how much there is to see over it.
const PRIDE = {
  1: { make: 'crate', wide: 'trestle', most: 3, x: -4.4, w: 2.6, d: 2.4 },      // a crate that clay came in
  2: { make: 'planks', x: -5.6, w: 4.4, d: 2.2, y: 5.5, low: 2.9 },      // a shelf of its own, off the wet floor
  3: { make: 'bench', x: -4.3, w: 6.4, d: 2.6 },      // the new bench
  4: { make: 'bench', x: -2.8, w: 4.8, d: 2.6, right: -0.3, up: 2.6 },      // by the window, in the light of the day
  5: { make: 'draped', x: -6.9, w: 4.8, d: 2.6, up: 1.8 },      // under the sign, with a cloth
  6: { make: 'plinth', x: -6.4, w: 3.4, d: 2.4, left: -12.3, up: 2.2 },      // the class shows it to everybody
};
const LEFT = -9.3, RIGHT = 2.1, WALL = 0.36, DEEP = 3.65;      // DEEP: as far as the workbench, which is as high, so that what is deeper than that lies on both
// All of that for these pieces, or null if nobody got out: { make, x, z, w, d, y, up, set: [{ p, x, z, turn }] }, with z from the wall. What it stands on is as wide as it has to be, and as deep as there is room for.
export function prideAt(step, pieces) {
  const { won } = shownOf(pieces), s = PRIDE[step] || PRIDE[6]; if (!won.length) return null; const all = []; let long = 0; for (const p of won) { const o = lying(p.size), more = long + o.w + (all.length ? 0.4 : 0); if (all.length && more > s.w - 0.4) break; all.push({ p, ...o }); long = more; }
  const big = s.wide && long > s.most, w = Math.max(big ? 7.2 : s.w, long + 0.3), d = Math.min(DEEP, Math.max(s.d, ...all.map((o) => o.d + 0.2))), x = Math.max((s.left ?? LEFT) + w / 2, Math.min((s.right ?? RIGHT) - w / 2, s.x)), z = d / 2 + WALL; let from = x - long / 2;
  return { make: big ? s.wide : s.make, x, z, w, d, y: s.y ?? BENCH, low: s.low ?? 1.15, up: s.up ?? 1, set: all.map((o) => { const at = { p: o.p, x: from + o.w / 2, z: Math.max(z, o.d / 2 + WALL), turn: o.turn }; from += o.w + 0.4; return at; }) };
}
export function prideWith(put, pieces, step) {
  const s = prideAt(step, pieces); if (!s) return; const { make, x, z, w, d, y, low } = s; put({ make, x, z, w, d, high: make === 'planks' ? y - 0.3 : y, ...((make === 'planks' || make === 'bench' || make === 'draped') && { boards: [low, y] }), goes: 'pride' }, 'back');
  for (const o of s.set) put({ kept: o.p.id, goes: 'pride', size: 1, who: o.p.who, box: o.p.size, x: o.x, z: o.z, y, turn: o.turn }, 'back');
  if (make === 'plinth') put({ sign: [{ text: 'STUDENT SHOW', head: true }, { text: 'please look, do not touch' }], x, y: y - 0.62, z: z + d / 2 + 0.08, tilt: -0.015, w: 2.6, h: 0.78, big: 0.3, goes: 'pride' }, 'back');
}
