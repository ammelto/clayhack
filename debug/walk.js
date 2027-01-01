// Finds the way on foot over a level that is known from end to end (the squares of a 'debug' event, host.js). No page and no three.js.
import { COLS, ROWS } from '../src/protocol.js';
const at = (x, y) => y * COLS + x;
// The ways a hero can step, in the order of RING in src/ui/controls/schemes.js: north, and on with the clock.
export const STEPS = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];

const DOWN = [/^S_dn(stair|ladder)$/, /^S_brdn(stair|ladder)$/, /^S_(magic_portal|vibrating_square)$/], UP = [/^S_up(stair|ladder)$/, /^S_brup(stair|ladder)$/];
// Where the way on is, or the way back. On some levels that is a portal, and in Sokoban one goes up.
export function wayOut(squares, on, { upwards = false } = {}) { for (const re of on !== upwards ? DOWN : [...UP, ...(on ? DOWN : [])]) { const q = squares.find((s) => re.test(s.sym)); if (q) return q; } return null; }

// What a step onto a square costs. Anything that has to be cleared, fought or climbed out of is worth a way round.
const cost = (q) => 1 + (q.way === 2 ? 1 : 0) + (q.hidden || q.locked ? 30 : 0) + (q.boulder ? 60 : 0) + (q.trap ? 40 : 0) + (q.who ? (q.pet ? 1 : q.peaceful ? 25 : 12) : 0);
// The squares to walk over, without the first, or null if there is no way. shun: squares not to use, as x,y.
export function route(squares, from, to, shun = new Set()) {
  const all = new Array(COLS * ROWS), best = new Map([[at(from.x, from.y), 0]]), came = new Map(), todo = [[0, from.x, from.y]], goal = at(to.x, to.y); for (const q of squares) all[at(q.x, q.y)] = q;
  const open = (q) => q && (q.way === 1 || q.way === 2), tight = (x, y) => { const q = all[at(x, y)]; return !open(q) || q.boulder || q.hidden; };
  while (todo.length) {
    let n = 0; for (let i = 1; i < todo.length; i++) if (todo[i][0] < todo[n][0]) n = i; const [far, x, y] = todo.splice(n, 1)[0], here = at(x, y); if (far > best.get(here)) continue;
    if (here === goal) { const way = []; for (let i = here; i !== at(from.x, from.y); i = came.get(i)) way.unshift({ x: i % COLS, y: Math.floor(i / COLS) }); return way; }
    for (const [dx, dy] of STEPS) {
      const nx = x + dx, ny = y + dy; if (nx < 1 || ny < 0 || nx >= COLS || ny >= ROWS) continue; const q = all[at(nx, ny)]; if (!open(q) || shun.has(`${nx},${ny}`)) continue;
      if (dx && dy && (q.way === 2 || all[here]?.way === 2 || q.boulder || (tight(x, ny) && tight(nx, y)))) continue;      // not at a slant through a door, and not between two corners
      const d = far + cost(q); if (d < (best.get(at(nx, ny)) ?? Infinity)) { best.set(at(nx, ny), d); came.set(at(nx, ny), here); todo.push([d, nx, ny]); }
    }
  }
  return null;
}

// Walks there, a step each time it is asked. go(squares, me) says what to do: { step: 0-7 }, { clear: square }, { leap: square }, or { done: why }.
export class Walk {
  constructor(to, { most = 1500 } = {}) { this.to = to; this.left = most; this.shun = new Set(); this.was = ''; this.stuck = 0; this.next = null; }
  // Somebody asked whether that was really meant: whoever stands there is not to be walked into.
  refused() { if (this.next) this.shun.add(`${this.next.x},${this.next.y}`); this.next = null; }
  go(squares, me) {
    if (me.x === this.to.x && me.y === this.to.y) return { done: 'there' }; if (--this.left < 0) return { done: 'lost' };
    const now = `${me.x},${me.y}`; this.stuck = now === this.was ? this.stuck + 1 : 0; this.was = now; if (this.stuck > 60) return { done: 'stuck' }; if (this.stuck && this.stuck % 12 === 0) this.refused();
    const way = route(squares, me, this.to, this.shun); if (!way) return { leap: this.to };
    const n = this.next = way[0], q = squares.find((s) => s.x === n.x && s.y === n.y); if (q.hidden || q.locked || q.boulder) return { clear: n };
    return { step: STEPS.findIndex(([dx, dy]) => dx === n.x - me.x && dy === n.y - me.y) };
  }
}
