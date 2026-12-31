// What the thirteen classes build in the dungeon, where their hero has done great deeds (claim.js says where). Every class has a building for each rank a place can have (WORLDS in diorama.js):
//   homes   what most of them live in: one that is tall and one that is low      more    what a village needs besides
//   flat    for a place where nothing may stand, such as a pond                  great   what they are proud of
//   wonder  what makes it a city: their great building, as the finished sculpture has it (sculpture/halls)
//   wild    what the land between is like
// They are modelled in models/scenery, a file to a class. SIZES says how far out each goes from its middle, and how tall it is, as it was modelled: test/claim.test.js measures them. There is no three.js here.
export const HOLDS = {
  archeologist: { homes: ['dig-tent', 'dig-house'], more: 'dig-stele', flat: 'dig-trench', great: 'dig-head', wonder: 'dig-pyramid', wild: ['palm', 'dig-heap', 'boulders', 'urn', 'fallen-column'] },
  barbarian: { homes: ['horde-tent', 'horde-hut'], more: 'horde-post', flat: 'horde-fire', great: 'horde-lodge', wonder: 'horde-sword', wild: ['horde-banner', 'horde-stakes', 'boulders', 'crag', 'barrels'] },
  'cave dweller': { homes: ['cave-hut', 'cave-home'], more: 'cave-stone', flat: 'cave-fire', great: 'cave-skull', wonder: 'cave-hill', wild: ['cave-cairn', 'cave-ribs', 'boulders', 'crag', 'stalagmite'] },
  healer: { homes: ['cure-house', 'cure-ward'], more: 'cure-staff', flat: 'cure-garden', great: 'cure-temple', wonder: 'cure-spring', wild: ['poplar', 'cure-pot', 'bush', 'flowers', 'reeds', 'jar', 'tree'] },
  knight: { homes: ['realm-tower', 'realm-stable'], more: 'realm-quintain', flat: 'realm-lists', great: 'realm-gate', wonder: 'realm-castle', wild: ['realm-tree', 'realm-lances', 'flowers', 'bush', 'fence'] },
  monk: { homes: ['peace-house', 'peace-hermitage'], more: 'peace-bell', flat: 'peace-sand', great: 'peace-stupa', wonder: 'peace-mountain', wild: ['peace-pine', 'peace-flags', 'boulders', 'cave-cairn', 'bush'] },
  cleric: { homes: ['grace-house', 'grace-almshouse'], more: 'grace-candles', flat: 'grace-cloister', great: 'grace-church', wonder: 'grace-cathedral', wild: ['poplar', 'grace-lantern', 'grace-stone', 'flowers', 'bush', 'tree'] },
  rogue: { homes: ['thief-house', 'thief-den'], more: 'thief-cart', flat: 'thief-hatch', great: 'thief-pair', wonder: 'thief-tower', wild: ['thief-lamp', 'thief-loot', 'barrels', 'jar', 'blocks'] },
  ranger: { homes: ['wood-perch', 'wood-burrow'], more: 'wood-target', flat: 'wood-ring', great: 'wood-stump', wonder: 'wood-elder', wild: ['tree', 'wood-log', 'wood-saplings', 'bush', 'fir'] },
  samurai: { homes: ['dojo-turret', 'dojo-house'], more: 'dojo-torii', flat: 'dojo-pond', great: 'dojo-pagoda', wonder: 'dojo-castle', wild: ['dojo-cherry', 'dojo-lantern', 'boulders', 'reeds', 'bush'] },
  tourist: { homes: ['city-brownstone', 'city-shop'], more: 'city-stand', flat: 'city-corner', great: 'city-theatre', wonder: 'city-casino', wild: ['city-lamp', 'city-cab', 'tree', 'bush', 'pots', 'fence'] },
  valkyrie: { homes: ['north-stave', 'north-longhouse'], more: 'north-rune', flat: 'north-ship', great: 'north-hall', wonder: 'north-valhalla', wild: ['north-fir', 'north-ice', 'boulders', 'crag'] },
  wizard: { homes: ['mage-turret', 'mage-hut'], more: 'mage-orrery', flat: 'mage-circle', great: 'mage-observatory', wonder: 'mage-tower', wild: ['mage-tree', 'mage-crystal', 'toadstool', 'crystals'] },
};
export const SIZES = {
  'dig-tent': [0.65, 0.62], 'dig-house': [0.54, 0.89], 'dig-stele': [0.42, 0.69], 'dig-trench': [0.77, 0.26], 'dig-head': [0.58, 0.9], 'dig-pyramid': [0.84, 1.58],
  'horde-tent': [0.48, 1.09], 'horde-hut': [0.6, 0.76], 'horde-post': [0.28, 0.94], 'horde-fire': [0.6, 0.42], 'horde-lodge': [0.66, 1.09], 'horde-sword': [0.63, 1.54],
  'cave-hut': [0.52, 0.68], 'cave-home': [0.39, 0.91], 'cave-stone': [0.35, 0.6], 'cave-fire': [0.59, 0.38], 'cave-skull': [0.76, 0.91], 'cave-hill': [0.66, 1.51],
  'cure-house': [0.38, 0.98], 'cure-ward': [0.63, 0.64], 'cure-staff': [0.25, 1.01], 'cure-garden': [0.71, 0.24], 'cure-temple': [0.8, 1.09], 'cure-spring': [0.66, 1.62],
  'realm-tower': [0.38, 1.24], 'realm-stable': [0.62, 0.9], 'realm-quintain': [0.37, 0.82], 'realm-lists': [0.66, 0.4], 'realm-gate': [0.64, 1.31], 'realm-castle': [0.72, 1.56],
  'peace-house': [0.5, 1], 'peace-hermitage': [0.6, 0.61], 'peace-bell': [0.43, 0.75], 'peace-sand': [0.74, 0.27], 'peace-stupa': [0.69, 1.22], 'peace-mountain': [0.6, 1.56],
  'grace-house': [0.45, 1.1], 'grace-almshouse': [0.6, 0.68], 'grace-candles': [0.32, 0.79], 'grace-cloister': [0.77, 0.3], 'grace-church': [0.65, 1.27], 'grace-cathedral': [0.67, 1.54],
  'thief-house': [0.49, 1.17], 'thief-den': [0.64, 0.8], 'thief-cart': [0.48, 0.53], 'thief-hatch': [0.59, 0.39], 'thief-pair': [0.63, 1.19], 'thief-tower': [0.61, 1.53],
  'wood-perch': [0.33, 1.04], 'wood-burrow': [0.56, 0.57], 'wood-target': [0.39, 0.65], 'wood-ring': [0.59, 0.27], 'wood-stump': [0.68, 1.17], 'wood-elder': [0.59, 1.51],
  'dojo-turret': [0.47, 1.07], 'dojo-house': [0.61, 0.7], 'dojo-torii': [0.48, 0.84], 'dojo-pond': [0.65, 0.3], 'dojo-pagoda': [0.65, 1.4], 'dojo-castle': [0.76, 1.61],
  'city-brownstone': [0.45, 1.18], 'city-shop': [0.58, 0.66], 'city-stand': [0.39, 0.78], 'city-corner': [0.76, 0.53], 'city-theatre': [0.66, 1.24], 'city-casino': [0.72, 1.67],
  'north-stave': [0.47, 1.26], 'north-longhouse': [0.67, 0.91], 'north-rune': [0.33, 0.67], 'north-ship': [0.73, 0.53], 'north-hall': [0.62, 1.48], 'north-valhalla': [0.76, 1.72],
  'mage-turret': [0.32, 1.21], 'mage-hut': [0.43, 0.95], 'mage-orrery': [0.33, 0.76], 'mage-circle': [0.57, 0.26], 'mage-observatory': [0.63, 1.04], 'mage-tower': [0.46, 1.62],
};
// What of the wild land is theirs alone, as BITS in diorama.js has it: [size, how far out, how tall].
export const WILDS = {
  palm: [1.9, 0.99, 1.62], 'dig-heap': [1.6, 0.56, 0.87], 'horde-stakes': [1.6, 0.55, 0.98], 'horde-banner': [1.6, 0.37, 1.54], 'cave-ribs': [1.6, 0.56, 0.69], 'cave-cairn': [1.6, 0.34, 0.95],
  poplar: [1.9, 0.33, 1.83], 'cure-pot': [1.6, 0.41, 0.82], 'grace-stone': [1.6, 0.37, 0.90], 'grace-lantern': [1.6, 0.26, 1.35], 'realm-tree': [1.8, 0.47, 1.66], 'realm-lances': [1.6, 0.37, 1.41],
  'peace-flags': [1.6, 0.63, 1.25], 'peace-pine': [1.9, 0.67, 1.49], 'wood-log': [1.6, 0.68, 0.53], 'wood-saplings': [1.6, 0.50, 1.41], 'thief-lamp': [1.7, 0.52, 1.25], 'thief-loot': [1.6, 0.55, 0.81],
  'dojo-cherry': [1.9, 0.75, 1.83], 'dojo-lantern': [1.6, 0.45, 1.08], 'city-lamp': [1.9, 0.44, 1.35], 'city-cab': [1.9, 0.61, 0.67], 'north-fir': [1.9, 0.57, 1.85], 'north-ice': [1.6, 0.55, 1.03],
  'mage-tree': [1.9, 0.69, 1.79], 'mage-crystal': [1.6, 0.45, 0.84],
};
// What colour their roofs are, for the map, where a house is only a lump.
export const ROOFS = { archeologist: 0xc9a866, barbarian: 0xb07a48, 'cave dweller': 0xa08262, healer: 0x4f9a86, knight: 0x4a6a9a, monk: 0xd08a34, cleric: 0x6d7a8c, rogue: 0x5c6470, ranger: 0x5a8a42, samurai: 0x54687a, tourist: 0xe8b22e, valkyrie: 0x9db8c6, wizard: 0x5f4c94 };
// How much rather, or how much less, one of the wild things is taken where another would do as well: a few cabs say more than a field full of them, and it is the trees that say whose land it is.
export const RATHER = { 'city-cab': 0.5, 'grace-stone': 0.4, 'cure-pot': 0.6, 'cave-ribs': 0.5, 'horde-banner': 0.7, 'horde-stakes': 0.7, 'peace-flags': 0.6, 'realm-lances': 0.6, 'thief-loot': 0.5, 'dig-heap': 0.7, 'dojo-lantern': 0.7, 'north-ice': 0.6, 'city-lamp': 0.8, urn: 0.4, barrels: 0.5, fence: 0.6, jar: 0.6, palm: 2, 'dojo-cherry': 2.2, 'peace-pine': 2, 'north-fir': 2.2, 'realm-tree': 1.6, poplar: 1.6, 'mage-tree': 1.6, tree: 1.4 };
