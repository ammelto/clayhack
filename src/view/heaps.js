// Where too many small things have come up close together they are pressed into one: their clay is pushed together, and it becomes something larger, or the land itself changes there. So no two stretches of wild land look alike, and
// it does not get more and more crowded. This says which of them belong together and what they turn into. diorama.js finds room for it, and crew.js shows it done. Plain numbers only.
import { slope } from './swell.js';
import { hash } from './themes.js';

export const MANY = 4, CLOSE = 2, MOST = 9;      // from how many small things on they are too many, within how many squares of each other, and how many go into one at the most
const PLACE = 4.5;      // how wide a place is that has one sort of change
// What it may be. No place has the same as the four beside it.
//   piece: a thing of middling size. hill: the clay is drawn up. hollow: it is pressed down, and worked with another tool. ground: only that.
const SORTS = ['piece', 'hill', 'piece', 'ground', 'hollow'], OR = { piece: ['ground', 'hill', 'hollow'], hill: ['piece', 'hollow', 'ground'], hollow: ['ground', 'piece', 'hill'], ground: ['piece', 'hill', 'hollow'] };
const placeOf = (x, z, s) => { const i = Math.floor((x + 9) / PLACE), j = Math.floor((z + 9) / PLACE); return i + 2 * j + (Math.floor(Math.abs(s)) % 5); };
// What it had best be at a place, and what else if there is no room for that.
export const sortsAt = (x, z, s) => { const first = SORTS[placeOf(x, z, s) % 5]; return [first, ...OR[first]]; };
// The things of middling size there are in each part of the dungeon: [model, how much larger than most of its kind]. Those that are found small as well have grown out of their own kind.
export const SETS = {
  cellar: [['barrels', 1.85], ['wall-ruin', 1], ['jar', 1.9], ['cut-small', 1]], garden: [['toadstool', 1.6], ['pond-green', 1], ['pots', 1.8], ['wall-ruin', 1]], crypt: [['sarcophagus', 1], ['urn', 2], ['obelisk', 1], ['wall-ruin', 1]],
  warren: [['spires', 1], ['coilpot', 1.9], ['comb', 1], ['mound', 2]], deep: [['basalt-small', 1], ['crystals', 1.8], ['stalagmite', 1.6], ['pond-blue', 1]], mines: [['ore', 2], ['menhirs', 1], ['toadstool', 1.6], ['basalt-small', 1]],
  sokoban: [['cut-small', 1], ['burr', 1], ['blocks', 1.9]], ludios: [['gold-heap', 1.9], ['wall-ruin', 1], ['barrels', 1.85]], gehennom: [['ribs', 1], ['horns', 2], ['spikes', 1.7], ['pond-slag', 1]],
  quest: [['dolmen', 1], ['jar', 1.9], ['wall-ruin', 1], ['menhirs', 1]], 'Astral Plane': [['shell', 1], ['feather', 1.6], ['star-column', 1.5]], Fire: [['tongue', 1.8], ['pond-slag', 1], ['coilpot', 1.9]], Earth: [['menhirs', 1], ['folds', 1], ['ore', 2], ['dolmen', 1]],
};
// Those there are at a place, the one it had best be first. from: the small things it is made of: often it is of their own kind.
export function setsAt(kind, x, z, s, from) {
  const all = SETS[kind] || [], n = placeOf(x, z, s); if (!all.length) return []; const count = new Map(); for (const t of from) count.set(t[3], (count.get(t[3]) || 0) + 1); const own = all.find(([m]) => (count.get(m) || 0) * 2 >= from.length), list = all.map((_, i) => all[(n + i) % all.length]); return own ? [own, ...list.filter((m) => m !== own)] : list;
}
// The heaps there are among these small things, each a list of them, the thickest first. It makes no difference in which order they are given.
export function heapsOf(small, s = 0) {
  const near = (x, z, list) => list.filter((t) => Math.hypot(t[0] - x, t[1] - z) <= CLOSE), luck = (t) => hash(Math.round(t[0] * 50), Math.round(t[1] * 50), s + 161), left = new Set(small), out = [];
  const order = small.map((t) => [near(t[0], t[1], small).length, luck(t), t]).filter(([n]) => n >= MANY).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (const [, , t] of order) {
    if (!left.has(t)) continue; let mine = near(t[0], t[1], [...left]); if (mine.length < MANY) continue; const { x, z } = middle(mine); const again = near(x, z, [...left]); if (again.length >= mine.length) mine = again;
    const m = middle(mine); mine = mine.sort((a, b) => Math.hypot(a[0] - m.x, a[1] - m.z) - Math.hypot(b[0] - m.x, b[1] - m.z) || luck(a) - luck(b)).slice(0, MOST); for (const o of mine) left.delete(o); out.push(mine);
  } return out;
}
// How much higher the ground is for that at some spot, and which tool it is worked with there: a number as in slab.js, by the part of the dungeon.
export const humpOf = ({ x, z, r, h }, X, Z) => h * slope(1.25 * (1 - Math.hypot(X - x, Z - z) / r));
// What the clay is given where it is worked and nobody lives (diorama.js). Nearly all of it has the surface its sculptor leaves on everything (0: models/form/finish.js, or raked waves if it is nobody's). Only here and there, where it was worked again, is it made to look like something, by the part of
// the dungeon: 1 tufts of grass drawn with a needle, 2 the marks of a pick, 3 a crust that has cracked, 4 rows of thumbs, 5 sackcloth pressed into it.
export const GRAINS = { garden: 1, quest: 1, ludios: 1, mines: 2, cellar: 2, Earth: 2, gehennom: 3, Fire: 3, warren: 4, sokoban: 5 }, patchOf = (kind) => GRAINS[kind] ?? 4;
export const middle = (list) => ({ x: list.reduce((n, t) => n + t[0], 0) / list.length, z: list.reduce((n, t) => n + t[1], 0) / list.length });

// ---- How it looks while it is done, twelve poses a second. n: which pose, late: how many poses after the first this one begins, flat: whether it goes into the ground, and not into a lump.
// Gives how far on its way to the middle it is, from 0 to 1, and what the clay is like (grip.js). It goes in pushes: each time it is squeezed, gives way, and settles.
export const PUSHED = 9, LATE = 3; const WAY = [0.06, 0.24, 0.32, 0.6, 0.68, 0.92, 1];
export function pushedTo(n, late = 0, flat = false) {
  const k = n - late; if (k < 0) return { way: 0, form: null }; const i = Math.min(WAY.length - 1, k), p = (i + 1) / WAY.length, push = i % 2 === 1;
  return { way: WAY[i], form: { raw: Math.min(1, 0.3 + p), tall: (push ? 0.72 : 0.9) * (1 + (flat ? -0.86 : 0.1) * p), wide: (push ? 0.94 : 1.06) * (1 + (flat ? 0.3 : 0.45) * p), hold: push ? 0.9 : 0.3, into: Math.max(0, Math.min(1, flat ? p * 1.5 - 0.5 : p * 1.2 - 0.2)), turn: i * 1.1, twist: 0, run: 0, up: 0, lit: 0 } };
}
