// Smaller and rougher folk: h, i, k, l, n, o and the odd g. The first gnomes are in gnome.js.
import { one } from '../bodies/person.js';
import { BONE, GOLD, INK, shade } from '../bodies/parts.js';
import { ball, both, join, pull, press } from '../form/shapes.js';

const STEEL = 0xa8aebb, LEATHER = 0x85552f, DARK = 0x3f3028, WHITE = 0xf6eedd, RED = 0xc23a2e, AMBER = 0xf2c860;
const small = { size: 0.82, big: 1.18 };

// Orcs lean on their arms, have the nose of a pig and two tusks. What tells one from another is its colour, and what is on its head.
const orc = (name, skin, o = {}) => one(name, { skin, size: 0.96, wide: 1.1, arm: 1.12, pose: 'low', coat: 0x7a5a3a, legs: 0x5a4430, boots: DARK, belt: DARK, ...o, face: { nose: 'pig', ears: 'point', teeth: 'tusks', jaw: true, cross: true, brow: shade(skin, 0.45), eye: AMBER, ...o.face }, hold: o.hold ?? ['saber', STEEL] });
const nymph = (name, skin, dress, hair, leaves, o) => one(name, { skin, coat: dress, robe: dress, wide: 0.82, tall: 1.04, hair: ['long', hair], hat: ['laurel', ...leaves], face: { ears: 'point', brow: false }, sleeves: false, arm: 0.74, belt: shade(dress, 1.25), ...o });
// Imps and their kin are all head and ears.
const imp = (name, skin, o = {}) => one(name, { skin, bare: true, size: 0.72, big: 1.3, wide: 0.86, pose: 'up', tail: ['spade'], horns: ['small', BONE], ...o, face: { nose: 'long', ears: 'big', brow: shade(skin, 0.55), cross: true, eye: AMBER, ...o.face } });
const kobold = (name, skin, o) => one(name, { skin, size: 0.76, big: 1.18, wide: 0.92, bare: true, tail: ['thick'], belt: LEATHER, ...o, face: { nose: 'snout', ears: 'point', eye: AMBER, cross: true, ...o?.face } });
const dwarf = (name, o) => one(name, { skin: 0xeeb088, size: 0.86, tall: 0.88, big: 1.16, wide: 1.26, coat: 0xc0473a, legs: 0x6a4a3a, boots: 0x4d3a32, belt: 0x4d3a32, buckle: GOLD, beard: [1.25, 0xc8622c], face: { nose: 'big', brow: 0xc8622c }, ...o });

export default [
  // The hobbit has nothing on its feet but its own hair.
  one('hobbit', { skin: 0xf0bd92, ...small, tall: 0.92, coat: 0x5f9a4a, legs: 0x8a5a34, boots: 0xf0bd92, fat: 0.9, hair: ['curls', 0x7a4a2a], face: { ears: 'point' }, belt: LEATHER, buckle: GOLD, hold: ['dagger'], more: (P, B) => P.add(0x7a4a2a, [-0.24, 0.02, -0.04, 0.24, 0.14, 0.2], both(join(0.01, ball(0.12, 0.09, 0.08, 0.045, 0.026, 0.045), ball(0.125, 0.082, 0.13, 0.036, 0.024, 0.034))), { detail: 54 }) }),
  dwarf('dwarf', { hat: ['horned', 0xa9b3c0], hold: ['pick'] }), dwarf('dwarf leader', { coat: 0x3f64b8, legs: 0x4a4a5c, beard: [1.3, 0xe8b860], hat: ['helm', 0xa9b3c0, GOLD], face: { nose: 'big', brow: 0xe8b860 }, armor: 0x8a94a4, hold: ['hatchet'] }),
  dwarf('dwarf ruler', { skin: 0xf0b088, coat: 0x9a3ab8, legs: 0x5a4a70, boots: INK, armor: GOLD, cloth: { shine: 0.7 }, belt: INK, beard: [1.3, 0xd8783c], hat: ['crown'], cape: 0xb8342e, face: { nose: 'big', brow: 0xd8783c }, hair: ['short', 0xd8783c], hold: ['pick', GOLD], off: ['hatchet'] }),
  one('bugbear', { skin: 0xa8703c, bare: true, size: 1.02, wide: 1.24, arm: 1.2, face: { nose: 'muzzle', ears: 'bear', cross: true, teeth: 'fangs', eye: AMBER }, hair: ['wild', 0x8a5a30], belt: INK, pose: 'low', hold: ['mace'] }),

  // Demons that never amounted to much. The manes has claws and no wings, the lemure is only half made.
  imp('manes', 0xd1583f, { horns: undefined, tail: undefined, claws: BONE, wide: 1.05, face: { nose: 'none', teeth: 'fangs', ears: 'none', wide: 1.25 } }), imp('homunculus', 0x6fb85a, { wings: ['bat', 0x4f9a40, 1.1], horns: undefined, tail: ['thin'] }), imp('imp', 0xd8402c, { wings: ['bat', 0xa02c20, 1.1] }),
  imp('lemure', 0xc89080, { size: 0.84, float: true, horns: undefined, tail: undefined, wide: 1.25, pose: 'low', face: { nose: 'none', ears: 'none', wide: 1.3, eye: undefined, cross: false, mouth: 1.3 } }), imp('quasit', 0x4b6fd0, { horns: ['up', BONE], claws: BONE, size: 0.76 }),
  one('tengu', { skin: 0x5a4a6a, coat: 0x3fa0b0, robe: 0x3fa0b0, size: 0.88, big: 1.08, belt: RED, bell: true, face: { nose: 'beak', tip: 0xf0b03a, ears: 'none', brow: INK, eye: AMBER, cross: true }, wings: ['feather', 0x3a3048, 0.95], hold: ['staff', GOLD], hair: ['mohawk', RED] }),

  kobold('kobold', 0xc89a5a, { size: 0.7, bare: undefined, coat: 0x7a5c44, legs: 0xc89a5a }), kobold('large kobold', 0xc8503c, { size: 0.84, wide: 1.02, horns: ['small', BONE], kilt: [0x7a5c44, 0.14], hold: ['club'] }),
  kobold('kobold leader', 0xc04fb0, { size: 0.82, buckle: GOLD, cape: 0xd1483f, hat: ['crown'], hold: ['hatchet'] }),
  kobold('kobold shaman', 0x5a7ad8, { bare: undefined, coat: 0x8a5a3a, robe: 0x8a5a3a, bell: true, chain: BONE, horns: ['small'], hold: ['staff', 0x9af05a] }),
  one('leprechaun', { skin: 0xf4bd9c, size: 0.74, big: 1.2, wide: 0.92, coat: 0x3fa04a, legs: 0x2f7a3a, boots: INK, belt: INK, buckle: GOLD, turnups: true, beard: [0.5, 0xe8702c], hair: ['short', 0xe8702c], hat: ['topper', 0x2f8a3a], face: { nose: 'big' }, hold: ['orb', GOLD], pose: 'up' }),
  nymph('wood nymph', 0xd8a878, 0x4fa04a, 0x6a8a3a, [0x86c45a]), nymph('water nymph', 0xa8d4ec, 0x3f8fd8, 0x4fb8d0, [0xdff4ff, 0xf6eedd]), nymph('mountain nymph', 0xe8d0c0, 0x9a7a5a, 0xc8a878, [0x7f9a5a, 0xe89ab8]),

  one('goblin', { skin: 0x9ab84a, size: 0.76, big: 1.25, wide: 0.95, coat: 0x8a6a48, legs: 0x5a4430, boots: 0x9ab84a, belt: DARK, pose: 'low', face: { nose: 'long', ears: 'big', cross: true, eye: AMBER, brow: 0x5a6a2a }, hold: ['dagger', STEEL] }),
  orc('hobgoblin', 0xc8863c, { size: 0.88, coat: 0x6a4a5a, hat: ['pot', 0x8a7a6a], hold: ['mace', STEEL] }), orc('orc', 0xc86a4a), orc('hill orc', 0xd8c04a, { coat: 0x6a7a3a, hair: ['mohawk', 0x5a3a24], hold: ['hatchet'] }),
  orc('Mordor orc', 0x5f74b8, { coat: 0x3a3448, legs: 0x2a2634, hat: ['helm', 0x4a4458], hold: ['saber', 0x7a7c88], guard: ['shield', 0x2f2a3a, 0xd1483f] }),
  // A white hand is pressed on the breast of the Uruk-hai.
  orc('Uruk-hai', 0x5a5468, { size: 1.03, wide: 1.2, armor: 0x6a6878, coat: 0x4a4454, hair: ['long', 0x1f1a28], hold: ['big sword', 0x9a9ca8], more: (P, B) => P.add(WHITE, [-0.13, 0.3, 0.05, 0.13, 0.49, 0.36], join(0.003, B.print(0, 0.385, 0.042, 0.05), [-0.75, -0.25, 0.25, 0.75].map((t) => { const at = B.on(t * 0.32, 0.442 - Math.abs(t) * 0.012, 0.018); return press(at, [t * 0.4, 0.2, 1], 0.0175, 0.028, { long: 1.7, up: [t * 0.7, 1, 0] }); })), { detail: 58, melt: 0.01 }) }),
  orc('orc shaman', 0x6a94d8, { coat: 0x7a4a8a, robe: 0x7a4a8a, bell: true, chain: BONE, horns: ['side'], pose: 'down', hold: ['staff', 0xff7a4a] }), orc('orc-captain', 0xb04ac0, { size: 1, wide: 1.1, armor: 0x8a7a9a, cape: 0xb8342e, hat: ['horned', 0x6a5a7a], hold: ['axe'], guard: ['shield', 0xb8342e] }),

  // It grew out of another one's back, and there is a row of fins down its own.
  one('gremlin', { skin: 0x6fb04a, bare: true, size: 0.74, big: 1.32, wide: 0.9, face: { ears: 'big', teeth: 'fangs', wide: 1.35, eye: 0xd8402c, more: (P, { H }) => P.add(0xd8ecb0, [-0.06, H + 0.08, -0.25, 0.06, H + 0.33, 0.14], join(0.004, [[0.05, 0.31], [-0.04, 0.3], [-0.13, 0.24]].map(([z, u]) => pull([0, H + 0.14, z], [0, H + u, z - 0.05], 0.046, { side: [0, 0, 1], flat: 0.5, tip: 0.3 }))), { detail: 54 }) }, claws: BONE, pose: 'up' }),
  one('gargoyle', { skin: 0x9a9088, bare: true, wide: 1.18, arm: 1.12, face: { nose: 'pig', ears: 'point', teeth: 'fangs', cross: true, jaw: true, eye: AMBER, brow: 0x6a625c }, horns: ['up', 0x7a726c], claws: 0x5a524c, tail: ['spade'], pose: 'low' }),
  one('winged gargoyle', { skin: 0xa85aa8, bare: true, wide: 1.18, arm: 1.12, face: { nose: 'pig', ears: 'point', teeth: 'fangs', cross: true, jaw: true, eye: AMBER, brow: 0x6a3a6a }, horns: ['ram', 0x7a4a7a], claws: 0x4a2a4a, tail: ['spade'], wings: ['bat', 0x8a4488, 1.1], pose: 'low' }),
  one('gnomish wizard', { skin: 0xf0bd92, size: 0.72, big: 1.18, wide: 1, coat: 0x3f8fd8, robe: 0x3f8fd8, bell: true, belt: GOLD, hat: ['wizard', 0x2f74c0], beard: [1, WHITE], face: { nose: 'big', brow: WHITE }, hold: ['wand'] }),
  one('gnome ruler', { skin: 0xf0bd92, size: 0.78, big: 1.18, wide: 1.05, coat: 0x9a3ab8, legs: 0x5a4a70, boots: INK, belt: GOLD, hat: ['crown'], beard: [1, 0xc8702c], face: { nose: 'big', brow: 0xc8702c }, cape: 0xd1483f, hold: ['mace', GOLD] }),
];
