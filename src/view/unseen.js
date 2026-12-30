// Where something may still be hidden, worked out the way a player of Minesweeper does: from what has been found, and from nothing else. The sculptors build only where there cannot be
// anything, and leave the rest of the clay plain. No three.js here, so it can be tested alone. diorama.js asks it.
//
// Nobody can get to what is hidden but from a place where nobody has looked yet: the dark side of a room, a door, the end of a passage. That is where the rim of the clay is raw (dig.js). So:
//   - Clay with no such place anywhere along its edge has been gone round. Nothing is in it.
//   - In the rest there can be a room only where one fits, walls and all, and not wall to wall with another.
//   - And there can be a passage only from a place where nobody has looked to such a room, or to another such place, and those go more or less straight.
// It can be wrong, for there are secret doors, and holes that somebody digs. Then what stands there has to be moved. That is meant to be rare.
import { COLS, ROWS } from '../protocol.js';
import { terrainFor } from '../models/registry.js';
import { blank, rawAt } from './dig.js';

export const RULE = { room: 5, gapX: 3, gapY: 2, astray: 2, reach: 12, each: 1.2, pocket: 120, on: 10, ahead: 5 }; const N = COLS * ROWS, LOOK = 14;      // how big the smallest room is with its walls, how many steps further than it need be a passage may go, and how far off a wall still counts as being round a place
const round = (q, f) => { const x = q % COLS, y = (q - x) / COLS; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if ((i || j) && x + i >= 1 && x + i < COLS && y + j >= 0 && y + j < ROWS) f((y + j) * COLS + x + i); };
// Squares that hang together, as lists. of(q): whether q is one of them.
function pieces(of) { const seen = new Uint8Array(N), out = []; for (let q = 0; q < N; q++) { if (seen[q] || !of(q)) continue; const list = [q]; seen[q] = 1; for (const p of list) round(p, (n) => { if (!seen[n] && of(n)) { seen[n] = 1; list.push(n); } }); out.push(list); } return out; }
// How many steps it is from these squares to every other through clay nobody has looked at.
function steps(list, dark) { const far = new Int16Array(N).fill(9999), line = [...list]; for (const q of line) far[q] = 0; for (const q of line) round(q, (n) => { if (dark[n] && far[n] === 9999) { far[n] = far[q] + 1; line.push(n); } }); return far; }

// at(x, y): the squares as the player knows them, as terrain.js keeps them. Gives { floors, walls }: squares where there may be a floor yet, or the wall of a room, and
// snug: for every square how far it is shut in by what has been found, from 0 to 1. open: whether there is anywhere left to look.
export function unseen(at) {
  const dark = new Uint8Array(N), solid = new Uint8Array(N), room = new Uint8Array(N), raw = new Uint8Array(N), rooms = new Uint8Array(N), inner = new Uint8Array(N), way = new Uint8Array(N), lit = new Uint8Array(N); let open = false;
  for (let y = 0; y < ROWS; y++) for (let x = 1; x < COLS; x++) { const q = y * COLS + x, c = at(x, y); if ((!c || c.terrain.unknown) && !c?.thing && !c?.stood) { dark[q] = 1; if (rawAt(x, y, at)) { raw[q] = 1; open = true; } continue; } if (blank(c.terrain)) continue; solid[q] = 1; const { raised } = terrainFor(c.terrain.sym); if (raised || !/corr/.test(c.terrain.sym)) room[q] = 1; if (!raised && !/corr|door/.test(c.terrain.sym)) lit[q] = 1; }
  if (open) for (const clay of pieces((q) => dark[q])) {
    const mine = new Uint8Array(N); for (const q of clay) mine[q] = 1; const ends = pieces((q) => raw[q] && mine[q]); if (!ends.length) continue; if (clay.length <= RULE.pocket) { for (const q of clay) inner[q] = 1; continue; }
    // Rooms: every place where the smallest one fits.
    const { room: R, gapX, gapY, astray } = RULE, reach = RULE.reach + RULE.each * ends.flat().length, near = steps(ends.flat(), dark);
    // It goes on for a while from every such place, whatever it leads to.
    for (const q of clay) if (near[q] <= RULE.ahead) way[q] = 1;
    // The dark side of a room: it goes on for as far as a room may.
    const side = ends.flat().filter((q) => { let is = false; round(q, (n) => { is ||= lit[n] === 1; }); return is; }), away = side.length ? steps(side, dark) : null; if (away) for (const q of clay) if (away[q] <= RULE.on) inner[q] = 1;
    const sum = (a) => { const t = new Int32Array((COLS + 1) * (ROWS + 1)); for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) t[(y + 1) * (COLS + 1) + x + 1] = a[y * COLS + x] + t[y * (COLS + 1) + x + 1] + t[(y + 1) * (COLS + 1) + x] - t[y * (COLS + 1) + x]; return (x0, y0, x1, y1) => { x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(COLS, x1); y1 = Math.min(ROWS, y1); return t[y1 * (COLS + 1) + x1] - t[y0 * (COLS + 1) + x1] - t[y1 * (COLS + 1) + x0] + t[y0 * (COLS + 1) + x0]; }; }, clayIn = sum(mine), roomIn = sum(room);
    for (const q of clay) { const x = q % COLS, y = (q - x) / COLS; if (x + R > COLS || y + R > ROWS || clayIn(x, y, x + R, y + R) < R * R || roomIn(x - gapX, y - gapY, x + R + gapX, y + R + gapY)) continue; let d = 9999; for (let j = 0; j < R; j++) for (let i = 0; i < R; i++) d = Math.min(d, near[q + j * COLS + i]); if (d > reach) continue; for (let j = 0; j < R; j++) for (let i = 0; i < R; i++) { rooms[q + j * COLS + i] = 1; if (i && j && i < R - 1 && j < R - 1) inner[q + j * COLS + i] = 1; } }
    // Passages: from every place to look to the others, and to every such room.
    const to = [...ends, ...pieces((q) => mine[q] && rooms[q])], far = to.map((l) => steps(l, dark)); for (let a = 0; a < ends.length; a++) for (let b = 0; b < to.length; b++) { if (a === b || (b < a && b < ends.length)) continue; let least = 9999; for (const q of to[b]) least = Math.min(least, far[a][q]); if (least > reach * 1.5) continue; for (const q of clay) if (far[a][q] + far[b][q] <= least + astray) way[q] = 1; }
  }
  const floors = [], walls = []; for (let q = 0; q < N; q++) if (raw[q] || way[q] || inner[q]) floors.push([q % COLS, Math.floor(q / COLS)]); else if (rooms[q]) walls.push([q % COLS, Math.floor(q / COLS)]);
  return { floors, walls, snug: snugOf((q) => solid[q]), open };
}
// For every square how far it is shut in, from 0 to 1: in how many of the eight ways there is something that has been found, not too far off. solid(q): whether that is something.
export function snugOf(solid) {
  const snug = new Float32Array(N); for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { let n = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (i || j) for (let k = 1; k <= LOOK; k++) { const X = x + i * k, Y = y + j * k; if (X < 1 || X >= COLS || Y < 0 || Y >= ROWS) { n += 0.5; break; } if (solid(Y * COLS + X)) { n++; break; } } snug[y * COLS + x] = n / 8; }
  return snug;
}
