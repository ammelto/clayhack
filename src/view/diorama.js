// The world on the clay: what the sculptors build on the slab that nobody walks on, while the hero walks about below it. This says what is built next, and where, and
// in what order it is made. No three.js here, so it can be tested alone. crew.js moves the hands, and models/scenery has the pieces.
//
// It is one world to a level, and it grows. It begins with a single home. Others come up beside it, a path leads from each door to the nearest one there is, and yards fill
// up round them: a hamlet, a village, a town, and at last a city with something in it that there is only one of. Now and then somebody settles further off, and as both places
// grow they run into each other. There is no plan to it but that. Every part of the dungeon has buildings of its own, and they are as big as its creatures need them to be.
// The sculptor makes the world and the player helps by exploring: every floor that is found lets the towns grow a little further, and when they have come that far the hands have nothing to do.
// What belongs where is settled by the game's own number before anybody has been there (sitesOf), and what was explored is only a mask over that. So the finished sculpture has the same towns, and so has whoever opens a link to it.
// Round the towns lies wild land: woods, rocks, graves, or rails that go from one cave to the next, as it may be. It spreads out from what has been found, and by the time a level
// is known there is no bare clay left on it. Towns come first: where one wants to grow, the wild land gives way.
// The clay out there is worked as well: drawn up into low swells and benches or pressed into hollows, and given a texture, so that where nothing stands it is still somewhere.
// Clay that is left over between what has been found, too narrow for any of that, is trimmed: once nothing can be hidden in it any more it is given a texture right up to its rim, and small
// things are set close together on it. So a player sees at once that they are done there. What of it is in the picture comes before everything else (cutsOf, trimTask).
// The slab is going to be a floor of the finished sculpture, so the feet of the pillars that will carry the next floor are in it, in one of the three ways of building
// each part of the dungeon has. Its rules, which test/diorama.test.js holds it to:
//   - It is worked out from what the player can already see, never from the engine. So it says nothing about what is under it. Clay that may still hide a room, as far as
//     anybody can tell from that, is left plain until it is known (unseen.js), and the most enclosed places come first.
//   - It stands only on clay nobody has dug, well clear of every floor: it hides none, it covers none of the raw rim that shows where to look, and nothing in it
//     can be taken for something that lies there. Only a trimmed piece of clay is filled closer to its floors: nobody has to look for a way on there. If a floor is found under a building after all, which is rare, it is cut loose, and joined on
//     again somewhere else, and a path that is in the way is rubbed back into the clay.
//   - A mark on the clay means something is joined there. Slabs are ribbed smooth, and a potter scores only where the next piece goes: scratch the foot of
//     it crosswise, brush on slip, press the piece down with a wiggle until the slip comes out, and work a coil into the seam. Nothing else is scratched.
import { COLS, ROWS } from '../protocol.js';
import { kindOf } from '../game/atlas.js';
import { EDGE, TOP, blank, rawAt } from './dig.js';
import { rise, slope } from './swell.js';
import { hash } from './themes.js';
import { snugOf, unseen } from './unseen.js';
export { rise };

export const NEAR = 4.6, SEAM = 0.25;      // how near to something that was found a building is, and how much clay there is round it at least, for its seam

// The three ways to build in each part of the dungeon. They are those of the finished sculpture, by the same names and in the same order.
export const STYLES = {
  cellar: ['Brickwork', 'Rubble and buttress', 'Barrel ribs'], garden: ['Roots', 'Toadstools', 'Stacked pots'], crypt: ['Carved halls', 'Pointed vaults', 'Niche walls'],
  warren: ['Coil built', 'Termite mound', 'Honeycomb'], deep: ['Living rock', 'Dripstone', 'Basalt columns'], mines: ['Room and pillar', 'Dry-stone packs', 'Benches'],
  sokoban: ['Stacked blocks', 'Wire-cut slabs', 'Locked key'], ludios: ['Fort stones', 'Coffers', 'Round towers'], gehennom: ['Raked claws', 'Rib cage', 'Overfired slag'],
  quest: ['Rampart', 'Pressed tiles', 'Old jars'], 'Astral Plane': ['Porcelain colonnade', 'Shells', 'Feathers'], Fire: ['Tongues of flame', 'Cracked crust', 'Kiln arches'], Earth: ['Folded layers', 'Fitted giants', 'Rammed earth'],
};
// Which of the three a level is built in. `game` is the game's own number, so that no two games are the same.
export const styleOf = (theme, game = 0) => Math.floor(hash(theme.seed, game % 9973, 61) * 3);

// The buildings. r: how far out the foot goes, tall: how high it gets, both on the map, where a gnome with a hat on is just under 1 and so are its doors. base: what is joined to the
// slab, `big` times as big as it was modelled. parts: what is set on that, one at a time: [model, size, how high up, x, z, turn]. PILLAR: the two courses of a pillar, as the level's style has it.
const PILLAR = 'pillar', LIFT = 0.42, lot = (r, tall, base, big, ...parts) => ({ r, tall, base, big, parts });
const toad = (k) => lot(0.53 * k, 1.06 * k, 'toad-house', k, ['toad-cap', k, 0.5 * k]), tower = (k, ...top) => lot(0.33 * k, 1.17 * k, 'turret', k, ...(top.length ? top : [['roof-cone', k, 0.6 * k]])), pond = (sort, r, big, ...parts) => lot(r, 0.5, `pond-${sort}`, big, ...parts);
export const LOTS = {
  pillar: lot(0.85, 1.2, PILLAR, 1.4),
  'hut-red': lot(0.86, 1.9, 'hut-red', 2.1), 'hut-blue': lot(0.82, 1.8, 'hut-blue', 2), 'hut-yellow': lot(0.9, 2, 'hut-yellow', 2.2), 'house-red': lot(0.8, 2.3, 'townhouse-red', 2.05), 'house-blue': lot(0.8, 2.3, 'townhouse-blue', 2.05), 'house-yellow': lot(0.76, 2.2, 'townhouse-yellow', 1.95), 'house-green': lot(0.8, 2.3, 'townhouse-green', 2.05),
  hall: lot(1.5, 1.95, 'hall', 1.85, ['hall-roof', 1.85, 0.67], ['stack', 1.85, 0.53, 0.8, -0.42]), clocktower: lot(0.64, 3.1, 'clock-tower', 1.68), well: lot(0.45, 0.95, 'well', 1.55), market: lot(0.7, 1, 'market', 1.9), gate: lot(1, 1.75, 'gate', 1.75), ore: lot(0.72, 0.7, 'ore', 1.8), mine: lot(1.35, 1.35, 'headframe', 1.32, ['ore', 0.85, 0, 0.5, 0.84]),
  vault: lot(0.94, 1.35, 'vault', 2), barrels: lot(0.6, 1.05, 'barrels', 1.7), stairs: tower(1.9), stairtower: lot(0.66, 3, 'turret', 2, ['turret', 1.6, 1.2], ['roof-cone', 1.6, 2.14]), ruin: lot(1.05, 0.9, 'wall-ruin', 1.5), cistern: pond('brick', 1.2, 1, ['bridge', 1.35, 0.06, 0, 0, -0.3]), brewhouse: lot(1.2, 2.6, 'brewhouse', 2),
  toadhouse: toad(1.9), toadhut: toad(1.5), toadhall: toad(2.4), toadstool: lot(0.7, 1.15, 'toadstool', 2.5), lilypond: pond('green', 1.2, 1, ['lilies', 1.1, 0.08], ['reeds', 1.5, 0.12, 0.72, -0.5]), pots: lot(0.6, 1, 'pots', 1.9), greattree: lot(1.4, 3.1, 'great-tree', 2.1),
  graves: lot(0.75, 0.6, 'graves', 1.8), tomb: lot(0.64, 0.75, 'sarcophagus', 1.8), obelisk: lot(0.45, 2, 'obelisk', 1.6), urntower: lot(0.6, 1.7, 'turret', 1.8, ['urn', 2, 1.08]), mirror: pond('square', 1.3, 1.1, ['urn', 1.6, 0.17, -0.9, 0.9], ['urn', 1.6, 0.17, 0.9, 0.9]), temple: lot(1.5, 2, 'arches', 1.5, ['pediment', 1.5, 1.09]), mausoleum: lot(1.65, 3.05, 'arches', 1.65, ['arches', 1.3, 1.2], ['pediment', 1.3, 2.14]),
  mound: lot(0.78, 1.5, 'mound', 2.1), hill: lot(0.6, 1.15, 'mound', 1.6), comb: lot(1.05, 0.4, 'comb', 1.1), coilpot: lot(0.66, 1.05, 'coilpot', 2), spires: lot(1.05, 2.15, 'spires', 1.9), hive: lot(1.05, 2.5, 'great-hive', 2.05),
  dripstone: lot(0.78, 1.2, 'stalagmite', 2.7), crystals: lot(0.7, 1.1, 'crystals', 3), columns: lot(0.75, 1.15, 'basalt-small', 1.65), basalt: lot(1.2, 1, 'basalt', 1.2), spring: pond('blue', 1.2, 1, ['crystals', 1.7, 0.12, -0.75, -0.55], ['stalagmite', 1.3, 0.12, 0.7, -0.6]), grotto: lot(1.55, 1.7, 'grotto', 1.65, ['crystals', 2, 0, 0, 0.1]), cathedral: lot(1.05, 2.9, 'crystal-spire', 2.2),
  blocks: lot(0.68, 1.1, 'blocks', 3), stack: lot(0.65, 1.35, 'cut-small', 1.5, ['burr', 0.9, 0.5]), ball: lot(0.4, 0.8, 'ball', 2.6), maze: lot(1, 0.25, 'key', 1.4), puzzle: lot(1.12, 1.75, 'cut-slabs', 1.4, ['burr', 1.15, 0.66]), burr: lot(0.88, 1.75, 'burr', 1.9), warehouse: lot(1.1, 2.9, 'crate-tower', 1.9),
  watch: lot(0.68, 1.65, 'tower', 2.1), wall: lot(0.85, 1.1, 'rampart', 2.2), keep: lot(0.88, 1.85, 'keep', 2), gold: lot(0.7, 0.5, 'gold-heap', 1.8), citadel: lot(1, 3.25, 'keep', 2.2, ['turret', 1.4, 1.78], ['roof-cone', 1.1, 2.6]),
  spikes: lot(0.8, 1, 'spikes', 2.9), altar: lot(0.65, 1.15, 'horns', 2), bones: lot(1.2, 0.9, 'ribs', 1.3), slag: pond('slag', 1.2, 1, ['spikes', 1.6, 0.12, 0.7, -0.55]), bonegate: lot(1, 1.85, 'bone-gate', 1.75), claws: lot(1.1, 1.7, 'claws', 1.8), darkspire: lot(0.92, 3, 'dark-spire', 2.1),
  jars: lot(0.52, 1.25, 'jar', 2.2), dolmen: lot(1.05, 1.1, 'dolmen', 1.4), chapel: lot(0.75, 1.85, 'shrine', 1.3, ['roof-tiers', 1.3, 0.91]), jartower: lot(0.6, 1.85, 'turret', 1.8, ['jar', 1.35, 1.08]), shrine: lot(1.08, 2.65, 'shrine', 1.88, ['roof-tiers', 1.88, 1.32]), ziggurat: lot(1.4, 2.2, 'ziggurat', 1.7),
  shell: lot(1.1, 1.05, 'shell', 1.5), feather: lot(0.55, 1.9, 'feather', 2.4), star: lot(0.35, 1.9, 'star-column', 1.55), arcade: lot(1.45, 1.1, 'arches', 1.4), folly: lot(1, 1.95, 'rotunda', 1.55, ['dome', 1.55, 0.97]), heaven: lot(1.5, 3, 'rotunda', 2.35, ['dome', 2.35, 1.47]),
  kiln: lot(1, 1.1, 'kiln', 1.6), bottle: lot(0.7, 1.7, 'bottle-kiln', 1.5), flame: lot(0.7, 1.5, 'tongue', 2), stoke: pond('slag', 1.2, 1, ['tongue', 1.1, 0.12, 0.65, -0.5]), foundry: lot(1, 2.45, 'bottle-kiln', 2.2), volcano: lot(1.4, 1.7, 'volcano', 1.65),
  bigdolmen: lot(1.25, 1.35, 'dolmen', 1.7), strata: lot(1.12, 0.7, 'folds', 1.2), circle: lot(0.98, 1.05, 'menhirs', 1.95), giants: lot(1.45, 1.3, 'giants', 1.65), mountain: lot(1.5, 2.35, 'mountain-hall', 1.85),
};
// What stands about in yards and by the paths: [model, size, how far out, how tall].
export const BITS = { mushrooms: [1.6, 0.35, 0.4], fence: [1.5, 0.62, 0.45], lamp: [1.8, 0.16, 0.9], ore: [0.9, 0.36, 0.4], pots: [1.1, 0.34, 0.6], jar: [1.2, 0.28, 0.7], urn: [1.7, 0.22, 0.55], barrels: [1, 0.35, 0.6], reeds: [1.6, 0.38, 0.8], toadstool: [1.5, 0.4, 0.7], graves: [1, 0.4, 0.3], coilpot: [1, 0.33, 0.55], mound: [0.8, 0.3, 0.6], crystals: [1.6, 0.36, 0.55], stalagmite: [1.6, 0.42, 0.7], blocks: [1.6, 0.36, 0.55], ball: [1.6, 0.25, 0.5], 'gold-heap': [0.8, 0.32, 0.25], spikes: [1.6, 0.42, 0.55], horns: [1, 0.32, 0.6], feather: [1.3, 0.3, 1], 'star-column': [0.9, 0.2, 1.1], tongue: [1.1, 0.36, 0.8],
  // and what is out in the wild
  crag: [1.5, 1.15, 1.75], needles: [1.2, 0.75, 1.65], boulders: [1.2, 0.8, 0.65], scree: [1.1, 0.4, 0.18], knoll: [1.5, 1.35, 0.8], tree: [1.9, 0.75, 1.8], fir: [1.8, 0.6, 1.95], bush: [1.4, 0.45, 0.45], flowers: [1.3, 0.38, 0.3], tent: [1.7, 0.78, 1.75], 'fallen-column': [1.5, 1.05, 0.8], cloud: [1.6, 1.15, 0.85], puff: [1.5, 0.52, 0.5], lava: [1.2, 1.05, 0.18], cave: [1.7, 1.45, 1.8], track: [1.5, 0.42, 0.12], 'track-cart': [1.5, 0.5, 0.72] };
export const sizeOf = (model, k = 1) => (BITS[model]?.[0] ?? 1) * k;
// How far out a step of a path goes, or a thing: [x, z, turn, which thing, how much bigger or smaller than most].
export const wide = ([, , , m, k = 1]) => (m ? BITS[m][1] * k : 0.25);
// What the land is like where nobody lives, the big things first. Each stretch of it has mostly two of these. rails: there are caves in it, with tracks from one to the next.
export const WILD = {
  cellar: ['crag', 'fallen-column', 'boulders', 'needles', 'barrels', 'scree'], garden: ['knoll', 'tree', 'fir', 'tree', 'boulders', 'bush', 'flowers'], crypt: ['fallen-column', 'needles', 'crag', 'graves', 'boulders', 'scree'],
  warren: ['knoll', 'crag', 'boulders', 'coilpot', 'mound', 'scree'], deep: ['crag', 'needles', 'stalagmite', 'crystals', 'boulders', 'scree'], mines: ['crag', 'knoll', 'needles', 'boulders', 'ore', 'mushrooms', 'scree'],
  sokoban: ['knoll', 'boulders', 'blocks', 'ball', 'scree'], ludios: ['knoll', 'tent', 'fir', 'boulders', 'tent', 'bush', 'scree'], gehennom: ['crag', 'lava', 'needles', 'spikes', 'boulders', 'scree'],
  quest: ['knoll', 'tree', 'boulders', 'fir', 'bush', 'jar', 'flowers'], 'Astral Plane': ['cloud', 'puff', 'star-column', 'cloud', 'feather'], Fire: ['lava', 'crag', 'needles', 'tongue', 'boulders', 'scree'], Earth: ['crag', 'knoll', 'needles', 'boulders', 'ore', 'scree'],
}, RAILS = new Set(['mines']), LEFT = new Set(['barrels', 'jar', 'ore', 'graves', 'coilpot', 'mushrooms', 'feather', 'star-column', 'blocks', 'ball']);      // LEFT: what somebody has left lying out there, and is not found everywhere
// Whose world it is in each part of the dungeon. homes: what most of them live in, more: what a village needs besides, great: what it is proud of, wonder: what makes it a city, bits: what is left lying about.
export const WORLDS = {
  cellar: { homes: ['vault', 'barrels', 'stairs'], more: ['cistern', 'market', 'pillar', 'well', 'ruin'], great: ['stairtower', 'vault'], wonder: 'brewhouse', bits: ['barrels', 'jar', 'lamp', 'urn'] },
  garden: { homes: ['toadhouse', 'toadhut', 'toadstool'], more: ['lilypond', 'pillar', 'pots', 'well'], great: ['toadhall'], wonder: 'greattree', bits: ['mushrooms', 'fence', 'toadstool', 'reeds', 'pots'] },
  crypt: { homes: ['graves', 'tomb', 'graves'], more: ['obelisk', 'mirror', 'urntower', 'pillar'], great: ['temple'], wonder: 'mausoleum', bits: ['urn', 'graves', 'lamp'] },
  warren: { homes: ['mound', 'coilpot', 'hill'], more: ['comb', 'pillar', 'mound'], great: ['spires'], wonder: 'hive', bits: ['coilpot', 'mound', 'jar'] },
  deep: { homes: ['dripstone', 'crystals', 'columns'], more: ['spring', 'basalt', 'pillar'], great: ['grotto'], wonder: 'cathedral', bits: ['crystals', 'stalagmite'] },
  mines: { homes: ['hut-red', 'hut-yellow', 'house-blue', 'hut-blue', 'house-red', 'house-green', 'house-yellow'], more: ['well', 'mine', 'market', 'pillar', 'gate'], great: ['hall'], wonder: 'clocktower', bits: ['mushrooms', 'fence', 'lamp', 'ore', 'pots'] },
  sokoban: { homes: ['blocks', 'stack', 'ball'], more: ['maze', 'pillar', 'burr'], great: ['puzzle'], wonder: 'warehouse', bits: ['ball', 'blocks'] },
  ludios: { homes: ['watch', 'stairs', 'wall'], more: ['gate', 'gold', 'pillar', 'well'], great: ['keep'], wonder: 'citadel', bits: ['lamp', 'gold-heap', 'ball', 'barrels'] },
  gehennom: { homes: ['spikes', 'altar', 'bones'], more: ['slag', 'bonegate', 'pillar'], great: ['claws'], wonder: 'darkspire', bits: ['spikes', 'horns'] },
  quest: { homes: ['chapel', 'jars', 'jartower'], more: ['dolmen', 'well', 'pillar', 'gate'], great: ['shrine'], wonder: 'ziggurat', bits: ['urn', 'jar', 'lamp'] },
  'Astral Plane': { homes: ['shell', 'feather', 'star'], more: ['arcade', 'pillar', 'star'], great: ['folly'], wonder: 'heaven', bits: ['feather', 'urn', 'star-column'] },
  Fire: { homes: ['kiln', 'bottle', 'flame'], more: ['stoke', 'coilpot', 'pillar'], great: ['foundry'], wonder: 'volcano', bits: ['tongue', 'coilpot', 'jar'] },
  Earth: { homes: ['bigdolmen', 'ore', 'columns'], more: ['circle', 'strata', 'pillar'], great: ['giants'], wonder: 'mountain', bits: ['ore', 'stalagmite'] },
};
const SNUG = 6;      // how much sooner wild land comes up where it is shut in all round

const partsOf = (w, kind, style) => (w.base === PILLAR ? [{ model: `pillar-${kind}-${style}-1`, big: w.big, y: LIFT * w.big, x: 0, z: 0, turn: 0 }] : w.parts.map(([model, big, y, x = 0, z = 0, turn = 0]) => ({ model, big, y, x, z, turn }))), baseOf = (w, kind, style) => (w.base === PILLAR ? `pillar-${kind}-${style}-0` : w.base);
// All that might be asked for, what is wanted first at the front, so that it can be checked, and made before it is wanted.
export function modelsOf(theme, style) { const world = WORLDS[theme.kind], out = new Set(); if (!world) return []; const add = (n) => { out.add(baseOf(LOTS[n], theme.kind, style)); for (const p of partsOf(LOTS[n], theme.kind, style)) out.add(p.model); }; world.homes.slice(0, 2).forEach(add); out.add('cobbles'); for (const b of world.bits) out.add(b); for (const b of new Set(WILD[theme.kind])) out.add(b); if (RAILS.has(theme.kind)) for (const b of ['cave', 'track', 'track-cart']) out.add(b); [...world.homes, ...world.more, ...world.great, world.wonder].forEach(add); return [...out]; }
// A building in full, from what is kept of it: { id, name, x, z, turn, n, yard }. n: how many parts are on, and -1 until the base is down. yard: whether its path and what stands round it have been seen to.
export const workOf = (kept, theme, game = 0) => { const w = LOTS[kept.name], style = styleOf(theme, game); return w ? { ...kept, r: w.r, tall: w.tall, big: w.big, base: baseOf(w, theme.kind, style), parts: partsOf(w, theme.kind, style) } : null; };

// What of the level there is to keep clear of, from the squares as the player knows them: at(x, y) is as terrain.js keeps it. What counts as a wall is what a link says is one (game/atlas.js), so that both
// ends build the same.
export function found(at) {
  const floors = [], walls = []; for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { const c = at(x, y); if (!c) continue; if (blank(c.terrain)) { if (c.stood || c.thing) floors.push([x, y]); } else (kindOf(c.terrain.sym) === 'wall' ? walls : floors).push([x, y]); }
  return { floors, walls };
}
const RIM = 1.2, WALL = 0.75, SLOPE = 1.05, STEEP = 1.02, WILDER = [1, 0.55, 0.95], TRIM = [0.3, 0.3, 0.95];      // how far a piece keeps from a floor, from a wall, and from a wall whose near side the clay climbs up from, how steeply the camera looks down, at the least, and the first three for what is wild, which may come closer, and for what is on clay that is trimmed, where there is no raw rim to keep clear of
// Whether there is room for something so big at x, z. wild: whether it is a wild thing, or 'trim'.
export function clear(x, z, r, tall, { floors, walls }, wild = false) {
  const [rim, wall, slope] = wild === 'trim' ? TRIM : wild ? WILDER : [RIM, WALL, SLOPE]; if (Math.min(x - EDGE.x0, EDGE.x1 - x, z - EDGE.z0, EDGE.z1 - z) < r + (wild ? 0.3 : 0.5)) return false;
  for (const [i, j] of walls) if (Math.hypot(Math.max(0, Math.abs(i - x) - 0.5), Math.max(0, Math.abs(j - z) - 0.5)) < r + (j < z ? slope : wall)) return false;
  for (const [i, j] of floors) {
    const dx = Math.max(0, Math.abs(i - x) - 0.5), dz = Math.abs(j - z) - 0.5; if (Math.hypot(dx, Math.max(0, dz)) < r + rim) return false;
    if (j < z && dz < (TOP + tall) / STEEP && dx < r + 0.2 + 0.25 * dz) return false;      // it would hide that floor from the camera
  }
  return true;
}

// ---- The lie of the land, on a grid of half squares: all that depends only on what has been found, so it is worked out once for each time something is.
const GRID = 0.5, GX = 168, GZ = 50, X0 = -2, Z0 = -1.6, FARTHEST = 4, xOf = (k) => X0 + (k % GX) * GRID, zOf = (k) => Z0 + Math.floor(k / GX) * GRID;
const over = (x, z, r, f) => { for (let j = Math.max(0, Math.ceil((z - r - Z0) / GRID)); j <= Math.min(GZ - 1, Math.floor((z + r - Z0) / GRID)); j++) for (let i = Math.max(0, Math.ceil((x - r - X0) / GRID)); i <= Math.min(GX - 1, Math.floor((x + r - X0) / GRID)); i++) f(j * GX + i, X0 + i * GRID - x, Z0 + j * GRID - z); };
// known: what to keep clear of, which is what has been found (real) and wherever something may still be hidden (unseen.js, and held: the same on the grid).
// room: how big a thing there is room for at each spot, dug: the same if nothing were hidden any more, and wild: the same for what grows wild. near: how far it is from there to anything that has been found. snug: how far a spot is shut in by that. cuts: the clay to be trimmed. shut(x, z): whether the clay there has been gone all round, however wide it is, and hides nothing.
export function survey(at, done = false) {
  const real = found(at), { floors, walls, snug, open } = done ? { floors: [], walls: [], snug: null, open: false } : unseen(at), known = { floors: [...real.floors, ...floors], walls: [...real.walls, ...walls] }, room = new Float32Array(GX * GZ), dug = new Float32Array(GX * GZ), wild = new Float32Array(GX * GZ), near = new Float32Array(GX * GZ).fill(99), box = (dx, dz) => Math.hypot(Math.max(0, Math.abs(dx) - 0.5), Math.max(0, Math.abs(dz) - 0.5));
  for (let k = 0; k < room.length; k++) room[k] = Math.min(FARTHEST, xOf(k) - EDGE.x0 - 0.5, EDGE.x1 - xOf(k) - 0.5, zOf(k) - EDGE.z0 - 0.5, EDGE.z1 - zOf(k) - 0.5); for (let k = 0; k < room.length; k++) { wild[k] = room[k] + 0.2; dug[k] = room[k]; }
  for (const [x, y] of real.floors) over(x, y, 3.8, (k, dx, dz) => { dug[k] = Math.min(dug[k], box(dx, dz) - RIM); }); for (const [x, y] of real.walls) over(x, y, 3.8, (k, dx, dz) => { dug[k] = Math.min(dug[k], box(dx, dz) - (dz > 0 ? SLOPE : WALL)); });
  for (const [x, y] of known.floors) over(x, y, 3.8, (k, dx, dz) => { const d = box(dx, dz); room[k] = Math.min(room[k], d - RIM); wild[k] = Math.min(wild[k], d - WILDER[0]); }); for (const [x, y] of known.walls) over(x, y, 3.8, (k, dx, dz) => { const d = box(dx, dz); room[k] = Math.min(room[k], d - (dz > 0 ? SLOPE : WALL)); wild[k] = Math.min(wild[k], d - WILDER[dz > 0 ? 2 : 1]); }); for (const list of [real.floors, real.walls]) for (const [x, y] of list) over(x, y, 3.8, (k, dx, dz) => { near[k] = Math.min(near[k], Math.hypot(dx, dz)); });
  const held = new Uint8Array(GX * GZ); for (const list of [floors, walls]) for (const [x, y] of list) over(x, y, 0.5, (k) => { held[k] = 1; });
  for (const [from, to, by] of [[0, GX * GZ, 1], [GX * GZ - 1, -1, -1]]) for (let k = from; k !== to; k += by) { const i = k % GX, a = i - by >= 0 && i - by < GX ? near[k - by] + GRID : 99, b = near[k - by * GX] ?? 99; near[k] = Math.min(near[k], a, b + GRID, i - by >= 0 && i - by < GX ? (near[k - by * GX - by] ?? 99) + GRID * 1.41 : 99, i + by >= 0 && i + by < GX ? (near[k - by * GX + by] ?? 99) + GRID * 1.41 : 99); }
  return { known, real, room, dug, wild, near, held, open, ...cutsOf(at, near, [...floors, ...walls]), snug: (x, z) => (snug ? snug[Math.max(0, Math.min(ROWS - 1, Math.round(z))) * COLS + Math.max(0, Math.min(COLS - 1, Math.round(x)))] : 0), floors: real.floors.length };
}

// ---- The clay that is left between what has been found: whole, narrow, shut in all round, and with nothing in it or beside it that may still be hidden. In pieces for one visit each, those that are small whole and the rest by stretches:
// [{ id, x, z, list: its squares }].
const THIN = 3, BESIDE = 2, SHUT = 0.7, WHOLE = 30, SLIVER = 3;      // how far from what was found clay is too wide to be left over, how near to such clay it is part of it, how far it has to be shut in, and how many squares of it are done at one go, however they lie, and how many it takes to be worth coming for
function cutsOf(at, near, doubt) {
  const solid = new Uint8Array(COLS * ROWS), out = new Uint8Array(COLS * ROWS), mine = new Uint8Array(COLS * ROWS), cuts = [], round = (x, y, n, f) => { for (let j = Math.max(0, y - n); j <= Math.min(ROWS - 1, y + n); j++) for (let i = Math.max(1, x - n); i <= Math.min(COLS - 1, x + n); i++) f(j * COLS + i); };
  for (let y = 0; y < ROWS; y++) for (let x = 1; x < COLS; x++) { const c = at(x, y); if (c && (c.stood || c.thing || !blank(c.terrain))) solid[y * COLS + x] = 1; else if (near[Math.round((y - Z0) / GRID) * GX + Math.round((x - X0) / GRID)] > THIN) round(x, y, BESIDE, (q) => { out[q] = 1; }); }
  const open = new Uint8Array(COLS * ROWS); for (const [x, y] of doubt) round(x, y, 1, (q) => { open[q] = 1; }); const snug = snugOf((q) => solid[q]); for (let q = 0; q < mine.length; q++) mine[q] = q % COLS && !solid[q] && !out[q] && snug[q] >= SHUT ? 1 : 0;
  const cell = (q) => keyOf(...cellOf(q % COLS, Math.floor(q / COLS))), flood = (q, of, same) => { const list = [q]; of[q] = 0; for (const p of list) for (const [n, ok] of [[p - 1, p % COLS > 1], [p + 1, p % COLS < COLS - 1], [p - COLS, true], [p + COLS, true]]) if (ok && of[n] && same(n)) { of[n] = 0; list.push(n); } return list.sort((a, b) => a - b); }, add = (list) => { if (list.length >= SLIVER && !list.some((p) => open[p])) cuts.push({ id: list[0], ...centreOf(list), list }); };
  for (let q = 0; q < mine.length; q++) if (mine[q]) { const all = flood(q, mine, () => true); if (all.length <= WHOLE) { add(all); continue; } const left = new Uint8Array(mine.length); for (const p of all) left[p] = 1; for (const p of all) if (left[p]) add(flood(p, left, (n) => cell(n) === cell(p))); }
  // What has been gone all round: clay that does not go on to the edge of the slab.
  const shut = new Uint8Array(COLS * ROWS), rest = solid.map((v, q) => (q % COLS && !v ? 1 : 0)); for (let q = 0; q < rest.length; q++) if (rest[q]) { const all = flood(q, rest, () => true); if (!all.some((p) => open[p] || p % COLS <= 1 || p % COLS >= COLS - 1 || p < COLS || p >= COLS * (ROWS - 1))) for (const p of all) shut[p] = 1; }
  return { cuts, shut: (x, z) => { const i = Math.round(x), j = Math.round(z); return i > 0 && i < COLS && j >= 0 && j < ROWS && shut[j * COLS + i] === 1; } };
}
// The square of a piece of clay that is nearest to the middle of it.
export function centreOf(list) { const X = list.reduce((n, q) => n + (q % COLS), 0) / list.length, Z = list.reduce((n, q) => n + Math.floor(q / COLS), 0) / list.length, far = (q) => Math.hypot(q % COLS - X, Math.floor(q / COLS) - Z), q = list.reduce((a, b) => (far(b) < far(a) ? b : a)); return { x: q % COLS, z: Math.floor(q / COLS) }; }

// ---- How much work it is, to know how many hands are wanted. A part is one, and joining something to the slab two.
const BASE = 2, costOf = (w) => BASE + w.parts.length;
// A stretch of wild land, or of rails, is kept like a path that goes from nobody to nobody. It costs nothing: how far it reaches is what has to be earned. Rails stay when a town wants to grow, and the rest makes way.
export const isWild = (r) => r.b === null, soft = (r) => isWild(r) && r.a !== 'rails', reaches = (floors) => (floors ? 3 + floors * 0.06 : 0);
// What is still to be done for the towns.
export function owing(world, land, theme, game = 0, paid = land.floors) { let n = 0; if (!WORLDS[theme.kind] || theme.slab === false) return 0; const { sure } = planOf(land, theme, game, paid), plots = [...world.plots.values()]; for (const c of sure) if (c.need <= paid && !plots.some((p) => Math.hypot(p.x - c.x, p.z - c.z) < LOTS[p.name].r + LOTS[c.name].r)) n += costOf(workOf(c, theme, game)); for (const p of plots) n += workOf(p, theme, game).parts.length - Math.max(0, p.n) + (p.yard ? 0 : 1); return n; }
export const emptyWorld = () => ({ plots: new Map(), roads: new Map(), next: 1 });

// ---- Paths. They go over whole clay only, well clear of what is dug, and round whatever stands there.
const PACE = 0.52, FAR = 14;
export const isTrim = (r) => r.a === 'trim', roadClear = (x, z, known) => clear(x, z, 0.15, 0.05, known);
// Whether a step of a path, or a wild thing, may stay where it is. at: the squares as the player knows them, for what is on trimmed clay: if there is a way on after all, its raw rim must be free.
export const stepClear = (r, s, known, at = null) => (isWild(r) ? clear(s[0], s[1], wide(s) - 0.02, BITS[s[3]][2] * (s[4] ?? 1), known, isTrim(r) ? 'trim' : true) && !(at && isTrim(r) && onRaw(s, at)) : roadClear(s[0], s[1], known));
function onRaw(s, at) { const [x, z] = s, r = wide(s); for (let j = Math.round(z - r); j <= Math.round(z + r); j++) for (let i = Math.round(x - r); i <= Math.round(x + r); i++) if (rawAt(i, j, at) && Math.hypot(Math.max(0, Math.abs(i - x) - 0.5), Math.max(0, Math.abs(j - z) - 0.5)) < r) return true; return false; }
// What of a stretch of wild land is in the way of these: [[x, z, how far out it goes]]
export const inTheWay = (r, spots) => r.steps.flatMap((s, i) => (spots.some(([x, z, d]) => Math.hypot(x - s[0], z - s[1]) < d + wide(s) - 0.08) ? [i] : [])), spotsOf = (task) => (task.kind === 'plot' ? [[task.plot.x, task.plot.z, LOTS[task.plot.name].r + 0.15]] : task.road.steps.map((t) => [t[0], t[1], wide(t) + 0.05]));
const stepsOf = (world, not = new Set()) => [...world.roads.values()].flatMap((r) => (not.has(r.id) || soft(r) ? [] : r.steps));
function groundOf({ room }, world, kept = []) { const no = new Uint8Array(GX * GZ); for (let k = 0; k < no.length; k++) no[k] = room[k] < 0.3 ? 1 : 0; for (const p of [...world.plots.values(), ...kept]) { const r = LOTS[p.name].r + 0.28; over(p.x, p.z, r, (k, dx, dz) => { if (Math.hypot(dx, dz) < r) no[k] = 1; }); } for (const r of world.roads.values()) if (!soft(r)) for (const t of r.steps) if (t[3]) { const [x, z] = t, b = wide(t) + 0.2; over(x, z, b, (k, dx, dz) => { if (Math.hypot(dx, dz) < b) no[k] = 1; }); } return no; }
// The free spots of the grid just outside a building, by its door if that can be reached.
const doorsOf = (no, { x, z, name }) => { const r = LOTS[name].r, all = [], front = []; over(x, z, r + 0.85, (k, dx, dz) => { const d = Math.hypot(dx, dz); if (no[k] || d < r + 0.27 || d > r + 0.85) return; all.push(k); if (dz > 0 && Math.abs(dx) < 0.45) front.push(k); }); return front.length ? front : all; };
// How far it is from any of these buildings, and from any step of these paths, to everywhere, and by which way.
function reach(no, plots, roads) {
  const cost = new Float32Array(GX * GZ).fill(Infinity), from = new Int32Array(GX * GZ).fill(-1), start = new Array(GX * GZ), lanes = Array.from({ length: FAR * 10 + 8 }, () => []), seed = (k, s) => { if (cost[k] > 0) { cost[k] = 0; start[k] = s; lanes[0].push(k); } };
  for (const r of roads) for (const [x, z, , m] of r.steps) if (!m) seed(Math.round((z - Z0) / GRID) * GX + Math.round((x - X0) / GRID), { id: `r${r.id}`, x, z, r: 0.3 }); for (const p of plots) for (const k of doorsOf(no, p)) seed(k, { id: p.id, x: p.x, z: p.z, r: LOTS[p.name].r + 0.12 });
  for (let c = 0; c < FAR * 10; c++) for (let q = 0; q < lanes[c].length; q++) { const k = lanes[c][q]; if (Math.round(cost[k] * 10) !== c) continue; const x = k % GX, z = Math.floor(k / GX); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const a = x + i, b = z + j, n = b * GX + a; if ((!i && !j) || a < 0 || b < 0 || a >= GX || b >= GZ || no[n]) continue; const d = Math.round((cost[k] + GRID * (i && j ? 1.4 : 1)) * 10) / 10; if (d < cost[n] - 1e-4) { cost[n] = d; from[n] = k; start[n] = start[k]; lanes[Math.round(d * 10)]?.push(n); } } }
  return { cost, from, start };
}
const cheapest = (way, no, plot) => { let best = -1; for (const k of doorsOf(no, plot)) if (way.cost[k] < FAR && (best < 0 || way.cost[k] < way.cost[best])) best = k; return best; };
// The steps of the path that ends at spot k by building b: a foot's length apart, and rounded at the corners.
function pathTo(way, k, b, known, things) {
  const pts = [], a = way.start[k], rim = (p, r, [x, z]) => { const d = Math.hypot(x - p.x, z - p.z) || 1; return [p.x + ((x - p.x) / d) * r, p.z + ((z - p.z) / d) * r]; }; for (let n = k; n >= 0; n = way.from[n]) pts.unshift([xOf(n), zOf(n)]); let line = [rim(a, a.r, pts.length > 1 ? pts[1] : pts[0]), ...pts.slice(a.r < 0.31 ? 1 : 0), rim(b, LOTS[b.name].r + 0.12, pts.at(-1))];
  for (let i = 0; i < 2; i++) line = line.map((p, n) => (n && n < line.length - 1 ? [0, 1].map((c) => (line[n - 1][c] + 2 * p[c] + line[n + 1][c]) / 4) : p));
  let long = 0; for (let n = 1; n < line.length; n++) long += Math.hypot(line[n][0] - line[n - 1][0], line[n][1] - line[n - 1][1]); const count = Math.max(1, Math.round((long - 0.4) / PACE)), pace = Math.max(0.3, (long - 0.4) / count), steps = along(line, pace, 0.2);
  for (const q of steps) for (const t of things) { if (!t[3]) continue; const need = wide(t) + 0.21, d = Math.hypot(q[0] - t[0], q[1] - t[1]); if (d < need) { const u = d > 1e-3 ? [(q[0] - t[0]) / d, (q[1] - t[1]) / d] : [1, 0]; q[0] = t[0] + u[0] * need; q[1] = t[1] + u[1] * need; } }      // where a corner was cut too close to something, the step goes beside it
  return steps.every(([x, z]) => roadClear(x, z, known)) ? steps : null;
}
// What stands about in the yard of building p: a few things, close by it, and never before its door.
function yardOf(p, world, steps, known, bits, s, kept = []) {
  const out = [], { r } = LOTS[p.name], all = [...world.plots.values(), ...kept], me = Math.round(p.x * 8) + 700 * Math.round(p.z * 8), want = 1 + Math.floor(hash(me, 31, s) * 3.4); for (let i = 0, t = 0; i < want && t < 14; t++) {
    const model = bits[Math.floor(hash(me * 7 + i, 32, s) * bits.length)], [, b, h] = BITS[model], a = hash(me * 13 + t, 33, s) * 6.283, d = r + b + 0.16 + 0.5 * hash(me + t, 34, s), x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d; if (Math.abs(a - 1.571) < 0.55) continue;
    if (!clear(x, z, b, h, known) || all.some((o) => o !== p && Math.hypot(o.x - x, o.z - z) < LOTS[o.name].r + b + 0.14) || [...steps, ...out].some((t) => Math.hypot(t[0] - x, t[1] - z) < b + wide(t) + (t[3] ? 0.05 : 0.07))) continue; out.push([x, z, model === 'fence' ? Math.atan2(-Math.cos(a), -Math.sin(a)) : (hash(me + t, 35, s) - 0.5) * 1.2, model]); i++;
  } return out;
}
const run = (world, a, b, steps, plots = world.plots) => ({ id: world.next, a, b, ends: [a, b].flatMap((id) => { const p = plots.get(id); return p ? [[id, p.x, p.z]] : []; }), steps: steps.map(([x, z, t, m, k]) => [+x.toFixed(2), +z.toFixed(2), +t.toFixed(2) + 0, ...(m ? [m] : []), ...(k ? [+k.toFixed(2)] : [])]) });
// Which buildings hang together by paths: lists of them, the oldest first.
export function towns({ plots, roads }) { const of = new Map(), root = (id) => { while (of.get(id) !== id) id = of.get(id); return id; }; for (const id of plots.keys()) of.set(id, id); for (const r of roads.values()) of.set(`r${r.id}`, `r${r.id}`); for (const r of roads.values()) for (const end of [r.a, r.b]) if (of.has(end)) of.set(root(end), root(`r${r.id}`)); const out = new Map(); for (const [id, p] of plots) { const k = root(id); if (!out.has(k)) out.set(k, []); out.get(k).push(p); } return [...out.values()].sort((a, b) => a[0].id - b[0].id); }

// ---- Where the towns are. One of the towns is the city, and the ground for its wonder is kept free from the start. Every place on a level has the building that belongs there, and how much has to be found before it is worth settling, from the game's own number, and
// that is so before anybody has been there. So it does not matter in which order a level was explored: what is built is the same, and whoever knows the game's number and
// what was found of a level can build it again (sculpture/world.js does, from a link). A place is settled when there is room, and nobody has settled too close by who belongs there sooner. While it is not
// known yet whether one of those will have room, whoever would be in its way waits.
const LANE = 0.62, APART = 7, STRIDE = 2, sites = new Map();      // LANE: how much clay there is between two buildings, so that a path fits. APART: how far off the next building of a sort is, if it is not a home. STRIDE: how many spots of the grid there are to a place
export function sitesOf(theme, game = 0) {
  const s = theme.seed + (game % 997) * 0.37, key = `${theme.kind} ${s}`, own = WORLDS[theme.kind]; let all = sites.get(key); if (all) return all; if (sites.size > 120) sites.clear(); all = [];
  const hearts = Array.from({ length: 5 }, (_, i) => ({ x: (i + 0.5 + 0.7 * (hash(i, 101, s) - 0.5)) * 16, z: 2.5 + hash(i, 102, s) * 16, big: 0.75 + 0.6 * hash(i, 103, s) })), city = hearts[Math.floor(hash(6, 104, s) * hearts.length)]; city.big = 1.4;
  for (let b = 1; b < GZ; b += STRIDE) for (let a = 1; a < GX; a += STRIDE) {
    const k = b * GX + a, x = +(xOf(k) + (hash(k, 51, s) - 0.5) * 0.8).toFixed(3), z = +(zOf(k) + (hash(k, 52, s) - 0.5) * 0.8).toFixed(3), d = Math.min(...hearts.map((h) => Math.hypot(h.x - x, (h.z - z) * 1.2) / h.big)) * (0.55 + 0.8 * hash(k, 53, s)), far = hash(k, 54, s) < 0.035, sort = hash(k, 55, s), which = (list) => list[Math.floor(hash(k, 56, s) * list.length)];
    const name = sort > 0.83 ? which(own.great) : sort > 0.6 ? which(own.more) : which(own.homes), need = (far ? 25 + 320 * hash(k, 57, s) : 0.8 * d ** 3.3) + (own.homes.includes(name) ? 0 : own.great.includes(name) ? 45 : 14);
    const turn = +((hash(k, 75, s) - 0.5) * 0.7).toFixed(3), off = Math.hypot(city.x - x, (city.z - z) * 1.2); all.push({ x, z, name, need, turn, rank: need }); if (off < 9) all.push({ x, z, name: own.wonder, need: 130 + 6 * off, turn, rank: off - 1000 });
  }
  all.sort((p, q) => p.rank - q.rank); sites.set(key, all); return all;
}
const AHEAD = 90, planned = new WeakMap();      // how much further than has been found the paths look, so that they leave room for what is coming
// The places of a level: { sure: those that can be built on, maybe: those that nobody can tell yet }, the soonest first, each no matter whether it is built on already.
export function planOf(land, theme, game = 0, paid = land.floors) {
  const key = `${theme.kind} ${theme.seed} ${game} ${paid}`, had = planned.get(land); if (had?.key === key) return had; const own = WORLDS[theme.kind], sure = [], maybe = []; let one = false; if (paid) for (const c of sitesOf(theme, game)) {
    if (c.rank > paid + AHEAD) break; const wonder = c.name === own.wonder; if (wonder && one) continue; const w = LOTS[c.name], k = Math.round((c.z - Z0) / GRID) * GX + Math.round((c.x - X0) / GRID), high = w.tall + Math.max(0, rise(c.x, c.z, theme)); if (land.dug[k] < w.r - 0.45 || !clear(c.x, c.z, w.r, high, land.real)) continue;
    const home = own.homes.includes(c.name), by = (o) => { const d = Math.hypot(o.x - c.x, o.z - c.z); return d < LOTS[o.name].r + w.r + LANE || (!home && o.name === c.name && d < APART); }; if (sure.some(by)) continue;
    if (land.near[k] <= w.r + NEAR && !maybe.some(by) && clear(c.x, c.z, w.r, high, land.known)) sure.push(c); else maybe.push(c); one ||= wonder;
  } const out = { key, sure, maybe }; planned.set(land, out); return out;
}

// ---- What to do next: { kind: 'grow', id } for a building that lacks something, { kind: 'road', road }, { kind: 'plot', plot }, or null when there is nothing.
// busy: buildings somebody is at. avoid: [{ x, z, r }] more that is in the way. like(x, z): how glad the player would be to see it there. quiet(x, z): whether nothing was found near there just now. settled: whether nothing was found anywhere for a while, so that the towns are as big as they get for now. done: whether the game is over, and all of it is to be filled. tame: leave the wild land alone. only: nothing but clay to be trimmed that is in the picture. paid: how many floors there are to pay for it. may(x, z, r, two, trim): whether hands may go there at all, two: both of them at once, and trim: whether it is to trim clay, which has floors all round it.
export function nextTask(world, land, theme, game = 0, { busy = new Set(), avoid = [], like = () => 0, quiet = () => true, may = () => true, settled = false, done = false, tame = false, only = false, paid = land.floors } = {}) {
  const own = WORLDS[theme.kind], { known } = land; if (!own || theme.slab === false || !land.floors) return null; const plots = [...world.plots.values()], s = theme.seed + (game % 997) * 0.37, up = plots.filter((p) => p.n >= 0);
  const trim = (least) => trimTask(world, land, theme, game, { avoid, like, may, paid, least }), first = tame ? null : trim(GLAD); if (first || only) return first;      // what is left over, and in the picture
  for (const p of up) if (!busy.has(p.id) && p.n < workOf(p, theme, game).parts.length && may(p.x, p.z, LOTS[p.name].r, true)) return { kind: 'grow', id: p.id };
  // From the door of each to the nearest path or the next door, and what belongs round it. And if a path was lost, whatever that has cut off is joined on again.
  const plan = planOf(land, theme, game, paid), kept = [...plan.sure, ...plan.maybe].filter((c) => !plots.some((p) => Math.hypot(p.x - c.x, p.z - c.z) < LOTS[p.name].r + LOTS[c.name].r + 2 * SEAM)), no = groundOf(land, world, kept), needs = new Map(plan.sure.map((c) => [`${c.x},${c.z}`, c.need])), soon = (p) => needs.get(`${p.x},${p.z}`) ?? p.id / 1e4, free = (steps) => !steps.length || may(...steps[0], 0.3); for (const p of up) if (!p.yard && !busy.has(p.id)) {
    const mine = soon(p), others = up.filter((o) => soon(o) < mine); if (!settled && plan.sure.some((c) => c.need < mine && c.need <= paid && !plots.some((o) => o.x === c.x && o.z === c.z) && Math.hypot(c.x - p.x, c.z - p.z) < (others.length ? 6 : 9))) continue;      // whoever belongs there sooner is going to be there in a moment, and that is where the path goes
    const way = reach(no, others, world.roads.values()), k = cheapest(way, no, p), path = k >= 0 && pathTo(way, k, p, known, stepsOf(world)) || [], steps = [...path, ...yardOf(p, world, [...stepsOf(world), ...path], known, own.bits, s, kept)]; if (free(steps)) return { kind: 'road', road: run(world, path.length ? way.start[k].id : null, p.id, steps, world.plots), yard: p.id };
  }
  const groups = towns(world); if (groups.length > 1) for (const group of groups.slice(1)) {
    const mine = group.filter((p) => p.n >= 0 && p.yard); if (!mine.length) continue; const ids = new Set(group.map((p) => p.id)), way = reach(no, mine, []); let k = -1, to = null; for (const p of up) if (!ids.has(p.id)) { const n = cheapest(way, no, p); if (n >= 0 && (k < 0 || way.cost[n] < way.cost[k])) { k = n; to = p; } }
    const path = to && pathTo(way, k, to, known, stepsOf(world)); if (path?.length && free(path)) return { kind: 'road', road: run(world, way.start[k].id, to.id, path, world.plots) };
  }
  // The next building: of those that belong here by now, the one the player would be gladdest to see. What was built already stays, whatever the plan says.
  const steps = stepsOf(world), field = gaps(plots, steps); let best = null, least = Infinity; for (const c of plan.sure) {
    if (c.need > paid) continue; const w = LOTS[c.name]; if (plots.some((p) => Math.hypot(p.x - c.x, p.z - c.z) < LOTS[p.name].r + w.r + 2 * SEAM || (p.name === own.wonder && c.name === own.wonder)) || !quiet(c.x, c.z) || !may(c.x, c.z, w.r, true)) continue;
    const k = Math.round((c.z - Z0) / GRID) * GX + Math.round((c.x - X0) / GRID), cost = c.need / 12 - like(c.x, c.z); if (cost >= least || field.paths[k] < w.r - 0.4 || steps.some((t) => Math.hypot(t[0] - c.x, t[1] - c.z) < w.r + wide(t) + 0.05) || avoid.some((a) => Math.hypot(a.x - c.x, a.z - c.z) < a.r + w.r + 2 * SEAM)) continue; best = c; least = cost;
  }
  if (best) return { kind: 'plot', plot: { id: world.next, name: best.name, x: best.x, z: best.z, turn: best.turn, n: -1, yard: false } };
  return tame ? null : railTask(world, land, theme, s, { avoid, quiet, may, settled, done }) || trim(-Infinity) || wildTask(world, land, theme, s, { avoid, like, quiet, may, settled, done });
}
// ---- What is left over between what was found is trimmed, a piece at a time.
const GLAD = 2, TIERS = [0.72, 0.5, 0.36, 0.2], FINER = 4, CLOSE = 0.04, trims = new WeakMap(), pieces = new Map();      // how glad the player has to be to see it there for it to come first, how big things are, the big ones first, how many spots there are to a square each way, and how close together they stand. pieces: what was worked out for a piece of clay stays, as long as all is as it was round it
const dueOf = (world, land, theme, game, paid) => { const plots = [...world.plots.values()]; return planOf(land, theme, game, paid).sure.filter((c) => c.need <= paid && !plots.some((p) => Math.hypot(p.x - c.x, p.z - c.z) < LOTS[p.name].r + LOTS[c.name].r + 2 * SEAM)); };
// What there still is to do at each piece: { cut, raw: whether its ground has to be worked yet, steps: what is to be set down }. What a building stands on, or will in a moment, is left to that.
function* trimming(world, land, theme, game, paid, avoid = []) {
  if (!land.cuts.length) return; const s = theme.seed + (game % 997) * 0.37, roads = [...world.roads.values()], done = new Set(roads.flatMap((r) => r.cut || [])), there = [...roads.flatMap((r) => r.steps.map((t) => [t[0], t[1], wide(t)])), ...[...world.plots.values(), ...dueOf(world, land, theme, game, paid)].map((p) => [p.x, p.z, LOTS[p.name].r + 0.12]), ...avoid.map((a) => [a.x, a.z, a.r + 0.1])], plan = trimPlan(land, theme, s);
  for (const cut of land.cuts) { const raw = cut.list.some((q) => !done.has(q)), steps = plan.get(cut.id).filter((t) => !there.some(([x, z, r]) => Math.hypot(t[0] - x, t[1] - z) < r + wide(t))); if (raw || steps.length) yield { cut, raw, steps }; }
}
export const trimsLeft = (world, land, theme, game = 0, paid = land.floors) => (WORLDS[theme.kind] && theme.slab !== false ? [...trimming(world, land, theme, game, paid)].map(({ cut }) => cut) : []);
function trimTask(world, land, theme, game, { avoid = [], like = () => 0, may = () => true, paid = land.floors, least = -Infinity }) {
  let best = null, most = -Infinity; for (const { cut, raw, steps } of trimming(world, land, theme, game, paid, avoid)) {
    const glad = like(cut.x, cut.z), worth = glad + Math.min(1, cut.list.length / 15); if (glad < least || worth <= most || (raw && !may(cut.x, cut.z, 0.2, false, true) && !cut.list.some((q) => may(q % COLS, Math.floor(q / COLS), 0.2, false, true)))) continue; const now = steps.filter((t) => may(t[0], t[1], wide(t), false, true)); if (!raw && !now.length) continue; best = { ...run(world, 'trim', null, now), ...(raw ? { cut: cut.list } : {}) }; most = worth;
  } return best && { kind: 'road', road: best };
}
// All that belongs on each piece, small enough for where it is and as close to its rim as it can be without hiding a floor. It goes by the place and the game's own number, like all the rest.
function trimPlan(land, theme, s) {
  const key = `${theme.kind} ${s}`, had = trims.get(land); if (had?.key === key) return had.plan; const plan = new Map(), kinds = [...new Set([...WILD[theme.kind], ...WORLDS[theme.kind].bits])], all = [];
  for (const { id, list } of land.cuts) {
    const xs = list.map((q) => q % COLS), zs = list.map((q) => Math.floor(q / COLS)), by = (l) => l.filter(([x, y]) => x > Math.min(...xs) - 4 && x < Math.max(...xs) + 4 && y > Math.min(...zs) - 5 && y < Math.max(...zs) + 4), known = { floors: by(land.known.floors), walls: by(land.known.walls) }, round = by(all), same = `${key}|${list}|${known.floors.join(';')}|${known.walls.join(';')}|${round.join(';')}`, old = pieces.get(same), out = old || [], spots = []; plan.set(id, out); if (old) { all.push(...old); continue; } if (pieces.size > 600) pieces.clear(); pieces.set(same, out);
    for (const q of list) for (let n = 0; n < FINER * FINER; n++) { const k = q * 16 + n; spots.push([hash(k, 111, s), k, +(q % COLS + ((n % FINER) + 0.5) / FINER - 0.5 + (hash(k, 112, s) - 0.5) * 0.1).toFixed(2), +(Math.floor(q / COLS) + (Math.floor(n / FINER) + 0.5) / FINER - 0.5 + (hash(k, 113, s) - 0.5) * 0.1).toFixed(2)]); } for (let i = spots.length; i--;) if (!clear(spots[i][2], spots[i][3], TIERS.at(-1), 0.1, known, 'trim')) spots.splice(i, 1); spots.sort((a, b) => a[0] - b[0]);
    const two = [0, 1].map((i) => WILD[theme.kind][Math.floor(hash(id, 114 + i, s) * WILD[theme.kind].length)]); TIERS.forEach((least, tier) => { for (const [, k, x, z] of spots) {
      if (out.length >= MOST) return; const free = Math.min(...round.map((t) => Math.hypot(t[0] - x, t[1] - z) - wide(t))) - CLOSE; if (free < least) continue; const like = (m) => (two.includes(m) ? 0 : 0.5) + 0.9 * hash(k, kinds.indexOf(m) + 117, s);
      for (const m of kinds.filter((m) => BITS[m][1] * 1.1 >= least && BITS[m][1] * 0.62 <= Math.min(free, TIERS[tier - 1] ?? 9)).sort((a, b) => like(a) - like(b))) { const size = +Math.max(0.62, Math.min(1.1, free / BITS[m][1], (TIERS[tier - 1] ?? 9) / BITS[m][1], 0.75 + 0.4 * hash(k, 116, s))).toFixed(2), r = BITS[m][1] * size; if (r < least || r > free || !clear(x, z, r, BITS[m][2] * size + Math.max(0, rise(x, z, theme)), known, 'trim')) continue; const t = [x, z, (hash(k, 115, s) - 0.5) * (m === 'graves' || m === 'tent' ? 0.8 : 6.28), m, size]; out.push(t); round.push(t); all.push(t); break; }
    } });
  } trims.set(land, { key, plan }); return plan;
}
// ---- The wild land, a stretch at a time.
const CELL = 5, OUTSKIRTS = 3.2, LEAST = 0.38, MOST = 14, TWO = 0.72, DOUBT = 12;      // how wide a stretch is, how much is left free round a town that may still grow, what is too small to put anything in, how many things a pair of hands sets down at one go, how much of a stretch is one of two things, and how much of its ground may be in doubt when it is worked, of 100
// How much room there is at every spot for something wild, and 0 where it is not wanted yet.
export function wildRoom(world, land, { avoid = [], settled = false, done = false } = {}) {
  const plots = [...world.plots.values()], { lots, paths } = gaps(plots, [...world.roads.values()].flatMap((r) => r.steps)), out = new Float32Array(GX * GZ), far = done ? 999 : reaches(land.floors), all = settled || done;
  for (let k = 0; k < out.length; k++) { if (land.near[k] > far || (!all && lots[k] < OUTSKIRTS && land.room[k] > 0.35)) continue; const f = Math.min(land.wild[k], lots[k] - 0.12, paths[k] - 0.02); if (f >= LEAST) out[k] = f; }
  for (const a of avoid) over(a.x, a.z, a.r + 1.6, (k, dx, dz) => { out[k] = Math.max(0, Math.min(out[k], Math.hypot(dx, dz) - a.r - 0.1)); if (out[k] < LEAST) out[k] = 0; }); return out;
}
export const bareOf = (room) => { let n = 0; for (const f of room) if (f) n++; return n; };
const GENTLE = [1.4, 3.2];      // how far from what was found it begins to rise, and over how long a way
const cellOf = (x, z) => [Math.floor((x - X0) / CELL), Math.floor((z - Z0) / CELL)], keyOf = (i, j) => j * 100 + i;
export const middleOf = ([i, j]) => [X0 + (i + 0.5) * CELL, Z0 + (j + 0.5) * CELL], GROUND = { x0: X0, z0: Z0, step: GRID, w: GX, h: GZ, wide: CELL };
// The ground as it is now, on the grid: how high, and how much of it has a texture. roads: those whose stretch has been worked. Under a building it is level.
export function lieOf(world, land, theme, roads = world.roads.values()) {
  const done = new Set(), high = new Float32Array(GX * GZ), worn = new Float32Array(GX * GZ); for (const r of roads) { if (r.at) done.add(keyOf(...r.at)); if (r.cut) for (const q of r.cut) over(q % COLS, Math.floor(q / COLS), 0.5, (k) => { worn[k] = slope((land.near[k] - 0.6) / 0.35); }); } if (!done.size) return { high, worn };
  for (let k = 0; k < high.length; k++) { const x = xOf(k), z = zOf(k), u = (x - X0) / CELL - 0.5, v = (z - Z0) / CELL - 0.5, i = Math.floor(u), j = Math.floor(v), a = slope(u - i), b = slope(v - j), is = (p, q) => (done.has(keyOf(i + p, j + q)) ? 1 : 0), much = (is(0, 0) * (1 - a) + is(1, 0) * a) * (1 - b) + (is(0, 1) * (1 - a) + is(1, 1) * a) * b; if (!much) continue;
    worn[k] = Math.max(worn[k], slope(much * 2) * slope((land.near[k] - 1.1) / 0.9)); high[k] = rise(x, z, theme) * much * slope((land.near[k] - GENTLE[0]) / GENTLE[1]) * slope((Math.min(x - EDGE.x0, EDGE.x1 - x, z - EDGE.z0, EDGE.z1 - z) - 0.5) / 2); }
  // By the nearest one, where there are two.
  const by = new Float32Array(GX * GZ).fill(9), level = new Float32Array(GX * GZ); for (const p of world.plots.values()) { const { r } = LOTS[p.name], c = liftAt(high, p.x, p.z); over(p.x, p.z, r + 1.2, (k, dx, dz) => { const d = Math.hypot(dx, dz) - r; if (d < by[k]) { by[k] = d; level[k] = c; } }); }
  for (let k = 0; k < high.length; k++) if (by[k] < 1.2) high[k] = (level[k] + (high[k] - level[k]) * slope((by[k] - 0.4) / 0.8)) * slope((land.near[k] - 1.4) / 0.4); return { high, worn };
}
// How high the ground is anywhere, from that grid. slab.js has the same in its shader.
export function liftAt(high, x, z) {
  const u = (x - X0) / GRID, v = (z - Z0) / GRID, i = Math.round(u), j = Math.round(v), a = u - i, b = v - j, U = [0.5 * (0.5 - a) ** 2, 0.75 - a * a, 0.5 * (0.5 + a) ** 2], V = [0.5 * (0.5 - b) ** 2, 0.75 - b * b, 0.5 * (0.5 + b) ** 2]; let h = 0;
  for (let q = 0; q < 3; q++) for (let p = 0; p < 3; p++) { const X = i + p - 1, Z = j + q - 1; if (X >= 0 && Z >= 0 && X < GX && Z < GZ) h += U[p] * V[q] * high[Z * GX + X]; } return h;
}
// Where a thing sits that goes out so far: as low as the lowest ground under it, so that nothing shows below it.
export const seatOf = (high, x, z, r) => (r < 0.3 ? liftAt(high, x, z) : Math.min(liftAt(high, x, z), ...[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => liftAt(high, x + a * r * 0.8, z + b * r * 0.8))));
const railsIn = (world) => [...world.roads.values()].filter((r) => r.a === 'rails'), moreRails = (world, land) => world.plots.size >= 3 && railsIn(world).length < Math.min(5, land.floors / 55);
function railTask(world, land, theme, s, { avoid = [], quiet = () => true, may = () => true, settled, done }) { if (!RAILS.has(theme.kind) || !moreRails(world, land)) return null; const steps = railsOf(world, land, wildRoom(world, land, { avoid, settled, done }), s, quiet, may); return steps && { kind: 'road', road: run(world, 'rails', null, steps) }; }
function wildTask(world, land, theme, s, { avoid, like, quiet, may, settled, done, every = false }) {
  const room = wildRoom(world, land, { avoid, settled, done });
  // What it would be with nothing out there yet, so that it is the same whatever was put there first.
  const softs = [...world.roads.values()].filter(soft), there = softs.flatMap((r) => r.steps), wide0 = softs.length ? wildRoom({ ...world, roads: new Map([...world.roads].filter(([, r]) => !soft(r))) }, land, { avoid, settled, done }) : room; let all = null;
  const cells = new Map(), worked = new Set([...world.roads.values()].flatMap((r) => (r.at ? [keyOf(...r.at)] : []))), far = done ? 999 : reaches(land.floors), { lots } = gaps([...world.plots.values()], []); for (let k = 0; k < room.length; k++) if (room[k] || (land.wild[k] > 0.1 && land.near[k] <= far && lots[k] > (settled || done ? 1.2 : OUTSKIRTS))) { const at = cellOf(xOf(k), zOf(k)), id = keyOf(...at); let c = cells.get(id); if (!c) cells.set(id, c = { id, at, list: [], clay: 0, x: 0, z: 0 }); if (room[k]) c.list.push(k); c.clay++; c.x += xOf(k); c.z += zOf(k); }
  const plain = new Map(); for (let k = 0; k < room.length; k++) if (land.held[k]) { const id = keyOf(...cellOf(xOf(k), zOf(k))); plain.set(id, (plain.get(id) || 0) + 1); }
  // The ground of a stretch is worked when next to nothing of it is in doubt any more.
  const order = [...cells.values()].filter((c) => (c.raw = !worked.has(c.id) && c.clay > 14 && (plain.get(c.id) || 0) <= DOUBT) || c.list.length > (settled || done ? 0 : 5)).map((c) => { c.x /= c.clay; c.z /= c.clay; return [Math.min(30, c.list.length) * 0.12 + SNUG * land.snug(c.x, c.z) + like(c.x, c.z), c]; }).sort((a, b) => b[0] - a[0]);
  const some = []; for (const [, c] of order) { if (c.raw && !(quiet(c.x, c.z) && may(c.x, c.z, 0.5))) continue; const steps = (all ||= wildPlan(wide0, land.known, theme, s)).get(c.id)?.filter(([x, z, , m, k]) => { const r = BITS[m][1] * k; return quiet(x, z) && may(x, z, r) && !there.some((t) => Math.hypot(t[0] - x, t[1] - z) < r + wide(t) - 0.03); }).slice(0, MOST) || []; if (!steps.length && !c.raw) continue; const task = { kind: 'road', road: { ...run(world, null, null, steps), ...(c.raw ? { at: c.at } : {}) } }; if (!every) return task; some.push(task); } return some.length ? some : null;
}
// All that would be out in the wild if the land stayed as it is, by stretches: the big things first, and each where it belongs, whichever stretch is worked first. room: how much of it there is at every spot.
function wildPlan(room, known, theme, s) {
  const kinds = [...new Set(WILD[theme.kind])], free = room.slice(), out = new Map(), left = []; for (let k = 0; k < free.length; k++) if (free[k]) left.push([hash(k, 83, s), k]); left.sort((a, b) => a[0] - b[0]);
  for (const least of [1.05, 0.72, 0.5, LEAST]) for (const [, k] of left) {
    const f = free[k]; if (f < least) continue; const x = +(xOf(k) + (hash(k, 84, s) - 0.5) * 0.24).toFixed(2), z = +(zOf(k) + (hash(k, 85, s) - 0.5) * 0.24).toFixed(2), at = cellOf(x, z), id = keyOf(...at), two = [0, 1].map((i) => WILD[theme.kind][Math.floor(hash(id, 81 + i, s) * WILD[theme.kind].length)]);
    const by = (m) => Math.abs(Math.log(BITS[m][1] / Math.min(f, least * 1.35))) + (hash(k, 86, s) < TWO && two.includes(m) ? 0 : 0.5) + (LEFT.has(m) && hash(k, 80, s) < 0.8 ? 1.5 : 0) + 0.7 * hash(k, kinds.indexOf(m) + 87, s); for (const m of kinds.filter((m) => BITS[m][1] * 0.62 <= f + 0.1).sort((a, b) => by(a) - by(b))) {
      const size = +Math.max(0.62, Math.min(1.25, (f + 0.1) / BITS[m][1], 0.8 + 0.5 * hash(k, 88, s))).toFixed(2), r = BITS[m][1] * size; if (!clear(x, z, r, BITS[m][2] * size + Math.max(0, rise(x, z, theme)), known, true)) continue;
      if (!out.has(id)) out.set(id, []); out.get(id).push([x, z, (hash(k, 89, s) - 0.5) * (m === 'graves' || m === 'tent' ? 0.8 : 6.28), m, size]); over(x, z, r + 2.2, (q, dx, dz) => { if (free[q]) free[q] = Math.max(0, Math.min(free[q], Math.hypot(dx, dz) - r - 0.02)); }); break;
    }
  } return out;
}
// Rails from the mouth of one cave to that of another, with a cart on them. They keep off paths. The first lies near the first houses, and there is another for every so much that is found.
function railsOf(world, land, room, s, quiet, may) {
  const have = railsIn(world), n = have.length, R = BITS.cave[1], K = sizeOf('cave'), S = BITS.track[0] * 0.55, no = groundOf(land, world), { known } = land;
  for (const r of world.roads.values()) if (!isWild(r)) for (const [x, z] of r.steps) over(x, z, 0.75, (k) => { no[k] = 1; }); const olds = have.flatMap((r) => r.steps.filter((t) => t[3] === 'cave')), spots = []; for (let k = 0; k < room.length; k++) if (room[k] >= R && !no[k + 4 * GX] && !no[k + 5 * GX] && olds.every((t) => Math.hypot(t[0] - xOf(k), t[1] - zOf(k)) > 9)) spots.push([hash(k, 91 + n, s), k]); spots.sort((a, b) => a[0] - b[0]);
  const good = (k) => { const x = xOf(k), z = zOf(k); return quiet(x, z) && may(x, z, R) && clear(x, z, R, BITS.cave[2], known, true); }, block = (no, k, v) => { const was = []; over(xOf(k), zOf(k), R, (q, dx, dz) => { if (Math.hypot(dx, dz) < R) { was.push([q, no[q]]); no[q] = v; } }); return was; }, mouth = (k) => [xOf(k), zOf(k) + 0.62 * K]; let tries = 0;
  for (const [, a] of spots) { if (tries++ > 14) break; if (!good(a)) continue; const was = block(no, a, 1), start = a + 5 * GX; if (!no[start]) {
    const way = reach(no, [], [{ id: 0, steps: [[xOf(start), zOf(start), 0]] }]); for (const [, b] of spots) { const end = b + 5 * GX, c = way.cost[end]; if (c < 5 || c > 13 || Math.hypot(xOf(a) - xOf(b), zOf(a) - zOf(b)) < 2 * R + 0.6 || !good(b)) continue; let line = []; for (let q = end; q >= 0; q = way.from[q]) line.unshift([xOf(q), zOf(q)]); if (line.some(([x, z]) => Math.hypot(x - xOf(b), z - zOf(b)) < R)) continue; line = [mouth(a), ...line, mouth(b)];
      for (let i = 0; i < 4; i++) line = line.map((p, n) => (n && n < line.length - 1 ? [0, 1].map((c) => (line[n - 1][c] + 2 * p[c] + line[n + 1][c]) / 4) : p)); const steps = along(line, S, S / 2).map(([x, z, t]) => [x, z, t, 'track']); if (steps.length < 5 || !steps.every((t) => stepClear({ b: null }, t, known) && may(t[0], t[1], 0.4))) continue; steps[Math.floor(steps.length * (0.3 + 0.4 * hash(a, 92, s)))][3] = 'track-cart';
      return [[xOf(a), zOf(a), 0, 'cave'], ...steps, [xOf(b), zOf(b), 0, 'cave']]; } }
    for (const [q, v] of was) no[q] = v; } return null;
}
// All that is still owing to a level when the game is over, at once, so that no floor of the finished sculpture has bare clay on it: the towns as far as they were earned, and wild land over all the rest.
// It takes a second or so for a whole level, so whoever has something else to do meanwhile takes finishing() one piece at a time.
export function finish(world, at, theme, game = 0) { for (const _ of finishing(world, at, theme, game)); return world; }
export function* finishing(world, at, theme, game = 0) {
  const land = survey(at, true), full = (p) => workOf(p, theme, game).parts.length, make = (spots) => { for (const r of world.roads.values()) if (soft(r)) { const out = new Set(inTheWay(r, spots)); if (out.size) r.steps = r.steps.filter((_, i) => !out.has(i)); } }; if (!WORLDS[theme.kind] || theme.slab === false || !land.floors) return;
  for (let i = 0; i < 900; i++) { const t = nextTask(world, land, theme, game, { settled: true, done: true, tame: true }); if (!t) break;
    if (t.kind === 'grow') { const p = world.plots.get(t.id); p.n = full(p); continue; } make(spotsOf(t)); if (t.kind === 'plot') { world.plots.set(t.plot.id, { ...t.plot, n: full(t.plot) }); world.next = t.plot.id + 1; continue; }
    if (t.yard) world.plots.get(t.yard).yard = true; if (t.road.steps.length) world.roads.set(t.road.id, t.road); world.next = t.road.id + 1; yield; }
  for (let i = 0; i < 400; i++) { const t = railTask(world, land, theme, theme.seed + (game % 997) * 0.37, { settled: true, done: true }) || trimTask(world, land, theme, game, {}); if (!t) break; world.roads.set(world.next, { ...t.road, id: world.next }); world.next++; if (i % 8 === 7) yield; }
  for (let i = 0; i < 9; i++) { const t = wildTask(world, land, theme, theme.seed + (game % 997) * 0.37, { avoid: [], like: () => 0, quiet: () => true, may: () => true, settled: true, done: true, every: true }); if (!t) return; for (const { road } of [t].flat()) { world.roads.set(world.next, { ...road, id: world.next }); world.next++; } yield; }
}
// Spots along a line, so far apart, and which way it goes there.
function along(line, pace, left) { const steps = []; for (let n = 1; n < line.length; n++) { const [x, z] = line[n - 1], dx = line[n][0] - x, dz = line[n][1] - z, d = Math.hypot(dx, dz); while (left <= d + 1e-6 && d > 1e-6) { steps.push([x + (dx / d) * left, z + (dz / d) * left, -Math.atan2(dz, dx)]); left += pace; } left -= d; } return steps; }
// How far it is from each spot to the edge of the nearest building, and to the nearest step of a path or thing in a yard.
function gaps(plots, steps) { const lots = new Float32Array(GX * GZ).fill(99), paths = new Float32Array(GX * GZ).fill(99); for (const p of plots) { const { r } = LOTS[p.name]; over(p.x, p.z, 11, (k, dx, dz) => { lots[k] = Math.min(lots[k], Math.hypot(dx, dz) - r); }); } for (const t of steps) { const r = wide(t); over(t[0], t[1], 4, (k, dx, dz) => { paths[k] = Math.min(paths[k], Math.hypot(dx, dz) - r); }); } return { lots, paths }; }
// The cheapest spot there is room for w at. cost(x, z, gap): gap is how much clay there is between it and what stands nearest.
function pick(land, { lots, paths }, w, plots, steps, avoid, cost, s, theme) {
  const list = []; for (let k = 0; k < GX * GZ; k++) { if (land.room[k] < w.r || land.near[k] > w.r + NEAR || lots[k] < w.r + 2 * SEAM || paths[k] < w.r + 0.12) continue; const c = cost(xOf(k), zOf(k), Math.min(lots[k], paths[k] + 0.3) - w.r); if (c !== null) list.push([c, k]); } list.sort((a, b) => a[0] - b[0]);
  // Not quite on the grid, or there would be streets where nobody has laid any.
  for (const [, k] of list) for (const j of [0.36, 0]) { const x = +(xOf(k) + (hash(k, 51, s) - 0.5) * j).toFixed(3), z = +(zOf(k) + (hash(k, 52, s) - 0.5) * j).toFixed(3); if (clear(x, z, w.r, w.tall + (theme ? Math.max(0, rise(x, z, theme)) : 0), land.known) && plots.every((p) => Math.hypot(p.x - x, p.z - z) >= LOTS[p.name].r + w.r + 2 * SEAM - 0.02) && avoid.every((a) => Math.hypot(a.x - x, a.z - z) >= a.r + w.r + 2 * SEAM) && steps.every((t) => Math.hypot(t[0] - x, t[1] - z) >= w.r + wide(t) + 0.05)) return { x, z }; }
  return null;
}
// Where a building goes when it cannot stay: the nearest clear spot, but by others of its kind if it can be. hero: where that is, to be carried round.
export function placeFor(w, land, world, hero = null, avoid = [], s = 0) {
  const plots = [...world.plots.values()].filter((p) => p.id !== w.id), mine = new Set([...world.roads.values()].filter((r) => r.a === w.id || r.b === w.id).map((r) => r.id)), steps = stepsOf(world, mine), wilds = [...world.roads.values()].flatMap((r) => (soft(r) ? r.steps : []));
  return pick(land, gaps(plots, steps), w, plots, steps, avoid, (x, z, gap) => { const dx = x - w.x, dz = z - w.z, d = Math.hypot(dx, dz); if (d < 0.5) return null; const k = hero ? Math.max(0, Math.min(1, ((hero.x - w.x) * dx + (hero.z - w.z) * dz) / (d * d))) : 0; return d + (wilds.some((t) => Math.hypot(t[0] - x, t[1] - z) < w.r + wide(t)) ? 1.5 : 0) + Math.min(4, Math.max(0, gap)) * 0.6 + (hero && Math.hypot(w.x + dx * k - hero.x, w.z + dz * k - hero.z) < w.r + 1.2 ? 12 : 0); }, s);
}
// How many pairs of hands there are to be at once, when so much is still to be done. One is enough for whoever takes their time.
export const handsFor = (left) => (left < 3 ? 0 : left < 18 ? 1 : left < 40 ? 2 : left < 70 ? 3 : 4);

// ---- How it is made, in seconds: the foot is scored, slip is brushed on, the base is pressed down, a finger goes round the seam, and then the parts are set on it.
export const TIMES = { score: 0.7, slip: 0.45, press: 0.75, seam: 0.95, part: 0.75 };
const START = { score: 0, slip: TIMES.score, press: TIMES.score + TIMES.slip, seam: TIMES.score + TIMES.slip + TIMES.press }, SEAMED = START.seam + TIMES.seam;
export const setAt = (n) => SEAMED + n * TIMES.part;      // when part n begins to be set, from 0
const part = (t, from, long) => Math.max(0, Math.min(1, (t - from) / long));
// How far a piece of work has come after so long. clay: what has been done to the slab, as slab.js wants it: up to 1 scored, up to 2 slipped, up to 3 the seam
// worked in. doing: what the hands are at, `p` of the way through. on: how many pieces are down, the base too, and the one that is being set is not.
export function progress(w, t) {
  if (t < START.slip) return { doing: 'score', p: part(t, 0, TIMES.score), clay: part(t, 0.12, TIMES.score - 0.2), on: 0 };
  if (t < START.press) { const p = part(t, START.slip, TIMES.slip); return { doing: 'slip', p, clay: 1 + p, on: 0 }; }
  if (t < START.seam) return { doing: 'press', p: part(t, START.press, TIMES.press), clay: 2, on: 0 };
  if (t < SEAMED) { const p = part(t, START.seam, TIMES.seam); return { doing: 'seam', p, clay: 2 + Math.max(0.01, p), on: 1 }; }
  const n = Math.floor((t - SEAMED) / TIMES.part + 1e-6); return n < w.parts.length ? { doing: 'set', p: part(t, SEAMED + n * TIMES.part, TIMES.part), clay: 3, on: 1 + n } : { doing: null, p: 1, clay: 3, on: 1 + w.parts.length };
}

// ---- How it is moved, in seconds. A piece that has been joined does not just come up: a wire is drawn through under it, and then it can be lifted. That leaves the scratches, the
// slip and the torn seam behind, so while one pair of hands holds the piece up, another ribs them smooth. Then the new place is scored and slipped, as for any joint, and
// the piece is pressed down there and its seam worked in.
// joined: whether there is a base down yet, wipe: whether any of the scar is left to smooth, to: whether there is somewhere to go. Without that it is carried off.
const MOVE = { cut: 0.7, lift: 0.4, carry: 1.1, wipe: 2.4, press: 1 };
export function moveTimes({ joined = true, wipe = true, to = true } = {}) {
  const loose = joined ? MOVE.cut + MOVE.lift : 0, smooth = loose + (joined ? 0.2 : 0), clean = smooth + (wipe ? MOVE.wipe : 0), score = Math.max(clean + 0.15, loose + MOVE.carry), slip = score + TIMES.score, press = slip + TIMES.slip, seam = press + MOVE.press;
  return { joined, wipe, to, loose, smooth, clean, score, slip, press, seam, end: joined && to ? seam + TIMES.seam : joined ? Math.max(clean, loose + MOVE.carry) : clean };
}
// cut: how far the wire is through. up: 0 on the slab to 1 clear of it. go: how far it is on its way. smooth: how much of the scar is smooth again. join: as progress() has it, at the new place, or null.
export function moving(t, m) {
  const join = !m.joined || !m.to || t < m.score ? null : t < m.slip ? { doing: 'score', p: part(t, m.score, TIMES.score), clay: part(t, m.score + 0.12, TIMES.score - 0.2) } : t < m.press ? { doing: 'slip', p: part(t, m.slip, TIMES.slip), clay: 1 + part(t, m.slip, TIMES.slip) } : t < m.seam ? { doing: 'press', p: part(t, m.press, MOVE.press), clay: 2 } : { doing: 'seam', p: part(t, m.seam, TIMES.seam), clay: 2 + Math.max(0.01, part(t, m.seam, TIMES.seam)) };
  return { cut: m.joined ? part(t, 0, MOVE.cut) : 0, up: m.joined ? part(t, MOVE.cut, MOVE.lift) : 0, go: m.joined ? part(t, m.loose, MOVE.carry) : 0, smooth: m.wipe ? part(t, m.smooth, MOVE.wipe) : t >= m.smooth ? 1 : 0, join };
}
// The way the rib goes over a scar: to and fro, a rib's width further each time. Only where there is still clay (`whole(x, z)`), so what has been dug away is left out. [[x, z, how far across it that is]]
export function strokes({ x, z, r }, whole) {
  const out = [], c = 0.765, s = 0.644, R = r + 0.2; let all = 0, back = false;
  for (let u = -R + 0.2; u < R; u += 0.5, back = !back) { const half = Math.sqrt(R * R - u * u), n = Math.max(2, Math.round(half / 0.12)); for (let i = 0; i <= n; i++) { const v = (back ? -1 : 1) * half * (2 * i / n - 1), a = x + u * c - v * s, b = z + u * s + v * c; all++; if (whole(a, b)) out.push([a, b, (u + r + 0.75) / (2 * r + 1.1)]); } }
  return out.length < all * 0.15 ? [] : out;
}
