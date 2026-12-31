// The world on the clay: what comes up on the slab that nobody walks on, while the hero walks about below it. This says what belongs there, and where, and
// how much of it there is by now. No three.js here, so it can be tested alone. crew.js forms it, and models/scenery has the pieces.
//
// It is one world to a level, and it grows. It begins with a single home. Others come up beside it, a path leads from each door to the nearest one there is, and yards fill
// up round them: a hamlet, a village, a town, and at last a city with something in it that there is only one of. Now and then somebody settles further off, and as both places
// grow they run into each other. There is no plan to it but that. Every part of the dungeon has buildings of its own, and they are as big as its creatures need them to be.
// The player makes it by exploring, square by square, and it goes as Minesweeper does. A square of clay is known once it has been seen, or once nothing can be hidden in it any more, as far as anybody can tell (unseen.js). As
// soon as it and all eight squares round it are known it is ripe: something may stand there. How much of what belongs there does goes by how much of the land round it has been explored (sharesOf), from none of it to all: every
// piece asks for a share of its own. Clay nobody can get into has the share of what lies round it, so there it spreads out from where the player has been, thick at first and then thinner. What has come up is there to stay.
// So the barer the clay, the more there is still to be found near it, and a level that is known has none that is bare.
// What belongs where is settled by the game's own number before anybody has been there (sitesOf), and what was explored is only a mask over that. So the finished sculpture has the same towns, and so has whoever opens a link to it.
// Round the towns lies wild land: woods, rocks, graves, or rails that go from one cave to the next, as it may be. It spreads out from what has been found, and by the time a level
// is known there is no bare clay left on it. Towns come first: the wild land keeps off the clay they may want (taken), and nothing that stands there ever gives way.
// The clay out there is worked as well: drawn up into low swells and benches or pressed into hollows, and given a texture, so that where nothing stands it is still somewhere.
// Clay that is left over between what has been found, too narrow for any of that, is trimmed: it is given a texture right up to its rim, and small things are set close together on it (cutsOf, trimming).
// The slab is going to be a floor of the finished sculpture, so the feet of the pillars that will carry the next floor are in it, in one of the three ways of building
// each part of the dungeon has. Its rules, which test/diorama.test.js holds it to:
//   - It is worked out from what the player can already see, never from the engine. So it says nothing about what is under it. No building stands on clay that may well still
//     hide a room, as far as anybody can tell from that (safeOf), and nothing at all next to where the way on may be.
//   - It stands only on clay nobody has dug, well clear of every floor: it hides none, it covers none of the raw rim that shows where to look, and nothing in it
//     can be taken for something that lies there. Only a trimmed piece of clay is filled closer to its floors: nobody has to look for a way on there. If a floor is found under a building after all, which is rare, it is cut loose, and joined on
//     again somewhere else, and a path that is in the way is rubbed back into the clay.
//   - A mark on the clay means something is joined there. Slabs are ribbed smooth, and a potter scores only where the next piece goes: scratch the foot of
//     it crosswise, brush on slip, press the piece down with a wiggle until the slip comes out, and work a coil into the seam. Nothing else is scratched.
import { COLS, ROWS } from '../protocol.js';
import { kindOf } from '../game/atlas.js';
import { BEGUN, BEYOND, CENTERS, DONE, LEEWAY, SPREAD, centersOf, isCenter, partsBy, slotOf, stageOf } from './centers.js';
import { EDGE, TOP, blank, rawAt } from './dig.js';
import { MANY, SETS, heapsOf, humpOf, middle, setsAt, sortsAt } from './heaps.js';
import { WILDS } from './holds.js';
import { rise, slope } from './swell.js';
import { hash } from './themes.js';
import { snugOf, unseen } from './unseen.js';
export { rise };

export const NEAR = 4.6, SEAM = 0.25, FULL = 300, AROUND = 8, SOME = 4, WIDER = 6;      // how near to something that was found a building is, how much clay there is round it at least, for its seam, how much a place may ask for to be settled at all (sitesOf), and how far from what was found clay can be ripe while there is still somewhere to look. When there is not, it is SOME squares and one more for every WIDER floors that were found: whoever has seen a single room and no way out of it has not seen the level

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
  // and the columns, stairs and towers that the finished sculpture has as well (centers.js)
  ...Object.fromEntries(Object.entries(CENTERS).map(([name, { r, tall, big }]) => [name, lot(r, tall, 'center', big, ...partsBy(name, 'cellar', 0).slice(1).map(({ model, y }) => [model, big, y]))])),
};
// What stands about in yards and by the paths: [model, size, how far out, how tall].
export const BITS = { mushrooms: [1.6, 0.35, 0.4], fence: [1.5, 0.62, 0.45], lamp: [1.8, 0.16, 0.9], ore: [0.9, 0.36, 0.4], pots: [1.1, 0.34, 0.6], jar: [1.2, 0.28, 0.7], urn: [1.7, 0.22, 0.55], barrels: [1, 0.35, 0.6], reeds: [1.6, 0.38, 0.8], toadstool: [1.5, 0.4, 0.7], graves: [1, 0.4, 0.3], coilpot: [1, 0.33, 0.55], mound: [0.8, 0.3, 0.6], crystals: [1.6, 0.36, 0.55], stalagmite: [1.6, 0.42, 0.7], blocks: [1.6, 0.36, 0.55], ball: [1.6, 0.25, 0.5], 'gold-heap': [0.8, 0.32, 0.25], spikes: [1.6, 0.42, 0.55], horns: [1, 0.32, 0.6], feather: [1.3, 0.3, 1], 'star-column': [0.9, 0.2, 1.1], tongue: [1.1, 0.36, 0.8],
  // and what is out in the wild
  crag: [1.5, 1.15, 1.75], needles: [1.2, 0.75, 1.65], boulders: [1.2, 0.8, 0.65], scree: [1.1, 0.4, 0.18], knoll: [1.5, 1.35, 0.8], tree: [1.9, 0.75, 1.8], fir: [1.8, 0.6, 1.95], bush: [1.4, 0.45, 0.45], flowers: [1.3, 0.38, 0.3], tent: [1.7, 0.78, 1.75], 'fallen-column': [1.5, 1.05, 0.8], cloud: [1.6, 1.15, 0.85], puff: [1.5, 0.52, 0.5], lava: [1.2, 1.05, 0.18], cave: [1.7, 1.45, 1.8], track: [1.5, 0.42, 0.12], 'track-cart': [1.5, 0.5, 0.72],
  // and what many small things are pressed into (heaps.js)
  'wall-ruin': [1, 0.7, 0.6], 'cut-small': [1, 0.5, 0.75], sarcophagus: [1.5, 0.54, 0.63], obelisk: [1.15, 0.33, 1.45], spires: [1, 0.56, 1.14], comb: [0.8, 0.77, 0.3], 'basalt-small': [1.2, 0.55, 0.84], menhirs: [1.35, 0.68, 0.73], burr: [1.1, 0.51, 1.02], ribs: [0.9, 0.84, 0.63], dolmen: [1, 0.75, 0.79], shell: [1, 0.74, 0.7], folds: [0.9, 0.84, 0.53], 'pond-green': [0.72, 0.87, 0.36], 'pond-blue': [0.72, 0.87, 0.36], 'pond-slag': [0.72, 0.87, 0.36],
  // and what is only where a class has taken over
  ...WILDS };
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
const partsOf = (w, kind, style) => (w.base === PILLAR ? [{ model: `pillar-${kind}-${style}-1`, big: w.big, y: LIFT * w.big, x: 0, z: 0, turn: 0 }] : w.parts.map(([model, big, y, x = 0, z = 0, turn = 0]) => ({ model, big, y, x, z, turn }))), baseOf = (w, kind, style) => (w.base === PILLAR ? `pillar-${kind}-${style}-0` : w.base);
// All that might be asked for, what is wanted first at the front, so that it can be checked, and made before it is wanted.
export function modelsOf(theme, style, game = 0) { const world = WORLDS[theme.kind], out = new Set(); if (!world) return []; const add = (n) => { out.add(baseOf(LOTS[n], theme.kind, style)); for (const p of partsOf(LOTS[n], theme.kind, style)) out.add(p.model); }; world.homes.slice(0, 2).forEach(add); out.add('cobbles'); for (const b of world.bits) out.add(b); for (const b of new Set(WILD[theme.kind])) out.add(b); for (const [b] of SETS[theme.kind] || []) out.add(b); if (RAILS.has(theme.kind)) for (const b of ['cave', 'track', 'track-cart']) out.add(b); [...world.homes, ...world.more, ...world.great, world.wonder].forEach(add); for (const name of ['column', 'winding', 'bastion']) for (const { model } of partsBy(name, theme.kind, style, game)) out.add(model); return [...out]; }
// as: [model, how large], where it is one of the class of the hero instead (claim.js): that is all in one part.
// A building in full, from what is kept of it: { id, name, x, z, turn, n, yard }. n: how many parts are on, and -1 until the base is down. yard: whether its path and what stands round it have been seen to.
export const workOf = (kept, theme, game = 0) => { const w = LOTS[kept.name], style = styleOf(theme, game); if (w && isCenter(kept.name)) { const [foot, ...up] = partsBy(kept.name, theme.kind, style, game); return { ...kept, r: w.r, tall: w.tall, big: w.big, base: foot.model, parts: up.map((p) => ({ ...p, x: 0, z: 0, turn: 0 })) }; } return w && kept.as ? { ...kept, n: Math.min(kept.n, 0), r: w.r, tall: w.tall, big: kept.as[1], base: kept.as[0], parts: [] } : w ? { ...kept, r: w.r, tall: w.tall, big: w.big, base: baseOf(w, theme.kind, style), parts: partsOf(w, theme.kind, style) } : null; };

// What of the level there is to keep clear of, from the squares as the player knows them: at(x, y) is as terrain.js keeps it. What counts as a wall is what a link says is one (game/atlas.js), so that both
// ends build the same.
export function found(at) {
  const floors = [], walls = []; for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { const c = at(x, y); if (!c) continue; if (blank(c.terrain)) { if (c.stood || c.thing) floors.push([x, y]); } else (kindOf(c.terrain.sym) === 'wall' ? walls : floors).push([x, y]); }
  return { floors, walls };
}
// The same squares, and where the hero looked and found clay, as far as that can be told from them: a link has no more than those (sculpture/world.js). Whoever goes through a passage sees what is on both sides of it, so nobody has looked only where one ends: at the last square of a
// passage, on the far side of a door, and at the dark side of a room, where a wall is missing.
const CLAY = { terrain: { sym: 'S_stone' }, thing: null };
function lookedAt(at) {
  const open = (x, y) => { const c = at(x, y); return !!c && (blank(c.terrain) ? c.stood || c.thing : kindOf(c.terrain.sym) !== 'wall'); }, looked = new Set();
  for (let y = 0; y < ROWS; y++) for (let x = 1; x < COLS; x++) {
    if (!open(x, y)) continue; const ways = []; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if ((i || j) && open(x + i, y + j)) ways.push([i, j]); if (ways.length > 4) continue;      // five and more: that is the floor of a room
    if (ways.some(([a, b]) => ways.some(([c, d]) => a * c + b * d < (ways.length === 2 && Math.abs(a * d - b * c) === 1 ? 1 : 0)))) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) looked.add((y + j) * COLS + x + i);
  }
  return (x, y) => at(x, y) ?? (looked.has(y * COLS + x) ? CLAY : undefined);
}
// The square of the level that a spot on the slab goes by: past the edge of the level it is the last one there.
const squareOf = (x, z) => Math.max(0, Math.min(ROWS - 1, Math.round(z))) * COLS + Math.max(1, Math.min(COLS - 1, Math.round(x)));
const RIM = 1.2, WALL = 0.75, SLOPE = 1.05, STEEP = 1.02, WILDER = [1, 0.55, 0.95], TRIM = [0.3, 0.3, 0.95];      // how far a piece keeps from a floor, from a wall, and from a wall whose near side the clay climbs up from, how steeply the camera looks down, at the least, and the first three for what is wild, which may come closer, and for what is on clay that is trimmed, where there is no raw rim to keep clear of
// Whether there is room for something so big at x, z. wild: whether it is a wild thing, or 'trim'.
// ripe: which squares are, if anything may stand on those only.
export function clear(x, z, r, tall, { floors, walls, ripe = null }, wild = false) {
  const [rim, wall, slope] = wild === 'trim' ? TRIM : wild ? WILDER : [RIM, WALL, SLOPE]; if (Math.min(x - EDGE.x0, EDGE.x1 - x, z - EDGE.z0, EDGE.z1 - z) < r + (wild ? 0.3 : 0.5)) return false;
  if (ripe) for (let j = Math.round(z - r); j <= Math.round(z + r); j++) for (let i = Math.round(x - r); i <= Math.round(x + r); i++) if (!ripe[squareOf(i, j)] && Math.hypot(Math.max(0, Math.abs(i - x) - 0.5), Math.max(0, Math.abs(j - z) - 0.5)) < r) return false;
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
// known: what to keep clear of, which is what has been found (real) and wherever something may still be hidden (unseen.js).
// room: how big a thing there is room for at each spot, dug: the same if nothing were hidden any more, and wild: the same for what grows wild. near: how far it is from there to anything that has been found. ripe: which squares are. may: where at least what grows wild may stand, though something may still be hidden there, and loose_: what that has to keep clear of. share: how much of the land round each square has been explored. own: the same whatever way the hero went there, and got: how much it really was, if the game is over. open: whether some of the clay has to wait yet. held: squares that wait only for the hero to go away from them (unseen.js). cuts: the clay to be trimmed. shut(x, z): whether the clay there has been gone all round, however wide it is, and hides nothing.
export function survey(at, done = false, hero = null) {
  const real = found(at), doubt = done ? { floors: [], walls: [], ends: [], open: false, left: [], held: [] } : unseen(at, hero), near = nearTo([...real.floors, ...real.walls]), reach = done ? Infinity : doubt.open ? AROUND : Math.max(AROUND, SOME + real.floors.length / WIDER), clay = knownOf(at, [...doubt.floors, ...doubt.walls], near, reach), open = clay.some((is, q) => !is && q % COLS), loose = open ? looseOf(clay, doubt.ends, near) : clay, share = sharesOf(clay, loose), safe = doubt.open ? safeOf(share, doubt.next) : new Uint8Array(clay.length), ripe = ripeOf(at, clay.map((is, q) => is || safe[q])), may = open ? ripeOf(at, loose) : ripe, by = open ? about(ripe, 4) : ripe, [floors, walls] = [doubt.floors, doubt.walls].map((l) => l.filter(([x, y]) => by[y * COLS + x] && !safe[y * COLS + x]));      // only what is near ripe clay can be in the way of anything
  const known = { floors: [...real.floors, ...floors], walls: [...real.walls, ...walls, ...doubt.left], ripe: open ? ripe : null }, room = new Float32Array(GX * GZ), dug = new Float32Array(GX * GZ), wild = new Float32Array(GX * GZ), box = (dx, dz) => { const a = Math.max(0, Math.abs(dx) - 0.5), b = Math.max(0, Math.abs(dz) - 0.5); return Math.sqrt(a * a + b * b); };
  for (let k = 0; k < room.length; k++) room[k] = Math.min(FARTHEST, xOf(k) - EDGE.x0 - 0.5, EDGE.x1 - xOf(k) - 0.5, zOf(k) - EDGE.z0 - 0.5, EDGE.z1 - zOf(k) - 0.5); for (let k = 0; k < room.length; k++) { wild[k] = room[k] + 0.2; dug[k] = room[k]; }
  for (const [x, y] of real.floors) over(x, y, 3.8, (k, dx, dz) => { dug[k] = Math.min(dug[k], box(dx, dz) - RIM); }); for (const [x, y] of real.walls) over(x, y, 3.8, (k, dx, dz) => { dug[k] = Math.min(dug[k], box(dx, dz) - (dz > 0 ? SLOPE : WALL)); });
  for (const [x, y] of known.floors) over(x, y, 3.8, (k, dx, dz) => { room[k] = Math.min(room[k], box(dx, dz) - RIM); }); for (const [x, y] of known.walls) over(x, y, 3.8, (k, dx, dz) => { room[k] = Math.min(room[k], box(dx, dz) - (dz > 0 ? SLOPE : WALL)); });
  for (const [x, y] of real.floors) over(x, y, 3.8, (k, dx, dz) => { wild[k] = Math.min(wild[k], box(dx, dz) - WILDER[0]); }); for (const [x, y] of [...real.walls, ...doubt.left]) over(x, y, 3.8, (k, dx, dz) => { wild[k] = Math.min(wild[k], box(dx, dz) - WILDER[dz > 0 ? 2 : 1]); });
  if (open) for (const [is, free] of [[ripe, room], [ripe, wild]]) { for (let k = 0; k < free.length; k++) if (!is[squareOf(xOf(k), zOf(k))]) free[k] = Math.min(0, free[k]); const edge = about(is, 1); for (let y = 0; y < ROWS; y++) for (let x = 1; x < COLS; x++) if (edge[y * COLS + x] && !is[y * COLS + x]) over(x, y, 3.8, (k, dx, dz) => { const d = box(dx, dz); if (d < free[k]) free[k] = d; }); }
  let got = done ? null : share;
  return { known, real, done, own: share, get got() { return got ||= shareOf(lookedAt(at)); }, likely: open ? may.map((is, q) => (is && doubt.next[q] > BACK ? 1 : 0)) : ripe, may, safe, room, dug, wild, near, ripe, share, open, cuts: cutsOf(at, near, ripe), floors: real.floors.length, held: doubt.held };
}
// Only how much of the land round each square has been explored, as survey() has it.
function shareOf(at) {
  const real = found(at), doubt = unseen(at), near = nearTo([...real.floors, ...real.walls]), clay = knownOf(at, [...doubt.floors, ...doubt.walls], near, doubt.open ? AROUND : Math.max(AROUND, SOME + real.floors.length / WIDER)); return sharesOf(clay, clay.some((is, q) => !is && q % COLS) ? looseOf(clay, doubt.ends, near) : clay);
}
// How far it is to the nearest of these squares, from every spot of the grid.
function nearTo(list) {
  const near = new Float32Array(GX * GZ).fill(99); for (const [x, y] of list) over(x, y, 3.8, (k, dx, dz) => { const d = Math.sqrt(dx * dx + dz * dz); if (d < near[k]) near[k] = d; });
  for (const [from, to, by] of [[0, GX * GZ, 1], [GX * GZ - 1, -1, -1]]) for (let k = from; k !== to; k += by) { const i = k % GX, a = i - by >= 0 && i - by < GX ? near[k - by] + GRID : 99, b = near[k - by * GX] ?? 99; near[k] = Math.min(near[k], a, b + GRID, i - by >= 0 && i - by < GX ? (near[k - by * GX - by] ?? 99) + GRID * 1.41 : 99, i + by >= 0 && i + by < GX ? (near[k - by * GX + by] ?? 99) + GRID * 1.41 : 99); }
  return near;
}
// The squares that are no more than n from one of these.
function about(is, n) { const out = new Uint8Array(is.length); for (let q = 0; q < is.length; q++) if (is[q]) { const x = q % COLS, y = (q - x) / COLS; for (let j = Math.max(0, y - n); j <= Math.min(ROWS - 1, y + n); j++) out.fill(1, j * COLS + Math.max(0, x - n), j * COLS + Math.min(COLS - 1, x + n) + 1); } return out; }
// Which squares are known: 2 if they have been seen, 1 if nothing can be hidden there, and 0 if something may be, or if they are too far from all that has been found. doubt: where something may still be hidden.
function knownOf(at, doubt, near, reach) {
  const known = new Uint8Array(COLS * ROWS).fill(1); for (const [x, y] of doubt) known[y * COLS + x] = 0;
  for (let y = 0; y < ROWS; y++) for (let x = 1; x < COLS; x++) { const q = y * COLS + x, c = at(x, y); if (c && (c.stood || c.thing || (c.terrain && !c.terrain.unknown))) known[q] = 2; else if (near[Math.round((y - Z0) / GRID) * GX + Math.round((x - X0) / GRID)] > reach) known[q] = 0; } return known;
}
const round = (q, f) => { const x = q % COLS, y = (q - x) / COLS; for (let j = Math.max(0, y - 1); j <= Math.min(ROWS - 1, y + 1); j++) for (let i = Math.max(1, x - 1); i <= Math.min(COLS - 1, x + 1); i++) f(j * COLS + i); };
// Which squares are ripe: clay that is known, and so are all eight round them.
export function ripeOf(at, known) {
  const out = new Uint8Array(COLS * ROWS); for (let y = 0; y < ROWS; y++) for (let x = 1; x < COLS; x++) { const c = at(x, y), q = y * COLS + x; let all = !c || (blank(c.terrain) && !c.stood && !c.thing) ? 1 : 0; if (all) round(q, (p) => { if (!known[p]) all = 0; }); out[q] = all; } return out;
}
// The same as known, but with a 1 as well where something may be hidden and it is not likely to be the way on (ends). What grows wild may come up there: if a floor is found under it after all, it is pressed back into the clay.
function looseOf(known, ends, near) { const out = known.slice(); for (let q = 0; q < out.length; q++) if (!out[q] && near[Math.round((Math.floor(q / COLS) - Z0) / GRID) * GX + Math.round((q % COLS - X0) / GRID)] <= OUTER) out[q] = 1; for (const [x, y] of ends) if (out[y * COLS + x] < 2) out[y * COLS + x] = 0; return out; }
// Clay that is as good as known, though nobody can be sure yet: so many steps from every place where nobody has looked that hardly any way on goes there. Without that a level had no building before nine tenths of it were explored, and all its wide clay lay bare until then.
// Of 84 levels the game made, a spot like that turned out to be needed about once in fifty times. least: how much of what lies round it has to be explored as well, for each of these distances.
const SAFE = [{ next: 22, least: 0.2 }, { next: 14, least: 0.5 }];
const safeOf = (share, next) => { const out = new Uint8Array(share.length); for (let q = 0; q < out.length; q++) if (q % COLS && SAFE.some((s) => next[q] >= s.next && share[q] >= s.least)) out[q] = 1; return out; };
// How much of the land round each square has been explored, from 0 to 1. What has been seen has all of it, and where the way on may be there is none. Clay has as much as the squares round it on the average, and so have those: so it is less the
// further it is from where the player has been, and the nearer to where they have not. Where something may still be hidden a little of it is lost with every step besides (LOSS). Clay that has been gone all round has all of it, however wide it is.
const OUTER = 13, BACK = 7, LOSS = 0.012;      // how far out the ground may be worked where something may still be hidden, and how many steps from where nobody has looked even a tiny thing is safe there: about one in a hundred has to go again
export function sharesOf(known, loose = known) {
  const share = new Float32Array(COLS * ROWS).fill(1), mean = []; for (let q = 0; q < share.length; q++) if (q % COLS) { if (!loose[q]) share[q] = 0; else if (known[q] < 2) { const by = []; round(q, (p) => { if (p !== q) by.push(p); }); mean.push([q, by, (known[q] ? 1 : 1 - LOSS) / by.length]); } }
  for (let n = 0, most = 1; n < 120 && most > 0.004; n++) { most = 0; for (const [q, by, k] of mean) { let sum = 0; for (const p of by) sum += share[p]; const d = sum * k - share[q]; if (d > 1e-6 || d < -1e-6) { share[q] = Math.max(0, Math.min(1, share[q] + 1.7 * d)); most = Math.max(most, Math.abs(d)); } } } return share;
}
// The same land, with more of what is round where the player has walked: so it comes up along their way, and not wherever enough happens to be known by now. walked: those squares. Where there is nothing yet it stays so.
const ROUND = 6, BY = 0.75;      // how far from their way that goes, and how much of what is missing there is right beside it
export function nearer(land, walked) {
  const share = land.share.slice(), by = new Float32Array(share.length); for (const q of walked) { const x = q % COLS, y = (q - x) / COLS; for (let j = Math.max(0, y - ROUND); j <= Math.min(ROWS - 1, y + ROUND); j++) for (let i = Math.max(1, x - ROUND); i <= Math.min(COLS - 1, x + ROUND); i++) by[j * COLS + i] = Math.max(by[j * COLS + i], 1 - Math.hypot(i - x, j - y) / (ROUND + 1)); }
  for (let q = 0; q < share.length; q++) if (share[q] > 0) share[q] += (1 - share[q]) * BY * by[q]; return { ...land, share };
}
// Whether something belongs at a place by now: it does as soon as so much has been explored round it as it asks for, and no two ask for the same. A building asks for nearly all of it to be known, and it makes no difference whether the hero walks by.
// On clay that is as good as known (safeOf) all of them ask for less, so that the wide spaces are not the last to be filled.
const ASKS = { thing: [0.08, 0.8], building: [0.9, 0.08], ground: [0.05, 0.6] }, EASY = { thing: [0.08, 0.4], building: [0.12, 0.45], ground: [0.05, 0.3] };
const due = (land, x, z, what) => { const [least, more] = (land.safe[squareOf(x, z)] ? EASY : ASKS)[what]; return (what === 'building' ? land.own : land.share)[squareOf(x, z)] >= least + more * hash(Math.round(x * 9), Math.round(z * 9), 131); }, dueSquare = (land) => (q) => due(land, q % COLS, Math.floor(q / COLS), 'ground');

// ---- The clay that is left between what has been found: whole, narrow, shut in all round, and ripe. In pieces for one visit each, those that are small whole and the rest by stretches:
// [{ id, x, z, list: its squares }].
const THIN = 3, BESIDE = 2, SHUT = 0.7, WHOLE = 30;      // how far from what was found clay is too wide to be left over, how near to such clay it is part of it, how far it has to be shut in, and how many squares of it are one piece, however they lie
function cutsOf(at, near, ripe) {
  const solid = new Uint8Array(COLS * ROWS), out = new Uint8Array(COLS * ROWS), mine = new Uint8Array(COLS * ROWS), cuts = [], round = (x, y, n, f) => { for (let j = Math.max(0, y - n); j <= Math.min(ROWS - 1, y + n); j++) for (let i = Math.max(1, x - n); i <= Math.min(COLS - 1, x + n); i++) f(j * COLS + i); };
  for (let y = 0; y < ROWS; y++) for (let x = 1; x < COLS; x++) { const c = at(x, y); if (c && (c.stood || c.thing || !blank(c.terrain))) solid[y * COLS + x] = 1; else if (near[Math.round((y - Z0) / GRID) * GX + Math.round((x - X0) / GRID)] > THIN) round(x, y, BESIDE, (q) => { out[q] = 1; }); }
  const snug = snugOf((q) => solid[q]); for (let q = 0; q < mine.length; q++) mine[q] = q % COLS && !solid[q] && !out[q] && snug[q] >= SHUT ? 1 : 0;
  const cell = (q) => keyOf(...cellOf(q % COLS, Math.floor(q / COLS))), flood = (q, of, same) => { const list = [q]; of[q] = 0; for (const p of list) for (const [n, ok] of [[p - 1, p % COLS > 1], [p + 1, p % COLS < COLS - 1], [p - COLS, true], [p + COLS, true]]) if (ok && of[n] && same(n)) { of[n] = 0; list.push(n); } return list.sort((a, b) => a - b); }, add = (all) => { const list = all.filter((p) => ripe[p]); if (list.length) cuts.push({ id: list[0], ...centreOf(list), list }); };
  for (let q = 0; q < mine.length; q++) if (mine[q]) { const all = flood(q, mine, () => true); if (all.length <= WHOLE) { add(all); continue; } const left = new Uint8Array(mine.length); for (const p of all) left[p] = 1; for (const p of all) if (left[p]) add(flood(p, left, (n) => cell(n) === cell(p))); }
  return cuts;
}
// The square of a piece of clay that is nearest to the middle of it.
export function centreOf(list) { const X = list.reduce((n, q) => n + (q % COLS), 0) / list.length, Z = list.reduce((n, q) => n + Math.floor(q / COLS), 0) / list.length, far = (q) => Math.hypot(q % COLS - X, Math.floor(q / COLS) - Z), q = list.reduce((a, b) => (far(b) < far(a) ? b : a)); return { x: q % COLS, z: Math.floor(q / COLS) }; }

// ---- What there is of a world. A stretch of wild land, or of rails, is kept like a path that goes from nobody to nobody. Rails stay when a town wants to grow, and the rest makes way.
export const isWild = (r) => r.b === null, soft = (r) => isWild(r) && r.a !== 'rails';
export const emptyWorld = () => ({ plots: new Map(), roads: new Map(), next: 1 });

// ---- Paths. They go over whole clay only, well clear of what is dug, and round whatever stands there.
const PACE = 0.52, FAR = 14;
export const isTrim = (r) => r.a === 'trim', roadClear = (x, z, known) => clear(x, z, 0.15, 0.05, known);
// Whether a step of a path, or a wild thing, may stay where it is. at: the squares as the player knows them, for what is on trimmed clay: if there is a way on after all, its raw rim must be free.
export const stepClear = (r, s, known, at = null) => (isWild(r) ? clear(s[0], s[1], wide(s) - 0.02, BITS[s[3]][2] * (s[4] ?? 1), known, isTrim(r) ? 'trim' : true) && !(at && isTrim(r) && onRaw(s, at)) : roadClear(s[0], s[1], known));
function onRaw(s, at) { const [x, z] = s, r = wide(s); for (let j = Math.round(z - r); j <= Math.round(z + r); j++) for (let i = Math.round(x - r); i <= Math.round(x + r); i++) if (rawAt(i, j, at) && Math.hypot(Math.max(0, Math.abs(i - x) - 0.5), Math.max(0, Math.abs(j - z) - 0.5)) < r) return true; return false; }
// All that is out in the wild.
const stoodOn = (r) => (r.from ? [...r.steps, ...r.from] : r.steps);      // where something is, or was before it was pressed into something else: nothing new comes up there
const wildsOf = (world) => [...world.roads.values()].flatMap((r) => (soft(r) ? r.steps : []));
// What is small: it comes up while the hero explores (crew.js), and all else after it.
export const isSmall = (r, s) => soft(r) && !!s[3] && wide(s) <= 0.5 && BITS[s[3]][2] * (s[4] ?? 1) <= 0.6;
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

// ---- Where the towns are. One of the towns is the city, and the ground for its wonder is kept free from the start. Every place on a level has the building that belongs there, and how much it asks for, from the game's own number: least near the hearts of the towns, and more than FULL is not settled. And
// that is so before anybody has been there. So it does not matter in which order a level was explored: what is built is the same, and whoever knows the game's number and
// what was found of a level can build it again (sculpture/world.js does, from a link). A place is settled when all of it is ripe and enough has been explored round it, and nobody has settled too close by who belongs there sooner. While it is not
// known yet whether one of those will have room, whoever would be in its way waits, and so does the wild land.
const LANE = 0.62, APART = 7, STRIDE = 2, KEPT = 5, sites = new Map();      // LANE: how much clay there is between two buildings, so that a path fits. APART: how far off the next building of a sort is, if it is not a home. STRIDE: how many spots of the grid there are to a place. KEPT: for how many places of a column its clay is kept free
const saltOf = (theme, game) => theme.seed + (game % 997) * 0.37, heartsOf = (s) => { const hearts = Array.from({ length: 5 }, (_, i) => ({ x: (i + 0.5 + 0.7 * (hash(i, 101, s) - 0.5)) * 16, z: 2.5 + hash(i, 102, s) * 16, big: 0.75 + 0.6 * hash(i, 103, s) })), city = hearts[Math.floor(hash(6, 104, s) * hearts.length)]; city.big = 1.4; return { hearts, city }; };
// The middle of what is going to be the city.
export const cityOf = (theme, game = 0) => heartsOf(saltOf(theme, game)).city;
export function sitesOf(theme, game = 0) {
  const s = saltOf(theme, game), key = `${theme.kind} ${s}`, own = WORLDS[theme.kind]; let all = sites.get(key); if (all) return all; if (sites.size > 120) sites.clear(); all = [];
  const { hearts, city } = heartsOf(s);
  for (let b = 1; b < GZ; b += STRIDE) for (let a = 1; a < GX; a += STRIDE) {
    const k = b * GX + a, x = +(xOf(k) + (hash(k, 51, s) - 0.5) * 0.8).toFixed(3), z = +(zOf(k) + (hash(k, 52, s) - 0.5) * 0.8).toFixed(3), d = Math.min(...hearts.map((h) => Math.hypot(h.x - x, (h.z - z) * 1.2) / h.big)) * (0.55 + 0.8 * hash(k, 53, s)), far = hash(k, 54, s) < 0.035, sort = hash(k, 55, s), which = (list) => list[Math.floor(hash(k, 56, s) * list.length)];
    const name = sort > 0.83 ? which(own.great) : sort > 0.6 ? which(own.more) : which(own.homes), need = (far ? 25 + 320 * hash(k, 57, s) : 0.8 * d ** 3.3) + (own.homes.includes(name) ? 0 : own.great.includes(name) ? 45 : 14);
    const turn = +((hash(k, 75, s) - 0.5) * 0.7).toFixed(3), off = Math.hypot(city.x - x, (city.z - z) * 1.2); all.push({ x, z, name, need, turn, rank: need }); if (off < 9) all.push({ x, z, name: own.wonder, need: 130 + 6 * off, turn, rank: off - 1000 });
  }
  all.push(...centersOf(s, city)); all.sort((p, q) => p.rank - q.rank); sites.set(key, all); return all;
}
const planned = new WeakMap();
// How many parts of a building are on by now: all of them, but a column, a stair or a tower only has as many as what lies round it is known for, and -1 if it is not begun.
// Once the game is over every one of them stands there, so that nothing the player saw is missing, but where hardly anything was found round it there is only the stump: what was looked at can only be told roughly from a link.
// On clay that is as good as known it is begun at once, and is whole when a good half of what lies round it has been explored (WIDELY).
const ROUGHLY = 0.3, WIDELY = 0.6, stageAt = (p, land) => { const q = squareOf(p.x, p.z), got = land.got[q], by = land.done ? ROUGHLY : land.safe[q] ? WIDELY : 0; return stageOf(p, by ? Math.max(got, BEGUN + (DONE - BEGUN) * Math.min(1, got / by)) : got); };
export const dueOn = (p, theme, game, land) => (isCenter(p.name) ? stageAt(p, land) : workOf(p, theme, game).parts.length);
// The places of a level: { sure: those that can be built on, maybe: those that nobody can tell yet, wait: those of them whose clay is kept free, since they may well be built on }, the soonest first, each no matter whether it is built on already.
// stood: the columns, stairs and towers that stand there already: [{ name, x, z, turn }]. Those stay where they are, and there is no second one for them.
export function planOf(land, theme, game = 0, stood = []) {
  const key = `${theme.kind} ${theme.seed} ${game} ${stood.map((c) => `${c.name},${c.x},${c.z}`).join(' ')}`, had = planned.get(land); if (had?.key === key) return had; const own = WORLDS[theme.kind], sure = [], maybe = [], wait = [], slots = new Set(), others = new Map(); let one = false;
  for (const { name, x, z, turn = 0 } of stood) { const slot = slotOf({ name, x }, slots); slots.add(slot); sure.push({ name, x, z, turn, slot, need: 0, rank: -2000 }); }
  if (land.floors) for (const c of sitesOf(theme, game)) {
    if (c.rank > FULL) break; if (c.need > FULL) continue; const wonder = c.name === own.wonder; if ((wonder && one) || slots.has(c.slot)) continue; const w = LOTS[c.name], k = Math.round((c.z - Z0) / GRID) * GX + Math.round((c.x - X0) / GRID), high = w.tall + Math.max(0, rise(c.x, c.z, theme)); if (land.dug[k] < w.r - 0.45 || (c.slot && land.dug[k] < w.r + LEEWAY) || !clear(c.x, c.z, w.r, high, land.real)) continue;
    const home = own.homes.includes(c.name), by = (o) => { const d = Math.hypot(o.x - c.x, o.z - c.z); return d < LOTS[o.name].r + w.r + LANE || (!home && o.name === c.name && d < APART) || (c.slot && o.slot && d < SPREAD); }; if (sure.some(by)) continue;
    const near = land.near[k] <= w.r + NEAR + (c.slot ? BEYOND : 0), free = near && clear(c.x, c.z, w.r, high, land.known);
    // Of a column, a stair or a tower there is one to a slot. Those are what a level is known by, so they do not wait for the best place there may be: the first that can be built on by now will do, unless there may yet be room for a larger one.
    // As long as there is none, the clay of the best few is kept free.
    if (c.slot) { const o = others.get(c.slot); if (free && stageAt(c, land) >= 0 && (!o || o.name === c.name) && !maybe.some((m) => m.slot !== c.slot && by(m))) { for (const l of [maybe, wait]) for (let i = l.length; i--;) if (l[i].slot === c.slot) l.splice(i, 1); sure.push(c); slots.add(c.slot); continue; } if (!o) others.set(c.slot, { name: c.name, n: 1 }); else if (o.n++ > KEPT) continue; }
    else if (free && !maybe.some(by) && due(land, c.x, c.z, 'building')) { sure.push(c); one ||= wonder; continue; }
    maybe.push(c); if (near && land.open && !wait.some(by)) wait.push(c); one ||= wonder;
  } const out = { key, sure, maybe, wait }; planned.set(land, out); return out;
}
// The columns, stairs and towers there are in a world.
export const stoodIn = (world) => [...(world?.plots.values() || [])].filter((p) => isCenter(p.name));

// ---- What comes next in the towns: { kind: 'road', road, yard } or { kind: 'plot', plot }, or null when there is nothing.
export function nextTask(world, land, theme, game = 0) {
  const own = WORLDS[theme.kind], { known } = land; if (!own || theme.slab === false || !land.floors) return null; const plots = [...world.plots.values()], s = saltOf(theme, game), up = plots;
  // From the door of each to the nearest path or the next door, and what belongs round it. And if a path was lost, whatever that has cut off is joined on again.
  const plan = planOf(land, theme, game, stoodIn(world)), kept = [...plan.sure, ...plan.maybe].filter((c) => !plots.some((p) => Math.hypot(p.x - c.x, p.z - c.z) < LOTS[p.name].r + LOTS[c.name].r + 2 * SEAM)), no = groundOf(land, world, kept), needs = new Map(plan.sure.map((c) => [`${c.x},${c.z}`, c.need])), soon = (p) => needs.get(`${p.x},${p.z}`) ?? p.id / 1e4;
  // Buildings first, so that paths know where to go: of those that belong here by now the soonest. What was built already stays, whatever the plan says.
  const wilds = wildsOf(world), steps = [...stepsOf(world), ...wilds], field = gaps(plots, steps), free = (list) => list.filter((t) => !wilds.some((o) => Math.hypot(t[0] - o[0], t[1] - o[1]) < wide(t) + wide(o) - 0.03)); for (const c of plan.sure) {
    const w = LOTS[c.name], k = Math.round((c.z - Z0) / GRID) * GX + Math.round((c.x - X0) / GRID); if (plots.some((p) => Math.hypot(p.x - c.x, p.z - c.z) < LOTS[p.name].r + w.r + 2 * SEAM || (p.name === own.wonder && c.name === own.wonder)) || field.paths[k] < w.r - 0.4 || steps.some((t) => Math.hypot(t[0] - c.x, t[1] - c.z) < w.r + wide(t) + 0.05)) continue;
    return { kind: 'plot', plot: { id: world.next, name: c.name, x: c.x, z: c.z, turn: c.turn, n: dueOn(c, theme, game, land), yard: false } };
  }
  for (const p of up) if (!p.yard) {
    const mine = soon(p), others = up.filter((o) => soon(o) < mine);
    const way = reach(no, others, world.roads.values()), k = cheapest(way, no, p), path = k >= 0 && pathTo(way, k, p, known, stepsOf(world)) || [], steps = free([...path, ...yardOf(p, world, [...stepsOf(world), ...path], known, own.bits, s, kept)]); return { kind: 'road', road: run(world, path.length ? way.start[k].id : null, p.id, steps, world.plots), yard: p.id };
  }
  const groups = towns(world); if (groups.length > 1) for (const group of groups.slice(1)) {
    const mine = group.filter((p) => p.yard); if (!mine.length) continue; const ids = new Set(group.map((p) => p.id)), way = reach(no, mine, []); let k = -1, to = null; for (const p of up) if (!ids.has(p.id)) { const n = cheapest(way, no, p); if (n >= 0 && (k < 0 || way.cost[n] < way.cost[k])) { k = n; to = p; } }
    const path = to && free(pathTo(way, k, to, known, stepsOf(world)) || []); if (path?.length) return { kind: 'road', road: run(world, way.start[k].id, to.id, path, world.plots) };
  }
  return null;
}
// Whatever is built on, or may be: [x, z, how far out].
const taken = (world, land, theme, game) => [...world.plots.values(), ...planOf(land, theme, game, stoodIn(world)).wait].map((p) => [p.x, p.z, LOTS[p.name].r + 0.12]);
// ---- What is left over between what was found is trimmed, a piece at a time.
const TIERS = [0.72, 0.5, 0.36, 0.2], FINER = 4, CLOSE = 0.04, trims = new WeakMap(), pieces = new Map();      // how big things are, the big ones first, how many spots there are to a square each way, and how close together they stand. pieces: what was worked out for a piece of clay stays, as long as all is as it was round it
// What there still is to do on such clay: roads that hold what is to be set down, and in `cut` the squares whose ground is to be worked.
function trimming(world, land, theme, game) {
  if (!land.cuts.length) return []; const roads = [...world.roads.values()], done = workedOn(world), there = [...roads.flatMap((r) => stoodOn(r).map((t) => [t[0], t[1], wide(t)])), ...taken(world, land, theme, game)], plan = trimPlan(land, theme, saltOf(theme, game));
  const now = dueSquare(land); return land.cuts.flatMap(({ id, list }) => { const raw = list.filter((q) => !done.has(q) && now(q)), steps = plan.get(id).filter((t) => due(land, t[0], t[1], 'thing') && !there.some(([x, z, r]) => Math.hypot(t[0] - x, t[1] - z) < r + wide(t))); return raw.length || steps.length ? [{ ...run(world, 'trim', null, steps), ...(raw.length && { cut: raw }) }] : []; });
}
// Along the edge of what was found, on clay that is most likely to stay as it is even if what lies further in is not known yet: what comes up with a discovery (crew.js). Every place has the one thing that belongs there, from the game's own number, and it is there in the
// finished sculpture as well: these are set down before all else that is wild, and that goes round them. Some are as big as a bush or a rock (EDGES), and most are tiny.
const EDGES = [{ far: 3.2, of: 0.16, sizes: [0.72, 0.56], tall: 1.6, by: 141 }, { far: 2.5, of: 0.45, sizes: [0.34, 0.28, 0.22], tall: 0.5, by: 121 }];      // how far from what was found that goes, on how many of its squares there is one, how big they are, and how tall they may be
// They lie in heaps and leave gaps: how thick they are round a square, from hardly any to twice as many.
const thick = (q, s) => { const x = q % COLS / 4, y = Math.floor(q / COLS) / 4, i = Math.floor(x), j = Math.floor(y), a = slope(x - i), b = slope(y - j), at = (p, r) => hash(i + p, j + r, s + 151); return 2 * slope((at(0, 0) * (1 - a) + at(1, 0) * a) * (1 - b) + (at(0, 1) * (1 - a) + at(1, 1) * a) * b); };
function verging(world, land, theme, game) {
  const s = saltOf(theme, game), there = [...[...world.roads.values()].flatMap((r) => stoodOn(r).map((t) => [t[0], t[1], wide(t)])), ...taken(world, land, theme, game)], steps = [], { likely, real } = land;
  for (const { far, of, sizes, tall, by } of EDGES) {
    const kinds = [...new Set([...WILD[theme.kind], ...WORLDS[theme.kind].bits])].filter((m) => BITS[m][1] * 0.62 <= sizes[0] && BITS[m][1] * 1.1 >= sizes.at(-1) && BITS[m][2] * 0.62 <= tall); if (!kinds.length) continue;
    for (let q = 0; q < likely.length; q++) {
      if (!likely[q] || !(q % COLS) || hash(q, by, s) > of * thick(q, s)) continue; const x = +(q % COLS + (hash(q, by + 1, s) - 0.5) * 0.9).toFixed(2), z = +(Math.floor(q / COLS) + (hash(q, by + 2, s) - 0.5) * 0.9).toFixed(2); if (land.near[Math.round((z - Z0) / GRID) * GX + Math.round((x - X0) / GRID)] > far || !due(land, x, z, 'thing')) continue;
      const id = keyOf(...cellOf(x, z)), m = kinds[Math.floor((hash(q, by + 5, s) < 0.45 ? hash(id, by + 3, s) : hash(q, by + 4, s)) * kinds.length)], round = ([i, j]) => Math.abs(i - x) < 5 && Math.abs(j - z) < 5, known = { floors: real.floors.filter(round), walls: real.walls.filter(round) };
      for (const r of sizes) { const k = +(r / BITS[m][1]).toFixed(2); if (k < 0.6 || k > 1.1) continue; const t = [x, z, (hash(q, by + 6, s) - 0.5) * (m === 'graves' || m === 'tent' ? 0.8 : 6.28), m, k]; if (!sureOf(likely, x, z, wide(t)) || there.some(([a, b, c]) => Math.hypot(a - x, b - z) < c + wide(t) + CLOSE) || !clear(x, z, wide(t), BITS[m][2] * k + Math.max(0, rise(x, z, theme)), known, 'trim')) continue; steps.push(t); there.push([x, z, wide(t)]); break; }
    }
  }
  return steps.length ? [run(world, 'trim', null, steps)] : [];
}
// Whether all the clay under something is of this sort.
function sureOf(is, x, z, r) { for (let j = Math.round(z - r); j <= Math.round(z + r); j++) for (let i = Math.round(x - r); i <= Math.round(x + r); i++) if (!is[squareOf(i, j)]) return false; return true; }
// The squares whose ground has been worked.
const workedOn = (world) => new Set([...world.roads.values()].flatMap((r) => r.cut || []));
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
const CELL = 5, LEAST = 0.38, MOST = 14, TWO = 0.72;      // how wide a stretch is, what is too small to put anything in, how many things a trimmed piece has at the most, and how much of a stretch is one of two things
// How much room there is at every spot for something wild, and 0 where it is not wanted yet: where clay is not ripe, or is kept for a building.
export function wildRoom(world, land, theme, game = 0, roads = [...world.roads.values()]) {
  const { lots, paths } = gaps([...world.plots.values(), ...planOf(land, theme, game, stoodIn(world)).wait], roads.flatMap((r) => r.steps)), out = new Float32Array(GX * GZ); for (let k = 0; k < out.length; k++) { const f = Math.min(land.wild[k], lots[k] - 0.12, paths[k] - 0.02); if (f >= LEAST) out[k] = f; } return out;
}
const GENTLE = [1.4, 3.2];      // how far from what was found it begins to rise, and over how long a way
const cellOf = (x, z) => [Math.floor((x - X0) / CELL), Math.floor((z - Z0) / CELL)], keyOf = (i, j) => j * 100 + i;
// high: how high it is, worn: how much of a texture it has, and other: how much of that is of the other tool (slab.js).
export const GROUND = { x0: X0, z0: Z0, step: GRID, w: GX, h: GZ, wide: CELL };
// The ground as it is now, on the grid: how high, and how much of it has a texture. Its squares are worked one by one, but it rises and dips as if they all had been, if enough of those round a spot are. at: in games from before that whole stretches were. Under a building it is level.
const MILD = 2;      // over how many squares it rises where the worked ground ends
const POOL = /^pond/;      // water lies level
export function lieOf(world, land, theme, roads = world.roads.values()) {
  const done = new Set(), cells = new Uint8Array(COLS * ROWS), high = new Float32Array(GX * GZ), worn = new Float32Array(GX * GZ), other = new Float32Array(GX * GZ), lies = []; for (const r of roads) { if (r.lie) lies.push(r.lie); if (r.at) done.add(keyOf(...r.at)); if (r.cut) for (const q of r.cut) cells[q] = 1; } if (!done.size && !cells.some(Boolean)) return { high, worn, other };
  const on = new Float32Array(GX * GZ); for (let k = 0; k < on.length; k++) on[k] = cells[squareOf(xOf(k), zOf(k))]; const much_ = blurred(on, MILD / GRID);
  for (let k = 0; k < high.length; k++) if (on[k]) worn[k] = slope((land.near[k] - 0.6) / 0.35);
  for (let k = 0; k < high.length; k++) { const x = xOf(k), z = zOf(k), u = (x - X0) / CELL - 0.5, v = (z - Z0) / CELL - 0.5, i = Math.floor(u), j = Math.floor(v), a = slope(u - i), b = slope(v - j), is = (p, q) => (done.has(keyOf(i + p, j + q)) ? 1 : 0), much = (is(0, 0) * (1 - a) + is(1, 0) * a) * (1 - b) + (is(0, 1) * (1 - a) + is(1, 1) * a) * b, up = Math.max(much, slope(much_[k] * 2 - 1)); if (!up) continue;
    if (much) worn[k] = Math.max(worn[k], slope(much * 2) * slope((land.near[k] - 1.1) / 0.9)); high[k] = rise(x, z, theme) * up * slope((land.near[k] - GENTLE[0]) / GENTLE[1]) * slope((Math.min(x - EDGE.x0, EDGE.x1 - x, z - EDGE.z0, EDGE.z1 - z) - 0.5) / 2); }
  // What was pressed together: mounds and hollows, and where the ground was worked with the other tool. Never by a floor, and never steep.
  for (const lie of lies) over(lie.x, lie.z, lie.r + 0.5, (k, dx, dz) => { const by = slope((land.near[k] - 1.1) / 1.1), h = humpOf(lie, xOf(k), zOf(k)) * by; if (h) high[k] = Math.max(-0.38, Math.min(0.68, high[k] + h)); if (lie.g) other[k] = Math.max(other[k], slope((lie.r + 0.25 - Math.hypot(dx, dz)) / 0.75)); });
  // Level under what stands there, and under water. By the nearest one, where there are two.
  const by = new Float32Array(GX * GZ).fill(9), level = new Float32Array(GX * GZ); for (const [X, Z, r] of [...[...world.plots.values()].map((p) => [p.x, p.z, LOTS[p.name].r]), ...[...world.roads.values()].flatMap((o) => o.steps.filter((t) => POOL.test(t[3])).map((t) => [t[0], t[1], wide(t)]))]) { const c = liftAt(high, X, Z); over(X, Z, r + 1.2, (k, dx, dz) => { const d = Math.hypot(dx, dz) - r; if (d < by[k]) { by[k] = d; level[k] = c; } }); }
  for (let k = 0; k < high.length; k++) if (by[k] < 1.2) high[k] = (level[k] + (high[k] - level[k]) * slope((by[k] - 0.4) / 0.8)) * slope((land.near[k] - 1.4) / 0.4); return { high, worn, other };
}
// The middling of all that is so many spots of the grid round each, both ways.
function blurred(a, n) {
  let from = a; for (const [step, len] of [[1, GX], [GX, GZ]]) { const to = new Float32Array(a.length); for (let k = 0; k < to.length; k++) { const i = step === 1 ? k % GX : Math.floor(k / GX); let sum = 0, all = 0; for (let j = Math.max(-n, -i); j <= Math.min(n, len - 1 - i); j++) { sum += from[k + j * step]; all++; } to[k] = sum / all; } from = to; } return from;
}
// How high the ground is anywhere, from that grid. slab.js has the same in its shader.
export function liftAt(high, x, z) {
  const u = (x - X0) / GRID, v = (z - Z0) / GRID, i = Math.round(u), j = Math.round(v), a = u - i, b = v - j, U = [0.5 * (0.5 - a) ** 2, 0.75 - a * a, 0.5 * (0.5 + a) ** 2], V = [0.5 * (0.5 - b) ** 2, 0.75 - b * b, 0.5 * (0.5 + b) ** 2]; let h = 0;
  for (let q = 0; q < 3; q++) for (let p = 0; p < 3; p++) { const X = i + p - 1, Z = j + q - 1; if (X >= 0 && Z >= 0 && X < GX && Z < GZ) h += U[p] * V[q] * high[Z * GX + X]; } return h;
}
// Where a thing sits that goes out so far: as low as the lowest ground under it, so that nothing shows below it.
export const seatOf = (high, x, z, r) => (r < 0.3 ? liftAt(high, x, z) : Math.min(liftAt(high, x, z), ...[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => liftAt(high, x + a * r * 0.8, z + b * r * 0.8))));
const railsIn = (world) => [...world.roads.values()].filter((r) => r.a === 'rails'), moreRails = (world, land) => world.plots.size >= 3 && railsIn(world).length < Math.min(5, land.floors / 55);
function railTask(world, land, theme, game) { if (!RAILS.has(theme.kind) || !moreRails(world, land)) return null; const steps = railsOf(world, land, wildRoom(world, land, theme, game), saltOf(theme, game)); return steps && run(world, 'rails', null, steps); }
// What there still is to do in the wild, stretch by stretch: what is to be set down, and in `cut` the squares whose ground is to be worked.
// before: the plan of the first time, when it is the second. What is planned as if nothing were out there yet, so that it is the same whatever was put there first, leaves gaps where it met with that, and those are filled the second time. Whatever is planned and not due yet has its place kept.
function wilding(world, land, theme, game, before = null) {
  const again = !!before, roads = [...world.roads.values()], there = again ? roads.flatMap((r) => r.from || []) : roads.filter(soft).flatMap(stoodOn), s = saltOf(theme, game), plan = wildPlan(wildRoom(world, land, theme, game, again ? [...roads.map((r) => ({ steps: stoodOn(r) })), { steps: [...before.values()].flat().filter((t) => !due(land, t[0], t[1], 'thing')) }] : roads.filter((r) => !soft(r))), land.known, theme, s), now = dueSquare(land);
  const homes = taken(world, land, theme, game), done = workedOn(world), raw = new Map(); for (let q = 0; q < land.ripe.length; q++) if (land.may[q] && q % COLS && !done.has(q) && now(q)) { const id = keyOf(...cellOf(q % COLS, Math.floor(q / COLS))); if (!raw.has(id)) raw.set(id, []); raw.get(id).push(q); }
  return { plan, list: [...new Set([...plan.keys(), ...raw.keys()])].sort((a, b) => a - b).flatMap((id) => { const steps = (plan.get(id) || []).filter((t) => due(land, t[0], t[1], 'thing') && !there.some((o) => Math.hypot(o[0] - t[0], o[1] - t[1]) < wide(t) + wide(o) - 0.03) && !homes.some(([x, z, r]) => Math.hypot(x - t[0], z - t[1]) < r + wide(t) - 0.15)), cut = raw.get(id); return steps.length || cut ? [{ ...run(world, null, null, steps), ...(cut && { cut }) }] : []; }) };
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
function railsOf(world, land, room, s) {
  const have = railsIn(world), n = have.length, R = BITS.cave[1], K = sizeOf('cave'), S = BITS.track[0] * 0.55, no = groundOf(land, world), { known } = land;
  for (const r of world.roads.values()) if (!isWild(r)) for (const [x, z] of r.steps) over(x, z, 0.75, (k) => { no[k] = 1; }); const olds = have.flatMap((r) => r.steps.filter((t) => t[3] === 'cave')), spots = []; for (let k = 0; k < room.length; k++) if (room[k] >= R && due(land, xOf(k), zOf(k), 'building') && !no[k + 4 * GX] && !no[k + 5 * GX] && olds.every((t) => Math.hypot(t[0] - xOf(k), t[1] - zOf(k)) > 9)) spots.push([hash(k, 91 + n, s), k]); spots.sort((a, b) => a[0] - b[0]);
  const good = (k) => { const x = xOf(k), z = zOf(k); return clear(x, z, R, BITS.cave[2], known, true); }, block = (no, k, v) => { const was = []; over(xOf(k), zOf(k), R, (q, dx, dz) => { if (Math.hypot(dx, dz) < R) { was.push([q, no[q]]); no[q] = v; } }); return was; }, mouth = (k) => [xOf(k), zOf(k) + 0.62 * K]; let tries = 0;
  for (const [, a] of spots) { if (tries++ > 14) break; if (!good(a)) continue; const was = block(no, a, 1), start = a + 5 * GX; if (!no[start]) {
    const way = reach(no, [], [{ id: 0, steps: [[xOf(start), zOf(start), 0]] }]); for (const [, b] of spots) { const end = b + 5 * GX, c = way.cost[end]; if (c < 5 || c > 13 || Math.hypot(xOf(a) - xOf(b), zOf(a) - zOf(b)) < 2 * R + 0.6 || !good(b)) continue; let line = []; for (let q = end; q >= 0; q = way.from[q]) line.unshift([xOf(q), zOf(q)]); if (line.some(([x, z]) => Math.hypot(x - xOf(b), z - zOf(b)) < R)) continue; line = [mouth(a), ...line, mouth(b)];
      for (let i = 0; i < 4; i++) line = line.map((p, n) => (n && n < line.length - 1 ? [0, 1].map((c) => (line[n - 1][c] + 2 * p[c] + line[n + 1][c]) / 4) : p)); const steps = along(line, S, S / 2).map(([x, z, t]) => [x, z, t, 'track']); if (steps.length < 5 || !steps.every((t) => stepClear({ b: null }, t, known))) continue; steps[Math.floor(steps.length * (0.3 + 0.4 * hash(a, 92, s)))][3] = 'track-cart';
      return [[xOf(a), zOf(a), 0, 'cave'], ...steps, [xOf(b), zOf(b), 0, 'cave']]; } }
    for (const [q, v] of was) no[q] = v; } return null;
}
// ---- All that belongs on a level by now and is not there yet: it is put into the world, and told of one piece at a time, since a whole level takes a moment. { plot } or { road }.
// The towns come first, and what is wild goes round them. Nothing that is there already has to make way for anything.
export function* growing(world, land, theme, game = 0) {
  if (!WORLDS[theme.kind] || theme.slab === false || !land.floors) return; const lay = (road) => { const r = { ...road, id: world.next++ }; world.roads.set(r.id, r); return { road: r }; };
  for (const p of world.plots.values()) if (isCenter(p.name) && dueOn(p, theme, game, land) > p.n) { p.n = dueOn(p, theme, game, land); yield { plot: p }; }
  for (let i = 0; i < 900; i++) {
    const t = nextTask(world, land, theme, game); if (!t) break; if (t.kind === 'plot') { world.plots.set(t.plot.id, t.plot); world.next++; yield { plot: t.plot }; continue; }
    if (t.yard) world.plots.get(t.yard).yard = true; if (t.road.steps.length) yield lay(t.road); else yield {};
  }
  for (let i = 0; i < 9; i++) { const road = railTask(world, land, theme, game); if (!road) break; yield lay(road); }
  for (const road of verging(world, land, theme, game)) yield lay(road);
  for (const road of trimming(world, land, theme, game)) yield lay(road);
  let before = null; for (let n = 0; n < 2; n++) { const { plan, list } = wilding(world, land, theme, game, before); before = plan; for (const road of list) yield lay(road); }
  for (let n = 0; n < 4; n++) { const heaps = yield* gathering(world, land, theme, game); if (!heaps.length) break; for (const heap of heaps) { const road = press(world, heap); if (road) yield lay(road); } }
}
// ---- Where small things have come up too close together, and what they are pressed into: [{ from: the small things, steps: what stands there instead, trim, lie }]. lie: how the ground changes: { x, z, r: how far out, h: how much higher, g: how much of it is worked with the other tool }.
// It takes a while, so it can be left off after each of them (null). It waits until all that lies round them has been explored, and all that belongs there is there: then it is done once and for all.
const SETTLED = 0.94, UP = [0.42, 0.14], DOWN = [0.26, 0.08], ROOMY = 1.3, SLANT = 0.28;      // how much of what lies round it has to be explored, how much the ground rises or sinks (at the least, and how much more), how far out that goes at the least, and how much of what stands there may be in the ground where that slants
function* gathering(world, land, theme, game) {
  const s = saltOf(theme, game), roads = [...world.roads.values()], small = []; for (const r of roads) if (soft(r) && !r.from) for (const t of r.steps) if (isSmall(r, t) && land.own[squareOf(t[0], t[1])] >= SETTLED) small.push(t); if (small.length < MANY) return [];
  const all = roads.flatMap((r) => r.steps), lots = [...world.plots.values()], near = (x, z) => land.near[Math.round((z - Z0) / GRID) * GX + Math.round((x - X0) / GRID)], lies = roads.flatMap((r) => (r.lie ? [r.lie] : [])), cut = new Set(land.cuts.flatMap((c) => c.list)), out = [], heaps = heapsOf(small, s), gone = new Set();
  const { floors, walls } = land.known, dug = new Set([...floors, ...walls].map(([x, y]) => y * COLS + x)), whole = (t, { x, z }) => { for (let i = 0; i <= 8; i++) if (dug.has(squareOf(t[0] + ((x - t[0]) * i) / 8, t[1] + ((z - t[1]) * i) / 8))) return false; return true; };      // what is pushed there goes over whole clay only
  for (const heap of heaps) {
    yield null; const m = middle(heap), from = heap.filter((t) => whole(t, m)); if (from.length < MANY) continue; const mine = new Set(from), rest = [...all.filter((t) => !mine.has(t) && !gone.has(t) && Math.hypot(t[0] - m.x, t[1] - m.z) < 6), ...out.flatMap((h) => h.steps)], known = { floors: floors.filter(([x, y]) => Math.abs(x - m.x) < 6 && Math.abs(y - m.z) < 6), walls: walls.filter(([x, y]) => Math.abs(x - m.x) < 6 && Math.abs(y - m.z) < 6) };
    const free = (x, z) => Math.min(...rest.map((t) => Math.hypot(t[0] - x, t[1] - z) - wide(t)), ...lots.map((p) => Math.hypot(p.x - x, p.z - z) - LOTS[p.name].r - SEAM), 9) - 0.04, base = (x, z) => Math.max(0, rise(x, z, theme));
    const spots = [[m.x, m.z]]; for (const d of [0.4, 0.8, 1.2]) for (let a = 0; a < 8; a++) spots.push([m.x + d * Math.cos(a * 0.785), m.z + d * Math.sin(a * 0.785)]); const luck = (n) => hash(Math.round(m.x * 9), Math.round(m.z * 9), s + n), size = (t) => wide(t) + BITS[t[3]][2] * (t[4] ?? 1), large = [...from].sort((a, b) => size(b) - size(a) || a[0] - b[0]);      // one or two of them stay where only the ground changes, so that it is not bare
    const make = {
      piece: () => { for (const [model, more] of setsAt(theme.kind, m.x, m.z, s, from)) for (const by of [1.05, 0.9, 0.76]) for (const [X, Z] of spots) { const x = +X.toFixed(2), z = +Z.toFixed(2), k = +(more * by).toFixed(2), r = BITS[model][1] * k; if (free(x, z) < r) continue; const wild = clear(x, z, r, BITS[model][2] * k + base(x, z), known, true), trim = !wild && cut.has(squareOf(x, z)) && clear(x, z, r, BITS[model][2] * k + base(x, z), known, 'trim'); if (!wild && !trim) continue; return { from, trim, steps: [[x, z, +((luck(171) - 0.5) * 1.2).toFixed(2), model, k]] }; } return null; },
      land: (h, g) => { const x = +m.x.toFixed(2), z = +m.z.toFixed(2), r = +Math.min(1.9 + 0.7 * luck(172), near(x, z) - 0.7).toFixed(2); if (r < ROOMY || lies.some((o) => Math.hypot(o.x - x, o.z - z) < (o.r + r) * 0.8)) return null; const lie = { x, z, r, h: +h.toFixed(2), g }, even = (t) => { const w = wide(t), at = [[0, 0], [w, 0], [-w, 0], [0, w], [0, -w]].map(([a, b]) => humpOf(lie, t[0] + a, t[1] + b)); return at[0] - Math.min(...at) < SLANT * BITS[t[3]][2] * (t[4] ?? 1); }, stays = large.filter(even).slice(0, from.length > MANY ? 2 : 1); if (h && lots.some((p) => Math.hypot(p.x - x, p.z - z) < LOTS[p.name].r + r * 0.75)) return null; const raised = (t) => clear(t[0], t[1], wide(t) - 0.02, BITS[t[3]][2] * (t[4] ?? 1) + base(t[0], t[1]) + humpOf(lie, t[0], t[1]), known, 'trim');
        if (h > 0 && (base(x, z) > 0.26 || !clear(x, z, r * 0.45, h + base(x, z), known, 'trim') || [...stays, ...rest].some((t) => t[3] && humpOf(lie, t[0], t[1]) > 0.03 && !raised(t)))) return null; if (h && rest.some((t) => t[3] && !even(t))) return null; if (h < 0 && rise(x, z, theme) < -0.1) return null; return { from: from.filter((t) => !stays.includes(t)), steps: [], lie }; },
      hill: () => make.land(UP[0] + UP[1] * luck(173), luck(174) < 0.5 ? 1 : 0), hollow: () => make.land(-DOWN[0] - DOWN[1] * luck(173), 1), ground: () => make.land(0, 1),
    };
    for (const sort of sortsAt(m.x, m.z, s)) { yield null; const to = make[sort](); if (!to) continue; for (const t of to.from) gone.add(t); if (to.lie) lies.push(to.lie); out.push(to); break; }
  } return out;
}
// It is done: they are gone from where they were, and what they have become is in the world. The same small things are kept in `from`, so that crew.js can show it.
function press(world, { from: all, steps, trim, lie }) { const there = new Set([...world.roads.values()].flatMap((r) => r.steps)), from = all.filter((t) => there.has(t)); if (from.length < MANY - 2) return null; const gone = new Set(from);      // in the meantime a floor may have been found under some
  for (const [id, r] of world.roads) { if (!soft(r) || r.from || !r.steps.some((t) => gone.has(t))) continue; r.steps = r.steps.filter((t) => !gone.has(t)); if (!r.steps.length && !r.cut && !r.at) world.roads.delete(id); } return { ...run(world, trim ? 'trim' : null, null, steps), from, ...(lie && { lie }) }; }
// The same for a game that is over, so that no floor of the finished sculpture has bare clay on it: then there is nowhere left to look.
const fitting = (stood, at) => { const real = found(at); return (stood || []).filter((c) => isCenter(c.name) && clear(c.x, c.z, LOTS[c.name].r, LOTS[c.name].tall, real)); };
// A world with nothing in it yet but those.
export function begunWith(stood, at) { const world = emptyWorld(); for (const { name, x, z, turn } of fitting(stood, at)) { const id = world.next++; world.plots.set(id, { id, name, x, z, turn, n: 0, yard: false }); } return world; }
export function finish(world, at, theme, game = 0) { for (const _ of finishing(world, at, theme, game)); return world; }
// The columns, stairs and towers of a level whose game is over, without all the rest: [{ name, x, z, turn }].
// stood: where they stood while it was played, if that is known. It is in the player's own game, but not in a link: there they may stand a little way off, in the same stretch of the slab.
export function centersAt(at, theme, game = 0, stood = []) { if (!WORLDS[theme.kind] || theme.slab === false) return []; const land = survey(at, true); return planOf(land, theme, game, fitting(stood, at)).sure.filter((c) => c.slot).map(({ name, x, z, turn }) => ({ name, x, z, turn })); }
export const finishing = (world, at, theme, game = 0) => growing(world, survey(at, true), theme, game);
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
  const plots = [...world.plots.values()].filter((p) => p.id !== w.id), mine = new Set([...world.roads.values()].filter((r) => r.a === w.id || r.b === w.id).map((r) => r.id)), steps = [...stepsOf(world, mine), ...wildsOf(world)];
  return pick(land, gaps(plots, steps), w, plots, steps, avoid, (x, z, gap) => { const dx = x - w.x, dz = z - w.z, d = Math.hypot(dx, dz); if (d < 0.5) return null; const k = hero ? Math.max(0, Math.min(1, ((hero.x - w.x) * dx + (hero.z - w.z) * dz) / (d * d))) : 0; return d + Math.min(4, Math.max(0, gap)) * 0.6 + (hero && Math.hypot(w.x + dx * k - hero.x, w.z + dz * k - hero.z) < w.r + 1.2 ? 12 : 0); }, s);
}
