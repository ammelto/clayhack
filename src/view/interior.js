// What is in the rooms of a level: on its walls and on top of them, in its doorways and on its floors. It is worked out from what the atlas keeps of the level (game/atlas.js),
// which is what the hero has seen, and by the same rules as in the level itself (themes.js). The map and the rack (tower.js) show it, and so does the finished sculpture (sculpture/cave.js).
// No three.js here, so it can be tested alone.
import { ITEMS, KINDS } from '../game/atlas.js';
import { COLS, ROWS } from '../protocol.js';
import { courseOf } from './dig.js';
import { roomTrims } from './rooms.js';
import { seen } from './tablet.js';
import { builtOf, decorFor } from './themes.js';

// What stands on a floor is drawn larger than life, so that it can be found. All the rest is as large as it is beside the walls. The last of the three: whether it is made as its place is built (models/form/way.js).
// Not so with stairs down: a small slab has no hole for them, and without a form they are drawn up out of the floor.
export const FOUND = { up: ['S_upstair', 1.9, true], down: ['S_dnstair', 1.9], 'branch up': ['S_brupstair', 1.9, true], 'branch down': ['S_brdnstair', 1.9], portal: ['S_magic_portal', 1.9], altar: ['S_altar', 1.6, true], fountain: ['S_fountain', 1.6, true], throne: ['S_throne', 1.6, true], sink: ['S_sink', 1.6], grave: ['S_grave', 1.6, true], tree: ['S_tree', 1.3, true], bars: ['S_bars', 1, true] };
const WARES = 1.15, DOOR = 1.12, HUNG = 1.15, CLEAR = 0.05;      // CLEAR: how much farther out from a wall things hang, whose faces slope here
const SYMS = { floor: 'S_room', hall: 'S_corr', door: 'S_vcdoor', doorway: 'S_ndoor', bars: 'S_bars', altar: 'S_altar', throne: 'S_throne', none: 'S_stone' }, WALL = KINDS.indexOf('wall'), LOOSE = new Set(['corpse', 'statue', 'boulder']);

// The squares as the rules want them: { sym, thing }.
export function told(level) {
  const { squares, items } = level, kind = (x, y) => (x < 0 || y < 0 || x >= COLS || y >= ROWS ? 0 : squares[y * COLS + x]), wall = (x, y) => kind(x, y) === WALL;
  return (x, y) => {
    const k = kind(x, y); if (!k) return null; const it = ITEMS[items?.[y * COLS + x] || 0], thing = it === 'none' ? null : { kind: LOOSE.has(it) ? it : 'object' };
    if (k !== WALL) return { sym: SYMS[KINDS[k]] || 'S_other', thing };
    const w = wall(x - 1, y), e = wall(x + 1, y), n = wall(x, y - 1), s = wall(x, y + 1); return { sym: w !== e && n !== s ? `S_${s ? 't' : 'b'}${e ? 'l' : 'r'}corn` : w || e ? 'S_hwall' : 'S_vwall', thing };
  };
}

// [{ spec, x, y, z, turn, size, color }]: x, y and z in squares, y up from the floor. color is what its first piece is dyed, or null.
export function interior(level, theme) {
  const out = [], form = builtOf(theme), at = told(level), dug = seen(level.squares), wall = (x, y) => level.squares[y * COLS + x] === WALL && x >= 0 && x < COLS, thrones = [];
  level.squares.forEach((k, i) => { if (KINDS[k] === 'throne') thrones.push({ what: 'throne', x: i % COLS, y: Math.floor(i / COLS) }); }); const trims = roomTrims(at, [...(level.kept || []).map((r) => ({ ...r })), ...thrones]);
  level.squares.forEach((k, i) => {
    const x = i % COLS, y = (i - x) / COLS, kind = KINDS[k], along = wall(x - 1, y) || wall(x + 1, y), add = (spec, size, o = {}) => out.push({ spec, x, y: 0, z: y, turn: 0, size, color: null, ...o });
    if (kind === 'wall') for (const d of decorFor(x, y, at, theme, trims.get(i))) {
      const up = d.y > 0.5 ? courseOf(x, y, dug) : 0; add({ kind: 'decor', name: d.model }, HUNG, { x: d.x + Math.sign(d.x - x) * CLEAR, y: d.y + up, z: d.z + Math.sign(d.z - y) * CLEAR, turn: d.turn, color: d.color });
    }
    if (kind === 'door' || kind === 'doorway') { add({ kind: 'terrain', sym: kind === 'doorway' ? 'S_ndoor' : along ? 'S_hcdoor' : 'S_vcdoor', color: 7, form: kind === 'doorway' ? `${form}/${along ? 'h' : 'v'}` : form }, DOOR); }
    else if (FOUND[kind]) { const [sym, size, built] = FOUND[kind]; add({ kind: 'terrain', sym, color: 7, ...(built && { form: kind === 'bars' && !along ? `${form}/v` : form }) }, size); }
    const it = ITEMS[level.items?.[i] || 0]; if (it !== 'none' && !LOOSE.has(it)) add({ kind: 'object', name: `any ${it}`, cls: it, color: 7 }, WARES, { turn: 0.6 }); else if (it === 'boulder') add({ kind: 'object', name: 'boulder', cls: 'rock', color: 7 }, 1);
  });
  return out;
}
