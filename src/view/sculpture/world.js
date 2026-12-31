// The worlds the sculptors built on the clay of each level (diorama.js), on the floors of the finished sculpture. They are not kept in a link: a level's world is worked out again from the game's
// number, the level's name and which of its squares were seen, which is all in a link already, so it takes no letters there. Whoever opens one sees the towns the player saw going up.
// Where they stand on the floor as it lies here, on a hill or under the rock, is worked out in the same place as the floor is cut (cutter.js). Plain numbers only.
import { Color, Euler, Matrix4, Quaternion, SRGBColorSpace, Vector3 } from 'three';
import { dressed } from '../claim.js';
import { LOTS, begunWith, finish, wide } from '../diorama.js';
import { garnish, pieces } from '../garnish.js';
import { seenWith, tones } from '../tablet.js';
import { COLS } from '../../protocol.js';
import { Dough } from './dough.js';
import { ground } from './land.js';
import { BACK, FRONT, HALF, SQUARE, UNDER, px, pz, rockOf } from './layout.js';
import { ontoHalf, within } from './halves.js';
import { SKIN, bend, floorAt, onLane } from './slabs.js';
import { swellOf } from './storey.js';
import { toppedBy, wildsOf } from './wilds.js';

const WHITE = new Color(0xf2ece0), TIP = 0.1286;      // how high the skin of a slab is over its floors (tablet.js)
// What was built on a level, all of it: { plots, steps }, as garnish.js has it, and `lies`: where the ground was changed when small things were pressed together (heaps.js). squares, items: as the atlas keeps them. world: { kind, seed, game, claim, stood }, where claim says what of it the class of the hero has made their own (claim.js), and stood where its columns, stairs and towers were, if this is the player's own game
export function worldOf({ squares, items, world }) {
  const at = seenWith(squares, items), w = finish(begunWith(world.stood, at), at, world, world.game); return { ...dressed({ plots: [...w.plots.values()], steps: [...w.roads.values()].flatMap((r) => r.steps) }, world, world.game, world.claim), lies: [...w.roads.values()].flatMap((r) => (r.lie ? [r.lie] : [])) };
}
// Half a level has what stands on that half of the world of the whole.
const kept = new Map(), mine = (job) => { let w = kept.get(job.id); if (!w || w.of !== job.squares) { w = { of: job.squares, ...worldOf(job.half ? { ...job, squares: job.whole } : job) }; kept.set(job.id, w); if (kept.size > 24) kept.delete(kept.keys().next().value); } return w; };

// A floor with that ground. It takes working out its world, so it is for what is looked at from near by.
export const lain = (job) => (job.world && job.squares && !job.what ? { ...job, lies: mine(job).lies } : job);

// Whether something that goes out so far, in units of the sculpture, has room at u, v: clear of the lanes, the posts and the walls that are there now.
function roomOn(job) {
  const plain = job.open || job.yard, rock = plain ? null : rockOf(job);
  return (u, v, r) => {
    if (onLane(job.lanes, u, v) < 0.075 + r) return false; if (job.yard) return Math.abs(u) + r < job.wide - 0.1 && v - r > BACK + 0.08 && v + r < FRONT - 0.05; if (job.open) return !job.back || (Math.abs(u) + r < HALF - 0.17 && v - r > BACK + 0.18);
    if (Math.abs(u) + r > job.wide - 0.12 || v + r > FRONT - 0.05 || v - r * 0.7 < rock.wall(u) + 0.1) return false; if (job.posts?.some((h) => Math.hypot(h.x - u, h.z - v) < r + Math.min(0.22, h.free + 0.04))) return false; return true;
  };
}
// The world of a floor, less what is in the way of the sculpture there, and how high the clay is anywhere on it.
export function settled(floor) {
  const job = lain(floor);
  const { plots, steps } = mine(job), room = roomOn(job), keep = new Map(), { on } = job, c = Math.cos(on.turn), s = Math.sin(on.turn), here = (x) => !job.half || within(job.half, x), flat = (x, z) => { if (job.half) [x, z] = ontoHalf(job.half, x, z); return [px(x), pz(z)]; };
  const top = (u, v) => { const own = floorAt(job, u, v); if (!job.open) return job.F - UNDER + TIP + swellOf(job, u, v); if (!job.land) return own + TIP; const [X, Z] = bend(job.k, u, v), g = ground(job.land, on.x + X * c + Z * s, on.z - X * s + Z * c, keep); return g.wet || (g.road && g.road.off < g.road.wide) || g.fall > 0.02 ? null : Math.max(own + SKIN - 0.01 + swellOf(job, u, v), g.y); };
  // As low as the lowest clay under it, so that nothing shows below it.
  const seat = (u, v, r) => { let y = top(u, v); if (r > 0.028) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const h = y === null ? null : top(u + a * r * 0.8, v + b * r * 0.8); y = h === null ? null : Math.min(y, h); } return y; }, put = (list, reach) => list.flatMap((t) => { const [x, z, r] = reach(t); if (!here(x)) return []; const [u, v] = flat(x, z), y = room(u, v, r * SQUARE) ? seat(u, v, r * SQUARE) : null; return y === null ? [] : [{ t, u, v, y }]; });
  const homes = put(plots, (p) => [p.x, p.z, LOTS[p.name].r]), rest = put(steps, (t) => [t[0], t[1], wide(t)]); return { homes, rest, of: [plots.filter((p) => here(p.x)).length, steps.filter((t) => here(t[0])).length] };
}

const M = new Matrix4(), own = new Matrix4(), P = new Vector3(), Q = new Quaternion(), E = new Euler(), S = new Vector3(), C = new Color(), D = new Color(), LEAST = 0.033;      // LEAST: what is smaller than that is not there from far off
// { names: the models there are, of: which one each piece is, at: where it is, sixteen numbers to each, tint: its colour where it is of the clay it stands on }, and `town`: all of it as lumps, for
// looking at it from far off. For a floor what was built on it, and for a tile of the ground what there is out there (wilds.js).
export function thingsOf(job) {
  const names = [], of = [], tint = [], at = [], clay = new Dough();
  // t: what it is, as garnish.js has it, X, y, Z: where, turn: how far it is turned besides. base: the clay it stands on, pale: what it is made of. leaves: what is green in the game and has a colour of its own here.
  const each = (list, plain, X, y, Z, turn, base, pale, leaves = null) => {
    for (const [name, , , way, [x, up, z, spin, big], h] of list) { const own2 = leaves === null ? name : `${name}~`; let n = names.indexOf(own2); if (n < 0) n = names.push(own2) - 1; of.push(n); if (leaves === null) C.copy(pale).multiplyScalar(1.02 + 0.12 * h); else C.set(leaves).multiplyScalar(0.92 + 0.2 * h); tint.push(C.r, C.g, C.b); M.compose(P.set(X, y, Z), Q.setFromEuler(E.set(0, way + turn, 0)), S.setScalar(SQUARE)).multiply(own.compose(P.set(x, up, z), Q.setFromEuler(E.set(0, spin, 0)), S.setScalar(big))); at.push(...M.elements); }
    for (const [shape, , , r, h, up, color, dim] of plain) if (r * SQUARE > LEAST) lump(clay, shape, X, y - 0.01 + up * SQUARE, Z, r * SQUARE, h * SQUARE, leaves !== null ? C.set(leaves).multiplyScalar(0.85) : (color === null ? C.copy(pale) : C.set(color)).lerp(D.copy(base), dim));
  };
  const both = (kept, who, ...rest) => each(pieces(kept, rest[0], rest[1]), garnish(kept, who), ...rest.slice(2));
  if (job.what) for (const { plot, step, x, y, z, theme, rock, leaves, who = null } of job.what === 'body' ? toppedBy(job) : wildsOf(job)) { const base = new Color().setRGB(...rock, SRGBColorSpace), pale = base.clone().lerp(WHITE, 0.25); both(plot ? { plots: [plot], steps: [] } : { plots: [], steps: [step] }, who, theme, theme.seed, x, y, z, 0, base, pale, leaves); }
  else { const { homes, rest } = settled(job), { base, pale } = tones(job.theme), put = ({ u, v, y }, kept) => { const [X, Z, turn] = bend(job.k || 0, u, v); both(kept, job.world.claim?.who, job.world, job.world.game, X, y, Z, turn + (job.half?.turned ? Math.PI : 0), base, pale); }; for (const p of homes) put(p, { plots: [p.t], steps: [] }); for (const p of rest) put(p, { plots: [], steps: [p.t] }); }
  return { things: { names, of: Uint8Array.from(of), at: Float32Array.from(at), tint: Float32Array.from(tint) }, town: clay.done() };
}
const FACES = 5, ROWS = { drum: [[1, 0], [0.92, 1], [0, 1.02]], cone: [[1, 0], [0, 1]], ball: [[1, 0], [0.8, 0.62], [0, 1]] };
function lump(out, shape, x, y, z, r, h, color) { const rows = ROWS[shape]; out.grid(FACES, rows.length - 1, (a, b, p, c) => { const t = -(a / FACES) * 2 * Math.PI, [w, up] = rows[b]; p.set(x + Math.cos(t) * r * w, y + up * h, z + Math.sin(t) * r * w); c.copy(color); }); }
