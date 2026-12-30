// What tells one creature from another: "the silhouette tells you the family, and the signature tells you which one."
//
//   family       whose outline it has. Everyone of a family is built on one body
//   signature    the one thing nobody else of the family has, also when it is small and fired:
//     kind       what sort of thing that is: 'face', 'colour', 'hat', 'held', 'worn' or 'part'
//     what       which one, in a word or two. Within a family no two share it
//
// Every monster of NetHack is in here. One that has two forms under one name has '@' after it as a person, as in the registry.
const FAMILIES = {
  hero: {
    tourist: 'held camera', archeologist: 'hat fedora', barbarian: 'part bare chest', 'cave dweller': 'held club', healer: 'worn stethoscope', knight: 'hat plume', monk: 'held bare fists', cleric: 'hat mitre', ranger: 'held bow',
    rogue: 'face cloth over the nose', samurai: 'hat crescent', valkyrie: 'hat wings', wizard: 'hat tall and pointed',
  },
  'robed folk': { 'mind flayer': 'face tentacles', 'master mind flayer': 'hat crown over tentacles' },
  'small folk': { gnome: 'hat folded cap', 'gnome leader': 'hat folded cap with a gold band', 'gnomish wizard': 'hat pointed, over a beard', 'gnome ruler': 'hat crown', hobbit: 'part hair on its feet', leprechaun: 'hat tall green one', goblin: 'face long nose and ears', gremlin: 'part fins down its back' },
  dwarf: { dwarf: 'hat horns', 'dwarf leader': 'worn blue under steel', 'dwarf ruler': 'hat crown' },
  kobold: { kobold: 'worn sack for a shirt', 'large kobold': 'part two small horns', 'kobold leader': 'hat crown', 'kobold shaman': 'held staff' },
  imp: { manes: 'part claws and no horns', homunculus: 'colour green', imp: 'colour red', lemure: 'part no legs', quasit: 'part long horns', tengu: 'face beak' },
  nymph: { 'wood nymph': 'colour green', 'water nymph': 'colour blue', 'mountain nymph': 'colour brown' },
  orc: { hobgoblin: 'hat pot', orc: 'part bare head', 'hill orc': 'part a crest of hair', 'Mordor orc': 'held shield with an eye', 'Uruk-hai': 'worn white hand', 'orc shaman': 'held staff', 'orc-captain': 'worn red cape' },
  gargoyle: { gargoyle: 'part horns straight up', 'winged gargoyle': 'part wings' },
  giant: {
    giant: 'worn red shirt', 'stone giant': 'held boulder', 'hill giant': 'part wild hair', 'fire giant': 'part hair of fire', 'frost giant': 'hat horns', 'storm giant': 'held bolt of lightning', ettin: 'part two heads', titan: 'hat gold laurel', minotaur: 'face ring in the nose',
    Cyclops: 'face one eye', 'Lord Surtur': 'hat crown on fire',
  },
  ogre: { ogre: 'part bare head', 'ogre leader': 'hat horns', 'ogre tyrant': 'hat crown' },
  troll: { troll: 'held spear', 'ice troll': 'part small horns', 'rock troll': 'part blocks of stone', 'water troll': 'held trident', 'Olog-hai': 'hat helmet' },
  ape: { monkey: 'part thin tail', ape: 'colour brown', 'carnivorous ape': 'colour black', yeti: 'colour white', sasquatch: 'part long hair', owlbear: 'face owl' , bugbear: 'held mace' },
  golem: {
    'straw golem': 'hat straw', 'paper golem': 'hat folded paper', 'rope golem': 'part loose end on its head', 'gold golem': 'hat crown', 'leather golem': 'worn stitches', 'wood golem': 'part twig with leaves', 'flesh golem': 'part bolt through its neck', 'clay golem': 'face slip on its brow',
    'stone golem': 'part blocks of stone', 'glass golem': 'part two shards for horns', 'iron golem': 'hat great helm',
  },
  scientist: { 'quantum mechanic': 'part white hair on end', 'genetic engineer': 'face three eyes' },
  mummy: { 'kobold mummy': 'face snout', 'gnome mummy': 'hat pointed', 'orc mummy': 'face tusks', 'dwarf mummy': 'part beard', 'elf mummy': 'part long hair', 'human mummy': 'worn blue amulet', 'ettin mummy': 'part two heads', 'giant mummy': 'part small head on a big body' },
  zombie: {
    'kobold zombie': 'face snout', 'gnome zombie': 'hat pointed', 'orc zombie': 'face tusks', 'dwarf zombie': 'part beard', 'elf zombie': 'part long hair', 'human zombie': 'worn blue shirt', 'ettin zombie': 'part two heads', 'giant zombie': 'part small head on a big body', ghoul: 'part claws',
    skeleton: 'part bones',
  },
  lich: { lich: 'hat hood', demilich: 'part two horns', 'master lich': 'hat gold crown', 'arch-lich': 'held black book' },
  vampire: { vampire: 'worn red cape', 'vampire leader': 'hat gold band', 'Vlad the Impaler': 'hat crown' },
  wraith: { 'barrow wight': 'hat helmet', wraith: 'part no feet', Nazgul: 'hat crown on a hood', ghost: 'colour white', shade: 'colour black' },
  devil: {
    'water demon': 'colour blue', 'amorous demon': 'worn dress', 'horned devil': 'held trident', erinys: 'part feathered wings', 'barbed devil': 'part thorns', marilith: 'part six arms', vrock: 'face beak', hezrou: 'face wide mouth of a toad', 'bone devil': 'part bones',
    'ice devil': 'colour ice', nalfeshnee: 'part great belly', 'pit fiend': 'part wings of a bat', sandestin: 'face three eyes', balrog: 'part hair of fire', 'mail daemon': 'held letter', djinni: 'hat turban',
  },
  'demon prince': {
    Yeenoghu: 'face hyena', Orcus: 'part horns of a ram', Geryon: 'part tail of a snake', Dispater: 'held red book', Baalzebub: 'face eyes of a fly', Asmodeus: 'held ball of fire', Demogorgon: 'part two heads', 'Minion of Huhetotl': 'hat green feathers', Nalzok: 'face three eyes',
  },
  rider: { Death: 'held scythe', Pestilence: 'face beak', Famine: 'part thin as a stick' },
  angel: { Aleax: 'hat winged helmet', Angel: 'hat halo', Archon: 'held great sword and shield' },
  teacher: {
    'Lord Carnarvon': 'face gold glasses', Pelias: 'part bare chest', 'Shaman Karnov': 'part horns', Hippocrates: 'held green staff', 'King Arthur': 'hat crown', 'Grand Master': 'worn yellow robe', 'Arch Priest': 'hat mitre', Orion: 'held bow', 'Master of Thieves': 'hat fedora',
    'Lord Sato': 'hat crescent', Twoflower: 'held camera', Norn: 'hat blue hood', 'Neferet the Green': 'colour green',
  },
  nemesis: { 'Thoth Amon': 'worn red robe', 'Master Kaen': 'part a crest of hair', 'Master Assassin': 'face covered', 'Ashikaga Takauji': 'hat crescent', 'Dark One': 'hat black hood' },
  follower: {
    student: 'held red book', chieftain: 'hat horns', neanderthal: 'held club', attendant: 'held green potion', page: 'held sword', abbot: 'part ring of hair', acolyte: 'worn red belt', hunter: 'held bow', thug: 'part a crest of hair', ninja: 'face covered', roshi: 'part grey bun',
    guide: 'held torch', warrior: 'held spear and shield', apprentice: 'hat tall and pointed',
  },
  were: { 'wererat@': 'face long nose', 'werejackal@': 'worn red shirt', 'werewolf@': 'part beard' },
  elf: { elf: 'held nothing', 'Woodland-elf': 'held bow', 'Green-elf': 'held dagger', 'Grey-elf': 'held spear', 'elf-noble': 'hat gold laurel', 'elven monarch': 'hat crown' },
  person: {
    human: 'worn plain shirt', doppelganger: 'face none to speak of', shopkeeper: 'worn apron', guard: 'held tall shield', prisoner: 'part ball and chain', Oracle: 'held crystal ball', 'aligned cleric': 'worn blue stole', 'high cleric': 'hat mitre', nurse: 'hat cap with a cross',
    Medusa: 'hat snakes', 'Wizard of Yendor': 'hat tall and pointed', Croesus: 'hat crown',
  },
  soldier: { soldier: 'held spear', sergeant: 'held mace', lieutenant: 'worn red sash', captain: 'worn red cape', watchman: 'colour green', 'watch captain': 'held saber' },
  kop: { 'Keystone Kop': 'part black moustache', 'Kop Sergeant': 'part red moustache', 'Kop Lieutenant': 'colour light blue', 'Kop Kaptain': 'colour purple' },
  apart: { stalker: 'part no legs and no colour', 'umber hulk': 'face four eyes and jaws', xorn: 'part three of everything', 'floating eye': 'face one eye and nothing else', kraken: 'part eight arms', jellyfish: 'part bell with threads', 'gelatinous cube': 'part six sides', 'gas spore': 'face one eye in a ball', 'fog cloud': 'part heap of cloud', couatl: 'part snake with feathered wings', 'grid bug': 'part legs in a cross' },

  dog: {
    fox: 'part white tip to its tail', jackal: 'part thin, with black paws', coyote: 'part pale ruff', dingo: 'colour yellow', 'little dog': 'part small, with ears that hang', dog: 'part ears that hang', 'large dog': 'part ruff over a red collar', werejackal: 'colour red', wolf: 'colour grey', werewolf: 'part dark ruff',
    warg: 'part hump', 'winter wolf cub': 'part small and white', 'winter wolf': 'part white ruff', 'hell hound pup': 'part small, with a little fire', 'hell hound': 'part fire all down its back',
  },
  cat: { kitten: 'part small, with a big head', housecat: 'part stripes and a white tip', 'large cat': 'part white ruff', jaguar: 'part spots', lynx: 'part short tail', panther: 'colour black', tiger: 'part black stripes', 'displacer beast': 'part two long arms' },
  rat: { 'sewer rat': 'part bare tail', 'giant rat': 'part bristles down its back', 'rabid rat': 'face foam', wererat: 'colour dark', 'rock mole': 'part hands like spades', woodchuck: 'face two front teeth' },
  horse: { pony: 'part short legs', horse: 'colour brown', warhorse: 'worn red cloth', 'white unicorn': 'colour white', 'gray unicorn': 'colour grey', 'black unicorn': 'colour black', 'ki-rin': 'part wings' },
  centaur: { 'plains centaur': 'part short hair', 'forest centaur': 'hat leaves', 'mountain centaur': 'part white beard' },
  'big beast': {
    rothe: 'part horns to the side', mumak: 'worn red cloth', leocrotta: 'part long legs and a long snout', wumpus: 'face wide mouth', titanothere: 'face forked horn', baluchitherium: 'part long neck', mastodon: 'part hair on its brow', jabberwock: 'part wings on a long neck', zruty: 'face two long teeth',
    'rust monster': 'face long feelers', disenchanter: 'colour blue',
  },
  dragon: Object.fromEntries(['gray', 'gold', 'silver', 'red', 'white', 'orange', 'black', 'blue', 'green', 'yellow'].map((c) => [`${c} dragon`, `colour ${c}`])),
  'baby dragon': Object.fromEntries(['gray', 'gold', 'silver', 'red', 'white', 'orange', 'black', 'blue', 'green', 'yellow'].map((c) => [`baby ${c} dragon`, `colour ${c}`])),
  'great dragon': { 'Chromatic Dragon': 'part three heads', Ixoth: 'hat crown' },
  snake: { 'garter snake': 'part stripe along it', snake: 'part brown spots', 'water moccasin': 'face white mouth, open', python: 'part thick as an arm', 'pit viper': 'part rattle', cobra: 'part hood' },
  naga: Object.fromEntries(['red', 'black', 'golden', 'guardian'].map((c) => [`${c} naga`, `colour ${c}`])),
  'young naga': Object.fromEntries(['red', 'black', 'golden', 'guardian'].map((c) => [`${c} naga hatchling`, `colour ${c}`])),
  worm: { 'baby long worm': 'part small, with feelers', 'baby purple worm': 'colour small and purple', 'long worm': 'part two feelers', 'purple worm': 'face round mouth full of teeth', 'long worm tail': 'part no head' },
  lizard: { newt: 'part crest', gecko: 'part orange spots', iguana: 'part tall crest', 'baby crocodile': 'part short snout with teeth', lizard: 'part thin and green', chameleon: 'part broad and flat', crocodile: 'part long snout with teeth', salamander: 'part flames' },
  insect: { 'giant ant': 'colour brown', 'soldier ant': 'colour blue', 'fire ant': 'colour red', 'killer bee': 'part wings and yellow bands', 'queen bee': 'hat crown', 'giant beetle': 'part hard shell', xan: 'part wings and a red body' },
  spider: { 'cave spider': 'colour grey', 'giant spider': 'part yellow marks and fangs' },
  crawler: { centipede: 'part more legs than anyone', scorpion: 'part sting', Scorpius: 'hat crown' },

  sphere: { 'freezing sphere': 'part icicles', 'flaming sphere': 'part flames', 'shocking sphere': 'part sparks' },
  jelly: { 'blue jelly': 'colour blue', 'spotted jelly': 'part spots', 'ochre jelly': 'colour ochre' },
  slime: { 'acid blob': 'colour lime', 'quivering blob': 'colour white', 'green slime': 'part one arm up', 'gray ooze': 'colour grey', 'brown pudding': 'part cream and a cherry', 'black pudding': 'face three eyes', Juiblex: 'part two arms and red eyes' },
  fungus: { lichen: 'part frills', 'brown mold': 'colour brown', 'yellow mold': 'colour yellow', 'green mold': 'colour green', 'red mold': 'colour red', shrieker: 'hat purple cap', 'violet fungus': 'part long feelers' },
  vortex: { 'dust vortex': 'colour dust', 'ice vortex': 'colour ice', 'energy vortex': 'part sparks', 'steam vortex': 'colour grey', 'fire vortex': 'part flames' },
  light: { 'yellow light': 'colour yellow', 'black light': 'colour black' },
  elemental: { 'air elemental': 'part turning wind', 'fire elemental': 'part flames', 'earth elemental': 'part boulders', 'water elemental': 'part foam round its foot' },
  mimic: { 'small mimic': 'colour wood', 'large mimic': 'colour red', 'giant mimic': 'part gold lock' },
  piercer: { 'rock piercer': 'part rings of rock', 'iron piercer': 'colour iron', 'glass piercer': 'colour glass' },
  cloak: { 'lurker above': 'part up in the air', trapper: 'part flat on the floor' },
  'on the wing': { bat: 'colour brown', 'giant bat': 'colour red', 'vampire bat': 'face long fangs', raven: 'part feathers' },
  fowl: { cockatrice: 'part red comb', chickatrice: 'part half as big', pyrolisk: 'part comb of fire' },
  fish: { piranha: 'colour red', shark: 'part tall fin', 'giant eel': 'colour green', 'electric eel': 'part sparks' },
};
export const IDENTITY = Object.fromEntries(Object.entries(FAMILIES).flatMap(([family, all]) => Object.entries(all).map(([name, mark]) => { const i = mark.indexOf(' '); return [name, { family, signature: { kind: mark.slice(0, i), what: mark.slice(i + 1) } }]; })));
export const identityOf = (name) => IDENTITY[name] || null;
