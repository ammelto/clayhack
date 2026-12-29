// Smaller and rougher folk: h, i, k, l, n, o and the odd g. The first gnomes, dwarves and kobolds are in small-folk.js.
import { biped } from '../bodies/biped.js';
const one = (name, o) => ({ name, make: (K) => biped(K, o) });
const STEEL = 0xc4ccd6, GOLD = 0xf2c23c, INK = 0x2f2a3a, LEATHER = 0x8a5a3a, WHITE = 0xfdf6e8, BONE = 0xf6ecd6;

const orc = (name, skin, o) => one(name, { skin, head: 0.62, big: 0.19, wide: 1.12, coat: 0x7a5a3a, legs: 0x5a4430, boots: 0x3a2c22, belt: 0x3a2c22, face: { nose: 'pig', ears: 'point', mouth: 'tusks', jaw: true, brow: INK, white: 0xfff0b0 }, hold: ['saber', 0x9a9ca4], ...o });
const nymph = (name, skin, dress, hair, o) => one(name, { skin, coat: dress, robe: dress, big: 0.18, wide: 0.85, arm: 0.045, hair: ['long', hair], face: { eye: 0.052, mouth: 'smile', ears: 'point' }, ...o });
const imp = (name, skin, o) => one(name, { skin, bare: true, head: 0.5, big: 0.185, wide: 0.82, arm: 0.045, face: { nose: 'long', ears: 'big', mouth: 'grin', white: 0xffe89a, eye: 0.054 }, tail: ['spade'], horns: ['small', BONE], pose: 'up', ...o });
const mind = (name, robe, o) => one(name, { skin: 0xb88ad0, coat: robe, robe, face: { nose: 'tentacles', beak: 0xa070c0, ears: 'none', white: 0xf4f0d0, pupil: 0x5a2f7a, eye: 0.05 }, collar: 0x5a2f6a, belt: GOLD, pose: 'out', ...o });

export default [
  one('hobbit', { skin: 0xf2bf94, head: 0.5, big: 0.19, coat: 0x5fa04a, legs: 0x8a5a34, boots: 0xe0a878, fat: 0.6, hair: ['curls', 0x7a4a2a], face: { mouth: 'smile', ears: 'point' }, hold: ['dagger'], pack: 0xb8864a }),
  one('bugbear', { skin: 0xa8703c, bare: true, wide: 1.25, head: 0.66, big: 0.2, face: { nose: 'muzzle', ears: 'up', brow: 0x5a3820, mouth: 'fangs' }, hair: ['wild', 0x8a5a30], belt: INK, hold: ['mace'] }),
  one('dwarf ruler', { skin: 0xf0b088, head: 0.54, big: 0.2, wide: 1.25, coat: 0xa03ac0, legs: 0x5a4a70, boots: INK, armor: GOLD, belt: GOLD, beard: [1.2, 0xd8783c], hat: ['crown'], cape: 0xb8342e, face: { nose: 'big', brow: true }, hair: ['short', 0xd8783c], hold: ['pick', GOLD], off: ['hatchet'] }),
  mind('mind flayer', 0x7a3a9a), mind('master mind flayer', 0x4a2470, { skin: 0xa070c8, hat: ['crown'], collar: 0xd04a9a, cape: 0x2f1848, chain: GOLD, horns: ['long', 0xc8a0e0] }),

  imp('manes', 0xd1583f, { horns: undefined, face: { nose: 'none', mouth: 'fangs', white: 0xffffff, ears: 'none', eye: 0.056 }, claws: BONE, tail: undefined }), imp('homunculus', 0x6fb85a, { wings: ['bat', 0x4f9a40, 0.7], horns: undefined, tail: ['thin'] }), imp('imp', 0xd8402c, { wings: ['bat', 0xa02c20, 0.65] }),
  imp('lemure', 0xc89080, { float: true, horns: undefined, tail: undefined, wide: 1.2, face: { nose: 'none', mouth: 'frown', ears: 'none', eye: 0.045 } }), imp('quasit', 0x4b6fd0, { horns: ['up', BONE], claws: BONE, tail: ['spade'] }),
  one('tengu', { skin: 0x5a4a6a, coat: 0x3fa0b0, robe: 0x3fa0b0, head: 0.54, belt: 0xd1483f, face: { nose: 'beak', color: 0xd1483f, beak: 0xf0b03a, ears: 'none', brow: INK }, wings: ['feather', 0x3a3048, 0.85], hold: ['staff', GOLD], hair: ['mohawk', INK] }),

  one('kobold leader', { skin: 0xc04fb0, bare: true, head: 0.5, big: 0.18, wide: 0.95, belly: 1, belt: LEATHER, buckle: GOLD, face: { nose: 'snout', ears: 'point', mouth: 'fangs', white: 0xfff0a8 }, horns: ['small'], tail: ['thick'], cape: 0xd1483f, hat: ['crown'], hold: ['hatchet'] }),
  one('kobold shaman', { skin: 0x5a7ad8, coat: 0x8a5a3a, robe: 0x8a5a3a, head: 0.5, big: 0.18, wide: 0.9, face: { nose: 'snout', ears: 'point', white: 0xfff0a8 }, horns: ['small'], tail: ['thick'], chain: BONE, hold: ['staff', 0x9af05a] }),
  one('leprechaun', { skin: 0xf6c0a0, head: 0.48, big: 0.19, wide: 0.9, coat: 0x3fa84a, legs: 0x2f7a3a, boots: INK, belt: INK, buckle: GOLD, beard: [0.5, 0xe8702c], hair: ['short', 0xe8702c], face: { mouth: 'grin', nose: 'big' }, off: ['orb', GOLD], pose: 'up', more(F, { H, R }) { F.put(0x2f8a3a, [F.disc(0, H + R * 0.62, 0, R * 1.45, 0.02), F.cone(0, H + R * 0.6, 0, R * 0.92, R * 0.8, 0.2, 0.03)], { k: 0.02 }); F.put(INK, [F.ring(0, H + R * 0.85, 0, R * 0.9, 0.024)]); F.put(GOLD, [F.box(0, H + R * 0.85, R * 0.92, 0.036, 0.032, 0.016, 0.01)], { shine: 1 }); } }),
  nymph('wood nymph', 0xd8a878, 0x4fa04a, 0x6a8a3a, { hat: ['laurel', 0x7fc05a] }), nymph('water nymph', 0xa8d4ec, 0x3f8fd8, 0x4fb8d0, { hat: ['laurel', 0xdff4ff] }), nymph('mountain nymph', 0xe8d0c0, 0x9a7a5a, 0xc8a878, { hat: ['laurel', 0xe89ab8] }),

  orc('goblin', 0x9ab84a, { head: 0.48, big: 0.19, wide: 0.88, coat: 0x8a6a48, face: { nose: 'long', ears: 'big', mouth: 'grin', white: 0xfff0a0, eye: 0.052 }, hold: ['dagger', 0x9a9ca4] }),
  orc('hobgoblin', 0xc8863c, { head: 0.58, coat: 0x6a4a5a, hat: ['helm', 0x8a7a6a], hold: ['mace', 0x8a8c94] }), orc('orc', 0xc86a4a, {}), orc('hill orc', 0xd8c04a, { coat: 0x6a7a3a, hair: ['mohawk', 0x5a3a24], hold: ['hatchet'] }),
  orc('Mordor orc', 0x5f74b8, { coat: 0x3a3448, legs: 0x2a2634, hat: ['helm', 0x4a4458], hold: ['saber', 0x7a7c88], off: ['shield', 0x2f2a3a, 0xd1483f] }), orc('Uruk-hai', 0x5a5468, { wide: 1.28, head: 0.68, armor: 0x6a6878, coat: 0x4a4454, hair: ['long', 0x1f1a28], hold: ['big sword', 0x9a9ca8], more: (F, { H, R }) => F.put(WHITE, [F.box(0.05, H - 0.055, R * 0.93, 0.045, 0.036, 0.022, 0.012)]) }),
  orc('orc shaman', 0x6a94d8, { coat: 0x7a4a8a, robe: 0x7a4a8a, chain: BONE, horns: ['side'], hold: ['staff', 0xff7a4a] }), orc('orc-captain', 0xb04ac0, { wide: 1.2, armor: 0x8a7a9a, cape: 0xb8342e, hat: ['helm', 0x6a5a7a], horns: ['up'], hold: ['axe'], off: ['shield', 0xb8342e] }),

  one('gremlin', { skin: 0x6fb04a, bare: true, head: 0.46, big: 0.2, wide: 0.88, face: { nose: 'button', ears: 'big', mouth: 'fangs', white: 0xffd8a0, pupil: 0x6a1a14, eye: 0.06 }, claws: BONE, pose: 'up', more: (F, { H, R }) => F.put(0xd8ecb0, F.many(4, (i) => F.rod([0, H + R * 0.8, 0.05 - i * 0.05], [0, H + R * 1.35 - i * 0.02, 0.02 - i * 0.07], 0.034, 0.012))) }),
  one('gargoyle', { skin: 0x9a9088, bare: true, wide: 1.18, face: { nose: 'pig', ears: 'point', mouth: 'fangs', white: 0xffc84a, brow: 0x6a625c }, horns: ['up', 0x7a726c], claws: 0x5a524c, tail: ['spade'], pose: 'up' }),
  one('winged gargoyle', { skin: 0xa85aa8, bare: true, wide: 1.18, face: { nose: 'pig', ears: 'point', mouth: 'fangs', white: 0xffc84a, brow: 0x6a3a6a }, horns: ['ram', 0x7a4a7a], claws: 0x4a2a4a, tail: ['spade'], wings: ['bat', 0x8a4488, 1], pose: 'up' }),
  one('gnomish wizard', { skin: 0xf2bf94, head: 0.44, big: 0.17, wide: 0.88, coat: 0x3f8fd8, robe: 0x3f8fd8, hat: ['wizard', 0x2f74c0], beard: [0.9, WHITE], face: { nose: 'big' }, hold: ['wand'] }),
  one('gnome ruler', { skin: 0xf2bf94, head: 0.46, big: 0.18, wide: 1.0, coat: 0xa03ac0, legs: 0x5a4a70, boots: INK, belt: GOLD, hat: ['crown'], beard: [0.9, 0xc8702c], face: { nose: 'big', mouth: 'smile' }, cape: 0xd1483f, hold: ['mace', GOLD] }),
];
