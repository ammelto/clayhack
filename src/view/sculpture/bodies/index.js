// The places the levels of the finished dungeon are in, when they are not laid out in the land: each is one body of clay with the shape of a real thing, and its levels are the rooms that were dug out of
// it and the courts that lie on it. Where they are is said in builds.js, and here is what is round them. How such a body is put together from pieces is told in halls/raise.js; the building of the hero is
// made the same way. Plain numbers and forms, in the place's own units: u to the right (x), v to the front (z), and 0 is the ground.
//   k: { put(colour, form, o), floors, place, turret, s, n, seed, r, free, rock, top }   s: which way round it is, n: how many levels it has, r: dice, free: what has to stay hollow, rock, top: the colours of the land
import { boxOf, pieces, raise } from '../halls/raise.js';
import castle from './castle.js';
import citadel from './citadel.js';
import city from './city.js';
import graveyard from './graveyard.js';
import lump from './lump.js';
import monastery from './monastery.js';
import mountain from './mountain.js';
import temple from './temple.js';
import tree from './tree.js';
import { faceOf, landOf } from '../worked.js';
import { freeOf } from './tools.js';

export const BODIES = { castle, citadel, city, graveyard, lump, monastery, mountain, temple, tree }, SHARES = 3;
const dice = (s) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
// Its pieces. job: { name, floors, place, turret, seed, rock, top }
export function bodyOf(job) { const r = dice(job.seed * 7919 + 17); r(); return pieces(BODIES[job.name], { ...job, r, s: job.place?.s ?? 1, n: job.place?.n ?? 1, free: job.place ? freeOf(job) : [] }); }
export const reachOf = (job) => boxOf(bodyOf(job));
const CELLS = [0.18, 0.09, 0.055], part = (c, k) => ((c >> k) & 255) / 255;
export function body(out, job, fine, q) {
  const soil = [16, 8, 0].map((k) => part(job.rock, k) * 0.5 + part(job.top, k) * 0.5); raise(bodyOf(job), { cell: CELLS[q], first: job.share, of: SHARES, soil: () => soil, low: -0.3, up: job.up, faced: job.face !== undefined }, (g, { fine }) => out.geometry(g, { work: job.face !== undefined && fine?.laid ? [1, fine.laid / 0.36, faceOf(job.face), 0] : fine?.rock ? [1, job.way, landOf(job.floors[0]?.kind), 0] : null })); return [];
}
