// What the hero has made their own. Every great deed (GREAT in game/feats.js) takes another eighth of every level's slab for the class of the hero: from the city of that level outwards, each time a ring further, until with all eight
// there is nothing left of what the dungeon was, wild land and all. Where a class has taken a place, what stands there is theirs (holds.js), of the same rank: a home for a home, and their great building for what made the place a city.
//
// Where a thing stands, how much room it has there and when it was built stays as it was (diorama.js): only what it looks like is another matter. So nothing is worked out twice, and nothing that was kept with a game changes. What is
// theirs is never larger than what it stands for, so it hides no floor and touches no neighbour. And it all follows from the game's own number, the level, the class and how many deeds there were: all of that is in a link, so whoever
// opens one sees what the player saw. There is no three.js here.
//
// claim: { who, deeds }: the class, by the name of its model, and how many great deeds they have done. Or null.
import { isCenter } from './centers.js';
import { BITS, LOTS, WORLDS, cityOf } from './diorama.js';
import { EDGE } from './dig.js';
import { HOLDS, RATHER, SIZES } from './holds.js';
import { hash } from './themes.js';

export const DEEDS = 8, SPARE = 0.2;      // SPARE: how much further out than its lot the great building of a class may go, for some lots are only as wide as a clock tower
const STAYS = new Set(['cave', 'track', 'track-cart', 'scree', 'lava', 'flowers', 'mushrooms']), MOST = { homes: 2.3, more: 1.8, flat: 2.6, great: 2.4, wonder: 2.6 }, LOW = 0.85, NEARLY = 0.72, ENOUGH = 0.3, LEAST = 0.4;      // what stays as it is, how much larger than it was modelled each may be, how low a place is where nothing may stand, how nearly as well as the best one a thing has to fill its place to be taken as well (of the wild things: hardly at all, there it is better to have some of each), and how small one of the wild things may be made
const rings = new Map();

// How far a spot is from the city, so to say: it is no perfect circle.
const off = (x, z, c, s) => Math.hypot(x - c.x, (z - c.z) * 1.2) + 2.2 * Math.sin(x * 0.31 + s) + 1.6 * Math.sin(z * 0.53 + x * 0.17 + s * 2);
function ringsOf(theme, game) {
  const s = (theme.seed + (game % 997) * 0.37) % 1000, key = `${theme.kind} ${s}`; let r = rings.get(key); if (r) return r; if (rings.size > 120) rings.clear();
  const c = cityOf(theme, game), all = []; for (let z = EDGE.z0; z <= EDGE.z1; z += 0.8) for (let x = EDGE.x0; x <= EDGE.x1; x += 0.8) all.push(off(x, z, c, s)); all.sort((a, b) => a - b);
  r = { c, s, to: Array.from({ length: DEEDS + 1 }, (_, i) => (i ? (i === DEEDS ? Infinity : all[Math.floor((i / DEEDS) * all.length)]) : -Infinity)) }; rings.set(key, r); return r;
}
// Whether a spot is theirs.
export function heldAt(x, z, theme, game, claim) { if (!claim?.deeds || !HOLDS[claim.who]) return false; const { c, s, to } = ringsOf(theme, game); return off(x, z, c, s) < to[Math.min(DEEDS, claim.deeds)]; }

// How much of its place a thing fills, if it is made as large as it may be: [how large, how much].
const fit = (r, tall, R, T, most) => { const k = Math.min(R / r, T / tall, most); return [k, (k * k * r * tall) / (R * T)]; };
// The best of some, or now and then another that is nearly as good.
const choose = (list, at, nearly = NEARLY) => { const best = Math.max(...list.map((q) => q[2])), good = list.filter((q) => q[2] >= best * nearly), often = (q) => RATHER[q[0]] ?? 1; let left = at * good.reduce((m, q) => m + often(q), 0); return good.find((q) => (left -= often(q)) < 0) || good.at(-1); };
export const rankOf = (name, kind) => { const w = WORLDS[kind], { r, tall } = LOTS[name]; return name === w?.wonder ? 'wonder' : tall < r * LOW ? 'flat' : w?.homes.includes(name) ? 'homes' : w?.great.includes(name) ? 'great' : 'more'; };
// What a building is instead, as [model, how large], or null if it is what it was. The feet of the pillars that carry the next floor are nobody's.
export const asOf = ({ name, x, z }, theme, game, claim) => (heldAt(x, z, theme, game, claim) ? theirs(name, theme.kind, claim.who, hash(Math.round(x * 9), Math.round(z * 9), 83)) : null);
// The same for a place that is known to be theirs. at: from 0 to 1, which of those that would do.
export function theirs(name, kind, who, at) {
  if (name === 'pillar' || isCenter(name) || !LOTS[name] || !HOLDS[who]) return null; const { r, tall } = LOTS[name], rank = rankOf(name, kind), own = HOLDS[who][rank], R = rank === 'wonder' ? r + SPARE : r;
  const [model, k] = choose([own].flat().map((m) => { const [k, much] = fit(...SIZES[m], R, tall, MOST[rank]); return [m, k, much]; }), at); return [model, +k.toFixed(3)];
}
// What a thing by the way is instead: [x, z, turn, which, how large], as it stands in a road.
export const stepOf = (step, theme, game, claim) => (step[3] && heldAt(step[0], step[1], theme, game, claim) ? theirStep(step, claim.who, hash(Math.round(step[0] * 9), Math.round(step[1] * 9), 84)) : step);
export function theirStep(step, who, at) {
  const [x, z, turn, m, k = 1] = step; if (!m || STAYS.has(m) || !HOLDS[who]) return step; const [, r, tall] = BITS[m];
  const list = HOLDS[who].wild.flatMap((n) => { const [, a, b] = BITS[n], [q, much] = fit(a, b, r * k, tall * k, 1.15); return q < LEAST ? [] : [[n, q, much]]; }); if (!list.length) return step; const [n, q] = choose(list, at, ENOUGH); return [x, z, turn, n, +q.toFixed(3)];
}
// All that stands on a level, as it is by now: { plots, steps }, as garnish.js has it.
export const dressed = (world, theme, game, claim) => (world && claim?.deeds && theme.kind && HOLDS[claim.who] ? { ...world, plots: world.plots.map((p) => { const as = asOf(p, theme, game, claim); return as ? { ...p, as } : p; }), steps: world.steps.map((s) => stepOf(s, theme, game, claim)) } : world);
// The models a class may need, the homes first.
export const holdings = (claim) => { const h = claim?.deeds && HOLDS[claim.who]; return h ? [...new Set([...h.homes, ...h.wild, h.more, h.flat, h.great, h.wonder])] : []; };
