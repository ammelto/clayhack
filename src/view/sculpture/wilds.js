// What there is on the ground between the levels: the same small world as on the slabs (diorama.js), at the same size. Close by a slab grows what grows on it, so that nobody can tell where one ends.
// Farther out it is the country's own, or what the tale that is told there left of it (scenes.js): woods and meadows, graves or crystals, and hamlets along the roads, where people of
// the nearest level live. Where the land of the treasure has come to, that is the class of the hero (claim.js). It all comes from the game's own number and where the levels are, so a link has it too. Plain numbers only.
import { hueOf } from '../../models/form/bespoke.js';
import { theirStep, theirs } from '../claim.js';
import { BITS, LOTS, WILD, WORLDS } from '../diorama.js';
import { ROOFS } from '../holds.js';
import { ground } from './land.js';
import { hs, n3, sm } from './relief.js';
import { bodyOf } from './bodies/index.js';
import { freeOf } from './bodies/tools.js';
import { topOf } from './halls/raise.js';
import { groundAt, growsAt, whoseAt } from './scenes.js';
import { SQUARE } from './measures.js';

const STEP = 0.165, HOME = 0.3, VILLAGE = 'mines', TALL = /tree|fir|snag|crag|needles|stalagmite|spikes|horns/;      // how far apart two places to grow are, and two to live at, and whose houses stand where no level is near that has any
// What the words in scenes.js stand for here.
const KIN = { tree: ['tree', 'tree', 'tree', 'bush'], pine: ['fir', 'fir', 'fir', 'bush'], bare: ['needles', 'fence', 'scree'], flower: ['flowers', 'flowers', 'bush'], stone: ['boulders', 'scree', 'boulders', 'crag'], tomb: ['graves', 'graves', 'urn'], urn: ['urn'], crystals: ['crystals'], toadstool: ['toadstool', 'mushrooms', 'mushrooms'], stalagmite: ['stalagmite', 'needles'], blocks: ['blocks', 'ball'], spikes: ['spikes', 'needles'], horns: ['horns'], pillar: ['needles'] };
const LOT = { hall: 'hall', tower: 'clocktower' }, LEAFY = new Set(['tree', 'fir', 'bush']), pick = (list, h) => list[Math.min(list.length - 1, Math.floor(h * list.length))], away = ({ x, z }, u, v) => Math.hypot(x - u, z - v);

// For a tile of the ground (rest.js): [{ plot or step, as diorama.js keeps them, x, y, z, theme, rock: [r, g, b], leaves, who: whose it is, if the class of the hero has taken that place over }]
export function wildsOf({ box: [x0, z0, x1, z1], land }) {
  const out = [], keep = new Map(), s = land.seed % 9973, lived = [], at = (x, z) => ground(land, x, z, keep), ok = (g) => !g.wet && g.fall < 0.03 && g.free > 0.02 && g.shore > 0.12, front = (x, z) => land.room && z > land.room.z - 0.2 && Math.abs(x) < land.room.w + 0.9;
  const steep = (x, z, r) => { const a = at(x + r, z).y - at(x - r, z).y, b = at(x, z + r).y - at(x, z - r).y; return Math.hypot(a, b) / (2 * r); }, cells = (step, seed, f) => { for (let j = Math.floor(z0 / step); j <= Math.floor(z1 / step); j++) for (let i = Math.floor(x0 / step); i <= Math.floor(x1 / step); i++) { const x = (i + 0.5 + 0.8 * (hs(i, j, seed) - 0.5)) * step, z = (j + 0.5 + 0.8 * (hs(i, j, seed + 1) - 0.5)) * step; if (x < x0 || x >= x1 || z < z0 || z >= z1 || front(x, z)) continue; f(x, z, (n) => hs(i, j, seed + n)); } };
  const people = (x, z) => { const near = land.pads.filter((p) => WORLDS[p.kind] && away(p, x, z) < 11).sort((a, b) => away(a, x, z) - away(b, x, z))[0]; return near?.kind || VILLAGE; }, rock = (x, z) => groundAt(land, x, z).rock, whose = (x, z) => whoseAt(land, x, z);
  // What this game has there and no other (lore.js): villages, fields, standing stones and stores. Where the class of the hero has come to, the houses are built as theirs are, round what they are proud of.
  const near = (land.lore?.things || []).filter((o) => o.x > x0 - 0.5 && o.x < x1 + 0.5 && o.z > z0 - 0.5 && o.z < z1 + 0.5), fields = land.lore?.fields || [], sown = (x, z, r) => fields.some((f) => { const c = Math.cos(f.turn), t = Math.sin(f.turn), dx = x - f.x, dz = z - f.z; return Math.abs(dx * c - dz * t) < f.w + r && Math.abs(dx * t + dz * c) < f.d + r; });
  for (const o of near) {
    lived.push({ x: o.x, z: o.z, r: o.r + 0.02 }); if (o.x < x0 || o.x >= x1 || o.z < z0 || o.z >= z1) continue; const y = Math.min(at(o.x, o.z).y, ...[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => at(o.x + a * o.r * 0.8, o.z + b * o.r * 0.8).y)), who = o.own ? o.who : whose(o.x, o.z), h = hs(Math.round(o.x * 50), Math.round(o.z * 50), 91), base = { x: o.x, z: o.z, theme: { kind: o.kind, seed: s }, rock: rock(o.x, o.z), leaves: null, who };
    if (o.what) { const cols = growsAt(land, o.x, o.z, 0.5).leaves || land.country.leaves; out.push({ ...base, step: [0, 0, o.turn, o.what, o.k], y: y - 0.006, leaves: LEAFY.has(o.what) ? pick(cols, h) : null }); continue; }
    const name = o.own ? LOT[o.role] || 'hut-red' : o.plot, as = o.own ? [o.own, o.k, o.own.startsWith('own:') ? hueOf(o.own) : ROOFS[who], o.r / SQUARE] : [LOTS[name].base, LOTS[name].big * o.k]; out.push({ ...base, plot: { id: Math.floor(h * 997), name, as, x: 0, z: 0, turn: o.turn, n: 9 }, y: y - 0.004 });
  }
  // Hamlets: here and there along a road, with a door to it.
  cells(HOME, 11, (x, z, h) => {
    if (n3(x * 0.34, z * 0.34, s % 83, 6) < 0.02 || h(4) > 0.8) return; const g = at(x, z); if (!ok(g) || g.free < 0.25) return; const road = nearest(land, x, z); if (!road || road.off < 0.36 || road.off > 0.95 || sown(x, z, 0.1)) return;
    const kind = people(x, z), { homes, more } = WORLDS[kind], name = h(5) < 0.8 ? pick(homes, h(6)) : pick(more, h(6)), r = LOTS[name].r * SQUARE; if (road.off < 0.27 + r || steep(x, z, r) > 0.45 || lived.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + r + 0.05)) return; lived.push({ x, z, r }); const low = Math.min(...[[r, 0], [-r, 0], [0, r], [0, -r]].map(([a, b]) => at(x + a * 0.8, z + b * 0.8).y), g.y);
    const who = whose(x, z), as = who && theirs(name, kind, who, h(8)); out.push({ who, plot: { id: Math.floor(h(7) * 997), name, ...(as && { as }), x: 0, z: 0, turn: Math.atan2(road.x - x, road.z - z), n: 9 }, x, y: low, z, theme: { kind, seed: s }, rock: rock(x, z), leaves: null });
  });
  // And what grows and lies about, in clumps.
  cells(STEP, 31, (x, z, h) => {
    const woods = 0.5 + 0.75 * n3(x * 0.23, z * 0.23, s % 79, 3), clump = 0.5 + 0.8 * n3(x * 1.05, z * 1.05, s % 71, 8), many = woods * 0.55 + clump * 0.55; if (h(4) > many * 1.15) return; const g = at(x, z); if (!ok(g) || (g.road && g.road.off < g.road.wide + 0.07) || sown(x, z, 0.02)) return;
    const tale = growsAt(land, x, z, h(5)), slab = land.spots.reduce((a, o) => (o.slab?.world && (!a || away(o, x, z) < away(a, x, z)) ? o : a), null), mine = slab && g.slab && WILD[slab.slab.world.kind] && h(6) < sm(1.5, 0.35, g.free + 0.5 * n3(x * 1.3, z * 1.3, 4, 9)); let m, leaves = null;
    if (g.shore < 0.5) m = tale.leaves === null || g.hot ? 'scree' : 'reeds'; else if (g.road && g.road.off < 0.42 && h(8) < 0.25) m = pick(['fence', 'fence', 'lamp', 'barrels'], h(9)); else if (mine) { m = pick(WILD[slab.slab.world.kind], h(9)); if (/crag|knoll/.test(m) && h(10) > 0.3) m = 'boulders'; }
    else { const list = Object.entries(tale.grow || land.country.grow), all = list.reduce((a, q) => a + q[1], 0); let t = h(7) * all, word = list[0][0]; for (const [name, w] of list) { t -= w; if (t <= 0) { word = name; break; } } const none = tale.leaves === null; if (word === 'flower' && woods > 0.62 && h(11) < 0.6) word = 'tree'; if (word === 'tree') word = none ? 'bare' : (tale.crown || land.country.crown) === 'pine' ? 'pine' : 'tree'; m = pick(KIN[word] || ['boulders'], h(9)); if (m === 'crag' && h(10) > 0.35) m = 'scree'; if (LEAFY.has(m)) { const cols = tale.leaves || land.country.leaves; leaves = cols ? pick(cols, h(12)) : null; } }
    const k = (0.75 + 0.5 * h(13)) * (leaves !== null && !mine ? 1 + 0.55 * sm(0.4, 1.6, g.free) * sm(0.45, 0.85, woods) : 1), r = BITS[m][1] * k * SQUARE, tall = TALL.test(m); if (g.road && g.road.off < g.road.wide + r + 0.02) return; if (g.free < r * 0.7 || lived.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + r * 0.8 + 0.02) || steep(x, z, 0.08) > (tall ? 0.7 : 1)) return;
    if (r > STEP * 0.42) lived.push({ x, z, r: r * 0.6 }); const who = mine ? whose(x, z) : null, step = [0, 0, h(14) * 6.28, m, k]; out.push({ who, step: who ? theirStep(step, who, h(15)) : step, x, y: g.y - 0.012, z, theme: { kind: VILLAGE, seed: s }, rock: rock(x, z), leaves });
  });
  return out;
}
// On a mountain and on the hill of a graveyard grows what grows round about, wherever it is not too steep and nobody walks.
export function toppedBy(job) {
  const all = bodyOf(job), green = all.filter((p) => p.grows), out = [], free = job.place ? freeOf(job) : [], kinds = Object.entries(job.grow), sum = kinds.reduce((a, q) => a + q[1], 0), rock = [16, 8, 0].map((k) => ((job.rock >> k) & 255) / 255); if (!green.length) return out;
  const [x0, z0, x1, z1] = green.reduce((b, { box: q }) => [Math.min(b[0], q[0]), Math.min(b[1], q[2]), Math.max(b[2], q[3]), Math.max(b[3], q[5])], [9, 9, -9, -9]), high = green.reduce((a, { box: q }) => Math.max(a, q[4]), 0) + 0.1, step = STEP * 1.25;
  for (let j = Math.floor(z0 / step); j <= z1 / step; j++) for (let i = Math.floor(x0 / step); i <= x1 / step; i++) {
    const h = (n) => hs(i + 200, j + 50, job.seed + n), x = (i + 0.8 * (h(1) - 0.5)) * step, z = (j + 0.8 * (h(2) - 0.5)) * step; if (h(3) > 0.42 + 0.8 * n3(x * 0.9, z * 1.1, job.seed, 14)) continue; const y = topOf(all, x, z, high + 3); if (y === null || y < 0.25 || !green.some((p) => p.f(x, y, z) < 0.03)) continue;
    let t = h(4) * sum, word = kinds[0][0]; for (const [name, w] of kinds) { t -= w; if (t <= 0) { word = name; break; } } if (word === 'tree') word = job.leaves === null ? 'bare' : job.crown === 'pine' ? 'pine' : 'tree'; let m = pick(KIN[word] || ['boulders'], h(5)); if (m === 'crag') m = 'boulders'; const k = 0.8 + 0.55 * h(6), r = BITS[m][1] * k * SQUARE, at = [[r, 0], [-r, 0], [0, r], [0, -r]].map(([a, b]) => topOf(all, x + a, z + b, high + 3) ?? -9), low = Math.min(y, ...at);
    if (Math.max(y, ...at) - low > (LEAFY.has(m) ? 1.5 : 1) * r + 0.06 || free.some((f) => f(x, y + 0.25, z) < r + 0.05) || out.some((o) => Math.hypot(o.x - x, o.z - z) < (o.r + r) * 0.7)) continue; out.push({ step: [0, 0, h(7) * 6.28, m, k], x, y: job.up + low - 0.01, z, r, theme: { kind: VILLAGE, seed: job.seed }, rock, leaves: LEAFY.has(m) && job.leaves ? pick(job.leaves, h(8)) : null });
  } return out;
}
// The nearest place on a road: how far off it is, and where.
function nearest(land, x, z) {
  let best = null; for (const { kind, pts } of land.ways) { if (kind === 'brook' || kind === 'steps') continue; for (let k = 1; k < pts.length; k++) { const p = pts[k - 1], q = pts[k]; if (Math.min(p[0], q[0]) - 1 > x || Math.max(p[0], q[0]) + 1 < x || Math.min(p[2], q[2]) - 1 > z || Math.max(p[2], q[2]) + 1 < z) continue; const dx = q[0] - p[0], dz = q[2] - p[2], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[2]) * dz) / (dx * dx + dz * dz || 1e-9))), u = p[0] + t * dx, v = p[2] + t * dz, off = Math.hypot(x - u, z - v); if (!best || off < best.off) best = { off, x: u, z: v }; } } return best;
}
