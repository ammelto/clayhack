// What stands in the middle of things: the columns, the winding stair and the great tower of a level. The finished sculpture has such pieces, and so the slab has them while the hero is still on it. Where a room of the
// sculpture needs a post for its roof it takes the column that stands there already (postsBy), and goes on with it up to the roof. This says how large they are, where each may stand, and how far each has come. diorama.js
// plans them along with the towns, by the same rules: on clay nobody has dug, off every floor, and never in front of one. The models are in models/form/landmark.js. Plain numbers only, no three.js.
//
// They are found out bit by bit. What each asks for before its first part is set down, and before every part after that, goes by how much of the level has been explored: a footing, then a shaft, then what is on top. A level the hero
// ran through is left with the stump of a column, on the slab and in the sculpture alike.
import { hash } from './themes.js';

// base: which model (landmark.js), r and tall: how far out it goes and how high, on the map. seats: how high up each part is set, as it was modelled. big: how much larger it stands than that. of: what comes between the name and the part.
const SEATS = { column: [0, 0.36, 0.972, 1.548], stair: [0, 0.622, 1.154], tower: [0, 0.34, 0.96, 1.46] }, piece = (what, big, r, tall) => ({ what, big, r: +(r * big).toFixed(2), tall: +(tall * big).toFixed(2) });
export const CENTERS = {
  column: piece('column', 2, 0.48, 1.8), 'column-low': piece('column', 1.4, 0.48, 1.8),
  winding: piece('stair', 2, 0.5, 2.0), 'winding-low': piece('stair', 1.45, 0.5, 2.0),
  bastion: piece('tower', 2, 0.73, 2.2), 'bastion-low': piece('tower', 1.45, 0.73, 2.2),
};
// How far apart two of them stand at the least, so that each has its place to itself and none hides another.
export const SPREAD = 9;
// How much clay there is beside each at the least, so that a path gets by, and how much farther from what was found they may stand than a house does, since they are seen from afar.
export const LEEWAY = 1, BEYOND = 6;
export const isCenter = (name) => name in CENTERS;
// The models of one, from the foot up: [{ model, y }]. style: which of the three ways the level is built in, game: the game's own number.
export const partsBy = (name, kind, style, game = 0) => { const { what, big } = CENTERS[name], of = what === 'column' ? style : Math.abs(Math.floor(game)) % 9973; return SEATS[what].map((y, n) => ({ model: `center:${what}:${kind}:${of}:${n}`, y: y * big, big })); };

// ---- where ----
// There are seven of them at the most: five columns along the slab, a stair, and a tower by the middle of the city. Each has many spots it would do with, the best first, and takes the first there is room at: large if it can be.
const ACROSS = [8, 24, 40, 56, 72], REACH = 7, FROM = 2.5, TO = 18.5, STEP = 1.5, ORDER = { tower: 0, stair: 1, column: 2 };
export function centersOf(s, city) {
  const out = [], add = (slot, names, spots) => names.forEach((name, small) => spots.forEach(({ x, z, by }) => { const n = `${slot}`.charCodeAt(0) * 7 + slot.length; out.push({ x: +x.toFixed(3), z: +z.toFixed(3), name, slot, turn: +((hash(x, z + n, s) - 0.5) * 0.5).toFixed(3), need: needOf(name, x, z), rank: -900 + 100 * ORDER[CENTERS[name].what] + 40 * small + by }); }));
  const grid = (mid, reach, by) => { const list = []; for (let x = Math.max(3, mid - reach); x <= Math.min(77, mid + reach); x += STEP) for (let z = FROM; z <= TO; z += STEP) { const a = x + 0.9 * (hash(x, z, s) - 0.5), b = z + 0.9 * (hash(z, x, s + 3) - 0.5); list.push({ x: a, z: b, by: by(a, b) }); } return list; };
  add('tower', ['bastion', 'bastion-low'], grid(city.x, 24, (x, z) => Math.hypot(x - city.x, z - city.z) * 0.8 + 6 * hash(x, z, s + 5)));
  const side = city.x > 40 ? 22 : 58; add('stair', ['winding', 'winding-low'], grid(side, 26, (x, z) => 0.5 * Math.abs(x - side) + 14 * hash(x, z, s + 7)));
  ACROSS.forEach((x0, i) => add(`column${i}`, ['column', 'column-low'], grid(x0, REACH, (x, z) => 2.4 * Math.abs(x - x0) + 14 * hash(x, z, s + 11 + i)))); return out;
}

// ---- how far it has come ----
const FIRST = { column: [24, 90], stair: [50, 50], tower: [70, 40] }, MORE = { column: 26, stair: 32, tower: 30 };      // how many floors have to be found before it is begun: at least, and up to so many more, and for each part after that
// Rounded, so that it is the same for a place that was kept.
export function needOf(name, x, z) { const { what } = CENTERS[name], [least, more] = FIRST[what]; return Math.round(least + more * hash(Math.round(x * 9), Math.round(z * 9), 137)); }
// How many of its parts are set on its foot by the time so many floors have been found.
export function stageOf({ name, x, z }, paid) { const { what } = CENTERS[name]; return Math.max(0, Math.min(SEATS[what].length - 1, Math.floor((paid - needOf(name, x, z)) / MORE[what]))); }

// ---- in the sculpture ----
// The posts of a room: those that are wanted, each at the nearest column that stands there, if there is one near enough that nothing else has. Two columns hold up a roof, so a post that never stood on the slab is only
// put where there are fewer. posts, columns: [{ x, z, ... }], both as the room lies.
export function postsBy(posts, columns, near = 1.7) {
  const free = [...columns], all = posts.map((p) => { let best = null; for (const c of free) { const d = Math.abs(c.x - p.x) + 0.25 * Math.abs(c.z - p.z); if (d < near && (!best || d < best.d)) best = { c, d }; } if (!best) return p; free.splice(free.indexOf(best.c), 1); const { rim: _, ...kept } = p; return { ...kept, ...best.c, own: true }; }), own = all.filter((p) => p.own); if (own.length >= 2 || !own.length) return own.length ? own : all;
  const rest = all.filter((p) => !p.own).sort((a, b) => Math.abs(b.x - own[0].x) - Math.abs(a.x - own[0].x)); return [own[0], rest[0]].filter(Boolean);
}
