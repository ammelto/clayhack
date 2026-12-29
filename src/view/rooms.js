// Rooms the player can tell apart: a shop, once its keeper has been seen among the wares, a temple, once a priest has been seen by the
// altar, and wherever there is a throne. Their walls get a trim of their own (themes.js). It is worked out from the squares that are shown,
// never from the engine, so it says nothing the player has not seen. No three.js here, so it can be tested alone.
import { COLS } from '../protocol.js';

const WALL = /^S_(?!lava).*(wall|corn)$/, OUT = /^S_stone$|corr$|door$|bridge$|bars$/, BIGGEST = 260, WARES = 3;
// at(x, y): the square as the player sees it, { sym, thing }, or null. seeds: [{ what, x, y, sure }]: what was seen, and where. One that has once
// been made out stays so (`sure` is set), since a shop is a shop when it has been emptied too.
// Returns Map: square of a wall -> 'shop', 'temple' or 'throne'.
export function roomTrims(at, seeds) {
  const out = new Map();
  for (const seed of seeds) {
    const todo = [[seed.x, seed.y]], seen = new Set([seed.y * COLS + seed.x]), walls = new Set(); let wares = 0, altar = false, first = at(seed.x, seed.y); if (!first || OUT.test(first.sym) || WALL.test(first.sym)) continue;
    while (todo.length && seen.size <= BIGGEST * 2) {
      const [x, y] = todo.pop(), me = at(x, y); if (me.thing?.kind === 'object') wares++; altar ||= me.sym === 'S_altar';
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const sq = (y + j) * COLS + x + i, c = at(x + i, y + j); if (seen.has(sq) || !c) continue; if (WALL.test(c.sym)) { walls.add(sq); continue; } if (OUT.test(c.sym) || (i && j)) continue; seen.add(sq); todo.push([x + i, y + j]); }
    }
    if (seen.size > BIGGEST) continue; seed.sure ||= seed.what === 'throne' || (seed.what === 'shop' ? wares >= WARES : altar); if (!seed.sure) continue;
    for (const sq of walls) if (!out.has(sq) || seed.what !== 'throne') out.set(sq, seed.what);
  }
  return out;
}
