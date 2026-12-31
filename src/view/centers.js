// What stands in the middle of things: the columns, the winding stair and the great tower of a level. The finished sculpture has such pieces, and so the slab has them while the hero is still on it. Where a room of the
// sculpture needs a post for its roof it takes the column that stands there already (postsBy), and goes on with it up to the roof. This says how large they are, where each may stand, and how far each has come. diorama.js
// plans them along with the towns, by the same rules: on clay nobody has dug, off every floor, and never in front of one. The models are in models/form/landmark.js. Plain numbers only, no three.js.
//
// They are found out bit by bit. What each asks for before its first part is set down, and before every part after that, goes by how much of what lies round it has been explored: a footing, then a shaft, and what is on top once all of
// that is known. On wide clay where nobody would expect a way on they come sooner than that (safeOf in diorama.js). Where the hero just ran through there is the stump of a column, on the slab and in the sculpture alike.
import { hash } from './themes.js';

// base: which model (landmark.js), r and tall: how far out it goes and how high, on the map. seats: how high up each part is set, as it was modelled. big: how much larger it stands than that. of: what comes between the name and the part.
const SEATS = { column: [0, 0.36, 0.972, 1.548], stair: [0, 0.622, 1.154], tower: [0, 0.34, 0.96, 1.46] }, piece = (what, big, r, tall) => ({ what, big, r: +(r * big).toFixed(2), tall: +(tall * big).toFixed(2) });
export const CENTERS = {
  column: piece('column', 2, 0.48, 1.8), 'column-low': piece('column', 1.4, 0.48, 1.8),
  winding: piece('stair', 2, 0.5, 2.0), 'winding-low': piece('stair', 1.45, 0.5, 2.0),
  bastion: piece('tower', 2, 0.73, 2.2), 'bastion-low': piece('tower', 1.45, 0.73, 2.2),
  // and the great ones, as large as a room, for where the clay is wide
  'bastion-great': piece('tower', 3.4, 0.73, 2.2), 'winding-great': piece('stair', 3.6, 0.5, 2.0),
};
// How far apart two of them stand at the least, so that each has its place to itself and none hides another.
export const SPREAD = 9;
// How much clay there is beside each at the least, so that a path gets by, and how much farther from what was found they may stand than a house does, since they are seen from afar.
export const LEEWAY = 1, BEYOND = 6;
export const isCenter = (name) => name in CENTERS;
// The models of one, from the foot up: [{ model, y }]. style: which of the three ways the level is built in, game: the game's own number.
export const partsBy = (name, kind, style, game = 0) => { const { what, big } = CENTERS[name], of = what === 'column' ? style : Math.abs(Math.floor(game)) % 9973; return SEATS[what].map((y, n) => ({ model: `center:${what}:${kind}:${of}:${n}`, y: y * big, big })); };

// ---- where ----
// There are seven of them at the most, each in its own stretch of the slab, from left to right: so it is settled where one stands as soon as that stretch is known, and none waits for the far end of the level. The tower is by the middle of the city, the stair
// is somewhere else, and both are as large as there is room for: a great one may stand farther off (GREAT), wherever the clay is wide enough. The rest are columns. Each has many spots it would do with, the best first, and takes the first there is room at.
const MANY = 7, WIDE = 80 / MANY, REACH = 5, GREAT = 16, FROM = 2.5, TO = 18.5, STEP = 1.5, ORDER = { tower: 0, stair: 1, column: 2 }, NAMES = { tower: ['bastion-great', 'bastion', 'bastion-low'], stair: ['winding-great', 'winding', 'winding-low'], column: ['column', 'column-low'] };
export function centersOf(s, city) {
  const out = [], add = (slot, what, x0, by) => NAMES[what].forEach((name, small) => { const n = slot.charCodeAt(0) * 7 + slot.length, reach = /great/.test(name) ? GREAT : REACH; for (let x = Math.max(4, x0 - reach); x <= Math.min(76, x0 + reach); x += STEP) for (let z = FROM; z <= TO; z += STEP) { const a = x + 0.9 * (hash(x, z, s) - 0.5), b = z + 0.9 * (hash(z, x, s + 3) - 0.5); out.push({ x: +a.toFixed(3), z: +b.toFixed(3), name, slot, turn: +((hash(a, b + n, s) - 0.5) * 0.5).toFixed(3), need: 40 + (n % 40), rank: -900 + 100 * ORDER[what] + 40 * small + by(a, b) }); } });
  const mid = (i) => (i + 0.5) * WIDE, tower = Math.max(0, Math.min(MANY - 1, Math.floor(city.x / WIDE))), stair = (tower + 2 + Math.floor(hash(1, 107, s) * (MANY - 3))) % MANY;
  for (let i = 0; i < MANY; i++) { const what = i === tower ? 'tower' : i === stair ? 'stair' : 'column'; add(what === 'column' ? `column${i}` : what, what, mid(i), (x, z) => 0.8 * Math.abs(x - mid(i)) + 14 * hash(x, z, s + 11 + i)); } return out;
}

// Whose place one that stands there already has: its own, or of the columns the nearest that nobody has.
export function slotOf({ name, x }, had) { const { what } = CENTERS[name]; if (what !== 'column') return what; const free = Array.from({ length: MANY }, (_, i) => i).filter((i) => !had.has(`column${i}`)), far = (i) => Math.abs((i + 0.5) * WIDE - x); return `column${free.reduce((a, b) => (far(b) < far(a) ? b : a), free[0] ?? 0)}`; }

// ---- how far it has come ----
export const BEGUN = 0.55, DONE = 0.96;      // how much of what lies round it has to be explored before it is begun, and before all of it is there (sharesOf in diorama.js)
// How many of its parts are set on its foot by the time so much of what lies round it has been explored, and -1 if it is not begun.
export function stageOf({ name }, share) { const parts = SEATS[CENTERS[name].what].length - 1; return share < BEGUN ? -1 : Math.min(parts, Math.floor(((share - BEGUN) / (DONE - BEGUN)) * parts + 1e-6)); }

// ---- in the sculpture ----
// The posts of a room: those that are wanted, each at the nearest column that stands there, if there is one near enough that nothing else has. Two columns hold up a roof, so a post that never stood on the slab is only
// put where there are fewer. posts, columns: [{ x, z, ... }], both as the room lies.
export function postsBy(posts, columns, near = 1.7) {
  const free = [...columns], all = posts.map((p) => { let best = null; for (const c of free) { const d = Math.abs(c.x - p.x) + 0.25 * Math.abs(c.z - p.z); if (d < near && (!best || d < best.d)) best = { c, d }; } if (!best) return p; free.splice(free.indexOf(best.c), 1); const { rim: _, ...kept } = p; return { ...kept, ...best.c, own: true }; }), own = all.filter((p) => p.own); if (own.length >= 2 || !own.length) return own.length ? own : all;
  const rest = all.filter((p) => !p.own).sort((a, b) => Math.abs(b.x - own[0].x) - Math.abs(a.x - own[0].x)); return [own[0], rest[0]].filter(Boolean);
}
