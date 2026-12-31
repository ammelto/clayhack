// The diorama is one country, as fairytales have it, and it is all of the same clay. Where the clay is another colour something has happened to the land: a lich built a castle there and the ground
// died round it, a star fell, or it always snows round the palace of a queen. What did it stands in the middle (marks.js), and the change creeps out from it in fingers and fades into the fields.
// Which country and which tales a game has comes from its own number, so a link always tells the same ones. Plain numbers only.
import { LANDS, meadow } from '../../game/meadow.js';
import { hs, n3, sm } from './relief.js';

const parts = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255], join = (l) => (Math.round(l[0]) << 16) | (Math.round(l[1]) << 8) | Math.round(l[2]); export const mix = (a, b, t) => { const p = parts(a), q = parts(b); return join(p.map((v, i) => v + (q[i] - v) * t)); };
const STONES = { spring: 0x958c80, blossom: 0x9a8c88, autumn: 0x9a8468, pinewood: 0x848a86, parasol: 0x94866c };
// The land as it is where nothing has happened to it. It is the same as on the meadow with the way in (game/meadow.js).
export function countryOf(game) { const { land } = meadow(game, { x0: -4, x1: 4, y1: 0, z0: -1, z1: 1 }), look = LANDS[land]; return { name: land, rock: STONES[land], top: mix(mix(look.grass[0], look.grass[1], 0.5), 0x54703a, 0.38), cover: 1.05, leaves: look.leaves, crown: look.crown, flowers: look.flowers, crack: null, grow: { tree: 14, flower: 7, stone: 2 } }; }

// What may have happened near each kind of level. rock and top: what the ground has become, or neither where it is as it always was. cover: how much of the rock is covered. crack: what shines up out of the
// cracks in it. mark: what stands in the middle. leaves: null, and the trees are bare. grow: what stands about, how often.
const tale = (name, mark, more = {}) => ({ name, mark, cover: 0.8, crack: null, ...more });
const LICH = tale("the lich's castle", 'castle', { rock: 0x687488, top: 0x5a6070, cover: 0.55, crack: 0x86e8a8, leaves: null, grow: { tomb: 5, tree: 5, stone: 3, urn: 1 } }), SNOW = tale("the snow queen's palace", 'palace', { rock: 0x93a8c0, top: 0xe6eef6, cover: 1.25, leaves: [0xd4e6ee, 0xb4d2de, 0xe8f2f6], crown: 'pine', grow: { tree: 9, crystals: 4, stone: 1 } });
const BONES = tale('where the dragon fell', 'bones', { rock: 0x8e867c, top: 0xb0a184, cover: 0.9, leaves: null, grow: { stone: 5, tree: 2, tomb: 1 } }), STAR = tale('the fallen star', 'star', { rock: 0x5e7c86, top: 0x5c8884, cover: 0.7, crack: 0x8cf0f4, leaves: [0x5aa8a0, 0x78c4b8], grow: { crystals: 7, stone: 2, tree: 2 } });
const GIANT = tale('the sleeping giant', 'giant', { grow: { stone: 5, tree: 8, flower: 5 } }), HENGE = tale('the ring of stones', 'henge', { grow: { stone: 6, flower: 9, tree: 5 } }), SPORES = tale('the toadstool town', 'toadstools', { rock: 0x98787c, top: 0x9c7a78, cover: 0.95, leaves: [0xc8889c, 0xb87088], grow: { toadstool: 11, tree: 3, stone: 1 } });
const BRIAR = tale('the castle under the briar', 'briar', { rock: 0x867466, top: 0x5e6e48, cover: 1.1, leaves: [0x4a6a3e, 0x3e5c38], grow: { tree: 8, flower: 9, stone: 2 } }), NEST = tale("the dragon's nest", 'nest', { rock: 0x86604c, top: 0x6c5040, cover: 0.7, crack: 0xf08038, leaves: null, grow: { stone: 5, tree: 4, spikes: 1 } });
const BEAN = tale('the beanstalk', 'beanstalk'), COTTAGE = tale('the cottage in the woods', 'cottage', { grow: { tree: 18, flower: 6, toadstool: 2 } }), BRAID = tale('the tower with the braid', 'braid', { grow: { tree: 9, flower: 14 } }), OAK = tale('the old oak', 'oak', { grow: { tree: 12, flower: 6, toadstool: 4 } }), MILL = tale('the harvest', 'mill', { rock: 0xa08c60, top: 0xd0aa4e, cover: 1.25, grow: { flower: 8, tree: 3, stone: 1 } });
const SWORD = tale('the sword in the stone', 'sword', { grow: { stone: 3, flower: 10, tree: 8 } }), TENTS = tale("the king's camp", 'tents', { grow: { tree: 8, flower: 6, stone: 1 } }), GOLD = tale("the dwarf king's mine", 'mine', { rock: 0x9c7c54, top: 0xb8985c, cover: 0.75, grow: { stone: 6, stalagmite: 3, crystals: 2, tree: 2 } }), FORGE = tale("the dwarves' forge", 'forge', { rock: 0x7c6654, top: 0x6a5a50, cover: 0.8, crack: 0xf08038, leaves: null, grow: { stone: 5, stalagmite: 3, tree: 2 } });
const SHIP = tale('the ship on the dry sea', 'ship', { rock: 0x9c9078, top: 0xd2c298, cover: 1.25, leaves: null, grow: { stone: 4, crystals: 1 } }), KRAKEN = tale('the kraken', 'kraken', { rock: 0x5c7c7c, top: 0x6c9080, cover: 0.9, leaves: [0x4a8a7a, 0x5c9c84], grow: { stone: 4, tree: 3, crystals: 1 } }), BLOCKS = tale("the giant's toys", 'toys', { grow: { flower: 8, tree: 7, blocks: 3 } });
const FIRE = tale('the fire mountain', 'volcano', { rock: 0x74463c, top: 0x4e3634, cover: 0.75, crack: 0xf87830, leaves: null, grow: { spikes: 5, stone: 4, tree: 3 } }), MAW = tale('the mouth of the pit', 'maw', { rock: 0x7c443c, top: 0x5c3434, cover: 0.7, crack: 0xf05030, leaves: null, grow: { spikes: 6, horns: 2, stone: 2 } }), EMBERS = { ...BONES, rock: 0x7a4c42, top: 0x5c4440, crack: 0xf07030 };
export const TALES = {
  cellar: [COTTAGE, BEAN, OAK], garden: [BRAID, BRIAR, BEAN], crypt: [LICH, SNOW, BONES], warren: [SPORES, NEST, BRIAR], deep: [STAR, KRAKEN, SHIP], mines: [GOLD, FORGE, GIANT], sokoban: [HENGE, BLOCKS, SNOW], ludios: [MILL, TENTS, NEST], quest: [SWORD, HENGE, GIANT], gehennom: [FIRE, MAW, EMBERS], Fire: [FIRE, MAW, EMBERS],
};

// Which tale is told where. sites: [{ kind, box: { x, z, turn, w, d } }]. Levels of one kind that lie near each other share one, and as far as can be no tale is told twice.
//   Region { tale, from: [{ x, z, turn, w, d, reach }], sites: [index], mark: null or { x, z, y, turn, r } }
export function regionsOf(sites, game) {
  const out = [], told = new Map(), gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z) - Math.min(a.w, a.d) - Math.min(b.w, b.d); let n = 0; sites.forEach(({ kind, box }, i) => {
    if (!TALES[kind]) return; const known = out.find((r) => r.kind === kind && r.sites.length < 3 && r.sites.some((j) => gap(sites[j].box, box) < 7)); if (known) { known.sites.push(i); known.from.push({ ...box, reach: 0.9 }); return; }
    const list = TALES[kind], first = Math.floor(hs(game % 9973, kind.length, 71) * 3), best = [0, 1, 2].map((k) => list[(first + k) % 3]).reduce((a, b) => ((told.get(b.mark) || 0) < (told.get(a.mark) || 0) ? b : a)); told.set(best.mark, (told.get(best.mark) || 0) + 1); out.push({ kind, id: n++, tale: best, sites: [i], from: [{ ...box, reach: 0.9 }], mark: null });
  }); return out;
}
// The land that goes with the building of the treasure (halls/). It spreads out from it over the fields and the tales, an eighth of all of it for every great deed. room: as layout.js has it. boxes: where
// the levels are. It is a region like the others, but it comes before them.
export const offOf = (o, x, z) => { const c = Math.cos(o.turn || 0), s = Math.sin(o.turn || 0), dx = x - o.x, dz = z - o.z; return Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - o.w), Math.max(0, Math.abs(dx * s + dz * c) - o.d)) - o.reach; };
export function claimOf({ who, land, deeds, wide, front, back }, boxes) {
  const from = { x: 0, z: (front + back) / 2, turn: 0, w: wide * 0.8, d: (front - back) * 0.4, reach: 0 }, far = [], e = 5, [x0, x1, z0, z1] = [Math.min(-wide, ...boxes.map((b) => b.x - b.w)) - e, Math.max(wide, ...boxes.map((b) => b.x + b.w)) + e, Math.min(back, ...boxes.map((b) => b.z - b.d)) - e, Math.max(front, ...boxes.map((b) => b.z + b.d)) + e];
  for (let j = 0; j < 40; j++) for (let i = 0; i < 40; i++) far.push(offOf(from, x0 + ((x1 - x0) * i) / 39, z0 + ((z1 - z0) * j) / 39)); far.sort((a, b) => a - b); from.reach = deeds >= 8 ? far.at(-1) + 9 : far[Math.floor((far.length * deeds) / 8)]; return { kind: 'hall', id: 40, claim: true, who, tale: { mark: null, crack: null, ...land }, from: [from], sites: [], mark: null };
}
// How much of each tale there is in the ground at a place: [[tale, 0 to 1]]. What is left is the country. It creeps out in fingers.
export function talesAt(regions, x, z) {
  const out = []; let all = 0, left = 1; for (const r of regions) {
    if (!r.tale.rock) continue; const off = Math.min(...r.from.map((o) => offOf(o, x, z))); if (off > 6) continue;
    const finger = 1 - Math.min(1, 2.6 * Math.abs(n3(x * 0.42, z * 0.42, r.id + 3, 7))), k = sm(2.4, -0.6, off + 1.1 * n3(x * 0.5, z * 0.5, 2, r.id + 5) - 2.6 * finger * sm(5.5, 1, off)); if (r.claim) { if (k > 0.01) out.push([r.tale, k]); left = 1 - k; } else if (k * left > 0.01) { out.push([r.tale, k * left]); all += k * left; }
  } if (all > left) for (const o of out) if (!regions[0]?.claim || o[0] !== regions[0].tale) o[1] *= left / all; return out;
}
const HOME = new Map(Object.entries(TALES).reverse().flatMap(([kind, list]) => list.map((t) => [t.mark, kind])));
// What the ground is there: { rock, top: [r, g, b] from 0 to 1 as they are written in colours, cover, crack, dead: how much of it is cracked, way: the kind of place whose tools worked it, sure: how much of it is that one's }
export function groundAt(land, x, z) { const list = talesAt(land.regions, x, z), rest = 1 - list.reduce((a, q) => a + q[1], 0), all = [[land.country, Math.max(0, rest)], ...list], sum = (f) => all.reduce((a, [t, k]) => a + f(t) * k, 0), hue = (key) => [0, 1, 2].map((i) => sum((t) => parts(t[key])[i]) / 255), split = list.filter(([t]) => t.crack).sort((a, b) => b[1] - a[1])[0], most = all.reduce((a, b) => (b[1] > a[1] ? b : a)); return { rock: hue('rock'), top: hue('top'), cover: sum((t) => t.cover), crack: split ? split[0].crack : null, dead: split ? split[1] : 0, way: most[0].mark ? HOME.get(most[0].mark) : most[0] === land.country ? 'garden' : 'quest', sure: most[1] }; }
// The tale, or the country, that decides what grows at a place. pick: 0 to 1
export function growsAt(land, x, z, pick) { let t = pick; for (const [q, k] of talesAt(land.regions, x, z)) { t -= k; if (t <= 0) return q; } for (const r of land.regions) if (!r.claim && !r.tale.rock && r.tale.grow && r.from.some((o) => Math.hypot(x - o.x, z - o.z) < Math.max(o.w, o.d) + 3)) return r.tale; return land.country; }
// Whose land it is, if the class of the hero has come so far, or null.
export const whoseAt = (land, x, z) => { const [hall] = land.regions; return hall?.claim && hall.who && growsAt(land, x, z, 0.5) === hall.tale ? hall.who : null; };
// The colours of a level as it is part of that land: its walls are made of the clay they were dug in.
export const dyed = (theme, tale, country) => ({ ...theme, wall: mix(theme.wall, tale?.rock || country.rock, 0.5) });
