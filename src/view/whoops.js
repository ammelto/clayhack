// Where the finished pieces go: the whoops shelf, which is furniture of the workshop like any other and has whole dioramas on it, and for those who got out alive a table of their own. What is on it is the piece itself, as it came out of the kiln (keepsake.js), and as big as it was there.
// It is in every room the sculptor works in: on the title (shed.js, classroom.js), round the table and the tower (shop.js, shack.js) and where the newest piece stands (plinth.js). Sizes are those of the workshop. No three.js here, as this is needed before anything else is there.
//
// A piece has an id and a size [w, h, d] once there is one of it to put up (storage.js). Those from before that were never kept, and nobody misses them.
export const LOST = 6, WON = 2;      // how many are out, at most: the newest
export const SHELF = { w: 6.2, d: 2.4, high: 8.7, boards: [1.2, 2.9, 4.15, 5.45, 6.8] }, TABLE = { w: 7.2, d: 3.95 };      // the shelf, and what the best ones are on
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
// The table for those who got out, if there is anybody. The newest one has it to itself when it is large, and lies on the bench as well, which is as high and stands right before it, if it is deeper than the table.
export function prideWith(put, pieces, { x, z, turn = 0, wall = 'back', neat = false }) {
  const { won } = shownOf(pieces); if (!won.length) return; let room = TABLE.w - 0.4; const set = []; for (const p of won) { const o = lying(p.size); if (set.length && o.w > room) break; set.push({ p, ...o }); room -= o.w + 0.4; }
  const at = (dx, dz) => ({ x: x + Math.cos(turn) * dx + Math.sin(turn) * dz, z: z - Math.sin(turn) * dx + Math.cos(turn) * dz }), { d } = TABLE, all = set.reduce((n, o) => n + o.w, 0) + 0.4 * (set.length - 1); let from = -all / 2; put({ make: neat ? 'table' : 'bench', boards: [1.15, 4.6], ...at(0, d / 2 + 0.1), turn, w: Math.max(TABLE.w, set[0].w + 0.3), d, goes: 'pride' }, wall);
  for (const o of set) { put({ kept: o.p.id, goes: 'pride', size: 1, who: o.p.who, box: o.p.size, ...at(from + o.w / 2, Math.max(d, o.d) / 2 + 0.1), y: 4.6, turn: turn + o.turn }, wall); from += o.w + 0.4; }
}
