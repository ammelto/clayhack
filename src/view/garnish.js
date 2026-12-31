// The world on the clay (diorama.js), made small enough for the map: what stands on a little slab (tower.js) for every building, path and wild thing that
// has come up on the big one. From so far off a house is a lump with a pointed lump on it, so that is all it is: four shapes, some clay for each, and nothing
// that is as bright as a room or a floor. On the slab that is being studied from close by they are the real pieces instead. There is no three.js here.
import { BITS, LOTS, sizeOf, wide, workOf } from './diorama.js';
import { ROOFS as THEIRS } from './holds.js';
import { hash } from './themes.js';

export const SHAPES = ['drum', 'cone', 'ball'];
// What a thing looks like from far off: [shape, how much of its width, how much of its height, colour]. null: the clay of the slab.
const WATER = 0x5b9bd0, LEAF = 0x6f9a58, STRAW = 0xd9a94e, WOOD = 0xa9764a, RED = 0xc8604a, GLOW = 0xe07a3c, GEM = 0x9a86d6;
const WILDS = { tree: ['ball', 1, 1, LEAF], fir: ['cone', 1, 1, LEAF], bush: ['ball', 1, 1, LEAF], flowers: ['ball', 0.7, 0.5, RED], reeds: ['cone', 0.6, 0.9, LEAF], mushrooms: ['ball', 0.8, 0.8, RED], toadstool: ['ball', 0.9, 0.9, RED], barrels: ['drum', 0.8, 0.8, WOOD], fence: ['drum', 0.4, 0.4, WOOD], lava: ['drum', 0.8, 0.3, GLOW], tongue: ['cone', 0.8, 1, GLOW], crystals: ['cone', 0.8, 1.1, GEM], ore: ['ball', 0.8, 0.9, STRAW], 'gold-heap': ['ball', 0.9, 1, STRAW], tent: ['cone', 1, 0.8, RED], palm: ['ball', 1, 1, LEAF], poplar: ['cone', 1, 1, LEAF], 'cure-pot': ['ball', 0.9, 0.9, LEAF], 'realm-tree': ['ball', 1, 1, LEAF], 'peace-pine': ['ball', 1, 1, LEAF], 'wood-saplings': ['ball', 0.9, 1, LEAF], 'wood-log': ['ball', 0.9, 0.8, WOOD], 'dojo-cherry': ['ball', 1, 1, 0xeba8bc], 'city-cab': ['ball', 0.9, 0.9, STRAW], 'north-fir': ['cone', 1, 1, LEAF], 'mage-tree': ['ball', 1, 1, 0x7a62a8], 'mage-crystal': ['cone', 0.8, 1.1, GEM], 'horde-banner': ['cone', 0.5, 1, RED], track: ['drum', 0.7, 0.4, WOOD], 'track-cart': ['drum', 0.8, 0.7, WOOD] };
const POINTED = new Set(['horde-stakes', 'cave-cairn', 'realm-lances', 'peace-flags', 'thief-lamp', 'city-lamp', 'dojo-lantern', 'grace-lantern', 'north-ice', 'crag', 'needles', 'stalagmite', 'spikes', 'horns', 'feather', 'star-column', 'lamp', 'cave']);
const ROOFS = [[/red|market|toad/, RED], [/blue/, 0x7a78a8], [/yellow|gold|hall$|clock/, STRAW], [/green|tree/, LEAF], [/barrels|brew|ware/, WOOD], [/crystal|cathedral|grotto/, GEM], [/flame|foundry|volcano|kiln/, GLOW]];
const roofOf = (name) => ROOFS.find(([r]) => r.test(name))?.[1] ?? null;
const PONDS = { slag: GLOW, green: 0x6fae9c };

// What stands on a slab, as [shape, x, z, how wide, how tall, how far up, colour, how much of the colour of the slab is in it], in squares. A little larger than life, or it could not be seen, but never
// so large that it would reach a room.
// as, of a plot: [model, how large], and of the buildings only one game has (sculpture/lore.js) the colour of the roof and how far out they go, too.
export function garnish({ plots, steps }, who = null) {
  const out = [];
  for (const { name, x, z, as } of plots) {
    const w = LOTS[name]; if (!w) continue; const pond = !as && /^pond-(\w+)/.exec(w.base), r = w.r * 1.12, tall = w.tall * 0.8;
    if (pond) { out.push(['drum', x, z, r, 0.14, 0, null, 0], ['drum', x, z, r * 0.8, 0.18, 0, PONDS[pond[1]] ?? WATER, 0.4]); continue; }
    if (as?.[3]) { out.push(['drum', x, z, as[3] * 0.72, as[3] * 0.95, 0, null, 0], ['cone', x, z, as[3] * 0.95, as[3] * 1.05, as[3] * 0.9, as[2], 0.12]); continue; }
    const roof = as ? as[2] ?? THEIRS[who] ?? STRAW : roofOf(name), flat = w.tall < w.r * 1.1; if (flat) { out.push(['ball', x, z, r * 0.9, tall, 0, roof, 0.4]); continue; }
    out.push(['drum', x, z, r * 0.78, tall * 0.55, 0, null, 0], ['cone', x, z, r, tall * 0.5, tall * 0.5, roof, 0.3]);
  }
  for (const s of steps) {
    const [x, z, , m, k = 1] = s; if (!m) { out.push(['drum', x, z, 0.3, 0.07, 0, null, 0]); continue; }
    const [shape, a, b, color] = WILDS[m] || [POINTED.has(m) ? 'cone' : 'ball', 0.95, 0.9, null], r = wide(s) * a * 0.85; out.push([shape, x, z, r, BITS[m][2] * k * b * 0.8, 0, color, 0.62]);
  }
  return out;
}
// The same as the real pieces: [model, x, z, turn, [x, y, z, turn, size] of the part on its building, which clay it is of].
export function pieces({ plots, steps }, theme, game) {
  const out = []; for (const p of plots) { const w = workOf(p, theme, game); if (!w) continue; out.push([w.base, p.x, p.z, p.turn || 0, [0, 0, 0, 0, w.big], hash(p.id, 0, 7)]); w.parts.slice(0, p.n).forEach((q, i) => out.push([q.model, p.x, p.z, p.turn || 0, [q.x, q.y, q.z, q.turn, q.big], hash(p.id, i + 1, 7)])); }
  for (const [x, z, turn, m, k = 1] of steps) out.push([m || 'cobbles', x, z, turn, [0, 0, 0, 0, m ? sizeOf(m, k) : 1.1], hash(Math.round(x * 9), Math.round(z * 9), 7)]);
  return out;
}
// Everything a level has on it, as the game keeps it, and a number that is another one as soon as anything on it is.
export const all = (world) => (world ? told([...world.plots.values()].filter((p) => p.n >= 0), [...world.roads.values()].flatMap((r) => r.steps)) : null);
export function told(plots, steps) { let mark = plots.length * 7 + steps.length * 1009; for (const p of plots) mark = (mark * 31 + p.id * 97 + p.n * 13 + (p.as ? p.as[0].length * 5 + 1 : 0) + Math.round(p.x * 50) + Math.round(p.z * 50) * 7) % 1e9; for (const s of steps) mark = (mark * 31 + (s[3] ? s[3].length : 0) + Math.round(s[0] * 50) + Math.round(s[1] * 50) * 7) % 1e9; return { plots, steps, mark }; }
