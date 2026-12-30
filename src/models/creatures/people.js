// Everyone NetHack draws as @, and the Keystone Kops. They keep their hands free (`hero`), so that real gear can go in them.
import { one } from '../bodies/person.js';
import { GOLD, INK, STEEL } from '../bodies/parts.js';
import { beads, boss, hem, pouch, ruff, shoulder, stole, strap } from '../bodies/kit.js';
import { TAU, ball, join, keep, limb, press, side, turned } from '../form/shapes.js';

const person = (name, o) => one(name, { hero: true, ...o });
const FAIR = 0xf0c096, TAN = 0xdc9f6e, BROWN = 0xa86f48, DEEP = 0x7a4c32, PALE = 0xf0d5bd, GREY = 0xd8d4dc, LEATHER = 0x85552f, DARK = 0x573a28, WHITE = 0xf6eedd, RED = 0xc23a2e, FANG = { ears: 'point', cross: true, teeth: 'fangs' };
const cross = { cross: true }, kits = (...f) => (P, B) => f.forEach((g) => g(P, B));

// As the heroes dress (heroes.js), so do their followers and teachers.
const LOOK = {
  arc: { skin: FAIR, coat: 0xc9a26a, legs: 0x8a6a48, boots: DARK, belt: DARK, buckle: GOLD, hat: ['fedora', LEATHER], hair: ['short', 0x6a4028], turnups: true },
  bar: { skin: TAN, bare: true, legs: 0x7a5238, boots: DARK, belt: DARK, buckle: STEEL, wide: 1.2, hair: ['long', 0x2f2630], face: cross },
  cav: { skin: BROWN, coat: 0xd8943c, legs: BROWN, boots: BROWN, sleeves: false, hair: ['wild', 0x4a3024], face: cross },
  hea: { skin: DEEP, coat: 0x6fc0a8, legs: 0x4f8f80, boots: 0x3a5a54, robe: 0x6fc0a8, hair: ['curls', 0x2a2028] },
  kni: { skin: FAIR, coat: STEEL, legs: 0x9aa4b4, boots: 0x7a8494, armor: STEEL, belt: 0x4b6fc4, buckle: GOLD, gloves: STEEL, cloth: { shine: 0.8 } },
  mon: { skin: TAN, coat: 0xe8862c, robe: 0xe8862c, sash: 0xb8402a, belt: 0xb8402a, legs: 0x8a4a28, boots: 0x6a4028, hair: ['tail', INK] },
  pri: { skin: PALE, coat: WHITE, robe: WHITE, belt: GOLD, boots: LEATHER, hair: ['short', 0x9a6a3a] },
  ran: { skin: FAIR, coat: 0x4f8f4a, legs: 0x6a4c34, boots: 0x4a3424, cape: 0x3a6a3c, pins: 0x9ab85a, hair: ['tail', 0xb8602c], quiver: 0x7a4c30 },
  rog: { skin: TAN, coat: 0x4a4258, legs: 0x3a3446, boots: INK, belt: LEATHER, buckle: STEEL, hat: ['hood', 0x3a3446], face: cross },
  sam: { skin: FAIR, coat: 0xb8342e, legs: 0x3f3f55, boots: INK, armor: 0xc83c34, belt: INK, hat: ['kabuto', 0x4a4458], face: { cross: true, brow: INK } },
  tou: { skin: 0xf2ab8c, coat: 0xe8604f, legs: 0xe2cfa2, boots: 0x7d5a3e, hair: ['short', 0xb8762f], fat: 0.75, turnups: true },
  wiz: { skin: PALE, coat: 0x5b4bb8, robe: 0x5b4bb8, boots: 0x3a3070, belt: GOLD, bell: true, hat: ['wizard', 0x4a3aa8], beard: [1.3, WHITE], face: { brow: WHITE } },
};
// A camera, for the two who would bring one.
const camera = (P) => { P.add(INK, [-0.13, -0.05, -0.05, 0.13, 0.17, 0.1], join(0.012, (x, y, z) => Math.max(Math.abs(x) - 0.1, Math.abs(y - 0.04) - 0.07, Math.abs(z - 0.02) - 0.045) * 0.9, ball(0, 0.11, 0.02, 0.045, 0.03, 0.036)), { detail: 54 }); P.add(0x8fd0ea, [-0.07, -0.03, 0.03, 0.07, 0.11, 0.12], press([0, 0.04, 0.066], [0, 0, 1], 0.045, 0.031), { detail: 60, melt: 0.014, shine: 0.6 }); };

const teachers = [
  person('Lord Carnarvon', { ...LOOK.arc, coat: 0x7a5a48, legs: 0x5a4438, hat: ['fedora', 0x5a4a40, 0x8a2f3a], stache: 0x9a9098, hair: ['short', 0x9a9098], face: { glasses: GOLD }, cuffs: WHITE, hold: ['staff', GOLD], kit: kits((P, B) => strap(P, B, DARK), (P, B) => pouch(P, B, LEATHER, -1.2), (P, B) => boss(P, B, GOLD, 0.05, 0.4)) }),
  person('Pelias', { ...LOOK.bar, hair: ['long', GREY], beard: [0.9, GREY], hat: ['crown', GOLD], cape: 0x8a2f3a, cuffs: GOLD, kilt: [0x8a5f3c, 0.15], hold: ['big sword'], kit: (P, B) => strap(P, B, DARK, -1, 0.021) }),
  person('Shaman Karnov', { ...LOOK.cav, hair: ['wild', GREY], beard: [1.1, GREY], hold: ['staff', 0xf08a3c], horns: ['side'], kilt: [0xc07f30, 0.14], cuffs: 0xb08a62, kit: (P, B) => beads(P, B, [0xf0e2c0, 0x7a4428]) }),
  person('Hippocrates', { ...LOOK.hea, skin: TAN, coat: WHITE, robe: WHITE, sash: 0x6fc0a8, belt: 0x6fc0a8, hair: ['fringe', GREY], beard: [0.9, GREY], cuffs: 0x6fc0a8, face: { brow: GREY }, hold: ['staff', 0x5fae52], kit: (P, B) => pouch(P, B, 0x6fc0a8, -1.2) }),
  person('King Arthur', { ...LOOK.kni, hat: ['crown'], hair: ['long', 0xc89048], beard: [0.7, 0xc89048], cape: 0xb8342e, cuffs: GOLD, chain: GOLD, hold: ['sword', 0xe8f0ff], guard: ['kite', 0xb8342e] }),
  person('Grand Master', { ...LOOK.mon, coat: 0xf2c23c, robe: 0xf2c23c, hair: ['fringe', WHITE], beard: [1.4, WHITE], face: { brow: WHITE }, cuffs: 0xb8402a, pose: 'pray', kit: (P, B) => hem(P, B, 0xb8402a, 0.085, { waves: 9 }) }),
  person('Arch Priest', { ...LOOK.pri, hat: ['mitre', GOLD, RED], cape: 0xf2c23c, beard: [0.9, WHITE], cuffs: GOLD, face: { brow: WHITE }, hold: ['crook'], kit: (P, B) => stole(P, B, 0xb5443a) }),
  person('Orion', { ...LOOK.ran, skin: BROWN, hair: ['long', INK], hat: ['band', 0xbfe0ff, 0xf6eedd], cuffs: LEATHER, belt: DARK, hold: ['bow', GOLD], kit: kits((P, B) => strap(P, B, 0x7a4c30), (P, B) => [[-0.35, 0.4], [0, 0.36], [0.35, 0.33]].forEach(([a, y]) => boss(P, B, 0xbfe0ff, a, y, 0.026, 0.026))) }),
  person('Master of Thieves', { ...LOOK.rog, coat: 0x2f3a5a, hat: ['fedora', 0x2f3a5a, GOLD], hair: ['short', INK], stache: INK, chain: GOLD, cuffs: GOLD, cape: 0x1f2844, hold: ['dagger', GOLD] }),
  person('Lord Sato', { ...LOOK.sam, coat: 0xf0ead8, armor: GOLD, hat: ['kabuto', INK, 0xd1483f], stache: GREY, cape: 0xb8342e, cuffs: INK, kilt: [GOLD, 0.145], hold: ['saber'] }),
  person('Twoflower', { ...LOOK.tou, coat: 0x5fc0e0, face: { glasses: GOLD }, hat: ['straw', 0xf2d080, RED], cuffs: 0xf2ab8c, off: camera, kit: kits((P, B) => strap(P, B, 0x6a4028), (P, B) => boss(P, B, 0xffdf74, -0.5, 0.36, 0.045, 0.02), (P, B) => boss(P, B, 0xffdf74, 0.42, 0.24, 0.045, 0.02)) }),
  person('Norn', { skin: PALE, coat: 0x3a5a8a, robe: 0x3a5a8a, boots: INK, bell: true, belt: STEEL, cuffs: 0xbfe8ff, hair: ['long', WHITE], hat: ['hood', 0x2f4a74], chain: 0xbfe8ff, hold: ['staff', 0xbfe8ff], face: { eye: 0xcfefff, brow: WHITE }, kit: (P, B) => hem(P, B, 0xbfe8ff, 0.085) }),
  person('Neferet the Green', { ...LOOK.wiz, skin: BROWN, coat: 0x3fa05a, robe: 0x3fa05a, beard: undefined, face: {}, hat: ['wizard', 0x2f8a4a, GOLD], hair: ['long', INK], cuffs: GOLD, chain: GOLD, hold: ['staff', 0x9af08a], kit: (P, B) => hem(P, B, GOLD, 0.085) }),
];
const foes = [
  person('Thoth Amon', { skin: BROWN, coat: 0x8a2f3a, robe: 0x8a2f3a, boots: INK, bell: true, belt: GOLD, cuffs: GOLD, hair: ['fringe', INK], beard: [0.7, INK], face: { cross: true, eye: 0xffe27a, brow: INK }, hold: ['staff', 0x9af05a], collar: GOLD }),
  person('Master Kaen', { ...LOOK.mon, coat: 0x4a2f4a, robe: 0x4a2f4a, hair: ['mohawk', INK], face: { cross: true, eye: 0xffb0a0, brow: INK }, stache: INK, cuffs: 0xb8402a, pose: 'fists', kit: (P, B) => beads(P, B, [0xf0e2c0]) }),
  person('Master Assassin', { ...LOOK.rog, coat: 0x2a2434, legs: 0x2a2434, hat: ['hood', 0x2a2434], cape: 0x1f1a28, mask: 0x1f1a28, belt: 0x6a2a3a, cuffs: 0x6a2a3a, face: { cross: true, eye: 0xffd0c0 }, hold: ['dagger', 0x9af05a], off: ['dagger', 0x9af05a] }),
  person('Ashikaga Takauji', { ...LOOK.sam, coat: 0x3a3050, armor: 0x4a3f6a, hat: ['kabuto', INK, 0xd1483f], beard: [0.5, INK], hold: ['saber'], cape: 0x5a2f6a, cuffs: 0xd1483f, kilt: [0x4a3f6a, 0.145] }),
  person('Dark One', { skin: 0xb8a8c8, coat: 0x241c30, robe: 0x241c30, boots: INK, bell: true, hat: ['hood', 0x1a1424], belt: 0x5a1f3a, cuffs: 0x5a1f3a, face: { eye: 0xff6a5a, cross: true, teeth: 'fangs', brow: 0x3a2a4a }, hold: ['staff', 0xff5a4a], cape: 0x5a1f3a }),
];
const pupils = [
  person('student', { ...LOOK.arc, hat: undefined, hair: ['bun', 0x6a4028], face: { glasses: INK }, off: ['book', 0xc0503a] }),
  person('chieftain', { ...LOOK.bar, hair: ['braids', 0xb8602c], beard: [0.6, 0xb8602c], hat: ['horned', 0xb08a50], hold: ['axe'] }),
  person('neanderthal', { ...LOOK.cav, skin: 0xc08a60, coat: 0x8a6240, legs: 0xc08a60, boots: 0xc08a60, face: { nose: 'big', jaw: true, cross: true }, wide: 1.15, hold: ['club'] }),
  person('attendant', { ...LOOK.hea, skin: FAIR, coat: 0x9ad8c4, robe: 0x9ad8c4, hair: ['bun', 0xc8883c], off: ['potion', 0x7fe0b0] }),
  person('page', { ...LOOK.kni, armor: undefined, cloth: undefined, coat: 0x4b6fc4, legs: GREY, boots: LEATHER, gloves: undefined, size: 0.9, big: 1.08, hair: ['short', 0xe8c060], hold: ['sword'] }),
  person('abbot', { ...LOOK.mon, coat: LEATHER, robe: LEATHER, sash: undefined, belt: WHITE, hair: ['fringe', 0x6a4028], fat: 1.1, pose: 'pray' }),
  person('acolyte', { ...LOOK.pri, belt: RED, hair: ['short', 0x4a3024], pose: 'pray' }),
  person('hunter', { ...LOOK.ran, coat: 0x8a6a40, cape: undefined, hat: ['robin', 0x7a5a34], hold: ['bow'] }),
  person('thug', { ...LOOK.rog, wide: 1.2, hat: undefined, hair: ['mohawk', RED], face: { cross: true, jaw: true }, hold: ['club'] }),
  person('ninja', { skin: FAIR, coat: 0x2f2a3a, legs: 0x2f2a3a, boots: 0x1f1a28, belt: 0xd1483f, hat: ['hood', 0x2f2a3a], mask: 0x2f2a3a, face: cross, hold: ['saber'] }),
  person('roshi', { ...LOOK.sam, armor: undefined, coat: 0x6a7a9a, robe: 0x6a7a9a, hat: undefined, face: { brow: GREY }, hair: ['bun', GREY], beard: [0.8, GREY], hold: ['staff', LEATHER] }),
  person('guide', { ...LOOK.tou, coat: 0x5fae52, fat: 0, hat: ['cap', 0xd1483f, WHITE], hold: ['torch'] }),
  person('warrior', { skin: FAIR, coat: 0x4f6f9a, legs: LEATHER, boots: LEATHER, belt: LEATHER, hair: ['braids', 0xc8622c], hat: ['helm'], hold: ['spear'], guard: ['shield', 0x4f8fd0] }),
  person('apprentice', { ...LOOK.wiz, beard: undefined, coat: 0x7a8ad8, robe: 0x7a8ad8, hat: ['wizard', 0x6a7ac8], hair: ['short', 0xc8622c], face: {}, hold: ['wand'] }),
];

const elf = (name, coat, hair, o = {}) => person(name, { skin: PALE, face: { ears: 'point' }, coat, legs: 0x5a4c3a, boots: 0x4a3a2c, belt: 0x4a3a2c, hair: ['long', hair], cape: coat, wide: 0.84, tall: 1.06, ...o });
const army = (name, o) => person(name, { skin: TAN, coat: 0x6f7f4a, legs: 0x5a6a3c, boots: INK, belt: INK, buckle: GOLD, face: cross, hat: ['helm', 0x7f8f5a], ...o });
// A moustache, a club, and a hat like a bell.
const kop = (name, o) => person(name, { skin: 0xf2ab8c, coat: 0x2f4f9c, legs: 0x2a4488, boots: INK, belt: INK, buckle: GOLD, face: { nose: 'big' }, stache: INK, hat: ['bobby', 0x2f4f9c], hold: ['club', 0x4a3a30], fat: 0.8, more: (P, B) => boss(P, B, o?.badge ?? GOLD, 0.5, 0.4, 0.036, 0.028), ...o });
const were = (name, o) => person(name, { legs: 0x5a4438, boots: 0x5a4438, sleeves: false, pose: 'up', claws: 0xf0e2c0, ...o, face: { ...FANG, eye: 0xf2c860, ...o.face } });
export default [
  ...teachers, ...foes, ...pupils,
  person('human', { skin: FAIR, coat: 0xe8e0d0, legs: 0x7a6a5a, boots: LEATHER, hair: ['short', 0x7a5038] }),
  // A were is somebody with too much hair and the wrong ears. Which animal it is shows in the nose, or in the colour.
  were('wererat@', { skin: 0xd8b8a0, coat: 0x7a5a48, hair: ['wild', 0x6a5a58], face: { nose: 'long' } }), were('werejackal@', { skin: TAN, coat: 0xb8503c, hair: ['wild', 0xb98b52] }), were('werewolf@', { skin: 0xd8a888, coat: 0xd87a2c, legs: 0x4a4050, hair: ['wild', 0x5a4c50], beard: [0.4, 0x5a4c50], wide: 1.12 }),
  elf('elf', 0x7fb87a, 0xf0dc9a), elf('Woodland-elf', 0x5a9a4a, 0x8a5a34, { hold: ['bow'], quiver: LEATHER }), elf('Green-elf', 0x4fc06a, 0xe8c060, { hold: ['dagger'] }), elf('Grey-elf', 0xa8b0bc, 0xe8ecf4, { hold: ['spear'] }),
  elf('elf-noble', 0x4b83e0, 0xf0dc9a, { hat: ['laurel', GOLD], hold: ['sword'], chain: GOLD, cuffs: GOLD }), elf('elven monarch', 0x9a4fc4, 0xf6ecc0, { hat: ['crown'], robe: 0x9a4fc4, hold: ['sword', 0xe8f4ff], chain: GOLD, belt: GOLD, cuffs: GOLD }),
  // It has not decided who to be: no nose, no ears, no hair and no colour.
  person('doppelganger', { skin: 0xe8e4ec, coat: 0xd8d4e0, legs: 0xc8c4d4, boots: 0xb8b4c8, belt: 0xb8b4c8, cuffs: 0xc8c4d4, face: { nose: 'none', ears: 'none', eye: 0x8a84a0, wide: 1.35, brow: false } }),
  person('shopkeeper', { skin: FAIR, coat: 0xf4ead8, legs: 0x5a4c60, boots: INK, belt: LEATHER, fat: 1.5, stache: 0x6a4028, hair: ['fringe', 0x6a4028], cuffs: 0x4f9a8a, off: ['potion', 0xf2c23c], more: (P, B) => { const f = turned([[0.1, 0.225 * B.W], [0.2, 0.23 * B.W], [0.3, 0.215 * B.W], [0.42, 0.165 * B.W]], { sz: 0.98, k: 0.02, swell: (a, y) => 0.09 * Math.max(0, Math.cos(a)) ** 1.5 * Math.max(0, Math.sin(((y - 0.1) / 0.34) * Math.PI)) }); P.add(0x4f9a8a, [-0.24 * B.W, 0.08, 0, 0.24 * B.W, 0.45, 0.44 * B.W], keep(0.02, f, (x, y, z) => Math.max(Math.abs(x) - 0.16 * B.W, 0.08 - z, y - 0.4)), { detail: 50, melt: 0.024 }); } }),
  person('guard', { skin: TAN, coat: 0x4b6fc4, legs: 0x3a5494, boots: INK, belt: GOLD, armor: STEEL, cloth: { shine: 0.7 }, hat: ['helm', STEEL, 0x4b6fc4], face: cross, cuffs: 0x4b6fc4, hold: ['sword'], guard: ['kite', 0x4b6fc4] }),
  // Bands across the shirt, and a ball that is chained to one foot.
  person('prisoner', { skin: PALE, coat: 0xf0ebe0, legs: 0xf0ebe0, boots: PALE, hair: ['wild', 0x8a6a50], beard: [1, 0x8a6a50], cuffs: 0x5a5866, more: (P, B) => { P.add(0x4a4858, [-0.33 * B.W, 0.13, -0.3 * B.W, 0.33 * B.W, 0.48, 0.33 * B.W], join(0.001, [0.19, 0.28, 0.37].map((y) => limb(Array.from({ length: 13 }, (_, i) => [...B.on((i / 12) * TAU, y, 0.002), 0.021])))), { detail: 48, melt: 0.02 }); P.add(0x5a5866, [0.08, 0, 0.05, 0.46, 0.21, 0.4], join(0.012, ball(0.34, 0.098, 0.25, 0.098), limb([[0.12, 0.09, 0.09, 0.02], [0.17, 0.035, 0.17, 0.021], [0.24, 0.04, 0.24, 0.021]])), { detail: 50, shine: 0.5 }); } }),
  person('Oracle', { skin: 0xc8d8f8, coat: 0x4b83e0, robe: 0x4b83e0, boots: 0x3a6ac8, bell: true, hat: ['hood', 0x3a6ac8], hair: ['long', WHITE], belt: GOLD, cuffs: GOLD, face: { eye: 0xeaf2ff, brow: WHITE }, pose: 'pray', more: (P) => P.add(0xd8c8ff, [-0.12, 0.28, 0.27, 0.12, 0.53, 0.5], ball(0, 0.405, 0.385, 0.092), { detail: 52, melt: 0.02, shine: 0.7 }) }),
  person('aligned cleric', { skin: FAIR, coat: 0xe8e4f0, robe: 0xe8e4f0, boots: LEATHER, belt: 0x4b83e0, hair: ['fringe', 0x8a6a50], chain: GOLD, cuffs: 0x4b83e0, hold: ['mace'], kit: (P, B) => stole(P, B, 0x4b83e0) }),
  person('high cleric', { skin: PALE, coat: WHITE, robe: WHITE, boots: LEATHER, cape: GOLD, belt: GOLD, hat: ['mitre', WHITE], beard: [0.8, WHITE], face: { brow: WHITE }, hold: ['crook'], chain: GOLD, cuffs: GOLD, kit: (P, B) => { stole(P, B, 0xd1483f); hem(P, B, GOLD, 0.075, { r: 0.024 }); } }),
  army('soldier', { hold: ['spear'] }), army('sergeant', { hat: ['helm', 0xb8483c], stache: INK, hold: ['mace'] }), army('lieutenant', { coat: 0x4f7f5a, hat: ['cap', 0x4f7f5a, GOLD], sash: 0xd1483f, cuffs: GOLD, hold: ['sword'] }), army('captain', { coat: 0x3a5a8a, legs: 0x2f4a74, hat: ['cap', 0x3a5a8a, GOLD], cape: 0xb8342e, chain: GOLD, cuffs: GOLD, stache: GREY, hold: ['saber'], kit: (P, B) => shoulder(P, B, GOLD, { r: 0.07 }) }),
  army('watchman', { coat: 0x4fa05a, legs: 0x3f7f4a, hat: ['helm', 0x5fae6a], hold: ['spear'] }), army('watch captain', { coat: 0x2f8a4a, legs: 0x2a6a3c, hat: ['helm', 0x4fa05a, GOLD], cape: 0x2f6a3c, stache: INK, cuffs: GOLD, chain: GOLD, hold: ['saber', 0xe8eef4] }),
  person('nurse', { skin: BROWN, coat: WHITE, robe: WHITE, boots: 0xf0a0a8, belt: 0xf0a0a8, hair: ['curls', INK], hat: ['cap', WHITE, 0xd1483f], cuffs: 0xf0a0a8, off: ['potion', 0xf0607a] }),
  person('Medusa', { skin: 0x9ad08a, coat: 0x4f9a5a, robe: 0x4f9a5a, boots: 0x3a6a3a, bell: true, face: { eye: 0xffe27a, brow: 0x3a6a3a, cross: true, teeth: 'fangs', ears: 'none' }, hat: ['snakes', 0x4fae52], belt: GOLD, cuffs: GOLD, chain: GOLD, claws: 0xf0e2c0, pose: 'out', kit: (P, B) => hem(P, B, GOLD, 0.085, { waves: 7 }) }),
  person('Wizard of Yendor', { skin: 0xd8c8f0, coat: 0x9a34b8, robe: 0x9a34b8, boots: INK, bell: true, belt: GOLD, collar: 0xe04a9a, cuffs: 0xe04a9a, hat: ['wizard', 0x8a2fa8, 0xff8ad0], beard: [1.5, 0xf0e8f8], face: { eye: 0xffe27a, brow: 0xf0e8f8, cross: true }, hold: ['staff', 0xff5ad0], off: ['book', 0x2a2030], cape: 0x5a1f7a, kit: (P, B) => hem(P, B, 0xff8ad0, 0.085, { waves: 9 }) }),
  person('Croesus', { skin: FAIR, coat: 0x9a3ab8, robe: 0x9a3ab8, boots: INK, bell: true, fat: 1.8, wide: 1.08, hat: ['crown'], beard: [0.8, 0x8a5a34], chain: GOLD, cape: 0xf2c23c, cuffs: GOLD, off: ['orb', GOLD], belt: GOLD, kit: (P, B) => { ruff(P, B, WHITE, 11, 0.045); hem(P, B, GOLD, 0.075, { r: 0.026 }); } }),
  kop('Keystone Kop'), kop('Kop Sergeant', { badge: STEEL, stache: 0xc8622c, sash: WHITE }), kop('Kop Lieutenant', { coat: 0x4f8fd0, legs: 0x3a74b0, hat: ['bobby', 0x4f8fd0], stache: GREY, sash: GOLD }), kop('Kop Kaptain', { coat: 0x9a3ac0, legs: 0x7a2fa0, hat: ['bobby', 0x9a3ac0], stache: WHITE, fat: 1.2, chain: GOLD, cape: GOLD }),
];
