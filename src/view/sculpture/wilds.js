// What there is on the ground between the levels: the same small world as on the slabs (diorama.js), at the same size. Close by a slab grows what grows on it, so that nobody can tell where one ends.
// Farther out it is the country's own, or what the tale that is told there left of it (scenes.js): woods and meadows, graves or crystals, and hamlets along the roads, where people of
// the nearest level live. It all comes from the game's own number and where the levels are, so a link has it too. Plain numbers only.
import { Color } from 'three';
import { BITS, LOTS, WILD, WORLDS } from '../diorama.js';
import { ground } from './land.js';
import { hs, n3, sm } from './relief.js';
import { cragAt } from './rest.js';
import { groundAt, growsAt } from './scenes.js';
import { SQUARE } from './measures.js';

const STEP = 0.165, HOME = 0.3, VILLAGE = 'mines', TALL = /tree|fir|snag|crag|needles|stalagmite|spikes|horns/;      // how far apart two places to grow are, and two to live at, and whose houses stand where no level is near that has any
// What the words in scenes.js stand for here.
const KIN = { tree: ['tree', 'tree', 'tree', 'bush'], pine: ['fir', 'fir', 'fir', 'bush'], bare: ['needles', 'fence', 'scree'], flower: ['flowers', 'flowers', 'bush'], stone: ['boulders', 'scree', 'boulders', 'crag'], tomb: ['graves', 'graves', 'urn'], urn: ['urn'], crystals: ['crystals'], toadstool: ['toadstool', 'mushrooms', 'mushrooms'], stalagmite: ['stalagmite', 'needles'], blocks: ['blocks', 'ball'], spikes: ['spikes', 'needles'], horns: ['horns'], pillar: ['needles'] };
const LEAFY = new Set(['tree', 'fir', 'bush']), pick = (list, h) => list[Math.min(list.length - 1, Math.floor(h * list.length))], away = ({ x, z }, u, v) => Math.hypot(x - u, z - v);

// For a tile of the ground (rest.js): [{ plot or step, as diorama.js keeps them, x, y, z, theme, rock: [r, g, b], leaves }]
export function wildsOf({ box: [x0, z0, x1, z1], land }) {
  const out = [], keep = new Map(), s = land.seed % 9973, lived = [], at = (x, z) => ground(land, x, z, keep), ok = (g) => !g.wet && g.fall < 0.03 && g.free > 0.02 && g.shore > 0.12, front = (x, z) => land.room && z > land.room.z - 0.2 && Math.abs(x) < land.room.w + 0.9;
  const steep = (x, z, r) => { const a = at(x + r, z).y - at(x - r, z).y, b = at(x, z + r).y - at(x, z - r).y; return Math.hypot(a, b) / (2 * r); }, cells = (step, seed, f) => { for (let j = Math.floor(z0 / step); j <= Math.floor(z1 / step); j++) for (let i = Math.floor(x0 / step); i <= Math.floor(x1 / step); i++) { const x = (i + 0.5 + 0.8 * (hs(i, j, seed) - 0.5)) * step, z = (j + 0.5 + 0.8 * (hs(i, j, seed + 1) - 0.5)) * step; if (x < x0 || x >= x1 || z < z0 || z >= z1 || front(x, z)) continue; f(x, z, (n) => hs(i, j, seed + n)); } };
  const people = (x, z) => { const near = land.pads.filter((p) => WORLDS[p.kind] && away(p, x, z) < 11).sort((a, b) => away(a, x, z) - away(b, x, z))[0]; return near?.kind || VILLAGE; }, rock = (x, z) => groundAt(land, x, z).rock;
  // Hamlets: here and there along a road, with a door to it.
  cells(HOME, 11, (x, z, h) => {
    if (n3(x * 0.34, z * 0.34, s % 83, 6) < 0.02 || h(4) > 0.8) return; const g = at(x, z); if (!ok(g) || g.free < 0.25) return; const road = nearest(land, x, z); if (!road || road.off < 0.36 || road.off > 0.95) return;
    const kind = people(x, z), { homes, more } = WORLDS[kind], name = h(5) < 0.8 ? pick(homes, h(6)) : pick(more, h(6)), r = LOTS[name].r * SQUARE; if (road.off < 0.27 + r || steep(x, z, r) > 0.45 || lived.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + r + 0.05)) return; lived.push({ x, z, r }); const low = Math.min(...[[r, 0], [-r, 0], [0, r], [0, -r]].map(([a, b]) => at(x + a * 0.8, z + b * 0.8).y), g.y);
    out.push({ plot: { id: Math.floor(h(7) * 997), name, x: 0, z: 0, turn: Math.atan2(road.x - x, road.z - z), n: 9 }, x, y: low, z, theme: { kind, seed: s }, rock: rock(x, z), leaves: null });
  });
  // And what grows and lies about, in clumps.
  cells(STEP, 31, (x, z, h) => {
    const woods = 0.5 + 0.75 * n3(x * 0.23, z * 0.23, s % 79, 3), clump = 0.5 + 0.8 * n3(x * 1.05, z * 1.05, s % 71, 8), many = woods * 0.55 + clump * 0.55; if (h(4) > many * 1.15) return; const g = at(x, z); if (!ok(g) || (g.road && g.road.off < g.road.wide + 0.07)) return;
    const tale = growsAt(land, x, z, h(5)), slab = land.spots.reduce((a, o) => (o.slab?.world && (!a || away(o, x, z) < away(a, x, z)) ? o : a), null), mine = slab && g.slab && WILD[slab.slab.world.kind] && h(6) < sm(1.5, 0.35, g.free + 0.5 * n3(x * 1.3, z * 1.3, 4, 9)); let m, leaves = null;
    if (g.shore < 0.5) m = tale.leaves === null || g.hot ? 'scree' : 'reeds'; else if (g.road && g.road.off < 0.42 && h(8) < 0.25) m = pick(['fence', 'fence', 'lamp', 'barrels'], h(9)); else if (mine) { m = pick(WILD[slab.slab.world.kind], h(9)); if (/crag|knoll/.test(m) && h(10) > 0.3) m = 'boulders'; }
    else { const list = Object.entries(tale.grow || land.country.grow), all = list.reduce((a, q) => a + q[1], 0); let t = h(7) * all, word = list[0][0]; for (const [name, w] of list) { t -= w; if (t <= 0) { word = name; break; } } const none = tale.leaves === null; if (word === 'flower' && woods > 0.62 && h(11) < 0.6) word = 'tree'; if (word === 'tree') word = none ? 'bare' : (tale.crown || land.country.crown) === 'pine' ? 'pine' : 'tree'; m = pick(KIN[word] || ['boulders'], h(9)); if (m === 'crag' && h(10) > 0.35) m = 'scree'; if (LEAFY.has(m)) { const cols = tale.leaves || land.country.leaves; leaves = cols ? pick(cols, h(12)) : null; } }
    const k = (0.75 + 0.5 * h(13)) * (leaves !== null && !mine ? 1 + 0.55 * sm(0.4, 1.6, g.free) * sm(0.45, 0.85, woods) : 1), r = BITS[m][1] * k * SQUARE, tall = TALL.test(m); if (g.road && g.road.off < g.road.wide + r + 0.02) return; if (g.free < r * 0.7 || lived.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + r * 0.8 + 0.02) || steep(x, z, 0.08) > (tall ? 0.7 : 1)) return;
    if (r > STEP * 0.42) lived.push({ x, z, r: r * 0.6 }); out.push({ step: [0, 0, h(14) * 6.28, m, k], x, y: g.y - 0.012, z, theme: { kind: VILLAGE, seed: s }, rock: rock(x, z), leaves });
  });
  return out;
}
// On the rock over a tower grows what grows on the floor under it.
export function toppedBy(job) {
  const { theme, wide, seed } = job, list = WILD[theme.kind], high = cragAt(job), { D, mid } = high(0, 0), out = []; if (!list || job.sky) return out; const w = new Color(theme.wall).convertLinearToSRGB(), rock = [w.r, w.g, w.b];
  for (let j = -Math.floor(D / STEP); j <= D / STEP; j++) for (let i = -Math.floor(wide / STEP); i <= wide / STEP; i++) {
    const h = (n) => hs(i + 200, j + 50, seed + n), x = (i + 0.8 * (h(1) - 0.5)) * STEP, z = (j + 0.8 * (h(2) - 0.5)) * STEP; if (h(3) > 0.55 + 0.8 * n3(x * 0.9, z * 1.1, seed, 14)) continue; let m = pick(list, h(4)); if (/crag|knoll|tent/.test(m) && h(5) > 0.35) m = 'boulders'; const k = 0.75 + 0.5 * h(6), r = BITS[m][1] * k * SQUARE, at = high(x, z); if (at.e < 0.45 || out.some((o) => Math.hypot(o.x - x, o.z - mid - z) < (o.r + r) * 0.7)) continue;
    const y = Math.min(at.y, high(x + r * 0.6, z).y, high(x - r * 0.6, z).y, high(x, z + r * 0.6).y, high(x, z - r * 0.6).y); out.push({ step: [0, 0, h(7) * 6.28, m, k], x, y: y - 0.008, z: mid + z, r, theme: { kind: theme.kind, seed }, rock, leaves: null });
  } return out;
}
// The nearest place on a road: how far off it is, and where.
function nearest(land, x, z) {
  let best = null; for (const { kind, pts } of land.ways) { if (kind === 'brook' || kind === 'steps') continue; for (let k = 1; k < pts.length; k++) { const p = pts[k - 1], q = pts[k]; if (Math.min(p[0], q[0]) - 1 > x || Math.max(p[0], q[0]) + 1 < x || Math.min(p[2], q[2]) - 1 > z || Math.max(p[2], q[2]) + 1 < z) continue; const dx = q[0] - p[0], dz = q[2] - p[2], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[2]) * dz) / (dx * dx + dz * dz || 1e-9))), u = p[0] + t * dx, v = p[2] + t * dz, off = Math.hypot(x - u, z - v); if (!best || off < best.off) best = { off, x: u, z: v }; } } return best;
}
