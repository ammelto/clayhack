// Everyone NetHack draws as @, and the Keystone Kops. Heroes keep their hands free (`hero`) so real gear can go in them.
import { biped } from '../bodies/biped.js';

const person = (name, o) => ({ name, make: (K) => biped(K, { hero: true, ...o }) });
const FAIR = 0xf5c9a0, TAN = 0xe0a878, BROWN = 0xa86f48, DEEP = 0x7a4c32, PALE = 0xf3dcc8, STEEL = 0xc4ccd6, GOLD = 0xf2c23c, INK = 0x2f2a3a, GREY = 0xd8d4dc, LEATHER = 0x8a5a3a, WHITE = 0xfdf6e8;
const smile = { mouth: 'smile' }, cross = { brow: true, mouth: 'frown' };

const LOOK = {      // the thirteen heroes; their followers and teachers dress alike
  arc: { skin: FAIR, coat: 0xc9a26a, legs: 0x8a6a48, boots: 0x5a3c2a, belt: 0x5a3c2a, buckle: GOLD, hat: ['fedora', 0x8a5a3a], hair: ['short', 0x6a4028] },
  bar: { skin: TAN, bare: true, legs: 0x7a5238, boots: 0x5a3c2a, belt: 0x5a3c2a, buckle: STEEL, wide: 1.2, arm: 0.068, hair: ['long', 0x2f2630] },
  cav: { skin: BROWN, coat: 0xd8943c, legs: BROWN, boots: BROWN, hair: ['wild', 0x4a3024] },
  hea: { skin: DEEP, coat: 0x6fc0a8, legs: 0x4f8f80, boots: 0x3a5a54, robe: 0x6fc0a8, hair: ['curls', 0x2a2028], badge: 0xffffff },
  kni: { skin: FAIR, coat: STEEL, legs: 0x9aa4b4, boots: 0x7a8494, armor: STEEL, belt: 0x4b6fc4, buckle: GOLD, gloves: STEEL },
  mon: { skin: TAN, coat: 0xe8862c, robe: 0xe8862c, sash: 0xb8402a, belt: 0xb8402a, hair: ['tail', INK] },
  pri: { skin: PALE, coat: WHITE, robe: WHITE, sash: GOLD, belt: GOLD, hair: ['short', 0x9a6a3a] },
  ran: { skin: FAIR, coat: 0x4f8f4a, legs: 0x6a4c34, boots: 0x4a3424, cape: 0x3a6a3c, hair: ['tail', 0xb8602c], quiver: 0x7a4c30 },
  rog: { skin: TAN, coat: 0x4a4258, legs: 0x3a3446, boots: INK, belt: 0x8a5a3a, buckle: STEEL, hat: ['hood', 0x3a3446] },
  sam: { skin: FAIR, coat: 0xb8342e, legs: 0x3a3a50, boots: INK, armor: 0xc83c34, belt: INK, hat: ['kabuto', 0x4a4458] },
  tou: { skin: 0xf6b59a, coat: 0xf06a5a, legs: 0xe8d8b0, boots: 0x8a6a4a, hair: ['short', 0xc8883c], fat: 0.7 },
  wiz: { skin: PALE, coat: 0x5b4bb8, robe: 0x5b4bb8, belt: GOLD, hat: ['wizard', 0x4a3aa8], beard: [1.3, WHITE] },
};
const heroes = [
  person('archeologist', { ...LOOK.arc, real: { helmet: { hat: undefined } }, face: smile, hold: ['pick'], off: ['whip'] }),
  person('barbarian', { ...LOOK.bar, face: { brow: true, jaw: true, mouth: 'smile' }, hat: ['band', 0xd1483f], hold: ['big sword'] }),
  person('cave dweller', { ...LOOK.cav, face: { nose: 'big', brow: true, jaw: true }, beard: [0.7, 0x4a3024], hold: ['club'], more: (F) => F.put(0x6a4428, [F.ball(-0.1, 0.36, 0.13, 0.036), F.ball(0.08, 0.27, 0.16, 0.042), F.ball(-0.03, 0.2, 0.185, 0.032), F.ball(0.13, 0.4, 0.08, 0.03)], { k: 0.005 }) }),
  person('healer', { ...LOOK.hea, face: smile, hat: ['band', 0xffffff], hold: ['wand', 0xe8d8b0, 0x7fe0b0], more: (F) => F.put(0x4a4a58, [F.coil([[-0.1, 0.5, 0.08], [-0.07, 0.38, 0.17], [0.02, 0.32, 0.2], [0.08, 0.38, 0.17]], 0.014), F.ball(0.08, 0.37, 0.18, 0.03)], { k: 0.01 }) }),
  person('knight', { ...LOOK.kni, real: { helmet: { hat: undefined, hair: ['short', 0xc89048] }, body: { armor: undefined, coat: 0x4b6fc4, legs: 0x6a5a50, boots: LEATHER, belt: LEATHER }, gloves: { gloves: undefined } }, hat: ['great', STEEL, 0xd1483f], hold: ['sword'], off: ['kite', 0x4b6fc4], cape: 0x4b6fc4 }),
  person('monk', { ...LOOK.mon, real: { cloak: { robe: undefined } }, face: { brow: 0x2f2a3a }, pose: 'fists', hat: ['band', 0xb8402a] }),
  person('cleric', { ...LOOK.pri, real: { cloak: { robe: undefined, sash: undefined }, amulet: { chain: undefined } }, face: smile, hat: ['mitre', WHITE], hold: ['mace'], chain: GOLD }),
  person('ranger', { ...LOOK.ran, real: { cloak: { cape: undefined } }, face: smile, hat: ['robin', 0x3f8a4a], hold: ['dagger'], off: ['bow'] }),
  person('rogue', { ...LOOK.rog, face: { mouth: 'grin' }, hold: ['dagger'], off: ['dagger'] }),
  person('samurai', { ...LOOK.sam, real: { body: { armor: undefined } }, face: { brow: INK }, hold: ['saber'], off: undefined }),
  person('tourist', { ...LOOK.tou, face: { mouth: 'grin', glasses: 0x2f2a3a }, hat: ['straw'], off: ['camera'], more: (F) => F.put(0xffe27a, [[-0.1, 0.42], [0.09, 0.45], [0, 0.3], [-0.13, 0.27], [0.13, 0.29]].map(([x, y]) => F.ball(x, y, 0.2 - Math.abs(x) * 0.35 - (y > 0.38 ? 0.04 : 0), 0.034, 0.034, 0.02)), { k: 0.002 }) }),
  person('wizard', { ...LOOK.wiz, hold: ['staff'], more: (F) => F.put(GOLD, [[-0.09, 0.3], [0.1, 0.38], [0.05, 0.16], [-0.14, 0.12]].map(([x, y]) => F.ball(x, y, 0.27 - y * 0.32 - Math.abs(x) * 0.3, 0.026)), { k: 0.002, shine: 0.9 }) }),
];

const teachers = [
  person('Lord Carnarvon', { ...LOOK.arc, coat: 0x7a5a48, legs: 0x5a4438, hat: ['fedora', 0x5a4a40, 0x8a2f3a], stache: 0x9a9098, hair: ['short', 0x9a9098], face: { glasses: GOLD }, hold: ['staff', GOLD] }),
  person('Pelias', { ...LOOK.bar, hair: ['long', GREY], beard: [0.9, GREY], hat: ['crown', GOLD], cape: 0x8a2f3a, hold: ['big sword'] }),
  person('Shaman Karnov', { ...LOOK.cav, hair: ['wild', GREY], beard: [1.1, GREY], hold: ['staff', 0xf08a3c], horns: ['small'] }),
  person('Hippocrates', { ...LOOK.hea, skin: TAN, coat: WHITE, robe: WHITE, sash: 0x6fc0a8, hair: ['fringe', GREY], beard: [0.9, GREY], hold: ['staff', 0x5fae52] }),
  person('King Arthur', { ...LOOK.kni, hat: ['crown'], hair: ['long', 0xc89048], beard: [0.7, 0xc89048], cape: 0xb8342e, hold: ['sword', 0xe8f0ff], off: ['kite', 0xb8342e] }),
  person('Grand Master', { ...LOOK.mon, coat: 0xf2c23c, robe: 0xf2c23c, hair: ['fringe', WHITE], beard: [1.4, WHITE], pose: 'pray' }),
  person('Arch Priest', { ...LOOK.pri, hat: ['mitre', GOLD, 0xd1483f], cape: 0xf2c23c, beard: [0.9, WHITE], hold: ['crook'] }),
  person('Orion', { ...LOOK.ran, skin: BROWN, hair: ['long', INK], hat: ['laurel'], hat2: ['halo', 0xbfe0ff], hold: ['bow', GOLD] }),
  person('Master of Thieves', { ...LOOK.rog, coat: 0x2f3a5a, face: { patch: true, mouth: 'grin' }, stache: INK, chain: GOLD, hold: ['dagger', GOLD] }),
  person('Lord Sato', { ...LOOK.sam, coat: 0xf0ead8, armor: GOLD, hat: ['kabuto', INK, 0xd1483f], stache: GREY, cape: 0xb8342e, hold: ['saber'] }),
  person('Twoflower', { ...LOOK.tou, coat: 0x5fc0e0, face: { mouth: 'grin', glasses: GOLD, eye: 0.056 }, hat: ['straw', 0xf6d88a], hold: ['camera'] }),
  person('Norn', { skin: PALE, coat: 0x3a5a8a, robe: 0x3a5a8a, hair: ['long', WHITE], hat: ['hood', 0x2f4a74], hold: ['staff', 0xbfe8ff], face: { white: 0xdff4ff } }),
  person('Neferet the Green', { ...LOOK.wiz, skin: BROWN, coat: 0x3fa05a, robe: 0x3fa05a, beard: undefined, hat: ['wizard', 0x2f8a4a], hair: ['long', INK], hold: ['staff', 0x9af08a] }),
];
const foes = [
  person('Thoth Amon', { skin: BROWN, coat: 0x8a2f3a, robe: 0x8a2f3a, belt: GOLD, hair: ['fringe', INK], beard: [0.7, INK], face: { ...cross, white: 0xffe27a }, hold: ['staff', 0x9af05a], collar: GOLD }),
  person('Master Kaen', { ...LOOK.mon, coat: 0x4a2f4a, robe: 0x4a2f4a, hair: ['mohawk', INK], face: { ...cross, white: 0xffd0c0 }, stache: INK, pose: 'fists' }),
  person('Master Assassin', { ...LOOK.rog, coat: 0x2a2434, legs: 0x2a2434, hat: ['hood', 0x1f1a28], cape: 0x1f1a28, face: { white: 0xffd0c0, ...cross }, hold: ['dagger', 0x9af05a], off: ['dagger', 0x9af05a] }),
  person('Ashikaga Takauji', { ...LOOK.sam, coat: 0x3a3050, armor: 0x4a3f6a, hat: ['kabuto', INK, 0xd1483f], face: { ...cross }, stache: INK, beard: [0.5, INK], hold: ['saber'], cape: 0x5a2f6a }),
  person('Dark One', { skin: 0xb8a8c8, coat: 0x241c30, robe: 0x241c30, hat: ['hood', 0x1a1424], face: { white: 0xff6a5a, pupil: 0x3a0a0a, mouth: 'fangs' }, hold: ['staff', 0xff5a4a], collar: 0x5a1f3a }),
];
const pupils = [
  person('student', { ...LOOK.arc, hat: undefined, hair: ['bun', 0x6a4028], face: { glasses: true }, off: ['book', 0xc0503a] }),
  person('chieftain', { ...LOOK.bar, skin: TAN, hair: ['braids', 0xb8602c], beard: [0.6, 0xb8602c], hat: ['helm', 0xb08a50], horns: ['side'], hold: ['axe'] }),
  person('neanderthal', { ...LOOK.cav, skin: 0xc08a60, coat: 0x8a6240, face: { nose: 'big', jaw: true, brow: true }, wide: 1.15, hold: ['club'] }),
  person('attendant', { ...LOOK.hea, skin: FAIR, coat: 0x9ad8c4, robe: 0x9ad8c4, hair: ['bun', 0xc8883c], hold: ['potion', 0x7fe0b0] }),
  person('page', { ...LOOK.kni, armor: undefined, coat: 0x4b6fc4, legs: 0xd8d4dc, gloves: undefined, head: 0.6, hair: ['short', 0xe8c060], hold: ['sword'] }),
  person('abbot', { ...LOOK.mon, coat: 0x8a5a3a, robe: 0x8a5a3a, sash: undefined, belt: WHITE, hair: ['fringe', 0x6a4028], fat: 0.8, face: smile, pose: 'pray' }),
  person('acolyte', { ...LOOK.pri, sash: undefined, belt: 0xd1483f, hat: undefined, hair: ['short', 0x4a3024], pose: 'pray' }),
  person('hunter', { ...LOOK.ran, coat: 0x8a6a40, cape: undefined, hat: ['robin', 0x7a5a34], hold: ['bow'] }),
  person('thug', { ...LOOK.rog, wide: 1.2, hat: undefined, hair: ['mohawk', 0xd1483f], face: { ...cross, jaw: true }, hold: ['club'] }),
  person('ninja', { skin: FAIR, coat: 0x2f2a3a, legs: 0x2f2a3a, boots: 0x1f1a28, belt: 0xd1483f, hat: ['hood', 0x2f2a3a], hold: ['saber'], more: (F, { H, R }) => F.put(0x2f2a3a, [F.ball(0, H - 0.08, 0.075, R * 0.98, 0.085, R * 0.75)]) }),
  person('roshi', { ...LOOK.sam, armor: undefined, coat: 0x6a7a9a, robe: 0x6a7a9a, hat: undefined, hair: ['bun', GREY], beard: [0.8, GREY], hold: ['staff', 0x8a5a36] }),
  person('guide', { ...LOOK.tou, coat: 0x5fae52, fat: 0, face: smile, hat: ['cap', 0xd1483f, WHITE], hold: ['torch', 0xffffff, 0xd1483f] }),
  person('warrior', { skin: FAIR, coat: 0x4f6f9a, legs: LEATHER, boots: LEATHER, belt: LEATHER, hair: ['braids', 0xc8622c], hat: ['helm'], hold: ['spear'], off: ['shield', 0x4f8fd0] }),
  person('apprentice', { ...LOOK.wiz, beard: undefined, coat: 0x7a8ad8, robe: 0x7a8ad8, hat: ['wizard', 0x6a7ac8], hair: ['short', 0xc8622c], face: { eye: 0.055 }, hold: ['wand'] }),
];

const elf = (name, coat, hair, more) => person(name, { skin: PALE, face: { ears: 'point', nose: 'button', ...smile }, coat, legs: 0x5a4c3a, boots: 0x4a3a2c, hair: ['long', hair], cape: coat, wide: 0.92, ...more });
const army = (name, more) => person(name, { skin: TAN, coat: 0x6f7f4a, legs: 0x5a6a3c, boots: INK, belt: INK, buckle: GOLD, face: cross, hat: ['helm', 0x7f8f5a], ...more });
const kop = (name, more) => person(name, { skin: 0xf6b59a, coat: 0x2f4f9c, legs: 0x2a4488, boots: INK, belt: INK, buckle: GOLD, badge: GOLD, face: { nose: 'big', mouth: 'frown' }, stache: INK, hat: ['bobby', 0x2f4f9c], hold: ['club', 0x4a3a30], fat: 0.5, ...more });
export default [
  ...heroes, ...teachers, ...foes, ...pupils,
  person('human', { skin: FAIR, coat: 0xe8e0d0, legs: 0x7a6a5a, boots: LEATHER, hair: ['short', 0x7a5038], face: smile }),
  person('wererat@', { skin: 0xd8b8a0, coat: 0x7a5a48, legs: 0x5a4438, hair: ['wild', 0x6a5a58], face: { nose: 'long', white: 0xffd0c0, mouth: 'fangs', ears: 'point' }, pose: 'up' }),
  person('werejackal@', { skin: TAN, coat: 0xb8503c, legs: 0x5a4438, hair: ['wild', 0xb98b52], face: { white: 0xffe9a0, mouth: 'fangs', brow: true, ears: 'point' }, pose: 'up' }),
  person('werewolf@', { skin: 0xd8a888, coat: 0xd87a2c, legs: 0x4a4050, hair: ['wild', 0x5a4c50], beard: [0.4, 0x5a4c50], wide: 1.12, face: { white: 0xffd24a, mouth: 'fangs', brow: true, ears: 'point' }, pose: 'up' }),
  elf('elf', 0x7fb87a, 0xf0dc9a), elf('Woodland-elf', 0x5a9a4a, 0x8a5a34, { hold: ['bow'], quiver: LEATHER }), elf('Green-elf', 0x4fc06a, 0xe8c060, { hold: ['dagger'] }), elf('Grey-elf', 0xa8b0bc, 0xe8ecf4, { hold: ['spear'] }),
  elf('elf-noble', 0x4b83e0, 0xf0dc9a, { hat: ['laurel', GOLD], hold: ['sword'], chain: GOLD }), elf('elven monarch', 0x9a4fc4, 0xf6ecc0, { hat: ['crown'], robe: 0x9a4fc4, hold: ['sword', 0xe8f4ff], chain: GOLD, collar: GOLD }),
  person('doppelganger', { skin: 0xe8e4ec, coat: 0xd8d4e0, legs: 0xc8c4d4, boots: 0xb8b4c8, face: { nose: 'none', white: 0xffffff, pupil: 0x8a84a0, size: 0.75, eye: 0.056, ears: 'none' } }),
  person('shopkeeper', { skin: FAIR, coat: 0xf4ead8, legs: 0x5a4c60, boots: INK, belt: LEATHER, fat: 1, stache: 0x6a4028, hair: ['fringe', 0x6a4028], face: smile, off: ['potion', 0xf2c23c], more: (F) => F.put(0x4f9a8a, [F.keep(F.ball(0, 0.32, 0.06, 0.225, 0.2, 0.215), F.box(0, 0.27, 0.25, 0.13, 0.17, 0.16, 0.03))]) }),
  person('guard', { skin: TAN, coat: 0x4b6fc4, legs: 0x3a5494, boots: INK, belt: GOLD, armor: STEEL, hat: ['helm', STEEL, 0x4b6fc4], face: cross, hold: ['sword'], off: ['kite', 0x4b6fc4] }),
  person('prisoner', { skin: PALE, coat: 0xf4f0e8, legs: 0xf4f0e8, boots: PALE, hair: ['wild', 0x8a6a50], beard: [1, 0x8a6a50], face: { mouth: 'smile' }, more(F) { F.put(0x4a4858, [0.2, 0.3, 0.4].map((y) => F.ring(0, y, 0, 0.205 - (y - 0.15) * 0.22, 0.02)), { k: 0.004 }); F.put(0x5a5866, [F.ball(0.3, 0.09, 0.16, 0.09), F.coil([[0.11, 0.06, 0.03], [0.17, 0.03, 0.12], [0.25, 0.05, 0.14]], 0.016)], { shine: 0.8 }); } }),
  person('Oracle', { skin: 0xc8d8f8, coat: 0x4b83e0, robe: 0x4b83e0, hat: ['hood', 0x3a6ac8], hair: ['long', WHITE], face: { white: 0xffffff, pupil: 0x9ab8f0, eye: 0.055 }, pose: 'pray', more: (F) => F.put(0xd8c8ff, [F.ball(0, 0.35, 0.3, 0.095)], { shine: 1 }) }),
  person('aligned cleric', { skin: FAIR, coat: 0xe8e4f0, robe: 0xe8e4f0, sash: 0x4b83e0, belt: 0x4b83e0, hair: ['fringe', 0x8a6a50], face: smile, chain: GOLD, hold: ['mace'] }),
  person('high cleric', { skin: PALE, coat: WHITE, robe: WHITE, cape: GOLD, sash: 0xd1483f, hat: ['mitre', WHITE], beard: [0.8, WHITE], hold: ['crook'], chain: GOLD }),
  army('soldier', { hold: ['spear'] }), army('sergeant', { hat: ['helm', 0xb8483c], stache: INK, hold: ['mace'] }), army('lieutenant', { coat: 0x4f7f5a, hat: ['cap', 0x4f7f5a, GOLD], sash: 0xd1483f, hold: ['sword'] }), army('captain', { coat: 0x3a5a8a, legs: 0x2f4a74, hat: ['cap', 0x3a5a8a, GOLD], cape: 0xb8342e, chain: GOLD, badge: GOLD, stache: GREY, hold: ['saber'] }),
  army('watchman', { coat: 0x4fa05a, legs: 0x3f7f4a, hat: ['helm', 0x5fae6a], hold: ['spear'] }), army('watch captain', { coat: 0x2f8a4a, legs: 0x2a6a3c, hat: ['helm', 0x4fa05a, GOLD], cape: 0x2f6a3c, badge: GOLD, stache: INK, hold: ['saber', 0xe8eef4] }),
  person('nurse', { skin: BROWN, coat: WHITE, legs: WHITE, boots: 0xf0a0a8, belt: 0xf0a0a8, hair: ['bun', INK], face: smile, hat: ['cap', WHITE, 0xd1483f], hold: ['potion', 0xf0607a] }),
  person('Medusa', { skin: 0x9ad08a, coat: 0x4f9a5a, robe: 0x4f9a5a, face: { white: 0xffe27a, pupil: 0x2a5a2a, mouth: 'fangs', brow: 0x3a6a3a, ears: 'none' }, hat: ['snakes', 0x4fae52], belt: GOLD, claws: 0xf6ecd6, more: (F, { H, R }) => { for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2, x = Math.cos(a) * R * 1.62, y = H + R * (1.2 + 0.2 * (i % 2)) + 0.02, z = Math.sin(a) * R * 1.3; F.eye(x * 1.04, y, z + 0.025, 0.014); } } }),
  person('Wizard of Yendor', { skin: 0xd8c8f0, coat: 0xa03ac0, robe: 0xa03ac0, belt: GOLD, collar: 0xe04a9a, hat: ['wizard', 0x8a2fa8, 0xff8ad0], beard: [1.5, 0xf0e8f8], face: { white: 0xffe27a, brow: 0xf0e8f8, mouth: 'grin' }, hold: ['staff', 0xff5ad0], off: ['book', 0x2a2030], cape: 0x5a1f7a }),
  person('Croesus', { skin: FAIR, coat: 0xa03ac0, robe: 0xa03ac0, fat: 1.2, hat: ['crown'], beard: [0.8, 0x8a5a34], chain: GOLD, cape: 0xf2c23c, face: { mouth: 'grin' }, off: ['orb', GOLD], belt: GOLD }),
  kop('Keystone Kop'), kop('Kop Sergeant', { badge: STEEL, stache: 0xc8622c, sash: WHITE }), kop('Kop Lieutenant', { coat: 0x4f8fd0, legs: 0x3a74b0, hat: ['bobby', 0x4f8fd0], stache: GREY }), kop('Kop Kaptain', { coat: 0x9a3ac0, legs: 0x7a2fa0, hat: ['bobby', 0x9a3ac0], stache: WHITE, fat: 1, chain: GOLD, cape: GOLD }),
];
