// What the hero remembers of every level they have been to: a small copy of its map, kept under the level's own number.
// NetHack only ever sends the level the hero is on, so this is noted down each time it waits for a command.
//
// It holds plain kinds of square ("wall", "altar"), never NetHack's numbers, so it can be kept with a saved game. A thing
// on the floor is kept as its class alone: what it is may not have been identified. Solid rock and a square nobody has seen
// are the same here, as they are to the player. So are lit and dark floors: NetHack shows a floor as dark whenever the hero
// looks away from it.
import { CLASS_NAMES, COLS, ROWS } from '../protocol.js';
import { Carvings } from './carvings.js';
import { Deeds } from './deeds.js';
import { GREAT } from './feats.js';
import { roleOf } from './roles.js';
import { Rooms } from './rooms.js';

// Add new kinds at the end: saved games hold places in this list.
export const KINDS = ['none', 'wall', 'floor', 'hall', 'door', 'doorway', 'water', 'lava', 'ice', 'tree', 'bars', 'bridge', 'air', 'cloud', 'up', 'down', 'branch up', 'branch down', 'altar', 'fountain', 'throne', 'sink', 'grave', 'trap', 'portal'];
export const ITEMS = ['none', ...CLASS_NAMES, 'corpse', 'statue', 'boulder'];
const RULES = [
  [/^S_(stone|unexplored|nothing)$/, 'none'], [/^S_br(up|dn)(stair|ladder)$/, (m) => (m[1] === 'up' ? 'branch up' : 'branch down')], [/^S_(up|dn)(stair|ladder)$/, (m) => (m[1] === 'up' ? 'up' : 'down')],
  [/^S_lava/, 'lava'], [/^S_(pool|water)$/, 'water'], [/(wall|corn)$/, 'wall'], [/room$/, 'floor'], [/corr$/, 'hall'], [/^S_[vh]cdoor$/, 'door'], [/^S_(n|[vh]o)door$/, 'doorway'], [/bridge$/, 'bridge'],
  [/^S_(ice|tree|bars|air|cloud|altar|fountain|throne|sink|grave)$/, (m) => m[1]], [/^S_(magic_portal|vibrating_square)$/, 'portal'], [/^S_/, 'trap'],
];
const known = new Map();
export function kindOf(sym) {
  if (!known.has(sym)) { let kind = 'none'; for (const [re, to] of RULES) { const m = re.exec(sym); if (m) { kind = typeof to === 'string' ? to : to(m); break; } } known.set(sym, kind); }
  return known.get(sym);
}
export const itemOf = (t) => (!t ? 'none' : t.kind === 'object' ? (t.name === 'boulder' ? 'boulder' : t.cls) : t.kind === 'corpse' || t.kind === 'statue' ? t.kind : 'none');
const same = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; };

export class Atlas {
  // `saved` is what save() gave.
  // carvings: the words on the floors (carvings.js). tower: the last one built (tower.js). seed: this game's own number, for the land above the dungeon (meadow.js).
  // The dungeon is made out of it too. born: what else each level was made of, by its number, and begun: the game itself (clay_arrive in winshim.c), so
  // that it can all be built again (rebuild.js). Neither is there for what was made before these were noted. deeds: what the hero did, and where (deeds.js). rooms: what the rooms are called (rooms.js).
  // built: the world on the clay of each level: its places and its roads, as view/diorama.js has them, and the number the next place gets.
  // won: which of the great deeds have been done. What was saved before they were noted has none.
  constructor(saved) {
    this.levels = new Map((saved?.levels || []).map((l) => [l.level, l])); this.tower = saved?.tower || null; this.seed = saved?.seed ?? Math.floor(Math.random() * 1e9); this.carvings = new Carvings(saved?.carvings);
    this.deeds = new Deeds(saved?.deeds); this.rooms = new Rooms(saved?.rooms); this.begun = saved?.begun || null; this.won = new Set(saved?.won || []); this.born = new Map((saved?.born || []).map((f) => [f.level, f]));
    this.built = new Map((saved?.built || []).map(([level, { plots, roads, next }]) => [level, { plots: new Map(plots.map((p) => [p.id, p])), roads: new Map(roads.map((r) => [r.id, r])), next }]));
  }
  get(level) { return this.levels.get(level); }
  builtOn(level) { if (level == null) return null; if (!this.built.has(level)) this.built.set(level, { plots: new Map(), roads: new Map(), next: 1 }); return this.built.get(level); }
  // What the hero has made their own: which class it is, and how many great deeds it did (view/claim.js). Null if there is nothing yet.
  get claim() { return this.won.size && this.begun?.role ? { who: roleOf(this.begun.role).model, deeds: this.won.size } : null; }
  // The numbers of the levels in the order the hero first came to them.
  get order() { return [...this.levels.keys()]; }
  save() { return { levels: [...this.levels.values()], tower: this.tower, seed: this.seed, carvings: this.carvings.save(), deeds: this.deeds.save(), rooms: this.rooms.save(), begun: this.begun, won: [...this.won], born: [...this.born.values()], built: [...this.built].filter(([, w]) => w.plots.size || w.roads.size).map(([level, { plots, roads, next }]) => [level, { plots: [...plots.values()], roads: [...roads.values()], next }]) }; }

  // Everything that happens, just before `state` knows of it.
  hear(e, state) {
    this.rooms.hear(e);
    if (e.t === 'achievement' && GREAT.has(Math.abs(e.id))) this.won.add(Math.abs(e.id));
    if (e.t === 'begun') { const { t, ...begun } = e; this.begun = begun; } else if (e.t === 'built') { const { t, ...facts } = e; this.born.set(e.level, facts); }
    else if (e.t === 'pickup') this.deeds.pick(e.x, e.y, Math.max(0, ITEMS.indexOf(itemOf(e.thing)))); else this.deeds.hear(e, state);
  }

  // Notes down the level the hero is on. Returns it if that changed anything, or null.
  note(state) {
    const { here } = state; this.deeds.settle(here?.level, state); if (!here || here.hidden) return null; this.rooms.settle(here.level, state);
    const squares = new Uint8Array(COLS * ROWS), items = new Uint8Array(COLS * ROWS), was = this.levels.get(here.level); let style = state.style || was?.style || 'main';
    const sure = (x, y) => { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const n = state.cell(x + i, y + j)?.terrain; if (n && !n.guess && n.sym !== 'S_stone') return true; } return false; };
    for (const { x, y, terrain, thing, under } of state.cells.values()) {
      const i = y * COLS + x; if (x < 0 || x >= COLS || y < 0 || y >= ROWS) continue; if (terrain.style) style = terrain.style;
      // Something sensed from afar says nothing about the floor it is on.
      if (!terrain.unknown && (!terrain.guess || sure(x, y))) squares[i] = KINDS.indexOf(kindOf(terrain.sym));
      items[i] = Math.max(0, ITEMS.indexOf(itemOf(thing?.kind === 'effect' ? under : thing)));
    }
    if (was && was.style === style && was.name === state.place && same(was.squares, squares) && same(was.items, items)) return null;
    const now = { level: here.level, name: state.place, style, squares, items }; this.levels.set(here.level, now); return now;
  }
}

// Every square of a level that is one of these kinds: [{ x, y, kind }].
export function find(level, ...kinds) {
  const out = []; if (level) level.squares.forEach((k, i) => { if (kinds.includes(KINDS[k])) out.push({ x: i % COLS, y: Math.floor(i / COLS), kind: KINDS[k] }); }); return out;
}
// The part of a level that has been seen: { x0, y0, x1, y1 }, or null.
export function extent(level) {
  let b = null; level?.squares.forEach((k, i) => { if (!k && !level.items[i]) return; const x = i % COLS, y = Math.floor(i / COLS); b = b ? { x0: Math.min(b.x0, x), y0: Math.min(b.y0, y), x1: Math.max(b.x1, x), y1: Math.max(b.y1, y) } : { x0: x, y0: y, x1: x, y1: y }; }); return b;
}

// The room round a square, with its walls, as places in `squares`. null in a hallway, or where there is no such thing as a
// room: a cave can be most of the level.
const SHUT = new Set(['none', 'wall', 'hall', 'door', 'doorway', 'bars'].map((k) => KINDS.indexOf(k)));
export function roomAt(level, x, y) {
  const start = y * COLS + x, room = new Set(), todo = [start]; if (!level || SHUT.has(level.squares[start])) return null;
  while (todo.length) {
    const i = todo.pop(), cx = i % COLS, cy = (i - cx) / COLS; if (room.has(i)) continue; room.add(i); if (SHUT.has(level.squares[i])) continue; if (room.size > 420) return null;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const nx = cx + a, ny = cy + b, n = ny * COLS + nx; if (nx >= 0 && ny >= 0 && nx < COLS && ny < ROWS && KINDS[level.squares[n]] !== 'none' && KINDS[level.squares[n]] !== 'hall') todo.push(n); }
  }
  return room;
}
